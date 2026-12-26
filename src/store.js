import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { home, hub, root, inside, local, hash, evidence, safeName, problems } from './files.js'
import { validateShare } from './views.js'
import { appended } from './files.js'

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
  const location=hub?.memory??local(home,true)
  fs.mkdirSync(location, { mode: 0o700 })
  fs.writeFileSync(location+'/.gitignore', '*\n', { flag:'wx' })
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
    if(hub){
      setState(db,'identity',hub.id)
      db.exec('CREATE TABLE project(id TEXT PRIMARY KEY, name TEXT UNIQUE, directory TEXT); CREATE TABLE alias(label TEXT PRIMARY KEY, project TEXT REFERENCES project(id))')
    }
  } finally { db.close() }
  return { initialized: true, directory: home, network: false }
}
export function open(readOnly=false) {
  const file = inside('records.sqlite')
  assert(fs.existsSync(file), '当前目录没有研究库，请先运行 init')
  const db = new DatabaseSync(file,{readOnly})
  db.exec('PRAGMA busy_timeout=8000; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF')
  assert(db.prepare('PRAGMA user_version').get().user_version === 1, '数据库版本不兼容')
  if(hub)assert.equal(state(db,'identity'),hub.id,'集中库身份不符')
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
export function current(db){
  const rows=db.prepare(numbered+' WHERE r.id IN (SELECT max(id) FROM record GROUP BY topic,item) ORDER BY r.id').all().map(unpack)
  const byId=new Map(rows.map(r=>[r.id,r]))
  for(const review of state(db,'sourceReviews')??[]){
    const row=byId.get(review.id)
    if(!row)continue
    // 回执仅用于本次核查，不混入版本正文、冻结清单或共享摘要。
    if(!row.reviews)Object.defineProperty(row,'reviews',{value:new Map()})
    row.reviews.set(review.file,review)
  }
  return rows
}
export function reviewSource(db,agent,{id,file,sha,outcome,reason,appendOnly=false}){
  validateText(agent,60)
  validateText(reason,300)
  assert(['unchanged','limited'].includes(outcome),'请先核实口径和复算条件')
  const row=current(db).find(r=>r.id===number(id))
  const original=row?.files.find(f=>f.path===file)
  assert(original,'请选择当前记录的已登记文件')
  const observed=evidence(file,original.workspace)
  assert(sha===observed.sha,'当前文件与复核时不一致')
  const prior=row.reviews?.get(file)
  if(prior?.sha===sha && prior.outcome===outcome && prior.reason===reason)return {added:false}
  assert(prior || original.sha!==sha,'来源未改变')
  const history=state(db,'sourceReviews')??[]
  assert(typeof appendOnly==='boolean'&&(!appendOnly||outcome==='unchanged'&&appended(original,prior,sha)),'旧段落或口径变化，须重新核对')
  history.push({id:row.id,file,original:original.sha,sha,bytes:observed.bytes,appendOnly,outcome,reason,agent,at:now()})
  setState(db,'sourceReviews',history)
  return {added:true}
}
export function edition(db,topic,item,n) {
  const row=db.prepare('SELECT id FROM record WHERE topic=? AND item=? ORDER BY id LIMIT 1 OFFSET ?').get(topic,item,number(n)-1)
  assert(row,'未找到指定主题、事项和版次')
  return detail(db,row.id)
}
const baseline = (db, topic) => db.prepare('SELECT coalesce(max(id),0) AS id FROM record WHERE topic=?').get(topic).id
export const tags = db => db.prepare('SELECT * FROM tag ORDER BY version').all()
export const compact = r => ({ id:r.id, topic:r.topic, item:r.item, edition:r.edition, stage:r.stage, summary:r.summary, depends:r.depends, ...(r.direction===undefined?{}:{direction:r.direction}) })

export function lookup(rows, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  assert(words.length && query.length <= 180, '需要简短检索词')
  const score = r => words.reduce((s,w) => s + (r.topic+' '+r.item+' '+r.tags.join(' ')).toLowerCase().includes(w)*3 +
    Number((r.summary+' '+r.rule+' '+r.lesson).toLowerCase().includes(w)), 0)
  return rows.map(r => ({ r, score:score(r) })).filter(x => x.score).sort((a,b) => b.score-a.score || b.r.id-a.r.id).slice(0,5).map(x => x.r)
}
export function handoff(db, topic, focus) {
  safeName(topic)
  const directionMatch=typeof focus==='string'&&focus.startsWith('direction=')? /^direction=(.+)$/u.exec(focus):null
  assert(!focus?.startsWith('direction=')||directionMatch,'方向名称不能为空')
  const direction=directionMatch?.[1]
  if(direction!==undefined)safeName(direction)
  const searchFocus=directionMatch?undefined:focus
  const base = baseline(db,topic), rows = current(db)
  const others = db.prepare('SELECT id,agent,started FROM task WHERE topic=? AND closed IS NULL').all(topic)
  const related=r=>direction===undefined||r.direction===direction||r.direction==='公共'
  const scopedRows=direction===undefined?rows:rows.filter(related)
  let lessons = lookup(scopedRows.filter(r => r.lesson), searchFocus || topic).map(r => ({ id:r.id, lesson:r.lesson }))
  const records = scopedRows.filter(r=>r.topic===topic).reverse()
  const focused=searchFocus?lookup(records,searchFocus):[]
  const prioritized=direction===undefined?records:[...records.filter(r=>r.direction===direction),...records.filter(r=>r.direction==='公共')]
  const chosen=[...new Set([...focused,...prioritized])].slice(0,4)
  const linked=new Set((direction===undefined?chosen:records).map(r=>r.id))
  for(const r of rows.slice().reverse())if(linked.has(r.id))for(const v of r.depends)linked.add(v)
  if(direction!==undefined)lessons=rows.filter(r=>linked.has(r.id)&&r.lesson).map(r=>({id:r.id,lesson:r.lesson}))
  const reviewed=[]
  const risk=problems(rows.filter(r=>linked.has(r.id)),reviewed)
  const recent=chosen.map(r=>({...compact(r),agent:r.agent,created:r.created,rule:r.rule,
    files:r.files.map(f=>f.path),sample:r.sample,review:risk.get(r.id)??[],reviewed:reviewed.filter(x=>x.id===r.id),next:r.next}))
  const next=risk.size?'核实有变化的文件或上游':recent.find(r=>r.next)?.next||'核对目标和来源'
  const affected=direction===undefined?[]:records.filter(r=>r.direction===direction&&risk.has(r.id))
    .map(r=>({...compact(r),review:risk.get(r.id)}))
  return {baseline:base,others,count:records.length,recent,lessons,next,...(direction===undefined?{}:{direction,affected})}
}
export function identify(db,label){
  const row=db.prepare('SELECT p.* FROM project p JOIN alias a ON a.project=p.id WHERE a.label=?').get(safeName(label).normalize('NFKC').toLowerCase())
  if(!row)return {status:'missing'}
  let status='unavailable'
  try {
    if(fs.realpathSync(row.directory)===row.directory&&fs.lstatSync(row.directory).isDirectory())status='found'
  } catch(error){if(!['ENOENT','ENOTDIR','EACCES','EPERM'].includes(error.code))throw error}
  return {...row,status}
}
export function registerAt(db,name,aliases=[]){
  const dir=fs.realpathSync(root)
  const project=identify(db,name)
  const id=project.id??hash(JSON.stringify([hub.id,name]))
  if(project.id)assert(project.directory===dir&&project.name===name,'已登记其他项目或别名，请先 locate，禁止重复建档')
  else db.prepare('INSERT INTO project VALUES(?,?,?)').run(id,name,dir)
  for(const label of [name,...aliases]){
    const found=identify(db,label)
    if(found.id)assert.equal(found.id,id,'别名已登记，需人工消歧')
    else db.prepare('INSERT INTO alias VALUES(?,?)').run(label.normalize('NFKC').toLowerCase(),id)
  }
  return identify(db,name)
}
// 身份用于归属，不能当作认证或同步授权。老库沿用实际登记过的名称。
export function roster(db){
  const existing=new Set(['Codex','DSH','Antigravity',...db.prepare('SELECT DISTINCT agent FROM task').all().map(t=>t.agent)])
  const list=state(db,'assistants')??[]
  return [...list,...[...existing].filter(name=>!list.some(x=>x.name===name)).map(name=>({name,enabled:true}))]
}
export function requireAgent(db,name){
  safeName(name)
  if(hub)assert(roster(db).some(a=>a.name===name&&a.enabled),'请先在 hub assistant 登记或启用该助手')
}
export function configureAgent(db,name,mode,skills){
  safeName(name)
  assert(['enable','disable','link'].includes(mode),'请选择 enable、disable 或 link')
  const list=roster(db)
  const found=list.find(x=>x.name===name)
  if(!found){
    assert(mode==='enable'&&!list.some(x=>x.name.normalize('NFKC').toLowerCase()===name.normalize('NFKC').toLowerCase()),'请核对助手名称')
    list.push({name,enabled:true})
  }else if(mode==='link'){
    assert(skills)
    found.skills=skills
  }else{
    if(mode==='disable')assert(!db.prepare('SELECT 1 FROM task WHERE agent=? AND closed IS NULL').get(name),'请先结清该助手任务')
    found.enabled=mode==='enable'
  }
  setState(db,'assistants',list)
  return {name,mode}
}
export function begin(db, agent, topic, focus) {
  requireAgent(db,agent)
  if(hub)registerAt(db,topic)
  safeName(agent)
  const brief=handoff(db,topic,focus),base=brief.baseline
  const id = db.prepare('INSERT INTO task(agent,topic,baseline,started) VALUES(?,?,?,?)').run(agent,topic,base,now()).lastInsertRowid
  if(brief.direction!==undefined)setState(db,'taskDirection:'+id,brief.direction)
  if(hub)setState(db,'workspace:'+id,root)
  return {task:id,...brief}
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
export function checkSources(files){
  return unique(files).map((file,index)=>{
    try{return evidence(file)}
    catch(error){throw Error('来源第 '+(index+1)+' 项：'+(error.code==='ENOENT'?'文件缺失':error.code&&error.code!=='ERR_ASSERTION'?'无法读取':error.message))}
  })
}
function prepare(input, old, rows, task, taskDirection) {
  const { item, previous, summary, rule='', next='', stage='current', lesson='', tags=[], files=[], depends=[], share=null } = input
  assert(Object.keys(input).every(k=>['item','previous','summary','rule','next','stage','lesson','tags','files','depends','share','sample','localOnly','localSummary','direction'].includes(k)), '存在未知字段，请参阅模板')
  const direction=input.direction??taskDirection
  if(direction!==undefined)safeName(direction)
  assert(taskDirection===undefined||direction===taskDirection,'记录方向与 begin 选择不符')
  assert(input.localOnly===undefined || typeof input.localOnly==='boolean','localOnly 须为布尔值')
  const localOnly=old?.localOnly || input.localOnly || Boolean(input.localSummary)
  if(old?.localSummary)assert(input.localSummary,'修订时请更新本地摘要')
  if(input.localSummary!==undefined){
    validateShare(input.localSummary)
    assert(!old?.share && Object.keys(input.localSummary).length===3,'本机摘要仅限独立事项的 title、summary、rule')
  }
  assert(!localOnly || (share===null && input.localOnly!==false),'仅本地事项不能共享或解除限制，请另建脱敏汇总')
  const {sample}=input
  if(sample!==undefined){
    assert(sample&&Object.keys(sample).sort().join(',')==='count,scope,unit','sample 只支持 count、unit 和 scope')
    assert(Number.isSafeInteger(sample.count)&&sample.count>=0,'样本量须为非负整数')
    for(const s of [sample.unit,sample.scope])validateText(s,100)
  }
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
  if(hub&&share)assert(!hub.privateTopics.some(label=>identify(db,label).name===task.topic),'本机限制禁止共享该主题')
  const refs=unique(depends).map(v=>{ assert(typeof v==='number'); return number(v) }).sort((a,b)=>a-b)
  const parents=closure(rows,refs)
  assert(!parents.some(r=>r.topic===task.topic && r.item===item),'不能直接或间接引用自身')
  assert(problems(parents).size===0,'上游来源待复核')
  const sources=checkSources(files).sort((a,b)=>a.path<b.path?-1:1)
  return { summary,rule,next,stage,lesson,tags:tags.slice().sort(),files:sources,depends:refs,share,sample,...(direction===undefined?{}:{direction}),...(localOnly?{localOnly:true}:{}),...(input.localSummary?{localSummary:input.localSummary}:{}) }
}
export function taskFor(db, id, agent) {
  const task = db.prepare('SELECT * FROM task WHERE id=? AND agent=? AND closed IS NULL').get(number(id),agent)
  assert(task, '未找到该助手的未结任务')
  if(hub)assert.equal(state(db,'workspace:'+task.id),root,'请在登记任务的目录操作')
  return task
}
// 调用方在同一 SQLite 写事务中完成检查和登记。未登记的外部进程不受约束。
export function release(db,id,agent) {
  const t=taskFor(db,id,agent)
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='reservation'").get())
    db.prepare('DELETE FROM reservation WHERE task=?').run(t.id)
  return {released:t.id}
}
export function reserve(db,id,agent,plan) {
  const t=taskFor(db,id,agent)
  assert.equal(t.baseline,baseline(db,t.topic),'同主题已更新，请复核后 refresh')
  assert(plan&&Object.keys(plan).every(k=>['read','write'].includes(k)),'仅支持 read 和 write 数组')
  const requests=new Map()
  for(const mode of ['read','write']){
    for(const file of unique(plan[mode]??[])){
      const stat=fs.lstatSync(local(file),{throwIfNoEntry:false})
      assert(stat?stat.isFile()&&stat.nlink===1:mode==='write','输入须存在，拒绝目录和硬链接')
      const key=resourceKey(file)
      requests.set(key,{mode,file})
    }
  }
  assert(requests.size,'请声明使用的文件')
  db.exec('CREATE TABLE IF NOT EXISTS reservation(resource TEXT,task INTEGER,mode TEXT,PRIMARY KEY(resource,task))')
  const peers=db.prepare('SELECT t.id,t.agent,r.mode FROM reservation r JOIN task t ON t.id=r.task WHERE t.closed IS NULL AND t.id<>? AND r.resource=?')
  const add=db.prepare("INSERT INTO reservation VALUES(?,?,?) ON CONFLICT(resource,task) DO UPDATE SET mode='write' WHERE excluded.mode='write'")
  for(const [key,{file,mode}] of requests){
    for(const p of peers.all(t.id,key))assert(p.mode==='read'&&mode==='read',
      '文件冲突 '+file+' 已由 '+p.agent+' 任务 '+p.id+' 登记 '+p.mode+'，请暂停或另存')
    add.run(key,t.id,mode)
  }
  // 计划写入只表示意图，不采集会话或文件正文。
  if(hub&&plan.write?.length)setState(db,'intent:'+t.id,true)
  return {task:t.id,checked:requests.size}
}
export function resourceKey(file){
  return hash(((hub?root+'/':'')+file).normalize('NFC').toLowerCase())
}
export function compare(db,newId,oldId){
  const after=detail(db,newId)
  assert(after.previous,'首版没有上一版')
  const before=detail(db,oldId??after.previous)
  assert(before.id<after.id&&before.topic===after.topic&&before.item===after.item,'只能按先后次序比较同一事项')
  const changes={}
  for(const k of ['summary','rule','stage','next','depends','tags','lesson']){
    if(!isDeepStrictEqual(before[k],after[k]))changes[k]={before:before[k],after:after[k]}
  }
  const from=new Map(before.files.map(f=>[f.path,f.sha])),to=new Map(after.files.map(f=>[f.path,f.sha]))
  const files=[]
  for(const path of new Set([...from.keys(),...to.keys()])){
    if(from.get(path)!==to.get(path))files.push({path,change:!from.has(path)?'新增登记':!to.has(path)?'不再登记':'内容变化'})
  }
  const a=before.sample,b=after.sample
  const delta=a&&b&&a.unit===b.unit&&a.scope===b.scope?b.count-a.count:null
  const sample={before:a??null,after:b??null,delta,note:delta===null?'范围、单位或数量不足以比较':'仅为净变化，进出须按主键核查'}
  // 追溯实际使用的历史中间表，避免把其后继版本误当作旧依据。
  const rows=current(db),byId=new Map(rows.map(r=>[r.id,r])),memo=new Map([[before.id,true]])
  function affected(id){
    if(id<before.id)return false
    if(!memo.has(id)){
      const r=byId.get(id)??detail(db,id)
      memo.set(id,r.depends.some(v=>v<id&&affected(v)))
    }
    return memo.get(id)
  }
  const downstream=rows.filter(r=>r.depends.some(affected)).map(compact)
  const action=downstream.length?'复核仍引用旧版的成果，确认影响后复算':'未发现已登记的有效下游，另查未登记使用情况'
  return {before:compact(before),after:compact(after),changes,files,sample,downstream,action}
}
export function finish(db, id, agent, input) {
  const t=taskFor(db,id,agent)
  const taskDirection=state(db,'taskDirection:'+t.id)??undefined
  assert.equal(t.baseline,baseline(db,t.topic),'同主题记录发生变化，请先 project 复核并 refresh')
  let result='unchanged', version=null
  if (input!==undefined) {
    assert(input && typeof input==='object' && !Array.isArray(input), '需要记录对象')
    const rows=current(db)
    const requestedDirection=input.direction??taskDirection
    const old=rows.find(r=>r.topic===t.topic && r.item===input.item)
    assert(!old||old.direction===requestedDirection,'同主题已有同名事项，请沿用原方向或另取事项名称')
    if(old && state(db,'library') && !Object.hasOwn(input,'tags')){
      input={...input,tags:old.tags.filter(t=>t!=='已核关系')}
    }
    const body=prepare(input,old,rows,t,taskDirection)
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='reservation'").get()){
      const writer=db.prepare("SELECT task FROM reservation WHERE resource=? AND task<>? AND mode='write'")
      for(const file of body.files)assert(!writer.get(resourceKey(file.path),t.id),'来源正在由另一任务写入，请等候并复核')
    }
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
  const diff=version&&result!=='duplicate'&&input.previous?compare(db,version):undefined
  release(db,id,agent)
  if(hub)db.prepare('DELETE FROM state WHERE name=?').run('intent:'+t.id)
  if(hub)db.prepare('DELETE FROM state WHERE name=?').run('workspace:'+t.id)
  db.prepare('UPDATE task SET closed=?,result=? WHERE id=?').run(now(),result,t.id)
  return { task:t.id, result, version, diff, ...(version ? {record:compact(detail(db,version))} : {}) }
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
