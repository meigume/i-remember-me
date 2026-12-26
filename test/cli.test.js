import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {plan,verifyBatch} from '../src/github.js'

const cli=fileURLToPath(new URL('../bin/research-memory.js',import.meta.url))
const work=path.resolve(process.env.RESEARCH_CHECK_DIR || '.checks')
fs.mkdirSync(work,{recursive:true})
function sandbox(initArgs=[]){
  const dir=fs.mkdtempSync(path.join(work,'run-'))
  const home=fs.mkdtempSync(path.join(work,'profile-'))
  const run=(args,input,expected=0,cwd=dir)=>{
    const x=spawnSync(process.execPath,[cli,...args.map(String)],{cwd,encoding:'utf8',input:JSON.stringify(input),env:{...process.env,HOME:home,USERPROFILE:home}})
    assert.equal(x.status,expected,[...args,x.stdout,x.stderr].join(' '))
    return expected===1?x.stderr:JSON.parse(x.stdout)
  }
  const initialized=run(['init',...initArgs])
  return {dir,run,home,initialized}
}
const record={item:'版本',previous:0,summary:'本地研究说明',rule:'只读原始数据',stage:'current'}
test('常规本地交付拒绝联网选项和未经授权的共享，支持三端接续',()=>{
  const {run}=sandbox()
  const t=run(['begin','DSH','本地交付'])
  run(['record-local',t.task,'DSH','-','--auto'],record,1)
  assert.match(run(['record-local',t.task,'DSH','-'],{...record,share:{summary:'教学汇总'}},1),/自动同步/)
  const saved=run(['record-local',t.task,'DSH','-'],record)
  assert.equal(saved.contacted,false)
  assert.equal(saved.delivery.memory,'verified')
  assert.equal(saved.delivery.remote,'not-sent')
  for(const agent of ['Codex','Antigravity']){
    const next=run(['begin',agent,'本地交付'])
    assert.equal(next.recent.length,1)
    assert.equal(run(['record-local',next.task,agent,'unchanged']).contacted,false)
  }
  assert.equal(run(['sync-due']).contacted,false)
})
// 集中安装不接受 Git 工作树。检出仓库时，将这两类测试放到专门的隔离位置。
const hubWork=fs.existsSync('.git')&&!process.env.RESEARCH_CHECK_DIR?
  fs.mkdtempSync(path.join(os.homedir(),'.research-checks-')):work
