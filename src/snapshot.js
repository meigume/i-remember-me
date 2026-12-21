import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {hash,local,inside,atomic,json,safeName,digestFile,hub} from './files.js'
import {current,closure,verifyDB,now,setState} from './store.js'

function copy(source,dest,sha) {
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.copyFileSync(source,dest,fs.constants.COPYFILE_EXCL)
  assert.equal(digestFile(dest),sha,'文件与登记指纹不同，已停止，未覆盖原文件')
}
export function freeze(db, name, ids) {
  safeName(name)
  const rows=closure(current(db),ids)
  assert(ids.length && rows.every(r=>!ids.includes(r.id) || ['current','delivery','parallel'].includes(r.stage)),'冻结的主成果须为现行、交付或平行口径')
  assert(!db.prepare('SELECT 1 FROM frozen WHERE name=?').get(name),'冻结名称已使用')
  const files=new Map()
  for (const r of rows) for(const f of r.files) {
    assert(!files.has(f.path)||files.get(f.path)===f.sha,'同一文件存在不同指纹')
    files.set(f.path,f.sha)
  }
  assert(files.size,'请先登记需要冻结的来源或成果文件')
  const base='frozen/'+name
  const tmp='frozen/writing-'+randomUUID()
  assert(!fs.existsSync(inside(base)),'冻结目录已存在')
  fs.mkdirSync(inside(tmp),{recursive:true})
  for (const [p,sha] of files) copy(local(p),inside(tmp+'/files/'+p),sha)
  const created=now(),body=json({name,created,ids,rows})
  atomic(inside(tmp+'/manifest.json'),body)
  fs.renameSync(inside(tmp),inside(base))
  db.prepare('INSERT INTO frozen VALUES(?,?,?)').run(name,hash(body),created)
  return {name,ids,versions:rows.map(r=>r.id),files:files.size,digest:hash(body),
    sources:rows.map(({id,item,topic,edition,stage})=>({id,item,topic,edition,stage}))}
}
function inspect(db,name) {
  safeName(name)
  const row=db.prepare('SELECT * FROM frozen WHERE name=?').get(name)
  assert(row && name===row.name,'没有对应的冻结版，请检查大小写')
  const base='frozen/'+name
  const body=fs.readFileSync(inside(base+'/manifest.json'),'utf8')
  assert.equal(hash(body),row.digest,'冻结清单校验失败')
  const manifest=JSON.parse(body)
  const files=new Map()
  for (const r of manifest.rows) for (const f of r.files) files.set(f.path,f.sha)
  for (const [p,sha] of files) assert.equal(digestFile(inside(base+'/files/'+p)),sha,'冻结文件校验失败')
  return {manifest,files}
}
export function verify(db,name,destination) {
  const {manifest,files}=inspect(db,name)
  if(destination!==undefined) {
    safeName(destination)
    fs.mkdirSync(local(destination))
    for (const [p,sha] of files)copy(inside('frozen/'+name+'/files/'+p),local(destination+'/'+p),sha)
  }
  return {name,versions:manifest.rows.map(r=>r.id),files:files.size,destination}
}
export function backup(db) {
  const count=verifyDB(db)
  const id=now().replace(/\D/g,'')+'-'+randomUUID().slice(0,8)
  const dir='backups/'+id
  fs.mkdirSync(inside(dir),{recursive:true})
  const file=inside(dir+'/records.sqlite')
  db.prepare('VACUUM INTO ?').run(file)
  const check=new DatabaseSync(file,{readOnly:true})
  try {
    assert.equal(verifyDB(check),count,'备份期间出现并发变更，请重试')
    for(const {name} of check.prepare('SELECT name FROM frozen').all()) {
      const {files}=inspect(check,name)
      const base='frozen/'+name
      for(const p of ['manifest.json',...[...files.keys()].map(f=>'files/'+f)]) {
        const src=inside(base+'/'+p)
        copy(src,inside(dir+'/'+base+'/'+p),digestFile(src))
      }
    }
  } finally {check.close()}
  if(hub){
    const prefs=inside('preferences.md')
    assert(fs.lstatSync(prefs).isFile()&&fs.statSync(prefs).nlink===1,'个人规范文件不可用')
    const saved=new DatabaseSync(file)
    try{
      setState(saved,'backupSettings',{preferences:fs.readFileSync(prefs,'utf8'),privateTopics:hub.privateTopics})
    }finally{saved.close()}
  }
  const digest=digestFile(file)
  atomic(inside(dir+'/sha256.txt'),digest+'\n')
  return {backup:id,versions:count,digest}
}
export function recoverCentral(folder){
  assert(path.isAbsolute(folder)&&path.relative(fs.realpathSync(folder),folder)==='','请指定可信的完整备份目录')
  const src=path.join(folder,'records.sqlite')
  const expected=fs.readFileSync(path.join(folder,'sha256.txt'),'utf8').trim()
  assert(fs.lstatSync(src).isFile()&&digestFile(src)===expected,'备份文件校验失败')
  fs.mkdirSync(hub.memory,{mode:0o700})
  fs.writeFileSync(path.join(hub.memory,'.gitignore'),'*\n',{flag:'wx'})
  const file=inside('records.sqlite')
  copy(src,file,expected)
  const db=new DatabaseSync(file)
  try{
    db.exec('PRAGMA trusted_schema=OFF')
    verifyDB(db)
    const cfg=JSON.parse(db.prepare("SELECT value FROM state WHERE name='backupSettings'").get().value)
    assert(Array.isArray(cfg.privateTopics)&&typeof cfg.preferences==='string','缺少配置备份')
    hub.privateTopics=cfg.privateTopics
    fs.writeFileSync(inside('preferences.md'),cfg.preferences,{flag:'wx',mode:0o600})
    setState(db,'identity',hub.id)
    setState(db,'github',null)
    db.prepare("DELETE FROM state WHERE name='backupSettings' OR name LIKE 'github:%'").run()
  }finally{db.close()}
}
// 仅恢复可信的本地备份，目标必须是不存在的同级工作子目录。恢复后断开远端。
export function restore(id, destination) {
  safeName(id);safeName(destination)
  const dir='backups/'+id
  const src=inside(dir+'/records.sqlite')
  const expected=fs.readFileSync(inside(dir+'/sha256.txt'),'utf8').trim()
  assert.equal(digestFile(src),expected,'备份数据库指纹不符')
  const dest=local(destination)
  fs.mkdirSync(dest)
  const mem=path.join(dest,'.research-memory')
  fs.mkdirSync(mem,{mode:0o700})
  fs.writeFileSync(path.join(mem,'.gitignore'), '*\n',{flag:'wx'})
  const file=path.join(mem,'records.sqlite')
  copy(src,file,expected)
  const restored=new DatabaseSync(file)
  try {
    restored.exec('PRAGMA trusted_schema=OFF')
    setState(restored,'github',null)
    const versions=verifyDB(restored)
    for(const row of restored.prepare('SELECT * FROM frozen').all()) {
      const base='frozen/'+safeName(row.name)
      const manifest=inside(dir+'/'+base+'/manifest.json')
      copy(manifest,path.join(mem,base,'manifest.json'),row.digest)
      const entries=new Map()
      for(const r of JSON.parse(fs.readFileSync(manifest)).rows)for(const f of r.files)entries.set(f.path,f.sha)
      for(const [p,sha] of entries) {
        local(p)
        copy(inside(dir+'/'+base+'/files/'+p),path.join(mem,base,'files',p),sha)
      }
    }
    return {destination,versions,network:false}
  }finally{restored.close()}
}
