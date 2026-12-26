import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'
import {current,state,setState,transaction} from './store.js'
import {pages} from './views.js'
import {hash,problems,inside,atomic} from './files.js'
import {managed as pathOK,checkMirror} from './mirror.js'

function destination(folder) {
  if(folder===undefined)return 'research-memory/'
  assert(/^[a-z0-9][a-z0-9_-]{0,49}$/i.test(folder) && !/^items$/i.test(folder),'请使用独立的项目目录名')
  return 'research-memory/'+folder+'/'
}
const oid=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex')
class InterruptedWrite extends Error {}
function api(query,variables) {
  // 只重试偶发网络故障下的查询。提交结果不明时保留待核验状态，禁止盲目重发。
  let result
  for(let attempt=0;attempt<3;attempt++) {
    result=spawnSync('gh',['api','--hostname','github.com','graphql','--input','-'],{
      input:JSON.stringify({query,variables}),encoding:'utf8',timeout:45000,windowsHide:true,
      env:{...process.env,GH_PROMPT_DISABLED:'1',GH_DEBUG:'',GH_NO_UPDATE_NOTIFIER:'1'}
    })
    if(result.status===0)break
    if(result.error?.code==='ENOENT')throw Error('未找到 GitHub CLI，请核对 gh 的安装位置')
    const temporary=result.error?.code==='ETIMEDOUT' || /timeout|timed out|connection reset|forcibly closed|unexpected EOF|HTTP 50[234]\b/i.test(result.stderr??'')
    if(temporary && query.startsWith('mutation('))throw new InterruptedWrite('提交响应中断，请回读远端')
    if(!temporary || !query.startsWith('query(') || attempt===2)
      throw Error(temporary?'GitHub 网络连接中断，请检查远端后重试 sync':'GitHub 请求未完成，请检查 gh 登录、网络和权限。重试 sync 前核对远端')
  }
  const answer=JSON.parse(result.stdout)
  assert(!answer.errors && answer.data,'GitHub 响应未通过核验')
  return answer.data
}
function read(repo,paths,folder) {
  const prefix=destination(folder)
  assert(/^[a-z0-9-]+\/[a-z0-9][a-z0-9_.-]*$/i.test(repo),'使用 owner/repo')
  const [owner,name]=repo.split('/')
  const fields=paths.map((p,i)=>{
    assert(pathOK(p))
    return 'p'+i+':object(expression:"HEAD:'+prefix+p+'"){oid}'
  }).join(' ')
  const result=api('query($owner:String!,$name:String!){repository(owner:$owner,name:$name){id nameWithOwner isPrivate defaultBranchRef{name target{oid}} '+fields+'}}',{owner,name}).repository
  assert(result?.isPrivate && result.defaultBranchRef?.target && result.nameWithOwner.toLowerCase()===repo.toLowerCase(),'只接受已初始化的指定私有仓库')
  return {id:result.id,branch:result.defaultBranchRef.name,head:result.defaultBranchRef.target.oid,
    files:Object.fromEntries(paths.map((p,i)=>[p,result['p'+i]?.oid??null]))}
}
export function preview(db) {
  const rows=current(db)
  const docs=pages(rows,problems(rows),state(db,'library')==='paired')
  return {docs,approval:hash(JSON.stringify(docs))}
}
// 只计算已授权且主动延后的批次。调用方负责选择调度方式。
export function schedule(db) {
  const config=state(db,'github')
  assert(config?.auto,'请先核验自动同步授权')
  const approval=preview(db).approval
  const due=config.due??new Date(Date.now()+30*60000).toISOString()
  setState(db,'github',{...config,due,reviewed:approval})
  return due
}
export function queueStatus(db){
  const cfg=state(db,'github')
  if(!cfg)return {status:'unbound',contacted:false}
  const failed=cfg.verificationFailed||state(db,tracking(cfg))?.pending
  const status=cfg.review?'review-remote':failed?'verify-first':!cfg.auto?'manual':!cfg.due?'idle':
    !Number.isFinite(Date.parse(cfg.due))||cfg.reviewed!==preview(db).approval?'review-local':
    Date.now()<Date.parse(cfg.due)?'waiting':'due'
  return {status,due:cfg.due,contacted:false}
}
export function flushDue(db) {
  const config=state(db,'github')
  if(!config?.due)return {queued:false,contacted:false}
  assert(Number.isFinite(Date.parse(config.due)),'到期时间无效，请先手动复核')
  assert(config.auto && !config.verificationFailed,'上次同步未核验，请先手动复核')
  assert(!state(db,tracking(config))?.pending,'提交结果待核验，请检查远端再手动同步')
  assert(config.reviewed===preview(db).approval,'待发内容已变化，请重新预览')
  if(Date.now()<Date.parse(config.due))return {queued:true,due:config.due,contacted:false}
  return sync(db,config.reviewed,false,config)
}
export function connect(db, repo,folder) {
  assert(!state(db,'github'),'已绑定仓库。更换前请先 disconnect')
  const {id,branch}=read(repo,[],folder)
  const target={repo,branch,auto:false,...(folder?{folder}:{})}
  setState(db,'github',{...target,id})
  return target
}
export function plan(docs,before,previous,pending,folder) {
  const prefix=destination(folder)
  const files=Object.fromEntries(Object.entries(docs).map(([p,s])=>[p,oid(s)]))
  const additions=[],deletions=[]
  const recovered=pending && Object.keys(before).every(p=>before[p]===(pending[p]??null))
  const known=recovered?pending:previous
  for (const [p,value] of Object.entries(before)) {
    assert(pathOK(p) && value===(known[p]??null),'远端独立修改、删除或存在同名档案，已暂停')
    if(value===(files[p]??null))continue
    if(files[p]) additions.push({path:prefix+p,contents:Buffer.from(docs[p]).toString('base64')})
    else deletions.push({path:prefix+p})
  }
  return {files,additions,deletions}
}
const tracking=config=>'github:'+config.id+':'+config.branch+(config.folder?':'+config.folder:'')
// 将远端差异保存为待审数据，不执行文档指令，不直接更改研究结论。
export function pull(db){
  const config=state(db,'github')
  assert(config,'请先绑定私有仓库')
  const tracked=state(db,tracking(config))
  assert(tracked?.files && !tracked.pending,'请先核对初次同步或未完成的提交')
  const paths=Object.keys(tracked.files).sort()
  const remote=read(config.repo,paths,config.folder)
  assert(remote.id===config.id&&remote.branch===config.branch,'远端身份变化')
  const changes=[]
  for(const p of paths){
    const currentId=remote.files[p]
    if(currentId===tracked.files[p])continue
    let text=null
    if(currentId){
      const [owner,name]=config.repo.split('/')
      const blob=api('query($owner:String!,$name:String!,$oid:GitObjectID!){repository(owner:$owner,name:$name){id isPrivate object(oid:$oid){... on Blob{text isTruncated}}}}',{owner,name,oid:currentId}).repository
      assert(blob.id===config.id&&blob.isPrivate&&!blob.object?.isTruncated,'远端文件无法安全读取')
      text=blob.object.text
      assert(typeof text==='string'&&oid(text)===currentId,'远端正文未核实')
    }
    changes.push({path:p,text})
  }
  if(!changes.length)return {head:remote.head,changed:0}
  const review=hash(JSON.stringify(remote))
  atomic(inside('incoming-'+review+'.json'),JSON.stringify({remote,changes},null,2))
  transaction(db,()=>{
    assert.deepEqual(state(db,'github'),config,'绑定变化')
    assert.deepEqual(state(db,tracking(config)),tracked,'同步基准变化')
    setState(db,'github',{...config,auto:false,review,verificationFailed:true})
  })
  return {changed:changes.length,review,file:inside('incoming-'+review+'.json'),auto:false}
}
export function sync(db,approval,auto=false,expected=null,review=null) {
  const config=state(db,'github')
  if(expected)assert.deepEqual(config,expected,'延后期间绑定已变化')
  assert(config,'请先绑定私有仓库')
  if(approval==='auto')assert(!config.verificationFailed&&!config.review&&!state(db,tracking(config))?.pending,'先核对远端及 preview，再使用明确摘要指纹恢复')
  const {docs,approval:actual}=preview(db)
  if(state(db,'library')==='paired')checkMirror(docs)
  assert(!review||config.review===review&&approval===actual,'须核对 pull 的回执和本次预览')
  assert(approval===actual || (approval==='auto' && config.auto),'预览已变化，请先执行 preview 并核对摘要')
  try {
    return syncReviewed(db,config,docs,actual,auto,review)
  } catch (error) {
    // 本地摘要不变也可能遇到远端冲突。保留最后成功提交，直到再次回读成功。
    transaction(db,()=>{
      if(isDeepStrictEqual(state(db,'github'),config))
        setState(db,'github',{...config,verificationFailed:true})
    })
    throw error
  }
}
// 提交响应中断时只允许查询。完整结果必须包括已删除的页面。
export function verifyBatch(paths,before,expected,remote,interrupted) {
  if(paths.every(p=>Object.hasOwn(remote,p)&&remote[p]===(expected[p]??null)))return
  if(interrupted&&paths.every(p=>Object.hasOwn(remote,p)&&remote[p]===before[p]))
    throw Error('远端仍为原版，保留待核对状态，请核对后再同步')
  throw Error('远端回读不一致，暂停同步并检查独立修改')
}
function syncReviewed(db,config,docs,actual,auto,review) {
  const key=tracking(config)
  const {files={},pending=null}=state(db,key)??{}
  const paths=[...new Set([...Object.keys(docs),...Object.keys(files),...Object.keys(pending||{})])]
  const inspect=()=>{
    const remote=read(config.repo,paths,config.folder)
    assert(remote.id===config.id && remote.branch===config.branch,'远端仓库标识或默认分支发生变化')
    return remote
  }
  const before=inspect()
  let baseline=files
  if(review){
    const reviewedFiles=Object.fromEntries(Object.keys(files).sort().map(p=>[p,before.files[p]]))
    assert(!pending&&review===hash(JSON.stringify({...before,files:reviewedFiles})),'远端再次变化，重新 pull')
    baseline=reviewedFiles
  }
  const batch=plan(docs,before.files,baseline,pending,config.folder)
  const count=batch.additions.length+batch.deletions.length
  assert(batch.additions.every(a=>Buffer.byteLength(a.contents,'base64')<=1000000),'单个摘要页超过 1 MB，请复核')
  const claim=()=>{
    assert.deepEqual(state(db,'github'),config,'绑定已变化')
    assert.equal(preview(db).approval,actual,'本地内容已变化，需重新核对')
    if(state(db,'library')==='paired')checkMirror(docs)
  }
  let interrupted=false
  if(count) {
    transaction(db,()=>{
      claim()
      assert.deepEqual(state(db,key)??{},Object.keys(files).length||pending?{files,pending}:{},'同步状态已变化')
      setState(db,key,{files,pending:batch.files})
    })
    const input={branch:{repositoryNameWithOwner:config.repo,branchName:config.branch},
      expectedHeadOid:before.head,message:{headline:'Update reviewed research notes ('+count+' files)'},
      fileChanges:{additions:batch.additions,deletions:batch.deletions}}
    try {
      api('mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}',{input})
    } catch(error) {
      if(!(error instanceof InterruptedWrite))throw error
      interrupted=true
    }
  }
  const after=count?inspect():before
  verifyBatch(paths,before.files,batch.files,after.files,interrupted)
  transaction(db,()=>{
    claim()
    setState(db,key,{files:batch.files,pending:null})
    const {due,reviewed,review:priorReview,...confirmed}=config
    setState(db,'github',{...confirmed,auto:config.auto||auto,lastVerified:after.head,approval:actual,verificationFailed:false})
  })
  return {repo:config.repo,directory:destination(config.folder),verified:paths.length,changed:count,head:after.head,auto:config.auto||auto}
}
