import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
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