function central(){
  const home=fs.mkdtempSync(path.join(hubWork,'hub-'))
  const folder=name=>path.join(home,name)
  const mem=folder('研究记忆'),lib=folder('研究摘要')
  for(const p of ['A','B','skills'])fs.mkdirSync(folder(p))
  const call=(dir,args,input,expected=0,bin=cli)=>{
    const x=spawnSync(process.execPath,[bin,...args.map(String)],{cwd:folder(dir),encoding:'utf8',input:JSON.stringify(input),env:{...process.env,HOME:home,USERPROFILE:home}})
    assert.equal(x.status,expected,[args,x.stderr,x.stdout].join(' '))
    return expected===1?x.stderr:JSON.parse(x.stdout)
  }
  const install=['install',mem,lib]
  const init=call('A',install)
  const run=(dir,args,input,expected)=>call(dir,['hub',...args],input,expected,init.cli)
  return {home,folder,mem,lib,call,install,init,run}
}
test('项目位置清单区分数据来源、已登记成果目录和失效位置',()=>{
  const {run,folder}=central()
  assert.deepEqual(run('B',['locations']),[])
  const entry=run('A',['register','阅读研究','阅读'])
  assert.deepEqual(run('B',['locations']),[entry])
  assert.equal(run('B',['locate','阅读']).directory,fs.realpathSync(folder('A')))
  fs.renameSync(folder('A'),folder('旧成果'))
  fs.writeFileSync(folder('A'),'同名普通文件')
  assert.equal(run('B',['locations'])[0].status,'unavailable')
  assert.equal(run('B',['locate','阅读']).status,'unavailable')
})
test('隔离安装后从三种身份接续同一项目，复核追加与重写',()=>{
  const {run,folder,init}=central()
  const call=(args,data,status)=>run('A',args,data,status)
  const agents=['Codex','DSH','Antigravity']
  assert.deepEqual(call(['assistants']).map(a=>a.name),agents)
  call(['skills',folder('skills')])
  for(const name of agents)call(['assistant',name,'link',folder('skills')])
  assert(call(['assistants']).every(a=>a.skills==='matched'))
  call(['assistant','Reader','enable'])
  call(['assistant','Reader','disable'])
  call(['begin','Reader','教学'],undefined,1)
  call(['register','教学','样例'])
  const file='DECISIONS.md'
  fs.writeFileSync(folder('A/'+file),'按签约年份统计\n')
  fs.writeFileSync(folder('A/check.cjs'),'// 教学来源，仅登记指纹\n')
  assert.equal(call(['check-sources','-'],{files:[file,'check.cjs']}).checked,2)
  const draft={files:[file],localSummary:{title:'阅读',summary:'每小时3篇',rule:'总篇数除以小时数'}}
  assert.equal(call(['check-sources','-'],draft).checked,1)
  for(const key of ['share','localSummary']){
    const bad={files:[file],[key]:{...draft.localSummary,summary:'3篇/小时'}}
    assert.match(call(['check-sources','-'],bad,1),/summary.*斜线/)
  }
  assert.equal(call(['status']).current,0)
  assert.match(call(['check-sources','-'],{files:[file,'bad.exe']},1),/第 2 项/)
  const batches=[[{id:'A',year:2021,notice:2020,amount:10}],[{id:'B',year:null,notice:2022,amount:8}]]
  for(const [i,agent] of [...agents,'Codex'].entries()){
    const located=run('B',['locate','样例'])
    assert.equal(located.directory,fs.realpathSync(folder('A')))
    const t=call(['begin',agent,located.name,'教学'])
    if(i)assert.equal(t.recent[0].id,i)
    const target='batch'+i+'.json'
    call(['reserve',t.task,agent,'-'],{write:[target],read:i?['batch'+(i-1)+'.json']:[]})
    assert(call(['audit']).find(a=>a.agent===agent).unfinishedWrites.includes(t.task))
    if(!i){
      const other=call(['begin','DSH','教学'])
      call(['reserve',other.task,'DSH','-'],{write:[target]},1)
      call(['finish',other.task,'DSH','unchanged','--offline'])
      call(['assistant','Codex','disable'],undefined,1)
    }
    const previous=i?JSON.parse(fs.readFileSync(folder('A/batch'+(i-1)+'.json'))):[]
    const rows=i<2?previous.concat(batches[i]):previous
    const totals=key=>rows.filter(x=>x[key]).reduce((byYear,x)=>{
      byYear[x[key]]=(byYear[x[key]]??0)+x.amount
      return byYear
    },{})
    if(i===2)assert.deepEqual(totals('notice'),{2020:10,2022:8})
    const total=key=>Object.values(totals(key)).reduce((sum,n)=>sum+n,0)
    const value=i===3?total('notice')-total('year'):total(i===2?'notice':'year')
    assert.equal(value,[10,10,18,8][i])
    fs.writeFileSync(folder('A/'+target),JSON.stringify(rows),{flag:'wx'})
    const item=['首批','合并','公告','差异'][i]
    const entry={...record,item,summary:item+value,files:i?[target]:[target,file],depends:i?[i]:[],localSummary:{title:item,summary:item+value,rule:'教学示例'}}
    if(!i)call(['finish',t.task,agent,'-','--offline'],{...entry,files:['bad.exe']},1)
    const receipt=call(['finish',t.task,agent,'-','--offline'],entry)
    assert.equal(receipt.version,i+1)
    assert(fs.readFileSync(receipt.delivery.summary,'utf8').includes(item+value))
    assert.equal(call(['detail',i+1]).summary,item+value)
  }
  assert.deepEqual(call(['handoff','教学']).recent.map(r=>r.agent),['Codex','Antigravity','DSH','Codex'])
  const graph=call(['graph',4])
  assert.equal(graph.records,4)
  assert.match(graph.mermaid,/v3 --> v4/)
  assert.equal(call(['sync-status']).status,'unbound')
  assert.equal(call(['sync-due']).contacted,false)
  call(['schedule','sync-due','pythonw.exe','--apply'],undefined,1)
  call(['schedule','daily','pythonw.exe'],undefined,1)
  call(['scheduled','daily','wrong'],undefined,1)
  const scheduled=spawnSync(process.execPath,[init.cli,'hub','scheduled','daily',init.id],{
    cwd:folder('B'),env:{...process.env,HOME:folder('B'),USERPROFILE:folder('B')},encoding:'utf8'
  })
  assert.equal(scheduled.status,0,scheduled.stderr)
  assert.equal(JSON.parse(scheduled.stdout).alerts,0)
  assert(!call(['audit']).some(a=>a.unfinishedWrites.length))
  fs.appendFileSync(folder('A/'+file),'另按公告年汇总\n')
  const issue=call(['check'],undefined,2).risks[1][0]
  assert.equal(issue.appendOnly,true)
  const note={id:1,file,sha:issue.sha,appendOnly:true,outcome:'unchanged',reason:'核对旧规则，新增独立口径'}
  assert(call(['review-source','Antigravity','-'],note).added)
  assert.equal(call(['check']).alerts,0)
  fs.writeFileSync(folder('A/'+file),'修正旧规则\n')
  const changed=call(['check'],undefined,2).risks
  assert(!changed[1][0].appendOnly&&changed[4])
  call(['review-source','DSH','-'],{...note,sha:changed[1][0].sha},1)
})
test('方向精确筛选公共记录和上游，旧记录未分类且同名事项不跨方向覆盖',()=>{
  const {dir,run}=sandbox()
  fs.writeFileSync(path.join(dir,'public.json'),'教学公共依据\n')
  const publicTask=run(['begin','Codex','方向教学'])
  const publicRecord=run(['finish',publicTask.task,'Codex','-'],{...record,item:'公共依据',direction:'公共',files:['public.json']})
  const a=run(['begin','DSH','方向教学','direction=甲方向'])
  assert.equal(a.direction,'甲方向')
  assert.deepEqual(a.recent.map(r=>r.direction),['公共'])
  const aTask=a.task
  const aRecord=run(['finish',aTask,'DSH','-'],{...record,item:'甲方向成果',direction:'甲方向',depends:[publicRecord.version]})
  const b=run(['begin','Antigravity','方向教学','direction=乙方向'])
  assert.equal(b.direction,'乙方向')
  assert.deepEqual(b.recent.map(r=>r.direction),['公共'])
  run(['finish',b.task,'Antigravity','-'],{...record,item:'乙方向成果',direction:'乙方向',depends:[publicRecord.version]})
  const duplicate=run(['begin','Codex','方向教学','direction=乙方向'])
  run(['finish',duplicate.task,'Codex','-'],{...record,item:'甲方向成果',direction:'乙方向'},1)
  run(['finish',duplicate.task,'Codex','unchanged'])
  fs.appendFileSync(path.join(dir,'public.json'),'新增教学内容\n')
  const refreshed=run(['handoff','方向教学','direction=甲方向'])
  assert(refreshed.recent.every(r=>r.direction==='公共'||r.direction==='甲方向'))
  assert(refreshed.affected.some(r=>r.id===aRecord.version&&r.review.some(x=>x.issue==='review'&&x.upstream===publicRecord.version)))
  assert(!refreshed.affected.some(r=>r.item==='乙方向成果'))
  const legacy=run(['begin','Reader','旧主题'])
  const old=run(['finish',legacy.task,'Reader','-'],record)
  assert.equal(run(['handoff','旧主题','direction=甲方向']).recent.length,0)
  assert.equal(run(['detail',old.version]).direction,undefined)
})
test('共用两处存储，隔离同名来源，跨助手接续及冲突保护',()=>{
  const {folder,mem,lib,run}=central()
  for(const name of ['A','B'])fs.writeFileSync(folder(name+'/sample.json'),JSON.stringify({name}))
  const a=run('A',['begin','Codex','教学研究'])
  run('B',['finish',a.task,'Codex','unchanged','--offline'],undefined,1)
  const first=run('A',['finish',a.task,'Codex','-','--offline'],{...record,files:['sample.json'],tags:['研究想法']})
  const id=run('A',['register','教学研究','教学']).id
  assert.equal(run('B',['locate','教学']).id,id)
  run('B',['begin','DSH','教学研究'],undefined,1)
  const b=run('B',['begin','DSH','其他主题'])
  const second=run('B',['finish',b.task,'DSH','-','--offline'],{...record,files:['sample.json'],depends:[first.version],localSummary:{title:'复核',summary:'描述性比较',rule:'等权'}})
  assert(fs.existsSync(second.delivery.summary)&&second.delivery.summary.startsWith(lib))
  assert.equal(run('A',['check']).alerts,0)
  assert.equal(run('B',['status']).projects,2)
  for(const n of ['A','B'])assert(!fs.existsSync(folder(n+'/.research-memory')))
  assert(fs.existsSync(path.join(mem,'views/library/ideas/README.md')))
  assert.equal(run('B',['impact',1]).shared.length,0)
  fs.appendFileSync(folder('A/sample.json'),' ')
  const report=run('B',['check'],undefined,2)
  assert.equal(report.risks[1][0].issue,'changed')
  assert.equal(report.risks[2][0].upstream,1)
  fs.renameSync(lib,lib+'-moved')
  run('A',['status'],undefined,1)
  assert(!fs.existsSync(lib))
})
test('按版本和文件复核，重复读取不报警，后续变化再次传递至下游',()=>{
  const {folder,run}=central()
  const file='measure.csv', source=folder('A/'+file)
  fs.writeFileSync(source,'count\n3\n')
  for(const [where,agent,item,refs] of [['A','Codex','样本',[]],['B','DSH','统计',[1]]]){
    const t=run(where,['begin',agent,'教学'+where])
    run(where,['finish',t.task,agent,'-','--offline'],{...record,item,depends:refs,files:refs.length?[]:[file]})
  }
  fs.appendFileSync(source,'\n')
  const sha=run('B',['check'],undefined,2).risks[1][0].sha
  const note={id:1,file,sha,outcome:'limited',reason:'空行不影响计数，复算需跳过空行'}
  run('B',['review-source','DSH','-'],{...note,outcome:'unknown'},1)
  assert(run('B',['review-source','DSH','-'],note).added)
  assert(!run('A',['review-source','Codex','-'],note).added)
  assert.equal(run('B',['source-reviews']).length,1)
  assert.equal(run('A',['check']).reviewed[0].outcome,'limited')
  assert.equal(run('B',['check']).alerts,0)
  fs.appendFileSync(source,'4\n')
  run('B',['review-source','DSH','-'],note,1)
  assert.equal(run('B',['check'],undefined,2).risks[2][0].upstream,1)
  fs.renameSync(source,source+'.saved')
  assert.equal(run('A',['check'],undefined,2).risks[1][0].issue,'missing')
})
test('全局技能不覆盖定制，隐私拒绝，集中备份恢复至全新用户并断开远端',()=>{
  const {folder,init,run,mem,install,call}=central()
  const installed=run('A',['skills',folder('skills')])
  assert.equal(installed.skills.length,2)
  fs.appendFileSync(installed.skills[0],'个人定制')
  run('A',['skills',folder('skills')],undefined,1)
  call('A',install,undefined,1)
  const cfg=JSON.parse(fs.readFileSync(init.settings))
  run('A',['register','受限主题','内部别名'])
  cfg.privateTopics.push('内部别名')
  fs.writeFileSync(init.settings,JSON.stringify(cfg))
  const prefs=path.join(mem,'preferences.md')
  fs.appendFileSync(prefs,'个人研究规范条目')
  const start=run('A',['begin','Codex','受限主题'])
  const share={title:'教学',summary:'描述性比较',rule:'等权'}
  run('A',['finish',start.task,'Codex','-'],{...record,share},1)
  run('A',['finish',start.task,'Codex','-','--offline'],{...record,localOnly:true})
  const snapshot=run('A',['upgrade']).snapshot
  assert.deepEqual(JSON.parse(fs.readFileSync(init.settings)),cfg)
  assert(fs.readFileSync(installed.skills[0],'utf8').endsWith('个人定制'))
  const fresh=fs.mkdtempSync(path.join(hubWork,'restore-hub-'))
  const command=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:fresh,encoding:'utf8',env:{...process.env,HOME:fresh,USERPROFILE:fresh}})
  const restored=command('recover',path.join(mem,'backups',snapshot.backup),path.join(fresh,'memory'),path.join(fresh,'library'))
  assert.equal(restored.status,0,restored.stderr)
  assert.deepEqual(JSON.parse(restored.stdout).privateTopics,cfg.privateTopics)
  assert.deepEqual(fs.readFileSync(path.join(fresh,'memory/preferences.md')),fs.readFileSync(prefs))
  const status=JSON.parse(command('hub','status').stdout)
  assert.equal(status.current,1)
  assert.equal(status.github,null)
  assert.equal(JSON.parse(command('hub','check').stdout).alerts,0)
})
test('两个技能与受管目录只输出审核字段，修订后不残留旧页面',()=>{
  const {dir,run}=sandbox(['--library','--assistants'])
  for(const name of ['project-memory','research-memory']){
    assert(fs.existsSync(path.join(dir,'.research-memory/tool/skills',name,'SKILL.md')))
    assert(fs.readFileSync(path.join(dir,'AGENTS.md'),'utf8').includes(name+'/SKILL.md'))
  }
  const root=path.join(dir,'library')
  const save=data=>run(['finish',run(['begin','Codex','未公开主题']).task,'Codex','-'],data)
  const share={title:'分组练习',summary:'核对已完成',rule:'按小组汇总'}
  save({...record,item:'仅本地',localOnly:true})
  save({...record,share,depends:[1],tags:['研究想法','数据资源','隐藏标签']})
  const docs=run(['preview']).docs
  for(const [file,body] of Object.entries(docs)){
    assert.equal(fs.readFileSync(path.join(root,file),'utf8'),body)
    assert.doesNotMatch(body,/隐藏标签|未公开主题|仅本地|本地研究说明|只读原始数据/)
  }
  assert.match(docs['sections/ideas/README.md'],/分组练习/)
  assert.match(docs['sections/data/README.md'],/分组练习/)
  fs.writeFileSync(path.join(root,'extra.csv'),'未授权资料')
  save({...record,previous:2,depends:[1],share:null})
  assert(!fs.existsSync(path.join(root,'items/v2.md')))
  assert.equal(fs.readFileSync(path.join(root,'extra.csv'),'utf8'),'未授权资料')
  assert.doesNotMatch(JSON.stringify(run(['preview'])),/分组练习|extra.csv/)
  assert.equal(run(['history',3]).length,2)
})
test('本地独立编辑阻止更新和同步，保持手工内容',()=>{
  const {dir,run}=sandbox(['--library'])
  const target=path.join(dir,'library/README.md')
  fs.appendFileSync(target,'手工保留')
  assert(run(['check'],undefined,2).mirrorConflict)
  assert.match(run(['build'],undefined,1),/手工编辑/)
  assert(fs.readFileSync(target,'utf8').endsWith('手工保留'))
  assert.match(run(['pull'],undefined,1),/绑定/)
})
test('旧项目显式启用，独立目录不被覆盖',()=>{
  const {dir,run}=sandbox()
  const occupied=fs.mkdtempSync(path.join(work,'occupied-'))
  fs.mkdirSync(path.join(occupied,'library'))
  assert.match(run(['init','--library'],undefined,1,occupied),/已有 library/)
  assert(!fs.existsSync(path.join(occupied,'.research-memory')))
  const task=run(['begin','Codex','升级']).task
  run(['finish',task,'Codex','-'],record)
  run(['build','--library'])
  assert(fs.existsSync(path.join(dir,run(['status']).mirror)))
  assert.equal(run(['detail',1]).summary,record.summary)
  assert.match(run(['build','--library'],undefined,1),/已启用/)
})
test('响应中断后区分完整回读、旧版和独立变动，缺页不能视作删除完成',()=>{
  const p='sections/ideas/README.md',q='sections/projects/README.md'
  const old=plan({[p]:'阅读时长',[q]:'阅读进度'},{[p]:null,[q]:null},{},null).files
  const update=plan({[p]:'阅读时长与篇数'},old,old,null).files
  const keys=Object.keys(old)
  verifyBatch(keys,old,update,{...update,[q]:null},true)
  assert.throws(()=>verifyBatch(keys,old,update,old,true),/原版/)
  assert.throws(()=>verifyBatch(keys,old,update,{...old,...update},true),/独立修改/)
  assert.throws(()=>verifyBatch(keys,old,update,update,true),/回读不一致/)
})
test('六栏目限定路径，远端冲突不能静默覆盖',()=>{
  const p='sections/ideas/README.md'
  const docs={[p]:'已审核'}
  const batch=plan(docs,{[p]:null},{},null)
  assert.equal(batch.additions[0].path,'research-memory/'+p)
  assert.throws(()=>plan(docs,{[p]:'不同'},batch.files,null),/远端独立/)
  assert.throws(()=>plan({},{'sections/other/README.md':null},{},null))
})
test('知识库按已核关系连线，修订后撤下旧关系并提示下游复核',()=>{
  const {dir,run}=sandbox(['--library','--assistants'])
  const read=file=>fs.readFileSync(path.join(dir,'.research-memory/views/library',file,'README.md'),'utf8')
  const save=(item,tags,depends=[],extra={})=>{
    const {task}=run(['begin','Codex','研究'])
    return run(['finish',task,'Codex','-','--offline'],{...record,item,tags,depends,...extra})
  }
  const paper=['论文精读']
  save('甲文',paper,[],{localOnly:true})
  save('乙文',paper)
  save('关系',['文献脉络'],[1,2])
  assert(!read('graph').includes('---|'))
  const tags=['文献脉络','已核关系']
  save('关系',tags,[1,2],{previous:3})
  assert(read('graph').includes('p1 ---|"关系"| p2'))
  save('猜想',['研究想法'],[4])
  save('数据',['数据资源'])
  save('验证',['研究项目'],[5,6])
  assert.equal(save('验证',['研究项目'],[5,6],{previous:7}).result,'duplicate')
  const before=read('data')
  save('甲文',undefined,[],{previous:1,summary:'更新来源'})
  assert(read('reading').includes('更新来源'))
  assert(!read('graph').includes('---|'))
  for(const section of ['projects','literature','ideas'])assert(read(section).includes('待复核'))
  assert.equal(read('data'),before)
  assert.equal(run(['detail',8]).localOnly,true)
  assert(!JSON.stringify(run(['preview'])).includes('更新来源'))
  assert.equal(run(['status']).current,6)
  const file=path.join(dir,run(['status']).library)
  fs.appendFileSync(file,'手工记录')
  run(['build'],undefined,1)
  assert(fs.readFileSync(file,'utf8').endsWith('手工记录'))
})
test('默认项目不建立知识库，拒绝重复选项',()=>{
  const {dir,run}=sandbox()
  run(['build'])
  assert(!fs.existsSync(path.join(dir,'.research-memory/views/library')))
  assert.match(run(['init','--library','--library'],undefined,1),/用法/)
})
test('离线安全检查区分已跟踪、未忽略和已忽略来源，不披露文件名或修改索引',()=>{
  const {dir,run}=sandbox()
  const git=(...args)=>{
    const p=spawnSync('git',args,{cwd:dir,encoding:'utf8'})
    assert.equal(p.status,0,p.stderr)
    return p.stdout
  }
  git('init','-q')
  const source=new URL('../examples/teaching.json',import.meta.url)
  for(const name of ['original.json','ignored.json','new.json'])fs.copyFileSync(source,path.join(dir,name))
  git('add','-f','original.json')
  fs.writeFileSync(path.join(dir,'.gitignore'),'original.json\nignored.json\n!new.json\n.research-memory/\n')
  git('remote','add','origin','https://github.com/volcengine/OpenViking.git')
  const {task}=run(['begin','Codex','教学'])
  run(['finish',task,'Codex','-'],{...record,files:['original.json'],localOnly:true})
  const before=git('ls-files','--stage')
  const info=run(['safety'])
  assert.equal(info.tracked,1)
  assert.equal(info.unignored,1)
  assert.equal(info.localOnly,1)
  assert.equal(info.network,false)
  assert.equal(info.bound,false)
  assert.deepEqual(info.remotes,['unchecked'])
  assert.doesNotMatch(JSON.stringify(info),/original|ignored\.json|new\.json|OpenViking/)
  assert.equal(before,git('ls-files','--stage'))
  run(['safety','--other'],undefined,1)
})
test('两端接续保留本地限制，单独的脱敏汇总可以预览',()=>{
  const {run}=sandbox()
  const share={title:'教学核查',summary:'分组检查完成',rule:'按年份分组'}
  const a=run(['begin','Codex','教学']).task
  const save=['finish',a,'Codex','-']
  run(save,{...record,localOnly:true,share},1)
  const first=run(save,{...record,localOnly:true})
  const b=run(['begin','DSH','教学']).task
  const revise=['finish',b,'DSH','-']
  const data={...record,summary:'更新本地说明',previous:first.version}
  run(revise,{...data,share},1)
  run(revise,{...data,localOnly:false},1)
  run(revise,data)
  const next=['finish',run(['begin','Codex','教学']).task,'Codex','-']
  const aggregate={...record,item:'统计',share}
  for(const summary of ['姓名：教学示例','附件.zip','%2Ffolder'])run(next,{...aggregate,share:{...share,summary}},1)
  run(next,aggregate)
  const docs=JSON.stringify(run(['preview']).docs)
  assert.match(docs,/教学核查/)
  assert.doesNotMatch(docs,/更新本地说明/)
})
test('未绑定项目执行到期检查保持本地状态',()=>{
  const {run}=sandbox()
  const before=run(['preview'])
  assert.deepEqual(run(['sync-due']),{queued:false,contacted:false})
  assert.deepEqual(run(['preview']),before)
  run(['sync-due','--auto'],undefined,1)
})
test('本地合并登记保留交接，冲突回滚，成果信号与修订一起提交',()=>{
  const {dir,run}=sandbox(['--assistants'])
  const raw=fs.readFileSync(new URL('../examples/teaching.json',import.meta.url))
  fs.writeFileSync(path.join(dir,'教学.json'),raw,{flag:'wx'})
  const first=run(['begin','Codex','合同']).task
  const old=run(['finish',first,'Codex','-','--offline'],{...record,files:['教学.json']})
  const plan={read:['教学.json'],write:['地区.json']}
  const start=run(['start-local','DSH','合同','-'],plan)
  assert.equal(start.recent[0].id,old.version)
  assert.equal(start.reservation.checked,2)
  assert.match(run(['start-local','Codex','合同','-'],plan,1),/冲突/)
  assert.equal(run(['status']).open.length,1)
  const save=['finish-local',start.task,'DSH','-']
  const entry={...record,previous:old.version,summary:'提取教学地区名单',files:['教学.json','地区.json']}
  run(save,entry,1)
  assert.equal(run(['audit']).find(a=>a.agent==='DSH').signals,0)
  fs.writeFileSync(path.join(dir,'地区.json'),JSON.stringify(JSON.parse(raw).areas),{flag:'wx'})
  run(save,{...entry,previous:0},1)
  run(save,{...entry,share:{title:'禁止'}},1)
  run(save,{...entry,files:['地区.json','另表.csv']},1)
  run(['finish',start.task,'DSH','-'],entry,1)
  run([...save,'--defer-sync'],entry,1)
  run(['finish-local',start.task,'Codex','-'],entry,1)
  assert.equal(run(['audit']).find(a=>a.agent==='DSH').signals,0)
  const ok=run(save,entry)
  assert.equal(ok.diff.before.id,old.version)
  assert.equal(ok.signal,start.task)
  assert.equal(ok.offline,true)
  assert.equal(ok.github,undefined)
  run(save,entry,1)
  assert.equal(run(['audit']).find(a=>a.agent==='DSH').signals,1)
  assert.equal(run(['status']).open.length,0)
  assert.equal(run(['check']).alerts,0)
  const next=run(['start-local','Codex','合同','-'],{read:['地区.json'],write:['结果.csv']})
  run(['finish',next.task,'Codex','unchanged','--offline'])
  const db=new DatabaseSync(path.join(dir,'.research-memory/records.sqlite'),{readOnly:true})
  try {
    assert.equal(db.prepare('SELECT count(*) n FROM reservation').get().n,0)
    assert.equal(db.prepare("SELECT count(*) n FROM state WHERE name LIKE 'local-plan:%'").get().n,0)
  } finally {db.close()}
})
test('本地新建拒绝已有文件、越界、隐藏路径、程序及凭据名称',()=>{
  const {dir,run}=sandbox()
  const raw=fs.readFileSync(new URL('../examples/teaching.json',import.meta.url))
  fs.writeFileSync(path.join(dir,'教学.json'),raw,{flag:'wx'})
  for(const file of ['教学.json','../外部.csv','.research-memory/a.csv','sub/.env/a.csv','工具.ps1','credentials.json','C:/外部.csv','同名.csv','package.json','db-token.json','qq-credentials/a.json']){
    const write=file==='同名.csv'?[file,'同名.CSV']:[file]
    run(['start-local','DSH','合同','-'],{read:[],write},1)
  }
  assert.deepEqual(fs.readFileSync(path.join(dir,'教学.json')),raw)
  const start=run(['start-local','DSH','合同','-'],{read:['教学.json'],write:['另存.json']})
  fs.linkSync(path.join(dir,'教学.json'),path.join(dir,'另存.json'))
  assert.match(run(['finish-local',start.task,'DSH','-'],{...record,files:['另存.json']},1),/独立普通文件/)
  run(['finish',start.task,'DSH','unchanged','--offline'])
  assert.deepEqual(run(['status']).open,[])
})
test('接续与差异核对只使用已登记的证据，追踪被替代的中间表',()=>{
  const {dir,run}=sandbox()
  const data=fs.readFileSync(new URL('../examples/teaching.json',import.meta.url))
  fs.writeFileSync(path.join(dir,'教学.json'),data)
  const {firms}=JSON.parse(data)
  const save=(agent,entry)=>run(['finish',run(['begin',agent,'教学']).task,agent,'-'],entry)
  const first={...record,files:['教学.json'],next:'核对表一',rule:'只计服务',
    sample:{unit:'企业',scope:'教学全样本',count:firms.filter(f=>f.sector==='服务').length}}
  const initial=save('Codex',first)
  const table=save('DSH',{...record,item:'表一',depends:[initial.version]})
  save('Codex',{...record,item:'复查表',depends:[table.version]})
  const updated={...first,previous:initial.version,rule:'计入服务和软件',
    sample:{...first.sample,count:firms.filter(f=>['服务','软件'].includes(f.sector)).length}}
  const receipt=save('DSH',updated)
  assert.equal(receipt.diff.sample.delta,1)
  assert.equal(receipt.diff.changes.rule.before,first.rule)
  assert.deepEqual(receipt.diff.downstream.map(r=>r.item),['表一','复查表'])
  assert.deepEqual(run(['diff',receipt.version]),receipt.diff)
  assert.deepEqual(run(['diff','v1',receipt.version]),receipt.diff)
  run(['diff',table.version,receipt.version],undefined,1)
  const brief=run(['handoff','教学','表一'])
  assert(brief.recent.find(r=>r.item==='表一').review.length)
  assert.equal(run(['status']).open.length,0)
  save('Codex',{...record,item:'表一',previous:table.version,depends:[receipt.version]})
  assert.deepEqual(run(['diff',receipt.version]).downstream.map(r=>r.item),['复查表'])
  const subset=firms.filter(f=>f.sector==='软件')
  const changed=save('DSH',{...updated,rule:'只计软件',previous:receipt.version,
    sample:{...first.sample,count:subset.length,scope:'软件样本'}})
  assert.equal(changed.diff.sample.delta,null)
  assert(!JSON.stringify(run(['preview'])).includes('软件样本'))
})
test('同库跨主题文件登记原子生效，读读共存，读写和写写冲突暂停',()=>{
  const {dir,run}=sandbox()
  fs.copyFileSync(new URL('../examples/teaching.json',import.meta.url),path.join(dir,'教学.json'))
  const a=run(['begin','Codex','分析']).task
  const b=run(['begin','DSH','核查']).task
  const left=['reserve',a,'Codex','-'],right=['reserve',b,'DSH','-']
  run(left,{read:['教学.json'],write:['统计表.json']})
  run(right,{read:['教学.json']})
  run(right,{write:['教学.json']},1)
  run(right,{write:['../越界.json']},1)
  run(right,{read:['不存在.csv']},1)
  assert.match(run(right,{write:['别表.json','统计表.JSON']},1),/文件冲突/)
  run(left,{write:['别表.json']})
  run(['release',a,'DSH'],undefined,1)
  fs.copyFileSync(path.join(dir,'教学.json'),path.join(dir,'统计表.json'))
  run(right,{read:['统计表.json']},1)
  run(['finish',a,'Codex','unchanged'])
  run(right,{read:['统计表.json']})
  run(['release',b,'DSH'])
  run(['finish',b,'DSH','unchanged'])
  run(right,{read:['统计表.json']},1)
})
test('离线摘要必须交付，原文及本机摘要不进入远端清单，删除或修改会告警',()=>{
  const {dir,run}=sandbox(['--library','--assistants'])
  const prior=run(['preview'])
  const plan={read:[],write:['分组.json'],summary:'local'}
  const start=run(['start-local','DSH','资料检索','-','--root',dir],plan)
  const save=['finish-local',start.task,'DSH','-']
  const entry={...record,files:plan.write,localOnly:true}
  fs.copyFileSync(new URL('../examples/teaching.json',import.meta.url),path.join(dir,plan.write[0]))
  const localSummary={title:'分组比较',summary:'仅为描述性关联',rule:'按小组等权'}
  assert.match(run(save,entry,1),/缺少已登记/)
  run(save,{...entry,localSummary:{...localSummary,summary:'包含 raw.csv'}},1)
  run(save,{...entry,localSummary,share:localSummary},1)
  assert.equal(run(['status']).open.length,1)
  const {delivery}=run(save,{...entry,localSummary})
  assert.deepEqual(delivery,{memory:'verified',summary:'library/local/v1.md',remote:'not-sent'})
  const target=path.join(dir,delivery.summary)
  const page=path.join(dir,'.research-memory/views/items/v1.md')
  fs.renameSync(page,page+'.saved')
  assert(run(['check'],undefined,2).memoryConflict)
  run(['build'])
  assert.match(fs.readFileSync(target,'utf8'),/按小组等权/)
  assert.doesNotMatch(fs.readFileSync(target,'utf8'),/本地研究说明|分组.json/)
  assert.deepEqual(run(['preview']),prior)
  assert.equal(run(['check']).alerts,0)
  fs.renameSync(target,target+'.saved')
  assert(run(['check'],undefined,2).mirrorConflict)
  run(['build'])
  assert.deepEqual(fs.readFileSync(target),fs.readFileSync(target+'.saved'))
  fs.appendFileSync(target,'手工修改')
  assert(run(['check'],undefined,2).mirrorConflict)
  assert.match(run(['build'],undefined,1),/独立修改/)
  assert.match(fs.readFileSync(target,'utf8'),/手工修改/)
})
test('标准离线结清兼容本机摘要，无授权时只写记忆',()=>{
  const {run}=sandbox(['--library'])
  const save=entry=>run(['finish',run(['begin','Codex','研究']).task,'Codex','-','--offline'],entry)
  assert.equal(save(record).delivery.summary,'not-requested')
  const localSummary={title:'离线比较',summary:'只描述差异',rule:'组内等权'}
  assert.equal(save({...record,item:'新事项',localSummary}).delivery.summary,'library/local/v2.md')
  assert.doesNotMatch(JSON.stringify(run(['preview'])),/离线比较/)
})
test('从外部目录按研究名称接续，预检两处写入，保留直接依据',()=>{
  const {dir,run,home,initialized}=sandbox(['--library','--assistants','--name','资料检索'])
  const prior=run(['finish',run(['begin','Codex','资料检索']).task,'Codex','-'],{...record,localOnly:true})
  const lookup=spawnSync(process.execPath,[initialized.index.locator,'locate','资料检索'],{cwd:work,encoding:'utf8',env:{...process.env,HOME:home,USERPROFILE:home}})
  assert.equal(lookup.status,0,lookup.stderr)
  const {status,matches}=JSON.parse(lookup.stdout)
  assert.equal(status,'found')
  const root=matches[0].root
  assert.equal(root,fs.realpathSync(dir))
  const args=['begin','DSH','资料检索','--root',root]
  assert.match(run(args,undefined,1,work),/工作目录/)
  const section=path.join(dir,'library','sections','ideas')
  fs.renameSync(section,section+'-saved')
  assert.match(run(args,undefined,1),/ideas/)
  assert.deepEqual(run(['status']).open,[])
  fs.renameSync(section+'-saved',section)
  const next=run(['finish',run(args).task,'DSH','-'],{...record,item:'比较',depends:[prior.version],share:{title:'比较',summary:'组间差异',rule:'沿用分组'}})
  assert(fs.existsSync(path.join(dir,'library','items','v'+next.version+'.md')))
  assert.deepEqual(run(['detail',next.version]).depends,[prior.version])
  const other=sandbox(['--assistants','--no-index'])
  assert(!fs.existsSync(path.join(other.home,'.research-memory-index')))
  assert.equal(run(['register','资料检索'],undefined,0,other.dir).status,'ambiguous')
})
test('跨目录定位，重名、缺失和迁移不自动选择',()=>{
  const home=fs.mkdtempSync(path.join(work,'home-'))
  const {dir}=sandbox(['--assistants'])
  const other=sandbox().dir
  const locator=path.join(dir,'.research-memory/tool/src/projects.mjs')
  function call(cwd,...args) {
    const p=spawnSync(process.execPath,[locator,...args],{cwd,encoding:'utf8',env:{...process.env,HOME:home,USERPROFILE:home}})
    assert.equal(p.status,0,p.stderr)
    return JSON.parse(p.stdout)
  }
  const locate=name=>call(home,'locate',name)
  assert.equal(locate('Demo').status,'missing')
  assert.equal(fs.readdirSync(home).length,0)
  const first=call(dir,'register','Demo','年度统计')
  assert.equal(path.dirname(first.file),path.join(home,'.research-memory-index'))
  assert.equal(locate('demo').matches[0].root,fs.realpathSync(dir))
  assert.equal(locate('年度统计').status,'found')
  call(other,'register','其他项目','年度统计')
  assert.equal(locate('年度统计').status,'ambiguous')
  fs.renameSync(other,other+'-moved')
  assert.equal(locate('其他项目').status,'unavailable')
})
test('预检拦截错误位置、只读进程和数据库占用，不新增记录或遗留探针',()=>{
  const {dir,run}=sandbox()
  const dbfile=path.join(dir,'.research-memory','records.sqlite')
  const old=fs.readFileSync(dbfile)
  assert.equal(run(['preflight',dir],undefined,2,work).step,'工作目录')
  assert.equal(run(['preflight',dir]).ready,true)
  for(const action of [['preflight'],['begin','Researcher','研究']]) {
    const p=spawnSync(process.execPath,['--permission','--allow-fs-read=*',cli,...action],{cwd:dir,encoding:'utf8'})
    assert.equal(p.status,action[0]==='begin'?1:2,p.stderr)
    assert.match(p.stdout+p.stderr,/项目根目录/)
  }
  const db=new DatabaseSync(dbfile)
  try {
    db.exec('BEGIN IMMEDIATE')
    assert.equal(run(['preflight'],undefined,2).step,'SQLite 写入事务')
    db.exec('ROLLBACK')
  } finally {db.close()}
  assert.deepEqual(fs.readFileSync(dbfile),old)
  assert.deepEqual(run(['status']).open,[])
  assert(!fs.readdirSync(dir,{recursive:true}).some(f=>f.includes('.write-check-')))
})
test('新项目自带可执行工具和 MIT，重复接入不改变研究记录',()=>{
  const {dir,run}=sandbox(['--assistants'])
  const tool=path.join(dir,'.research-memory/tool')
  assert.deepEqual(fs.readFileSync(path.join(dir,'AGENTS.md')),fs.readFileSync(path.join(tool,'adapters/project.md')))
  const instructions=fs.readFileSync(path.join(dir,'AGENTS.md'),'utf8')
  assert.match(instructions,/普通故障/)
  assert.match(instructions,/研究接续/)
  assert.match(instructions,/DSH Less Thinking/)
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
test('同名跨主题、平行事项与修订各自计版，旧引用始终指向原文',()=>{
  const {dir,run}=sandbox()
  const share={title:'教学规则',summary:'按年份核查',rule:'只统计有日期的行',method:'逐行检查',change:'登记口径'}
  function save(topic,data){
    const {task}=run(['begin','Codex',topic])
    return run(['finish',task,'Codex','-'],data).record
  }
  const first=save('年份',{...record,share})
  const other=save('地区',record)
  const table=save('年份',{...record,item:'本地表名',depends:[first.id,other.id],share:{...share,title:'教学表格'}})
  assert.deepEqual([first.edition,other.edition,table.edition],[1,1,1])
  const docs=run(['preview']).docs
  assert(docs['items/v3.md'].includes('[教学规则 · 第1版 · 现行](v1.md)'))
  assert(docs['items/v3.md'].includes(share.method))
  assert(docs['README.md'].includes('已共享 2 项，来源或上游待复核 0 项'))
  const localIndex=()=>fs.readFileSync(path.join(dir,'.research-memory/views/README.md'),'utf8')
  assert(localIndex().includes('研究项目健康总览'))
  const catalog=()=>fs.readFileSync(path.join(dir,'.research-memory/views/rules.md'),'utf8')
  assert(localIndex().includes('[数据资源与处理规则总目录](rules.md)'))
  assert(catalog().includes('items/v1.md)|未标注|0|只读原始数据|1|未标记异常|'))
  assert(catalog().includes('items/v1.md)、[年份 · 本地表名'))
  assert(!JSON.stringify(docs).includes('按主题查找相同规则'))
  assert(localIndex().includes('|地区|1|'))
  assert(!/本地表名|地区|本地研究说明/.test(JSON.stringify(docs)))
  const second=save('年份',{...record,previous:first.id,summary:'补充处理依据',share})
  assert.equal(second.edition,2)
  assert.equal(run(['edition','年份',record.item,1]).summary,record.summary)
  assert.equal(run(['edition','年份',record.item,2]).id,second.id)
  run(['edition','地区',record.item,2],undefined,1)
  run(['edition','年份',record.item,0],undefined,1)
  assert.deepEqual(run(['history',first.id]).map(r=>[r.edition,r.id]),[[2,4],[1,1]])
  assert.deepEqual(run(['impact',table.id]).upstream.map(r=>r.id),[1,2])
  assert.equal(run(['impact',first.id]).downstream[0].id,table.id)
  const revised=run(['preview']).docs
  assert(revised['README.md'].includes('教学规则 · 第2版'))
  assert(revised['README.md'].includes('已共享 2 项，来源或上游待复核 1 项'))
  assert.match(localIndex(),/\|年份\|2\|\d+\|1\|/)
  assert(catalog().includes('items/v3.md)|未标注|0|只读原始数据|0|待复核|'))
  assert(!catalog().includes('items/v1.md'))
  assert(revised['items/v3.md'].includes('待复核'))
  assert(!revised['items/v3.md'].includes('教学规则'))
  assert(fs.readFileSync(path.join(dir,'.research-memory/views/items/v4.md'),'utf8').includes('替代同一事项第1版'))
})
test('旧笔记中的记录编号只用于查询，不能作为任务号、写入编号或版次',()=>{
  const {dir,run}=sandbox()
  const id=run(['begin','Codex','教学']).task
  run(['finish','v'+id,'Codex','-'],record,1)
  run(['finish',id,'Codex','-'],record)
  const file=path.join(dir,'.research-memory','records.sqlite')
  const before=fs.readFileSync(file)
  for(const cmd of ['detail','history','impact']){
    const expected=run([cmd,1])
    for(const alias of ['v1','ID-000001'])assert.deepEqual(run([cmd,alias]),expected)
  }
  for(const bad of ['v0','ID-000000','v1.0','ID-v1','v9007199254740992'])run(['detail',bad],undefined,1)
  run(['tag','教学版','v1'],undefined,1)
  run(['edition','教学',record.item,'ID-000001'],undefined,1)
  assert.deepEqual(fs.readFileSync(file),before)
})
test('仅冻结指定主成果，试算上游保留原用途',()=>{
  const {dir,run}=sandbox()
  fs.copyFileSync(new URL('../examples/teaching.json',import.meta.url),path.join(dir,'教学.json'))
  const save=data=>run(['finish',run(['begin','DSH','教学']).task,'DSH','-'],data)
  const src=save({...record,stage:'trial',files:['教学.json']})
  const table=save({...record,item:'汇总表',stage:'delivery',depends:[src.version]})
  run(['freeze','主成果',src.version],undefined,1)
  const saved=run(['freeze','主成果',table.version])
  assert.deepEqual(saved.sources.map(r=>r.stage),['trial','delivery'])
  assert.equal(run(['verify','主成果']).files,1)
  assert.equal(run(['check']).alerts,0)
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
  run([...args,'--defer-sync'],{...record,share},1)
  run([...args,'--defer-sync'],record,1)
  run(args,{...record,share:{...share,method:'notes/data.csv'}},1)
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
test('共享口径修订、写入后中断和独立编辑',()=>{
  const {run}=sandbox()
  const share={title:'教学分类',summary:'初始范围',rule:'仅纳入服务组'}
  const publish=(previous,rule)=>{
    const task=run(['begin','Researcher','教学分类'])
    run(['finish',task.task,'Researcher','-'],{...record,previous,rule,share:{...share,rule}})
    return run(['preview']).docs
  }
  const first=publish(0,share.rule)
  const revised=publish(1,'服务和软件均纳入')
  const none=Object.fromEntries(Object.keys(first).map(p=>[p,null]))
  const before=plan(first,none,{},null).files
  const prior={...before,'items/v2.md':null}
  const update=plan(revised,prior,before,null)
  const scoped=plan(revised,prior,before,null,'demo')
  assert.equal(scoped.additions.length,3)
  assert([...scoped.additions,...scoped.deletions].every(x=>x.path.startsWith('research-memory/demo/')))
  for(const name of ['../demo','items','a/b',''])assert.throws(()=>plan(revised,prior,before,null,name))
  assert.deepEqual(update.deletions,[{path:'research-memory/items/v1.md'}])
  assert.equal(update.additions.length,3)
  const after={...update.files,'items/v1.md':null}
  const retry=plan(revised,after,before,update.files)
  assert.equal(retry.additions.length+retry.deletions.length,0)
  const edited=plan({...revised,'rules.md':revised['rules.md']+'独立校订'},update.files,update.files,null)
  assert.throws(()=>plan(revised,edited.files,update.files,null),/远端独立修改/)
})
test('示例以实际数据生成三种研究结果',()=>{
  const script=fileURLToPath(new URL('../examples/demo.js',import.meta.url))
  const demo=spawnSync(process.execPath,[script],{cwd:work,encoding:'utf8'})
  assert.equal(demo.status,0,demo.stderr)
  const output=JSON.parse(demo.stdout)
  assert.equal(output.classification.affected,1)
  assert.equal(output.judgments.gap,1)
  assert.equal(output.procurement.丙区,null)
  assert.deepEqual(output.posted,{'甲区':null,'乙区':0,'丙区':null})
  const report=fs.readFileSync(output.report,'utf8')
  assert.equal((report.match(/<section /g)||[]).length,4)
  assert.match(report,/contracts\.json 与 posted\.json/)
  assert.doesNotMatch(report,/<script|https?:|<iframe|<img/i)
  assert.equal(output.alerts,0)
})
