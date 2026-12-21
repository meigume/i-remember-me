// 真实 CLI 教学任务。助手名是参与者标签，示例不调用模型或网络。
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const cwd=fs.mkdtempSync(path.resolve('research-demo-handoff-'))
let cli=fileURLToPath(new URL('../bin/research-memory.js',import.meta.url))
function run(args,input){
  const p=spawnSync(process.execPath,[cli,...args.map(String)],{cwd,input:JSON.stringify(input),encoding:'utf8'})
  assert.equal(p.status,0,p.stderr||p.stdout)
  return JSON.parse(p.stdout)
}
const init=run(['init','--library','--assistants','--no-index'])
cli=path.join(cwd,'.research-memory/tool/bin/research-memory.js')
const topic='资料检索'
const begin=agent=>run(['begin',agent,topic])
function save(task,agent,item,tags,summary,rule,depends=[],extra={}){
  run(['signal',agent,topic])
  return run(['finish',task.task,agent,'-'],{item,tags,summary,rule,previous:0,depends,share:{title:item,summary,rule},...extra})
}
const a=save(begin('Codex'),'Codex','检索成本',['论文精读'],'检索用时从二十分钟降到十二分钟。','虚构甲文第一节，前后对比。')
const b=save(begin('Codex'),'Codex','研发试验',['论文精读'],'检索较快的小组进行了更多试验。','虚构乙文第二节，组间比较。')
const pair=save(begin('Codex'),'Codex','互补证据',['文献脉络','已核关系'],'两篇材料都涉及检索用时。','甲文第一节和乙文第二节观察不同结果。',[a.version,b.version])
const idea=save(begin('Codex'),'Codex','信息成本假设',['研究想法'],'检索越快，试验次数越多吗？','需要排除研发预算差异。',[pair.version])
const dsh=begin('DSH')
const input='sample.json'
fs.copyFileSync(new URL('library/sample.json',import.meta.url),path.join(cwd,input))
const rows=JSON.parse(fs.readFileSync(path.join(cwd,input),'utf8'))
assert.equal(new Set(rows.map(r=>r.team)).size,rows.length)
assert(rows.every(r=>Number.isFinite(r.minutes)&&r.minutes>0&&Number.isInteger(r.trials)&&r.trials>=0))
const quality=save(begin('Codex'),'Codex','台账核查',['数据资源'],rows.length+' 个小组，编号没有重复。','按小组去重，检索时间以分钟计。',[],{files:[input],lesson:'教学代号仅本地'})
const refreshed=run(['refresh',dsh.task,'DSH',dsh.baseline])
assert.equal(refreshed.changed[0].id,quality.version)
const rule=run(['detail',quality.version]).rule
const mean=group=>group.reduce((sum,r)=>sum+r.trials,0)/group.length
const fast=mean(rows.filter(r=>r.minutes<15)),slow=mean(rows.filter(r=>r.minutes>=15))
assert.deepEqual([fast,slow],[5,2])
const result=save(dsh,'DSH','分组比较',['研究项目'],'检索低于十五分钟的小组平均试验 '+fast+' 次，其余小组 '+slow+' 次。',rule+'仅作描述，不能推断因果。',[idea.version,quality.version])
const preview=run(['preview'])
assert(!JSON.stringify(preview).includes('教学代号'))
for(const [p,body] of Object.entries(preview.docs))assert.equal(fs.readFileSync(path.join(cwd,'library',p),'utf8'),body)
const audit=run(['audit']),check=run(['check'])
assert.equal(check.alerts,0)
assert.equal(run(['status']).open.length,0)
console.log(JSON.stringify({cwd,home:init.mirror,idea:idea.record,quality:quality.record,refreshed,result:result.record,audit,alerts:check.alerts},null,2))
