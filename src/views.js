import assert from 'node:assert/strict'
import fs from 'node:fs'
import { inside, atomic, hash, problems } from './files.js'

const titles={summary:'进度',rule:'规则',scope:'范围',check:'验证',next:'限制与下一步'}
const labels={current:'现行',parallel:'平行',history:'历史',trial:'试算',delivery:'交付'}
export function validateShare(s) {
  assert(s && typeof s==='object' && !Array.isArray(s) && s.title && s.summary && s.rule, '公开摘要须有 title、summary、rule')
  for (const [key,value] of Object.entries(s)) {
    assert(key==='title' || Object.hasOwn(titles,key),'非白名单字段')
    assert(typeof value==='string' && value.trim() && value.length<=300 &&
      !/[\p{C}\p{Zl}\p{Zp}<>|#@[\]\\/{}*~]|\x60|\d{9}|[a-z0-9_-]{30}|https?:|www\.|(?:^|\s)\S+\.(?:csv|dta|xlsx|json|pdf|py|log)\b|bearer|secret|token|api.?key|github_pat|gh[pousr]_|password|身份证|密码|手机号|密钥|住址/iu.test(value.normalize('NFKC')),
      '共享字段可能包含路径、标记或敏感信息，请人工复核')
  }
}

// 永远从明确选择的共享字段生成远端文档。状态、编号与依赖是唯一的系统元数据。
export function pages(rows, risk) {
  const publicRows=rows.filter(r=>r.share)
  const progress=['# 研究进度',''], rules=['# 数据处理规则','']
  const docs={}
  for (const r of publicRows) {
    const s=r.share
    validateShare(s)
    const id=r.id
    const line=s.title+' · v'+id+' · '+labels[r.stage]+(risk.has(id)?' · 待复核':'')
    const name='items/v'+id+'.md'
    progress.push('## ['+line+']('+name+')','',s.summary,'',s.next || '','')
    rules.push('## ['+line+']('+name+')','',s.rule,'')
    const body=['# '+line,'']
    for (const [field,label] of Object.entries(titles)) if(s[field]) body.push('## '+label,'',s[field],'')
    const refs=publicRows.filter(p=>r.depends.includes(p.id)).map(p=>'[v'+p.id+'](v'+p.id+'.md)')
    if (refs.length) body.push('引用 '+refs.join(' · '),'')
    docs[name]=body.join('\n')
  }
  return {'README.md':progress.join('\n'),'rules.md':rules.join('\n'),...docs}
}

export function render(rows, tags) {
  const risk=problems(rows)
  const names=new Map()
  for (const t of tags) names.set(t.version,[...(names.get(t.version)||[]),t.name])
  const docs={},index=['# 本地研究进度','','仅在本地使用。由记录自动生成。',''],rules=['# 数据处理规则','']
  for (const r of rows) {
    const title=r.topic+' · '+r.item+' · v'+r.id+' · '+labels[r.stage]+(risk.has(r.id)?' · 待复核':'')
    const name='items/v'+r.id+'.md'
    index.push('## ['+title+']('+name+')','',r.summary,'',r.next,'')
    if (r.rule) rules.push('## ['+title+']('+name+')','',r.rule,'')
    const lines=['# '+title,'','研究版本 '+(names.get(r.id)?.join('、')||'未命名'),'']
    for (const [k,label] of Object.entries({...titles,lesson:'可复用经验'})) if(r[k]) lines.push('## '+label,'',r[k],'')
    if (r.previous) lines.push('替代 v'+r.previous,'')
    if (r.depends.length) lines.push('引用 '+r.depends.map(v=>'v'+v).join('、'),'')
    for (const f of r.files) lines.push('- '+f.path+' · SHA-256 '+f.sha)
    docs[name]=lines.join('\n')+'\n'
  }
  docs['README.md']=index.join('\n')
  docs['rules.md']=rules.join('\n')
  fs.mkdirSync(inside('views/items'),{recursive:true})
  const manifest=inside('views/manifest.json')
  const old=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest,'utf8')):{}
  const next={}
  for (const [name,body] of Object.entries(docs)) {
    const file=inside('views/'+name)
    next[name]=hash(body)
    if(fs.existsSync(file)){
      const prior=hash(fs.readFileSync(file))
      if(prior===next[name])continue
      assert.equal(prior,old[name],'生成页有手工编辑，先另存再移走该页')
    }
    atomic(file,body)
  }
  atomic(manifest,JSON.stringify(next))
  return { pages:Object.keys(next).length, warnings:risk.size }
}
