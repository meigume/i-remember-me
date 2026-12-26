#!/usr/bin/env node
import assert from 'node:assert/strict'
import {reviewSource,roster,requireAgent,configureAgent,checkSources} from '../src/store.js'
import {skillStatus,windowsTask} from '../src/setup.js'
import {queueStatus} from '../src/github.js'
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {init, open, number, begin, finish, handoff, compare, reserve, release, current, tags, detail, edition, compact, lookup, verifyDB, taskFor, now, state, setState, transaction, unique} from '../src/store.js'
import {inside, local, hash, safeName, problems, readInput, json, atomic} from '../src/files.js'
import {render,validateShare} from '../src/views.js'
import {freeze, verify, backup, restore, recoverCentral} from '../src/snapshot.js'
import {connect, preview, sync, schedule, flushDue, pull} from '../src/github.js'
import {setup,createHub,loadHub,upgradeCore,installSkills} from '../src/setup.js'
import {hub,libraryFile} from '../src/files.js'
import {identify,registerAt,resourceKey} from '../src/store.js'
import {checkMirror,localSummaries} from '../src/mirror.js'
import {projectCommand,preflight} from '../src/projects.mjs'

const help = [
  'Research Memory · Node.js 24.14+',
  'hub assistants | hub assistant NAME enable|disable|link [ABS_SKILLS] | hub check-sources -',
  'hub graph ID | hub sync-status | hub schedule daily|sync-due ABS_PYTHONW [--apply]',
  'install ABS_MEMORY ABS_LIBRARY | hub skills ABS_SKILLS | hub register TOPIC [ALIAS...] | hub locate TOPIC | hub locations',
  'hub status | hub begin AGENT TOPIC [FOCUS] | hub finish TASK AGENT - --offline | hub backup | hub upgrade',
  'Use direction=NAME as FOCUS to resume a specific research direction with handoff or begin.',
  'safety [--github]  Check local Git exposure. Only --github queries GitHub visibility.',
  'register NAME [ALIAS...] | locate NAME | preflight [ROOT]',
  'init [--library] [--assistants [--name NAME | --no-index]] | setup | status | project TOPIC | search WORDS | detail ID | history ID | impact ID',
  'Read-only detail, history and impact accept 1, v1 or ID-000001 for the same record.',
  'edition TOPIC ITEM NUMBER | begin AGENT TOPIC [FOCUS] | refresh TASK AGENT BASELINE',
  'start-local AGENT TOPIC - | finish-local TASK AGENT - (offline, new data files only)',
  'diff [OLD_ID] NEW_ID | handoff TOPIC [FOCUS] | reserve TASK AGENT PLAN.json|- | release TASK AGENT',
  'finish TASK AGENT INPUT.json|-|unchanged [--offline|--defer-sync]',
  'record-local TASK AGENT -|unchanged (no network, approved auto-sync summaries queued)',
  'tag LABEL ID | freeze LABEL ID... | verify LABEL | export LABEL NEW_DIR',
  'build | check | signal AGENT TOPIC | audit | daily [--offline] | backup | restore BACKUP_ID NEW_DIR',
  'review-source AGENT INPUT.json|- | source-reviews',
  'preview | connect OWNER/REPO [FOLDER] | sync APPROVAL [--auto] | sync-due | disconnect',
  'pull | sync APPROVAL --reviewed-remote REVIEW | build --library',
  'Use init --assistants for a new study, setup for an existing database. Remote publication is disabled by default.'
].join('\n')
// 不读取研究文件正文，不返回路径、远端名称或 Git 错误原文。
function safety(db,online) {
  const rows=current(db), binding=state(db,'github'), warnings=[]
  const result={network:false,bound:Boolean(binding),automatic:Boolean(binding?.auto),
    localOnly:rows.filter(r=>r.localOnly).length,shared:rows.filter(r=>r.share).length,
    git:'unknown',warnings}
  if(rows.some(r=>r.localOnly&&r.share))warnings.push('仅本地事项带有摘要，请暂停同步')
  const git=(...args)=>spawnSync('git',['--no-optional-locks','-c','core.fsmonitor=false',...args],
    {encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:16*1024*1024})
  const visibility=(repo,id)=>{
    if(!online)return 'unchecked'
    if(!/^[\w-]+\/[a-z0-9][\w.-]*$/i.test(repo))return 'unknown'
    result.network=true
    const response=spawnSync('gh',['api','--hostname','github.com','repos/'+repo,'--jq','[.full_name,.node_id,.visibility]'],
      {encoding:'utf8',timeout:20000,windowsHide:true,env:{...process.env,GH_DEBUG:'',GH_PROMPT_DISABLED:'1'}})
    if(response.status!==0)return 'unknown'
    const [name,node,access]=JSON.parse(response.stdout)
    if(name?.toLowerCase()!==repo.toLowerCase() || (id && node!==id))return 'unknown'
    return ['public','private','internal'].includes(access)?access:'unknown'
  }
  if(binding){
    result.destination=visibility(binding.repo,binding.id)
    if(result.destination!=='private')warnings.push('同步目标尚未确认为原私有仓库')
  }
  const root=git('rev-parse','--is-inside-work-tree')
  if(root.status!==0 || root.stdout.trim()!=='true'){
    result.git=root.error?.code==='ENOENT'?'unavailable':'unconfirmed'
    warnings.push('未确认 Git 工作区，无法检查跟踪和忽略状态')
    return result
  }
  result.git='worktree'
  const tracked=git('ls-files','--cached','-z','--','.')
  const visible=git('ls-files','--others','--exclude-standard','-z','--','.')
  const sources=new Set(rows.flatMap(r=>r.files.map(f=>f.path.toLowerCase())))
  const risk=f=>f && (sources.has(f.toLowerCase())||/^(?:\.research-memory\/)|\.(?:dta|csv|tsv|xls[xmb]?|sav|sas7bdat|rds|parquet|feather|jsonl?|sqlite3?|db|zip|7z|pdf|docx?)$/i.test(f))
  for(const [key,proc] of [['tracked',tracked],['unignored',visible]]){
    if(proc.status!==0){warnings.push('Git 文件清单不完整，请人工复核');continue}
    result[key]=new Set(proc.stdout.split('\0').filter(risk)).size
    if(result[key])warnings.push(key==='tracked'?'存在已跟踪的资料候选，请核对历史和暂存区':'有资料候选未忽略，请在提交前检查')
  }
  const remotes=git('remote')
  result.remotes=[]
  if(remotes.status!==0)warnings.push('无法读取 Git 远端清单')
  else for(const name of remotes.stdout.trim().split(/\r?\n/).filter(Boolean)){
    if(!/^[\w][\w.-]*$/.test(name)){warnings.push('需要人工核对远端');continue}
    const urls=git('remote','get-url','--push','--all',name)
    if(urls.status!==0){warnings.push('无法检查推送地址');continue}
    for(const url of urls.stdout.trim().split(/\r?\n/)){
      const match=/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+\/[\w.-]+?)(?:\.git)?$/i.exec(url)
      const access=match?visibility(match[1]):'unknown'
      result.remotes.push(access)
      if(access!=='private')warnings.push(access==='public'?'发现公开 Git 仓库，勿提交研究资料':'Git 推送目标未确认为私有')
    }
  }
  return result
}
function audit(db) {
  const cutoff=new Date(Date.now()-7*86400000).toISOString()
  const tasks=db.prepare('SELECT * FROM task WHERE started>=? OR closed IS NULL').all(cutoff)
  const events=db.prepare('SELECT * FROM signal WHERE at>=?').all(cutoff)
  const agents=[...new Set([...tasks,...events,...(hub?roster(db).map(x=>({agent:x.name})):[])].map(r=>r.agent))]
  return agents.map(agent=>{
    const own=tasks.filter(t=>t.agent===agent)
    const writes=events.filter(e=>e.agent===agent)
    return {agent,started:own.filter(t=>t.started>=cutoff).length,open:own.filter(t=>!t.closed).map(t=>t.id),
      completed:own.filter(t=>t.closed).length,signals:writes.length,
      unfinishedWrites:own.filter(t=>!t.closed&&(state(db,'intent:'+t.id)||writes.some(e=>e.task===t.id))).map(t=>t.id),
      unmatched:writes.filter(e=>e.task===null).map(e=>({at:e.at,topic:e.topic}))}
  })
}
function verifyMemoryPages(rows){
  if(!rows.length)return
  const manifest=JSON.parse(fs.readFileSync(inside('views/manifest.json'),'utf8'))
  for(const name of ['README.md','rules.md',...rows.map(r=>'items/v'+r.id+'.md')]){
    assert.equal(hash(fs.readFileSync(inside('views/'+name))),manifest[name],'完整记录页面缺失或已变动')
  }
}
function check(db) {
  const versions=verifyDB(db)
  const reviewed=[]
  const risks=Object.fromEntries(problems(current(db),reviewed))
  const overdue=db.prepare('SELECT id,agent,topic FROM task WHERE closed IS NULL AND started<?').all(new Date(Date.now()-86400000).toISOString())
  const snapshots=db.prepare('SELECT name FROM frozen').all().map(x=>verify(db,x.name))
  const unmatched=audit(db).flatMap(a=>a.unmatched.map(s=>({...s,agent:a.agent})))
  const remote=state(db,'github')
  const pending=Boolean(remote && (remote.verificationFailed || remote.approval!==preview(db).approval))
  let mirrorConflict=false
  if(state(db,'library')==='paired'){
    try { checkMirror(preview(db).docs);localSummaries(current(db)) }
    catch { mirrorConflict=true }
  }
  let memoryConflict=false
  try {verifyMemoryPages(current(db))}catch{memoryConflict=true}
  const alerts=Object.keys(risks).length+overdue.length+unmatched.length+Number(pending)+Number(mirrorConflict)+Number(memoryConflict)
  return {versions,risks,reviewed,overdue,unmatched,pending,mirrorConflict,memoryConflict,snapshots,alerts}
}
// 旧笔记中的编号仅用于追溯。写入参数、任务号和成果版次仍须使用数字。
function recordId(value) {
  return number(value.replace(/^(?:v|ID-)0*/i,''))
}
function impact(db,id) {
  const selected=detail(db,id)
  const all=current(db), seen=new Set([selected.id])
  const downstream=[]
  for(const r of all) if(r.depends.some(v=>seen.has(v))) {
    seen.add(r.id);downstream.push(compact(r))
  }
  const sourceKey=f=>JSON.stringify([f.workspace,f.path])
  const paths=new Set(selected.files.map(sourceKey))
  const shared=all.filter(r=>!seen.has(r.id) && r.files.some(f=>paths.has(sourceKey(f)))).map(compact)
  const upstream=selected.depends.map(v=>compact(detail(db,v)))
  return {selected:compact(selected),upstream,downstream,shared}
}
// 仅处理项目内的数据文件。命令本身不写研究成果，也不授予外部程序文件权限。
function dataPath(file) {
  assert(typeof file==='string' && !file.split('/').some(p=>p.startsWith('.') ||
    /(?:^|[-_.])(?:node_modules|credentials?|secrets?|vault|passwords?|id_rsa|tokens?|api[-_]?key)(?:[-_.]|$)/i.test(p) ||
    /^(?:package(?:-lock)?|settings|config|tsconfig|launch)\.json$/i.test(p))
    && /\.(?:csv|tsv|xlsx|dta|sav|parquet|feather|rds|json)$/i.test(file),'仅限项目内普通数据文件')
  return local(file)
}
function localSignal(db,id,agent,data,plan) {
  const task=taskFor(db,id,agent)
  assert(plan && data && Array.isArray(data.files),'需要本地任务及成果清单')
  const files=unique(data.files)
  assert(plan.write.every(f=>files.includes(f)) && files.every(f=>plan.write.includes(f)||plan.read.includes(f)),
    '必须包含已登记的新成果，且不可增加未申报文件')
  const registered=db.prepare('SELECT mode FROM reservation WHERE task=? AND resource=?')
  for(const f of files) {
    const stat=fs.lstatSync(dataPath(f))
    assert(stat.isFile() && stat.nlink===1,'成果和依据必须是独立普通文件')
    const row=registered.get(task.id,resourceKey(f))
    assert(row?.mode===(plan.write.includes(f)?'write':'read'),'文件登记已改变，请复核')
  }
  assert(!current(db).some(r=>r.topic===task.topic&&r.item===data.item&&r.share),'已共享的事项需单独核对授权')
  if(!db.prepare('SELECT 1 FROM signal WHERE task=?').get(task.id))
    db.prepare('INSERT INTO signal(agent,topic,at,task) VALUES(?,?,?,?)').run(agent,task.topic,now(),task.id)
}
function run(db,cmd,args) {
  const [a,b,c]=args
  const lock=fn=>transaction(db,fn)
  const size=(n,max=n)=>assert(args.length>=n && args.length<=max,'参数数量不符，请查看 --help')
  const build=()=>lock(()=>render(current(db),tags(db),state(db,'library')))
  switch(cmd) {
    case 'assistants':
      assert(hub);size(0)
      return roster(db).map(({name,enabled,skills})=>({name,enabled,skills:skillStatus(skills)}))
    case 'assistant':
      assert(hub);size(2,3)
      if(b==='link'){
        assert(c&&path.isAbsolute(c)&&path.basename(c)==='skills'&&skillStatus(c)==='matched','请先核对两个技能及 skills 目录')
      }else size(2)
      return lock(()=>configureAgent(db,a,b,c))
    case 'check-sources': {
      size(1)
      const {files,localSummary,share}=readInput(a)
      assert(files?.length,'请列出来源文件')
      if(localSummary!==undefined){
        validateShare(localSummary)
        assert(share==null&&Object.keys(localSummary).length===3,'本机摘要仅限独立事项的 title、summary、rule')
      }
      if(share!=null)validateShare(share)
      return {checked:checkSources(files).length}
    }
    case 'source-reviews':
      size(0)
      return state(db,'sourceReviews')??[]
    case 'review-source': {
      size(2)
      const input=readInput(b)
      return lock(()=>{requireAgent(db,a);return reviewSource(db,a,input)})
    }
    case 'register':
      assert(hub);size(1,16)
      return lock(()=>registerAt(db,a,args.slice(1)))
    case 'locate':
      assert(hub);size(1)
      return identify(db,a)
    case 'locations':
      assert(hub);size(0)
      return db.prepare('SELECT name FROM project ORDER BY name').all().map(({name})=>identify(db,name))
    case 'skills':
      assert(hub);size(1)
      return installSkills(a)
    case 'upgrade':
      assert(hub);size(0)
      return {snapshot:backup(db),...upgradeCore()}
    case 'safety':
      size(0,1)
      assert(args.length===0 || a==='--github','仅可指定 --github')
      return safety(db,a==='--github')
    case 'setup':
      size(0)
      return setup()
    case 'start-local': {
      size(3)
      assert(c==='-','仅接受标准输入的文件清单')
      const plan=readInput(c)
      assert(plan && Array.isArray(plan.read) && Array.isArray(plan.write) && plan.write.length,'需要 read 和非空 write')
      return lock(()=>{
        for(const f of unique(plan.read))dataPath(f)
        for(const f of unique(plan.write))
          assert(!fs.lstatSync(dataPath(f),{throwIfNoEntry:false}),'目标已存在，请另选文件名')
        const brief=begin(db,a,b)
        assert(plan.summary===undefined||plan.summary==='local'&&state(db,'library')==='paired','本机摘要需要配套资料库')
        const {summary,...paths}=plan
        const reservation=reserve(db,brief.task,a,paths)
        assert.equal(reservation.checked,plan.read.length+plan.write.length,'登记文件重复')
        setState(db,'local-plan:'+brief.task,plan)
        return {...brief,reservation,offline:true,summary:summary??'none'}
      })
    }
    case 'begin':
      size(2,3)
      return lock(()=>begin(db,a,b,c))
    case 'handoff':
      size(1,2)
      return handoff(db,a,b)
    case 'diff':
      size(1,2)
      return compare(db,recordId(b??a),b===undefined?undefined:recordId(a))
    case 'reserve': {
      size(3)
      const plan=readInput(c)
      return lock(()=>reserve(db,a,b,plan))
    }
    case 'release':
      size(2)
      return lock(()=>release(db,a,b))
    case 'refresh':
      size(3)
      return lock(()=>{
        const t=taskFor(db,a,b)
        assert.equal(String(t.baseline),c,'原基准不符')
        const records=current(db).filter(r=>r.topic===t.topic)
        const base=records.at(-1)?.id??0
        db.prepare('UPDATE task SET baseline=? WHERE id=?').run(base,t.id)
        return {task:t.id,baseline:base,changed:records.filter(r=>r.id>t.baseline).map(compact)}
      })
    case 'record-local':
    case 'finish-local':
    case 'finish': {
      size(3,4)
      const combined=cmd==='finish-local'
      if(combined)assert(args.length===3 && c==='-','仅接受标准输入的本地成果记录')
      const local=cmd==='record-local'
      if(local)assert(args.length===3&&['-','unchanged'].includes(c),'本地登记只接受标准输入或 unchanged，不接受联网选项')
      assert(args.length===3||['--offline','--defer-sync'].includes(args[3]),'未知结清选项')
      const data=c==='unchanged'?undefined:readInput(c)
      const offline=combined || args[3]==='--offline' || (local&&!data?.share)
      const defer=args[3]==='--defer-sync'||(local&&Boolean(data?.share))
      if(offline && data)assert(data.share==null,'离线记录不得附带共享摘要')
      const batch=defer||Boolean(hub&&!offline&&data?.share&&data.stage!=='delivery'&&state(db,'github')?.auto)
      const receipt=lock(()=>{
        const planKey='local-plan:'+number(a)
        const planned=state(db,planKey)
        if(data?.localSummary)assert(offline&&state(db,'library')==='paired','本机摘要仅限配套资料库离线保存')
        if(planned?.summary==='local'&&data)assert(data.localSummary,'缺少已登记的本机摘要，请补充后结清')
        if(planned && !combined)assert(offline && c==='unchanged','本地任务只能用 finish-local 保存，或离线无变化结清')
        if(defer)assert(data?.share && state(db,'github')?.auto,'仅已授权自动同步的项目可暂存审核后的共享摘要')
        if(combined)localSignal(db,a,b,data,planned)
        const saved=finish(db,a,b,data)
        if(batch)saved.due=schedule(db)
        if(planned)db.prepare('DELETE FROM state WHERE name=?').run(planKey)
        return combined?{...saved,signal:saved.task,offline:true}:saved
      })
      try {
        receipt.views=build()
        if(receipt.version){
          const row=detail(db,receipt.version)
          verifyMemoryPages([row])
          const paired=state(db,'library')==='paired'
          if(paired){
            checkMirror(preview(db).docs)
            localSummaries([row])
          }
          const digestPath=name=>hub?libraryFile(name):'library/'+name
          receipt.delivery={memory:'verified',summary:row.localSummary?digestPath('local/v'+row.id+'.md'):
            paired&&row.share?digestPath('items/v'+row.id+'.md'):'not-requested',remote:'not-sent'}
        }
        if(batch)receipt.github={deferred:true,verified:false}
        else if(!local && data && !offline && (!hub||data.share) && state(db,'github')?.auto) receipt.github=sync(db,'auto')
        if(local)receipt.contacted=false
        if(receipt.delivery&&receipt.github)receipt.delivery.remote=batch?'deferred':receipt.github.verified?'verified':'unverified'
        return receipt
      } catch (error) {
        process.exitCode=3
        return {...receipt,closed:true,warning:'本地已结清，不要重复提交。请检查 build 和 preview 后重试同步',reason:error.message}
      }
    }
    case 'project': {
      size(1)
      const rows=current(db)
      const risk=problems(rows)
      return rows.filter(r=>r.topic===a).map(r=>({...compact(r),next:r.next,review:risk.get(r.id)??[]}))
    }
    case 'search':
      size(1,30)
      return lookup(current(db),args.join(' ')).map(compact)
    case 'detail':
      size(1)
      return detail(db,recordId(a))
    case 'edition':
      size(3)
      return edition(db,a,b,c)
    case 'history': {
      size(1)
      const row=detail(db,recordId(a))
      const names=tags(db)
      return db.prepare('SELECT id,previous,created FROM record WHERE topic=? AND item=? ORDER BY id DESC').all(row.topic,row.item)
        .map((r,i,all)=>({...r,topic:row.topic,item:row.item,edition:all.length-i,tags:names.filter(t=>t.version===r.id).map(t=>t.name)}))
    }
    case 'graph': {
      size(1)
      const selected=recordId(a),ids=new Set([selected]),edges=[],lines=['flowchart TD']
      for(const id of ids){
        const row=detail(db,id)
        const label=[row.item,'#'+row.edition,row.agent].join(' · ').replace(/[^\p{L}\p{N} .·#_-]/gu,' ')
        lines.push('  v'+id+'["'+label+'"]')
        for(const parent of row.depends){
          ids.add(parent)
          edges.push('  v'+parent+' --> v'+id)
        }
      }
      return {records:ids.size,mermaid:lines.concat(edges).join('\n')}
    }
    case 'impact':
      size(1)
      return impact(db,recordId(a))
    case 'status':
      size(0)
      return {open:db.prepare('SELECT * FROM task WHERE closed IS NULL').all(),current:current(db).length,
        ...(state(db,'library')?{library:'.research-memory/views/library/README.md'}:{}),
        ...(state(db,'library')==='paired'?{mirror:'library/README.md'}:{}),
        ...(hub?{id:hub.id,library:inside('views/library/README.md'),mirror:libraryFile('README.md'),preferences:inside('preferences.md'),
          projects:db.prepare('SELECT count(*) AS n FROM project').get().n}:{}),
        tags:tags(db),frozen:db.prepare('SELECT name,created FROM frozen').all(),github:state(db,'github'),lastDaily:state(db,'lastDaily')}
    case 'tag':
      size(2)
      return lock(()=>{
        const row=detail(db,b)
        db.prepare('INSERT INTO tag VALUES(?,?)').run(safeName(a),row.id)
        render(current(db),tags(db),state(db,'library'))
        return {name:a,version:row.id}
      })
    case 'freeze':
      size(2,51)
      return lock(()=>freeze(db,a,unique(args.slice(1).map(number))))
    case 'verify':
      size(1)
      return verify(db,a)
    case 'export':
      size(2)
      return verify(db,a,b)
    case 'backup':
      size(0)
      return backup(db)
    case 'build':
      if(args.length===1&&a==='--library'){
        return lock(()=>{
          assert(!state(db,'github')?.auto,'先断开自动同步并核对共享范围')
          assert(state(db,'library')!=='paired'&&!fs.existsSync(local('library')),'已启用或已有 library，未覆盖')
          const result=render(current(db),tags(db),'paired')
          setState(db,'library','paired')
          return result
        })
      }
      size(0)
      return build()
    case 'signal':
      size(2)
      return lock(()=>{
        requireAgent(db,a);safeName(b)
        const t=db.prepare('SELECT id FROM task WHERE agent=? AND topic=? AND closed IS NULL ORDER BY id DESC LIMIT 1').get(a,b)
        db.prepare('INSERT INTO signal(agent,topic,at,task) VALUES(?,?,?,?)').run(a,b,now(),t?.id??null)
        return {registered:t?.id??null}
      })
    case 'audit':
      size(0)
      return audit(db)
    case 'check': {
      size(0)
      const result=check(db)
      if(result.alerts)process.exitCode=2
      return result
    }
    case 'daily': {
      size(0,1)
      assert(!args.length||a==='--offline','未知巡检选项')
      const summary={at:now(),views:build()}
      const last=state(db,'lastBackup')
      if(!last || Date.now()-Date.parse(last)>=7*86400000) {
        summary.backup=backup(db)
        setState(db,'lastBackup',summary.at)
      }
      if(!a && state(db,'github')?.auto) {
        try { summary.github=hub?flushDue(db):sync(db,'auto') }
        catch {summary.syncFailed=true}
      }
      const report=check(db)
      if(summary.syncFailed && !report.pending)report.alerts++
      atomic(inside('health.json'),json({...summary,...report}))
      setState(db,'lastDaily',{at:summary.at,alerts:report.alerts})
      if(report.alerts)process.exitCode=2
      return {...summary,...report}
    }
    case 'preview':
      size(0)
      return preview(db)
    case 'connect':
      size(1,2)
      return lock(()=>connect(db,a,b))
    case 'sync-status':
      size(0)
      return queueStatus(db)
    case 'schedule':
      assert(hub);size(2,3)
      assert(args.length===2||c==='--apply')
      if(a==='sync-due')assert(['idle','waiting','due'].includes(queueStatus(db).status),'请先核对私库自动同步授权')
      return windowsTask(a,b,c==='--apply')
    case 'scheduled':
      assert(hub&&hub.cli===process.argv[1]&&hub.id===b&&['daily','sync-due'].includes(a),'升级后请重新核实计划任务入口与研究库身份')
      size(2)
      return run(db,a,a==='daily'?['--offline']:[])
    case 'sync-due':
      size(0)
      return flushDue(db)
    case 'pull':
      size(0)
      return pull(db)
    case 'sync':
      if(b==='--reviewed-remote'){
        size(3)
        assert(c,'缺少复核凭据')
        return sync(db,a,false,null,c)
      }
      size(1,2)
      assert(!b||b==='--auto','仅支持 --auto')
      return sync(db,a,b==='--auto')
    case 'disconnect':
      size(0)
      return lock(()=>{ setState(db,'github',null);return {disconnected:true} })
    default: throw Error('未知命令，运行 --help')
  }
}
function main([cmd,...args]) {
  if(cmd==='recover'){
    assert(args.length===3,'需要备份目录和两个新目录')
    return console.log(json(createHub(args[1],args[2],()=>{
      recoverCentral(args[0])
      const db=open()
      try {run(db,'build',[])} finally {db.close()}
    })))
  }
  if(cmd==='install'){
    assert(args.length===2,'需要两个新目录')
    return console.log(json(createHub(...args,()=>{
      init()
      const db=open()
      try {setState(db,'library','paired');run(db,'build',[])} finally {db.close()}
    })))
  }
  if(cmd==='hub'){
    loadHub()
    const registry=open(true)
    try {
      const restricted=new Set(hub.privateTopics.map(label=>identify(registry,label).name??label))
      Object.defineProperty(hub,'restricted',{value:restricted})
    } finally {registry.close()}
    cmd=args.shift()
    assert(cmd&&!['init','setup','freeze','export','restore'].includes(cmd),'集中模式不支持此操作，请用 recover 恢复到新环境')
    if(cmd==='preflight'){
      assert(args.length<=1)
      const result=preflight(args[0],hub)
      if(!result.ready)process.exitCode=2
      return console.log(json(result))
    }
  }
  if(!hub&&['register','locate','preflight'].includes(cmd))return console.log(json(projectCommand(cmd,args)))
  if(cmd==='begin'||cmd==='start-local') {
    let expected
    if(args.at(-2)==='--root'){
      expected=args.pop()
      args.pop()
      assert(path.isAbsolute(expected),'需要定位得到的绝对路径')
    }
    const result=preflight(expected,hub)
    if(!result.ready)throw Error(result.step+' · '+result.reason+' · '+result.next)
  }
  if(!cmd || ['help','--help','-h'].includes(cmd)) return console.log(help)
  if(cmd==='--version')return console.log(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url))).version)
  if(cmd==='init') {
    const pos=args.indexOf('--name')
    const name=pos<0?path.basename(process.cwd()):args.splice(pos,2)[1]
    assert(name && new Set(args).size===args.length && args.every(k=>['--assistants','--library','--no-index'].includes(k))
      && (pos<0||args.includes('--assistants')&&!args.includes('--no-index')),'用法为 init [--library] [--assistants [--name NAME | --no-index]]')
    assert(!fs.existsSync('.research-memory'),'已有 .research-memory，请检查 status，接入助手请用 setup')
    if(args.includes('--library'))assert(!fs.existsSync(local('library')),'已有 library，未覆盖')
    const result=init()
    if(args.includes('--library')){
      const db=open()
      try {
        setState(db,'library','paired')
        result.mirror='library/README.md'
        result.library=run(db,'build',[]).library
      } finally {db.close()}
    }
    if(args.includes('--assistants')) {
      try { Object.assign(result,setup()) }
      catch(error) { throw Error('研究库已创建，修复后用 setup 重试。'+error.message) }
      if(!args.includes('--no-index')){
        try {result.index=projectCommand('register',[name])}
        catch(error){throw Error('项目已创建，索引未核验。检查后用 register NAME 重试。'+error.message)}
      }
    }
    return console.log(json(result))
  }
  if(cmd==='restore') {
    assert.equal(args.length,2)
    return console.log(json(restore(...args)))
  }
  const db=open(['safety','check-sources','assistants','graph','sync-status','schedule','locations','locate'].includes(cmd))
  try { console.log(json(run(db,cmd,args))) }
  finally {db.close()}
}
try { main(process.argv.slice(2)) }
catch(error) {
  console.error('research-memory:',error.message.split('\n')[0])
  process.exitCode=1
}
