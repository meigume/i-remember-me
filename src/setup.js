import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {inside, local} from './files.js'
import {templates} from './library.js'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
import {hub,useHub,hash,atomic,json} from './files.js'

const profile=path.join(os.homedir(),'.i-remember-me')
const settings=path.join(profile,'config.json')
const fresh={flag:'wx',mode:0o600}
function directory(dir){
  assert(path.isAbsolute(dir)&&fs.lstatSync(dir).isDirectory()&&path.relative(fs.realpathSync(dir),dir)==='','目录缺失或发生重定向')
}
function regular(file){
  const stat=fs.lstatSync(file)
  assert(stat.isFile()&&stat.nlink===1,'拒绝链接或非常规文件')
  return fs.readFileSync(file,'utf8')
}
export function loadHub(){
  directory(profile)
  const cfg=JSON.parse(regular(settings))
  directory(cfg.memory)
  directory(cfg.library)
  assert(path.relative(cfg.memory,cfg.library)!=='','记忆与摘要不可共用同一目录')
  assert(/^[a-f0-9-]{36}$/.test(cfg.id)&&regular(path.join(cfg.library,'.identity'))===cfg.id,'资料库身份不符')
  const db=fs.lstatSync(path.join(cfg.memory,'records.sqlite'))
  assert(db.isFile()&&db.nlink===1,'共享记忆不可用')
  assert(Array.isArray(cfg.privateTopics)&&cfg.privateTopics.every(t=>typeof t==='string'),'需要本机隐私配置')
  useHub(cfg)
  return cfg
}
function installCore(){
  const sources=runtime.map(name=>[name,fs.readFileSync(new URL('../'+name,import.meta.url))])
  const id=hash(JSON.stringify(sources.map(([name,data])=>[name,hash(data)])))
  const dir=path.join(profile,id)
  if(!fs.existsSync(dir)){
    fs.mkdirSync(dir,{mode:0o700})
    for(const [name,data] of sources){
      const dest=path.join(dir,name)
      fs.mkdirSync(path.dirname(dest),{recursive:true})
      fs.writeFileSync(dest,data,fresh)
    }
  }
  directory(dir)
  for(const [name,data] of sources)assert(matches(path.join(dir,name),data),'程序副本已修改，请核对')
  return path.join(dir,'bin','research-memory.js')
}
export function createHub(memory,library,initialize){
  for(const dir of [memory,library]){
    assert(path.isAbsolute(dir)&&!fs.lstatSync(dir,{throwIfNoEntry:false}),'请指定两个尚不存在的绝对目录')
    directory(path.dirname(dir))
  }
  assert(path.relative(memory,library)!==''&&[memory,library].every(dir=>path.relative(dir,profile)!==''),'目录不可相同')
  for(const dir of [memory,library]){
    for(let p=path.dirname(dir);;p=path.dirname(p)){
      assert(!fs.lstatSync(path.join(p,'.git'),{throwIfNoEntry:false}),'请在现有 Git 仓库之外建立记忆与摘要目录')
      if(path.dirname(p)===p)break
    }
  }
  fs.mkdirSync(profile,{recursive:true,mode:0o700})
  directory(profile)
  assert(!fs.lstatSync(settings,{throwIfNoEntry:false}),'已有配置，禁止覆盖')
  const cfg={id:randomUUID(),memory:path.resolve(memory),library:path.resolve(library),privateTopics:[],cli:installCore()}
  useHub(cfg)
  initialize()
  fs.writeFileSync(path.join(library,'.identity'),cfg.id,fresh)
  if(!fs.existsSync(path.join(memory,'preferences.md')))fs.writeFileSync(path.join(memory,'preferences.md'),'# 个人研究规范\n',fresh)
  fs.writeFileSync(settings,json(cfg),fresh)
  return {settings,...cfg}
}
export function upgradeCore(){
  const cli=installCore()
  if(cli===hub.cli)return {changed:false,cli}
  assert.deepEqual(JSON.parse(regular(settings)),hub,'配置已变化')
  atomic(settings,json({...hub,cli}))
  return {changed:true,cli}
}
export function installSkills(dest){
  assert(path.isAbsolute(dest)&&path.basename(dest)==='skills','请指定已核实的全局 skills 目录')
  directory(dest)
  const targets=['project-memory','research-memory'].map(name=>{
    const dir=path.join(dest,name)
    const target=path.join(dir,'SKILL.md')
    const data=fs.readFileSync(new URL('../skills/'+name+'/SKILL.md',import.meta.url))
    if(fs.lstatSync(dir,{throwIfNoEntry:false})){
      directory(dir)
      assert(matches(target,data),'已有自定义技能，请人工比较后合并，不会覆盖')
    }
    return {dir,target,data}
  })
  for(const {dir,target,data} of targets)if(!fs.existsSync(target)){
    fs.mkdirSync(dir,{mode:0o700})
    fs.writeFileSync(target,data,fresh)
  }
  return {skills:targets.map(t=>t.target),settings}
}

// 仅安装随发行包提供的运行文件，不遍历用户目录，也不替换已有文件。
const runtime = [
  'src/mirror.js','skills/project-memory/SKILL.md',
  'src/library.js',...templates,
  'LICENSE','package.json','bin/research-memory.js',
  'src/files.js','src/github.js','src/snapshot.js','src/store.js','src/views.js','src/setup.js',
  'src/projects.mjs','skills/research-memory/SKILL.md','adapters/project.md'
]
function matches(target, data) {
  const stat = fs.lstatSync(target, {throwIfNoEntry:false})
  if (!stat) return false
  assert(stat.isFile(), '目标必须是普通文件')
  return stat.size === data.length && fs.readFileSync(target).equals(data)
}

export function setup() {
  const rules = local('AGENTS.md')
  const source = name => fs.readFileSync(new URL('../'+name, import.meta.url))
  const instructions = source('adapters/project.md')
  const files = runtime.map(name=>{
    const target = inside('tool/'+name)
    const data = source(name)
    const installed = matches(target, data)
    assert(installed || !fs.existsSync(target), '项目工具文件有差异，已保留原文件，请核对 '+name)
    return {target,data,installed}
  })
  for (const {target,data,installed} of files) if (!installed) {
    fs.mkdirSync(path.dirname(target), {recursive:true})
    fs.writeFileSync(target, data, {flag:'wx'})
  }
  const existing = fs.existsSync(rules)
  const same = matches(rules, instructions)
  if (!existing) fs.writeFileSync(rules, instructions, {flag:'wx'})
  const merge = existing && !same
  return {
    instructions:merge?'merge-required':same?'unchanged':'created',
    command:'node .research-memory/tool/bin/research-memory.js',
    next:merge?'保留了原 AGENTS.md。请审核并手动合并 .research-memory/tool/adapters/project.md 后重新打开项目。':
      '请在支持读取 AGENTS.md 的助手中重新打开当前目录，完成首个任务后检查 audit 和 status。'
  }
}
