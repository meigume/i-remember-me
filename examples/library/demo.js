import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const cwd=fs.mkdtempSync(path.resolve('research-demo-library-'))
let cli=fileURLToPath(new URL('../../bin/research-memory.js',import.meta.url))
function run(args,input){
  const p=spawnSync(process.execPath,[cli,...args.map(String)],{cwd,input:JSON.stringify(input),encoding:'utf8'})
  assert.equal(p.status,0,p.stderr||p.stdout)
  return JSON.parse(p.stdout)
}
const init=run(['init','--library','--assistants','--no-index'])
cli=path.join(cwd,'.research-memory/tool/bin/research-memory.js')
for(const file of ['README.md','sample.json'])fs.copyFileSync(new URL(file,import.meta.url),path.join(cwd,file),fs.constants.COPYFILE_EXCL)
const topic='数字化与创新'
function save(agent,item,tags,summary,rule,depends=[],extra={}){
  const task=run(['begin',agent,topic]).task
  return run(['finish',task,agent,'-','--offline'],{item,tags,summary,rule,depends,previous:0,localOnly:true,...extra}).version
}
const a=save('Codex','检索成本',['论文精读'],'系统上线后，查找资料的中位用时从 20 分钟降至 12 分钟。','甲文第 1 节。前后对比，未排除培训影响。',[],{files:['README.md']})
const b=save('Codex','研发试验',['论文精读'],'检索更快的小组开展了更多试验。','乙文第 2 节。组间比较，未控制研发预算。',[],{files:['README.md']})
const pair=save('Codex','互补证据',['文献脉络','已核关系'],'两篇材料都测量检索用时。一篇看系统上线，另一篇看试验次数。','甲文第 1 节与乙文第 2 节无法共同识别因果机制。',[a,b])
assert.equal(run(['handoff',topic]).count,3)
const idea=save('DSH','信息成本假设',['研究想法'],'缩短检索用时，是否能让研发小组多做几次试验？','待检验。预算充足的小组也可能同时具备更好的系统和更多试验机会。',[pair],{stage:'trial',next:'核对分组差异，再寻找预算信息。'})
const data=save('DSH','小组月度台账',['数据资源'],'四个小组，同一个月。每个小组保留一条记录。','小组为唯一键，检索用时按分钟计，试验次数按月计。缺失值不补零。',[],{files:['sample.json']})
assert.equal(run(['handoff',topic]).count,5)
const rows=JSON.parse(fs.readFileSync(path.join(cwd,'sample.json'),'utf8'))
assert.equal(new Set(rows.map(x=>x.team)).size,rows.length)
assert(rows.every(x=>Number.isFinite(x.minutes)&&x.minutes>0&&Number.isInteger(x.trials)&&x.trials>=0))
const mean=group=>group.reduce((sum,x)=>sum+x.trials,0)/group.length
const fast=mean(rows.filter(x=>x.minutes<15)),slow=mean(rows.filter(x=>x.minutes>=15))
assert.deepEqual([fast,slow],[5,2])
save('Codex','分组比较',['研究项目'],'检索用时低于 15 分钟的小组月均试验 '+fast+' 次，其余小组 '+slow+' 次。','按小组等权平均。四条教学记录只能展示差异，无法识别因果。',[idea,data],{next:'检查研发预算是否同时影响两项指标。'})
const check=run(['check'])
assert.equal(check.alerts,0)
assert.equal(run(['status']).open.length,0)
console.log(JSON.stringify({home:path.join(cwd,init.library),fast,slow,audit:run(['audit']),alerts:check.alerts},null,2))
