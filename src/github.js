import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {current,state,setState,transaction} from './store.js'
import {pages} from './views.js'
import {hash,problems} from './files.js'

const prefix='research-memory/'
const oid=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex')
const pathOK=p=>/^(README\.md|rules\.md|items\/v[1-9]\d*\.md)$/.test(p)
function api(query,variables) {
  const result=spawnSync('gh',['api','--hostname','github.com','graphql','--input','-'],{
    input:JSON.stringify({query,variables}),encoding:'utf8',timeout:45000,windowsHide:true,
    env:{...process.env,GH_PROMPT_DISABLED:'1',GH_DEBUG:'',GH_NO_UPDATE_NOTIFIER:'1'}
  })
  assert(result.status===0,'GitHub 请求未完成，请检查 gh 登录、网络和权限。重试 sync 前核对远端')
  const answer=JSON.parse(result.stdout)
  assert(!answer.errors && answer.data,'GitHub 响应未通过核验')
  return answer.data
}
function read(repo,paths) {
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
  const docs=pages(rows,problems(rows))
  return {docs,approval:hash(JSON.stringify(docs))}
}
export function connect(db, repo) {
  assert(!state(db,'github'),'已绑定仓库。更换前请先 disconnect')
  const {id,branch}=read(repo,[])
  setState(db,'github',{repo,id,branch,auto:false})
  return {repo,branch,auto:false}
}
export function plan(docs,before,previous,pending) {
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
export function sync(db,approval,auto=false) {
  const config=state(db,'github')
  assert(config,'请先绑定私有仓库')
  const {docs,approval:actual}=preview(db)
  assert(approval===actual || (approval==='auto' && config.auto),'预览已变化，请先执行 preview 并核对摘要')
  const key='github:'+config.id+':'+config.branch
  const {files={},pending=null}=state(db,key)??{}
  const paths=[...new Set([...Object.keys(docs),...Object.keys(files),...Object.keys(pending||{})])]
  const inspect=()=>{
    const remote=read(config.repo,paths)
    assert(remote.id===config.id && remote.branch===config.branch,'远端仓库标识或默认分支发生变化')
    return remote
  }
  const before=inspect()
  const batch=plan(docs,before.files,files,pending)
  const count=batch.additions.length+batch.deletions.length
  const claim=()=>{
    assert.deepEqual(state(db,'github'),config,'绑定已变化')
    assert.equal(preview(db).approval,actual,'本地内容已变化，需重新核对')
  }
  if(count) {
    transaction(db,()=>{
      claim()
      assert.deepEqual(state(db,key)??{},Object.keys(files).length||pending?{files,pending}:{},'同步状态已变化')
      setState(db,key,{files,pending:batch.files})
    })
    const input={branch:{repositoryNameWithOwner:config.repo,branchName:config.branch},
      expectedHeadOid:before.head,message:{headline:'Update reviewed research notes'},
      fileChanges:{additions:batch.additions,deletions:batch.deletions}}
    api('mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}',{input})
  }
  const after=count?inspect():before
  for(const p of paths)assert.equal(after.files[p],batch.files[p]??null,'远端回读不一致')
  transaction(db,()=>{
    claim()
    setState(db,key,{files:batch.files,pending:null})
    setState(db,'github',{...config,auto:config.auto||auto,lastVerified:after.head,approval:actual})
  })
  return {repo:config.repo,verified:paths.length,changed:count,head:after.head,auto:config.auto||auto}
}
