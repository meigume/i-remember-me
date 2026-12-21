import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'

// 独立入口也能在项目之外使用。只读本机明确登记的名称和路径。
const index=path.join(os.homedir(),'.research-memory-index')
const normalize=s=>s.normalize('NFKC').toLowerCase().trim()
const same=(a,b)=>path.relative(a,b)===''
function directory(p) {
  assert(fs.lstatSync(p).isDirectory(),'目录不存在或为链接')
}
function database(root) {
  assert(path.isAbsolute(root) && same(fs.realpathSync(root),root),'项目路径发生变化')
  const dir=path.join(root,'.research-memory')
  directory(dir)
  const file=path.join(dir,'records.sqlite')
  assert(fs.lstatSync(file).isFile(),'研究库缺失或为链接')
  return file
}
function inspect(root) {
  const db=new DatabaseSync(database(root),{readOnly:true})
  try {
    assert(db.prepare('PRAGMA user_version').get().user_version===1,'研究库格式不兼容')
    db.prepare('SELECT id,topic,item FROM record LIMIT 0').all()
    db.prepare('SELECT id,baseline FROM task LIMIT 0').all()
    return JSON.parse(db.prepare('SELECT value FROM state WHERE name=?').get('library')?.value??'null')==='paired'
  } finally {db.close()}
}
function register(names) {
  assert(names.length && names.length<=16 && names.every(s=>/^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,69}$/u.test(s) && s.trim()===s),'请提供项目名及可选别名')
  const root=fs.realpathSync('.')
  inspect(root)
  fs.mkdirSync(index,{recursive:true,mode:0o700})
  directory(index)
  const locator=path.join(index,'projects.mjs')
  if(!fs.lstatSync(locator,{throwIfNoEntry:false}))
    fs.copyFileSync(new URL(import.meta.url),locator,fs.constants.COPYFILE_EXCL)
  assert(fs.lstatSync(locator).isFile(),'查询工具必须是普通文件')
  const id=createHash('sha256').update(normalize(names[0])+'\0'+root).digest('hex')
  const file=path.join(index,id+'.json')
  const entry={names,root}
  if(fs.lstatSync(file,{throwIfNoEntry:false})) {
    assert(fs.lstatSync(file).isFile(),'索引必须是普通文件')
    assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),entry,'已有同名登记，核实索引后再更改')
  } else fs.writeFileSync(file,JSON.stringify(entry,null,2)+'\n',{flag:'wx',mode:0o600})
  return {...entry,file,locator,status:locate([names[0]]).status}
}
function locate(args) {
  const query=normalize(args.join(' '))
  assert(query,'请提供项目名或别名')
  const matches=[]
  if(fs.lstatSync(index,{throwIfNoEntry:false})) {
    directory(index)
    for(const name of fs.readdirSync(index)) {
      if(!/^[a-f0-9]{64}\.json$/.test(name))continue
      const file=path.join(index,name)
      assert(fs.lstatSync(file).isFile(),'索引必须是普通文件')
      const {names,root}=JSON.parse(fs.readFileSync(file,'utf8'))
      if(!names.some(n=>query===normalize(n))||matches.some(m=>same(m.root,root)))continue
      try {inspect(root)}
      catch(error) {matches.push({name:names[0],root,issue:error.message});continue}
      matches.push({name:names[0],root})
    }
  }
  const status=!matches.length?'missing':matches.length>1?'ambiguous':matches[0].issue?'unavailable':'found'
  return {status,matches}
}

function probe(dir) {
  directory(dir)
  const file=path.join(dir,'.write-check-'+randomUUID())
  const fd=fs.openSync(file,'wx',0o600)
  try {fs.closeSync(fd)} finally {fs.unlinkSync(file)}
}
export function preflight(expected=process.cwd(),hub) {
  const cwd=process.cwd()
  const root=path.resolve(expected)
  let step='工作目录'
  try {
    assert(same(cwd,root),'请从目标目录运行，未尝试写入')
    step='研究库'
    const paired=hub?true:inspect(root)
    const file=hub?path.join(hub.memory,'records.sqlite'):database(root)
    const base=path.dirname(file)
    for(const dir of [...(hub?[]:[root]),base,path.join(base,'views'),path.join(base,'views','items')]) {
      step=path.relative(root,dir)||'项目根目录'
      if(!fs.lstatSync(dir,{throwIfNoEntry:false}))break
      probe(dir)
    }
    if(paired){
      const sections=['reading','literature','graph','projects','ideas','data']
      for(const part of ['','items','library',...sections.map(s=>'library/'+s)]){
        const dir=path.join(base,'views',part)
        step=path.relative(root,dir)
        directory(dir)
        if(part.startsWith('library'))probe(dir)
      }
      for(const part of ['','items','local','sections',...sections.map(s=>'sections/'+s)]){
        step=path.join('library',part)
        const dir=hub?path.join(hub.library,part):path.join(root,step)
        if(['items','local'].includes(part)&&!fs.lstatSync(dir,{throwIfNoEntry:false}))continue
        probe(dir)
      }
    }
    step='SQLite 写入事务'
    fs.closeSync(fs.openSync(file,'r+'))
    const db=new DatabaseSync(file)
    try {db.exec('BEGIN IMMEDIATE; ROLLBACK')} finally {db.close()}
    return {ready:true,root,...(hub?{writeRoots:[root,hub.memory,hub.library]}:{})}
  } catch(error) {
    const busy=/busy|locked/i.test(error.message)
    return {ready:false,cwd,root,step,code:error.code,reason:error.message,
      next:busy?'等待其他任务释放数据库后重试':'请核对项目路径和研究库，在助手中打开目标目录或仅授权该目录后重试。暂勿登记或生成成果。'}
  }
}
export function projectCommand(cmd,args) {
  if(cmd==='register')return register(args)
  if(cmd==='locate')return locate(args)
  assert(cmd==='preflight' && args.length<=1,'用法 register NAME [ALIAS...] | locate NAME | preflight [ROOT]')
  const result=preflight(...args)
  if(!result.ready)process.exitCode=2
  return result
}
if(import.meta.main) {
  try {console.log(JSON.stringify(projectCommand(process.argv[2],process.argv.slice(3)),null,2))}
  catch(error) {console.error(error.message.split('\n')[0]);process.exitCode=1}
}
