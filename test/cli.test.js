import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {plan} from '../src/github.js'

const cli=fileURLToPath(new URL('../bin/research-memory.js',import.meta.url))
const work=path.resolve(process.env.RESEARCH_CHECK_DIR || '.checks')
fs.mkdirSync(work,{recursive:true})
function sandbox(initArgs=[]){
  const dir=fs.mkdtempSync(path.join(work,'run-'))
  const run=(args,input,expected=0,cwd=dir)=>{
    const x=spawnSync(process.execPath,[cli,...args.map(String)],{cwd,encoding:'utf8',input:JSON.stringify(input)})
    assert.equal(x.status,expected,[...args,x.stdout,x.stderr].join(' '))
    return expected===1?x.stderr:JSON.parse(x.stdout)
  }
  run(['init',...initArgs])
  return {dir,run}
}
const record={item:'版本',previous:0,summary:'本地研究说明',rule:'只读原始数据',stage:'current'}
test('新项目自带可执行工具和 MIT，重复接入不改变研究记录',()=>{
  const {dir,run}=sandbox(['--assistants'])
  const tool=path.join(dir,'.research-memory/tool')
  assert.deepEqual(fs.readFileSync(path.join(dir,'AGENTS.md')),fs.readFileSync(path.join(tool,'adapters/project.md')))
  assert.deepEqual(fs.readFileSync(path.join(tool,'LICENSE')),fs.readFileSync(new URL('../LICENSE',import.meta.url)))
  assert.equal(JSON.parse(fs.readFileSync(path.join(tool,'package.json'))).license,'MIT')
  const fromProject=(...args)=>{
    const result=spawnSync(process.execPath,['.research-memory/tool/bin/research-memory.js',...args],{cwd:dir,encoding:'utf8'})
    assert.equal(result.status,0,result.stderr)
    return JSON.parse(result.stdout)
  }
  const task=fromProject('begin','Researcher','接入')
  const file=path.join(tool,'skills/research-memory/SKILL.md')
  assert(fs.statSync(file).size>0)
  const template=new URL('../templates/record.json',import.meta.url)
  fs.copyFileSync(template,path.join(dir,'record.json'))
  fromProject('finish',String(task.task),'Researcher','record.json','--offline')
  assert.equal(run(['setup']).instructions,'unchanged')
  assert.equal(fromProject('detail','1').summary,JSON.parse(fs.readFileSync(template)).summary)
  assert.equal(fromProject('check').alerts,0)
  fs.appendFileSync(file,'\nLocal edits\n')
  const changed=fs.readFileSync(file)
  run(['setup'],undefined,1)
  assert.deepEqual(fs.readFileSync(file),changed)
})
test('已有库接入时保留原有项目规则并提示合并',()=>{
  const {dir,run}=sandbox()
  const file=path.join(dir,'AGENTS.md')
  fs.writeFileSync(file,'原始数据不可修改。',{flag:'wx'})
  assert.equal(run(['setup']).instructions,'merge-required')
  assert.equal(fs.readFileSync(file,'utf8'),'原始数据不可修改。')
  assert(fs.statSync(path.join(dir,'.research-memory/tool/adapters/project.md')).isFile())
  assert.deepEqual(run(['status']).open,[])
})
test('双端并发、任务归属、去重与按需检索',()=>{
  const {run}=sandbox()
  run(['init'],undefined,1)
  const first=run(['begin','Codex','分类'])
  const second=run(['begin','DSH','分类'])
  assert.equal(second.others.length,1)
  run(['finish',first.task,'DSH','-'],record,1)
  run(['signal','Codex','分类'])
  const saved=run(['finish',first.task,'Codex','-'],record)
  assert.equal(saved.version,1)
  run(['finish',second.task,'DSH','-'],record,1)
  assert.equal(run(['refresh',second.task,'DSH',second.baseline]).baseline,1)
  assert.equal(run(['finish',second.task,'DSH','-'],{...record,previous:1}).result,'duplicate')
  assert.equal(run(['history',1]).length,1)
  assert.equal(run(['search','分类'])[0].id,1)
  assert.equal(run(['status']).open.length,0)
  assert.equal(run(['audit']).find(a=>a.agent==='Codex').signals,1)
  run(['signal','DSH','分类'])
  assert.equal(run(['check'],undefined,2).unmatched.length,1)
})
test('来源变化、上游传播、冻结恢复和备份损坏',()=>{
  const {dir,run}=sandbox()
  const file=path.join(dir,'数据.json')
  const data=fs.readFileSync(new URL('../examples/teaching.json',import.meta.url))
  fs.writeFileSync(file,data)
  const save=(topic,params)=>{
    const t=run(['begin','Codex',topic])
    return run(['finish',t.task,'Codex','-'],{...record,...params}).version
  }
  const src=save('数据',{files:['数据.json']})
  const scripts=['汇总.cjs','核对.mjs']
  for (const name of scripts) fs.writeFileSync(path.join(dir,name),'console.log(1+1)')
  const code=save('代码',{files:scripts,depends:[src]})
  const table=save('论文',{depends:[code]})
  run(['tag','稿件 1.0',table])
  run(['tag','稿件 1.0',src],undefined,1)
  assert.equal(run(['freeze','论文版',table]).versions.length,3)
  run(['freeze','论文版',table],undefined,1)
  fs.appendFileSync(file,'\n')
  assert.equal(Object.keys(run(['check'],undefined,2).risks).length,3)
  run(['freeze','旧值',table],undefined,1)
  const revised=save('数据',{files:['数据.json'],previous:src})
  assert(revised>table)
  assert.equal(run(['impact',src]).downstream.length,2)
  assert.equal(run(['check'],undefined,2).risks[code][0].issue,'replaced')
  const b=run(['backup'])
  run(['restore',b.backup,'副本'])
  run(['restore',b.backup,'副本'],undefined,1)
  const recovered=path.join(dir,'副本')
  run(['verify','论文版'],undefined,0,recovered)
  run(['export','论文版','回读'],undefined,0,recovered)
  assert.deepEqual(fs.readFileSync(path.join(recovered,'回读','数据.json')),data)
  for(const name of scripts)assert.deepEqual(fs.readFileSync(path.join(recovered,'回读',name)),fs.readFileSync(path.join(dir,name)))
  fs.appendFileSync(path.join(dir,'.research-memory','frozen','论文版','files','数据.json'),' ')
  run(['verify','论文版'],undefined,1)
  fs.appendFileSync(path.join(dir,'.research-memory','backups',b.backup,'records.sqlite'),' ')
  run(['restore',b.backup,'损坏'],undefined,1)
})
test('输入白名单与发布预览，独立修改触发停止',()=>{
  const {dir,run}=sandbox()
  const share={title:'教学事项',summary:'通过教学核查',rule:'按年分组'}
  const t=run(['begin','Codex','本地主题'])
  const args=['finish',t.task,'Codex','-']
  for(const bad of [{files:['../data.csv']},{files:['.env']},{depends:[99]},
    {share:{...share,source:'未许可字段'}},{share:{...share,summary:'notes/data.csv'}},{share:{...share,summary:'[链接]'}}])
    run(args,{...record,...bad},1)
  run([...args,'--offline'],{...record,share},1)
  run(args,{...record,share})
  const {docs}=run(['preview'])
  assert(!JSON.stringify(docs).includes(record.summary))
  assert(!JSON.stringify(docs).includes('本地主题'))
  assert(docs['items/v1.md'].includes(share.rule))
  const empty=Object.fromEntries(Object.keys(docs).map(p=>[p,null]))
  const batch=plan(docs,empty,{},null)
  assert.equal(batch.additions.length,3)
  assert.equal(plan(docs,batch.files,{},batch.files).additions.length,0)
  assert.throws(()=>plan(docs,empty,batch.files,null))
  fs.appendFileSync(path.join(dir,'.research-memory/views/README.md'),'手工说明')
  run(['build'],undefined,1)
  run(['sync','auto'],undefined,1)
})
test('示例以实际数据生成三种研究结果',()=>{
  const script=fileURLToPath(new URL('../examples/demo.js',import.meta.url))
  const demo=spawnSync(process.execPath,[script],{cwd:work,encoding:'utf8'})
  assert.equal(demo.status,0,demo.stderr)
  const output=JSON.parse(demo.stdout)
  assert.equal(output.classification.affected,1)
  assert.equal(output.judgments.gap,1)
  assert.equal(output.procurement.丙区,null)
  assert.equal(output.alerts,0)
})
