import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { home, inside, local, hash, evidence, safeName, problems } from './files.js'
import { validateShare } from './views.js'

export const now = () => new Date().toISOString()
export const number = value => {
  assert(/^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value)), '需要正整数编号')
  return Number(value)
}
export const unique = values => {
  assert(Array.isArray(values) && values.length <= 50 && new Set(values).size === values.length, '需要最多 50 个互不重复的条目')
  return values
}
export const stages = ['current', 'parallel', 'trial', 'delivery', 'history']
export function transaction(db, run) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = run()
    db.exec('COMMIT')
    return result
  } catch (error) { db.exec('ROLLBACK'); throw error }
}

export function init() {
  fs.mkdirSync(local(home, true), { mode: 0o700 })
  fs.writeFileSync(home + '/.gitignore', '*\n', { flag:'wx' })
  const db = new DatabaseSync(inside('records.sqlite'))
  try {
    db.exec('PRAGMA user_version=1;' +
      'CREATE TABLE task(id INTEGER PRIMARY KEY, agent TEXT, topic TEXT, baseline INTEGER, started TEXT, closed TEXT, result TEXT);' +
      'CREATE TABLE record(id INTEGER PRIMARY KEY, topic TEXT, item TEXT, previous INTEGER, body TEXT, agent TEXT, created TEXT, digest TEXT);' +
      'CREATE INDEX subject ON record(topic,item,id);' +
      'CREATE TABLE tag(name TEXT PRIMARY KEY COLLATE NOCASE, version INTEGER REFERENCES record(id));' +
      'CREATE TABLE frozen(name TEXT PRIMARY KEY COLLATE NOCASE, digest TEXT, created TEXT);' +
      'CREATE TABLE state(name TEXT PRIMARY KEY, value TEXT);' +
      'CREATE TABLE signal(id INTEGER PRIMARY KEY,agent TEXT,topic TEXT,at TEXT,task INTEGER);')
  } finally { db.close() }
  return { initialized: true, directory: home, network: false }
}
export function open() {
  const file = inside('records.sqlite')
  assert(fs.existsSync(file), '当前目录没有研究库，请先运行 init')
  const db = new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=8000; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF')
  assert(db.prepare('PRAGMA user_version').get().user_version === 1, '数据库版本不兼容')
  return db
}
export const state = (db, key) => JSON.parse(db.prepare('SELECT value FROM state WHERE name=?').get(key)?.value ?? 'null')
export const setState = (db, key, value) => db.prepare('INSERT OR REPLACE INTO state VALUES(?,?)').run(key, JSON.stringify(value))
function unpack(r) {
  assert(r, '未找到记录')
  const { digest, edition, ...data } = r
  assert.equal(hash(JSON.stringify(data)), digest, '记录校验失败')
  const { body, ...meta } = data
  return { ...meta, ...JSON.parse(body), edition }
}
// 同一主题和事项只有一条 previous 链。只读计算版次，保留旧库的摘要和引用。
const numbered = `SELECT r.*, (SELECT count(*) FROM record p
  WHERE p.topic=r.topic AND p.item=r.item AND p.id<=r.id) AS edition FROM record r`
export const detail = (db, id) => unpack(db.prepare(numbered+' WHERE r.id=?').get(number(id)))
export const current = db => db.prepare(numbered+' WHERE r.id IN (SELECT max(id) FROM record GROUP BY topic,item) ORDER BY r.id').all().map(unpack)
export function edition(db,topic,item,n) {
  const row=db.prepare('SELECT id FROM record WHERE topic=? AND item=? ORDER BY id LIMIT 1 OFFSET ?').get(topic,item,number(n)-1)
  assert(row,'未找到指定主题、事项和版次')
  return detail(db,row.id)
}
const baseline = (db, topic) => db.prepare('SELECT coalesce(max(id),0) AS id FROM record WHERE topic=?').get(topic).id
export const tags = db => db.prepare('SELECT * FROM tag ORDER BY version').all()
export const compact = r => ({ id:r.id, topic:r.topic, item:r.item, edition:r.edition, stage:r.stage, summary:r.summary, depends:r.depends })

