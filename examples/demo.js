// 每次新建独立的教学项目。无联网、无模型调用，不修改既有研究库。
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const bin=fileURLToPath(new URL('../bin/research-memory.js',import.meta.url))
const cwd=fs.mkdtempSync(path.resolve('research-demo-'))
const fixture=fs.readFileSync(new URL('teaching.json',import.meta.url))
const data=JSON.parse(fixture)
const call=(args,input,status=0)=>{
  const proc=spawnSync(process.execPath,[bin,...args.map(String)],{cwd,encoding:'utf8',input:JSON.stringify(input)})
  assert.equal(proc.status,status,proc.stderr)
  return JSON.parse(proc.stdout)
}
const write=(file,obj)=>fs.writeFileSync(path.join(cwd,file),JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
const save=(topic,record,focus)=>{
  const opened=call(['begin','Codex',topic,focus||topic])
  call(['signal','Codex',topic])
  const receipt=call(['finish',opened.task,'Codex','-'],{previous:0,...record})
  return {...receipt,lessons:opened.lessons}
}
call(['init'])
fs.writeFileSync(path.join(cwd,'teaching.json'),fixture,{flag:'wx'})
const count=sectors=>data.firms.filter(x=>sectors.includes(x.sector)).length
const initial=count(['服务'])
write('groups.json',['服务'])
const source=save('企业分类',{item:'分组',summary:'教学样本最初只纳入服务组',rule:'按行业标签匹配',files:['groups.json','teaching.json']})
write('table.json',{initial})
const table=save('企业分类',{item:'表一',summary:'原口径计数 '+initial,depends:[source.version],files:['table.json']})
call(['tag','初稿 1.0',table.version])
const frozen=call(['freeze','投稿版 1.0',table.version])
const revised=count(['服务','软件'])
write('expanded.json',['服务','软件'])
const change=save('企业分类',{item:'分组',previous:source.version,summary:'扩展口径计数 '+revised,
  rule:'服务与软件均计入',files:['expanded.json','teaching.json'],
  share:{title:'教学示例 企业分类',summary:'新口径纳入 '+revised+' 条',rule:'计入服务和软件'}})
const affected=call(['impact',source.version])
assert.deepEqual(affected.downstream.map(x=>x.id),[table.version])
assert(call(['check'],undefined,2).risks[table.version])
write('table-revised.json',{revised})
save('企业分类',{item:'表一',previous:table.version,summary:'新口径计数 '+revised,files:['table-revised.json'],depends:[change.version]})
call(['verify','投稿版 1.0'])
const cases=data.judgments.filter(r=>r.decided===2021)
const same=cases.filter(r=>r.disclosed===2021)
const gap=cases.length-same.length
write('dates.json',{cases:cases.length,same:same.length,gap})
save('司法公开',{item:'公开滞后',summary:'同年公开 '+same.length+' 条，之后公开 '+gap+' 条',files:['teaching.json','dates.json'],
  tags:['覆盖'],lesson:'先确认记录的时间归属和披露覆盖，再解释零值。'})
const panel={}
for(const area of data.areas) {
  const records=data.contracts.filter(x=>x.area===area&&x.signed===2021)
  panel[area]=records.length?new Set(records.filter(r=>r.selected).map(r=>r.id)).size:null
}
write('contracts.json',panel)
const procurement=save('采购面板',{item:'年度表',summary:'保留零值与缺失的区别',rule:'按签约年和合同编号去重，无公告留空',files:['teaching.json','contracts.json']},'覆盖')
assert.equal(procurement.lessons.length,1)
assert.deepEqual(panel,{'甲区':1,'乙区':0,'丙区':null})
const verified=call(['daily'])
console.log(JSON.stringify({directory:cwd,classification:{initial,revised,affected:affected.downstream.length,frozen},
  judgments:{total:cases.length,same:same.length,gap},procurement:panel,lesson:procurement.lessons[0],alerts:verified.alerts},null,2))
