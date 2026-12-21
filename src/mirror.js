import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {inside,libraryFile,hash,atomic} from './files.js'

export const managed=p=>/^(?:README\.md|rules\.md|items\/v[1-9]\d*\.md|sections\/(?:(?:reading|literature|graph|projects|ideas|data)\/)?README\.md)$/.test(p)
const file=libraryFile
const manifest=()=>inside('mirror.json')

// 本机摘要单独保存，不加入远端页面清单。每版独立，拒绝覆盖手工修改。
export function localSummaries(rows,write=false){
  for(const row of rows){
    if(!row.localSummary)continue
    assert(row.localOnly&&!row.share&&Number.isSafeInteger(row.id),'本机摘要状态错误')
    const {title,summary,rule}=row.localSummary
    const body=['# '+title,'','仅在本机保存','',summary,'','处理规则：'+rule,''].join('\n')
    const target=file('local/v'+row.id+'.md')
    if(write&&!fs.existsSync(target)){
      fs.mkdirSync(path.dirname(target),{recursive:true})
      fs.writeFileSync(target,body,{flag:'wx',mode:0o600})
    }
    const stat=fs.lstatSync(target)
    assert(stat.isFile()&&stat.nlink===1&&fs.readFileSync(target,'utf8')===body,'本机摘要有独立修改，请核对')
  }
}
const previous=()=>fs.existsSync(manifest())?JSON.parse(fs.readFileSync(manifest(),'utf8')):{}

export function checkMirror(docs){
  const old=previous()
  assert.deepEqual(Object.keys(old).sort(),Object.keys(docs).sort(),'摘要集合已变化，请先 build')
  for(const [p,text] of Object.entries(docs)){
    assert(managed(p)&&old[p]===hash(text)&&hash(fs.readFileSync(file(p)))===old[p],'本地摘要与预览不同，请核对后 build')
  }
}

export function writeMirror(docs){
  const old=previous(), next={}
  const writes=[],retired=[]
  const root=libraryFile()
  assert(!fs.existsSync(root)||fs.statSync(root).isDirectory(),'library 必须为普通目录')
  if(!fs.existsSync(manifest())&&fs.existsSync(root))assert(!fs.readdirSync(root).length,'已有 library，请另存并移走后重试')
  if(!fs.existsSync(root)){
    fs.mkdirSync(root,{mode:0o700})
    fs.writeFileSync(path.join(root,'.gitignore'),'*\n',{flag:'wx',mode:0o600})
  }
  // 先核对全部受管页面，不覆盖手工修改，不遍历或上传额外文件。
  for(const p of new Set([...Object.keys(old),...Object.keys(docs)])){
    assert(managed(p),'未受管路径')
    const target=file(p), exists=fs.existsSync(target)
    const prior=exists?hash(fs.readFileSync(target)):undefined
    if(Object.hasOwn(docs,p))next[p]=hash(docs[p])
    if(prior===next[p])continue
    assert(prior===old[p],'本地摘要有手工编辑或缺失，请先核对 '+p)
    if(next[p])writes.push(p)
    else retired.push(p)
  }
  for(const p of writes){
    const target=file(p)
    fs.mkdirSync(path.dirname(target),{recursive:true})
    atomic(target,docs[p])
  }
  for(const p of retired){
    const dest=inside('retired/'+old[p]+'.md')
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    if(!fs.existsSync(dest))fs.copyFileSync(file(p),dest,fs.constants.COPYFILE_EXCL)
    assert(hash(fs.readFileSync(dest))===old[p]&&hash(fs.readFileSync(file(p)))===old[p])
    fs.unlinkSync(file(p))
  }
  atomic(manifest(),JSON.stringify(next))
}