export function lookup(rows, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  assert(words.length && query.length <= 180, '需要简短检索词')
  const score = r => words.reduce((s,w) => s + (r.topic+' '+r.item+' '+r.tags.join(' ')).toLowerCase().includes(w)*3 +
    Number((r.summary+' '+r.rule+' '+r.lesson).toLowerCase().includes(w)), 0)
  return rows.map(r => ({ r, score:score(r) })).filter(x => x.score).sort((a,b) => b.score-a.score || b.r.id-a.r.id).slice(0,5).map(x => x.r)
}
export function begin(db, agent, topic, focus) {
  safeName(agent); safeName(topic)
  const base = baseline(db,topic), rows = current(db)
  const others = db.prepare('SELECT id,agent FROM task WHERE topic=? AND closed IS NULL').all(topic)
  const lessons = lookup(rows.filter(r => r.lesson), focus || topic).map(r => ({ id:r.id, lesson:r.lesson }))
  const records = rows.filter(r=>r.topic===topic).reverse()
  const id = db.prepare('INSERT INTO task(agent,topic,baseline,started) VALUES(?,?,?,?)').run(agent,topic,base,now()).lastInsertRowid
  return { task:id, baseline:base, others, count:records.length, recent:records.slice(0,4).map(compact), lessons }
}
export function closure(rows, ids) {
  const want = new Set(ids)
  for (const r of rows.slice().sort((a,b) => b.id-a.id)) {
    if (want.has(r.id)) for (const v of r.depends) want.add(v)
  }
  const selected = rows.filter(r=>want.has(r.id))
  assert(selected.length === want.size, '有依赖已被替换或不存在，先复核')
  return selected
}
function validateText(text, limit) {
  assert(typeof text==='string' && text.trim() && text.length<=limit &&
    !/[\p{C}<>]|(?:password|api[_-]?key|secret|token|密码|密钥)\s*[:=]|bearer\s|gh[pousr]_|github_pat_|sk-[\w-]{14}/iu.test(text), '字段为空、过长或疑含敏感信息')
}
function prepare(input, old, rows, task) {
  const { item, previous, summary, rule='', next='', stage='current', lesson='', tags=[], files=[], depends=[], share=null } = input
  assert(Object.keys(input).every(k=>['item','previous','summary','rule','next','stage','lesson','tags','files','depends','share'].includes(k)), '存在未知字段，请参阅模板')
  safeName(item)
  assert.equal(previous, old?.id ?? 0, '同一事项 previous 不符，请核对当前版本')
  assert(stages.includes(stage), '版本用途不正确')
  validateText(summary,500)
  for (const s of [rule,next,lesson]) if (s!=='') validateText(s,1200)
  unique(tags).forEach(safeName)
  assert(!old?.files.length || Object.hasOwn(input,'files'), '修订时需明确重新登记来源')
  assert(!old?.depends.length || Object.hasOwn(input,'depends'), '修订时需明确重新登记引用')
  assert(!old?.rule || rule, '修订时保留或更新规则')
  assert(!old?.share || Object.hasOwn(input,'share'), '请明确提供新摘要，或以 share: null 停止展示')
  if (share!==null) validateShare(share)
  const refs=unique(depends).map(v=>{ assert(typeof v==='number'); return number(v) }).sort((a,b)=>a-b)
  const parents=closure(rows,refs)
  assert(!parents.some(r=>r.topic===task.topic && r.item===item),'不能直接或间接引用自身')
  assert(problems(parents).size===0,'上游来源待复核')
  const sources=unique(files).slice().sort().map(evidence)
  return { summary,rule,next,stage,lesson,tags:tags.slice().sort(),files:sources,depends:refs,share }
}
export function taskFor(db, id, agent) {
  const task = db.prepare('SELECT * FROM task WHERE id=? AND agent=? AND closed IS NULL').get(number(id),agent)
  assert(task, '未找到该助手的未结任务')
  return task
}
export function finish(db, id, agent, input) {
  const t=taskFor(db,id,agent)
  assert.equal(t.baseline,baseline(db,t.topic),'同主题发生变化，请先 project 复核并 refresh')
  let result='unchanged', version=null
  if (input!==undefined) {
    assert(input && typeof input==='object' && !Array.isArray(input), '需要记录对象')
    const rows=current(db)
    const old=rows.find(r=>r.topic===t.topic && r.item===input.item)
    const body=prepare(input,old,rows,t)
    if (old && Object.keys(body).every(k=>isDeepStrictEqual(body[k],old[k]))) {
      result='duplicate';version=old.id
    } else {
      version=db.prepare('SELECT coalesce(max(id),0)+1 AS n FROM record').get().n
      const data={id:version,topic:t.topic,item:input.item,previous:input.previous,body:JSON.stringify(body),agent,created:now()}
      db.prepare('INSERT INTO record VALUES(?,?,?,?,?,?,?,?)').run(...Object.values(data),hash(JSON.stringify(data)))
      assert.equal(detail(db,version).summary,body.summary)
      result='v'+version
    }
  }
  db.prepare('UPDATE task SET closed=?,result=? WHERE id=?').run(now(),result,t.id)
  return { task:t.id, result, version, ...(version ? {record:compact(detail(db,version))} : {}) }
}
export function verifyDB(db) {
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  const latest=new Map()
  let n=0
  for (const row of db.prepare('SELECT * FROM record ORDER BY id').iterate()) {
    const r=unpack(row), k=JSON.stringify([r.topic,r.item])
    assert(r.id===++n && r.previous===(latest.get(k)??0) && r.depends.every(v=>v>0 && v<r.id),'版本链不完整')
    latest.set(k,r.id)
  }
  assert(!db.prepare('PRAGMA foreign_key_check').get(), '引用校验失败')
  return n
}
