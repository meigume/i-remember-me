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
function counts(field){
  const result={}
  for(const area of data.areas) {
    const records=data.contracts.filter(x=>x.area===area&&x[field]===2021)
    result[area]=records.length?new Set(records.filter(r=>r.selected).map(r=>r.id)).size:null
  }
  return result
}
const panel=counts('signed')
write('contracts.json',panel)
const procurement=save('采购面板',{item:'签约年统计',summary:'统计各区 2021 年入选合同',rule:'按签约年筛选，按地区和合同号去重。有记录但未入选计零，无记录留空。',files:['teaching.json','contracts.json']},'覆盖')
assert.equal(procurement.lessons.length,1)
assert.deepEqual(panel,{'甲区':1,'乙区':0,'丙区':null})
// 两个命令行身份演示交接，不请求模型。
const original=fs.readFileSync(path.join(cwd,'contracts.json'))
const second=call(['begin','DSH','采购面板'])
const prior=second.recent[0]
assert.equal(prior.id,procurement.version)
const posted=counts('posted')
assert.deepEqual(posted,{'甲区':null,'乙区':0,'丙区':null})
write('posted.json',posted)
call(['signal','DSH','采购面板'])
const receipt=call(['finish',second.task,'DSH','-','--offline'],{
  item:'公告年统计',stage:'parallel',previous:0,summary:'按公告年另存，保留签约年统计',
  rule:prior.rule.replace('按签约年','按公告年'),files:['teaching.json','posted.json']
})
const parallel=call(['detail',receipt.version])
const signedFile=prior.files.find(file=>file==='contracts.json')
const postedFile=parallel.files.find(file=>file.path==='posted.json')?.path
assert(signedFile && postedFile)
assert.deepEqual(fs.readFileSync(path.join(cwd,'contracts.json')),original)
const verified=call(['daily'])
const status=call(['status'])
assert.equal(status.open.length,0)
assert.equal(verified.alerts,0)
assert.equal(status.github,null)
const esc=value=>String(value??'缺失').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const views=[
  ['项目进度','这次研究做到了哪里？','status · daily',
    ['检查项目','结果','核验依据'],[
      ['当前事项',status.current,'按主题和事项保留现行版本'],
      ['未结任务',status.open.length,'两次合同统计均已完成'],
      ['检查告警',verified.alerts,'来源与记录核对完成']],
    '本地记录','GitHub 未绑定。打开 .research-memory/views/README.md 查看全部事项。'],
  ['处理规则','零和缺失，为什么要分开？','detail '+prior.id,
    ['地区','签约年计数','依据'],data.areas.map((area,i)=>[area,panel[area],['同一合同重复两次，只计一次','当年有合同，未入选','名单中有该区，当年无记录'][i]]),
    prior.agent+'  ·  '+prior.item,prior.rule],
  ['助手接续','只换年份口径，原表还在。','begin · finish · detail',
    ['地区',prior.agent+' · 签约年',parallel.agent+' · 公告年'],data.areas.map(area=>[area,panel[area],posted[area]]),
    '原表逐字节核对通过','甲区合同在 2021 年签约，2022 年公告。'+signedFile+' 与 '+postedFile+' 分开保存。'],
  ['成果依赖','改了行业口径，哪张表要重算？','impact '+source.version+' · verify',
    ['修订过程','结果','依据'],[
      ['原分组',initial,'只纳入服务组'],
      ['受影响的表',affected.downstream.length,affected.downstream[0].item+' 仍引用旧分组'],
      ['复算后',revised,'把软件纳入服务组']],
    '修订时的检查记录','先查下游再重算。'+frozen.name+' 仍保留原始依据，复算后告警为 '+verified.alerts+'。']
]
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>i remember me · 教学实验记录</title>
<style>
*{box-sizing:border-box}body{background:#f6f5ee;margin:0;color:#143b39;font:18px/1.5 "Microsoft YaHei",sans-serif}
main{max-width:1120px;margin:auto;padding:4%}header,footer,nav,.line{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
header{border-bottom:1px solid #b6c9bf;padding-bottom:18px}b{font:italic bold 31px Georgia;color:#005d50}
small,code,footer{font-size:15px;color:#42665f}nav{margin:24px 0 28px}label{cursor:pointer;padding:9px 14px;border-radius:6px;font-weight:bold}
section{display:none}input{position:absolute;opacity:0}h1{font-size:clamp(24px,3vw,34px);margin:0;letter-spacing:-.6px}
table{width:100%;margin:20px 0;border-collapse:collapse;background:white;text-align:left}
td,th{padding:12px 18px;border-bottom:1px solid #dce6e2}th{background:#e1ede6;font-size:16px}
td:nth-child(2){color:#006854;font-weight:bold;font-size:21px}details{padding:14px 18px;background:#f5e9d1;border-left:4px solid #b76c30}
summary{cursor:pointer;font-weight:bold;color:#804824}p{margin:7px 0 0}footer{margin-top:22px}strong{color:#006854}
${views.map((_,i)=>`#s${i}:checked~#v${i}{display:block}#s${i}:checked~nav label[for=s${i}]{color:white;background:#006854}#s${i}:focus-visible~nav label[for=s${i}]{outline:3px solid #b76c30}`).join('')}
@media(max-width:650px){td,th,label{padding:8px;font-size:14px}nav{justify-content:start}body{font-size:16px}}
</style><main><header><b>i remember me</b><small>研究手记　/　教学数据实跑　·　离线</small></header>
${views.map((_,i)=>`<input type="radio" name="chapter" id="s${i}" ${i===0?'checked':''}>`).join('')}
<nav>${views.map(([name],i)=>`<label for="s${i}">0${i+1}　${esc(name)}</label>`).join('')}</nav>
${views.map(([,title,cmd,head,rows,caption,note],i)=>`<section id="v${i}"><div class="line"><h1>${esc(title)}</h1><code>${esc(cmd)}</code></div>
<table><thead><tr>${head.map(h=>'<th>'+esc(h)+'</th>').join('')}</tr></thead>
<tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table>
<details><summary>${esc(caption)}　·　查看依据</summary><p>${esc(note)}</p></details></section>`).join('')}
<footer><strong>●　仅本机　/　无网络请求</strong><span>Codex 与 DSH 为命令行身份标签，未调用模型</span></footer></main></html>`
fs.writeFileSync(path.join(cwd,'tour.html'),html,{flag:'wx'})
console.log(JSON.stringify({directory:cwd,report:path.join(cwd,'tour.html'),posted,classification:{initial,revised,affected:affected.downstream.length,frozen},
  judgments:{total:cases.length,same:same.length,gap},procurement:panel,lesson:procurement.lessons[0],alerts:verified.alerts},null,2))
