import assert from 'node:assert/strict'
import fs from 'node:fs'
import { inside, atomic, hash, problems, hub } from './files.js'
import {libraryPages} from './library.js'
import {writeMirror,localSummaries} from './mirror.js'

const titles={summary:'进度',rule:'规则',scope:'范围',method:'处理方法',check:'验证',change:'本次变化',next:'限制与下一步'}
const labels={current:'现行',parallel:'平行',history:'历史',trial:'试算',delivery:'交付'}
export function validateShare(s) {
  assert(s && typeof s==='object' && !Array.isArray(s) && s.title && s.summary && s.rule, '公开摘要须有 title、summary、rule')
  for (const [key,value] of Object.entries(s)) {
    assert(key==='title' || Object.hasOwn(titles,key),'非白名单字段')
    assert(typeof value==='string' && !/(?:姓名|纳税人识别号|联系电话|银行卡号|企业名称|统一社会信用代码|个人邮箱|法定代表人|详细地址|accountnumber|fullname)[为是:=]\S|%2f|%5c|\.(?:zip|7z|rar|parquet|xlsm|sav|dta|csv|xlsx)\b/iu.test(value.normalize('NFKC').replace(/\s/gu,'')),'共享字段疑似包含身份明细或文件引用')
    assert(typeof value==='string' && value.trim() && value.length<=300 &&
      !/[\p{C}\p{Zl}\p{Zp}<>|#@[\]\\/{}*~]|\x60|\d{9}|[a-z0-9_-]{30}|https?:|www\.|(?:^|\s)\S+\.(?:csv|dta|xlsx|json|pdf|py|log)\b|bearer|secret|token|api.?key|github_pat|gh[pousr]_|password|身份证|密码|手机号|密钥|住址/iu.test(value.normalize('NFKC')),
      '摘要字段 '+key+' 可能包含路径、标记或敏感信息，请人工复核。单位可写为“每小时几篇”，不要使用斜线。')
  }
}

function titleFor(r,name) {
  return name+' · 第'+r.edition+'版 · '+labels[r.stage]
}
function trace(id) {
  return ['<details><summary>追溯信息</summary>','','内部记录 v'+id,'','</details>','']
}
// 远端只使用经审核的共享字段。禁止用本地事项名补全未共享的引用。
export function pages(rows, risk, paired=false) {
  const publicRows=rows.filter(r=>r.share)
  if(hub)assert(!publicRows.some(r=>hub.privateTopics.includes(r.topic)||hub.restricted?.has(r.topic)),'已有摘要与本机隐私规则冲突，暂停同步')
  const byId=new Map(publicRows.map(r=>[r.id,r]))
  const progress=['# 研究进度',''], rules=['# 数据处理规则','']
  // 私库仅汇总已获准的条目，不含本地主题、文件数或未授权记录。
  if(publicRows.length)progress.push('已共享 '+publicRows.length+' 项，来源或上游待复核 '+publicRows.filter(r=>risk.has(r.id)).length+' 项。','')
  const docs={}
  for (const r of publicRows) {
    assert(!r.localOnly,'仅本地事项禁止导出')
    const s=r.share
    validateShare(s)
    const id=r.id
    const line=titleFor(r,s.title)+(risk.has(id)?' · 待复核':'')
    const name='items/v'+id+'.md'
    progress.push('## ['+line+']('+name+')','',s.summary,'',s.next || '','')
    rules.push('## ['+line+']('+name+')','',s.rule,'')
    const body=['# '+line,'']
    for (const [field,label] of Object.entries(titles)) if(s[field]) body.push('## '+label,'',s[field],'')
    const refs=r.depends.map(id=>byId.get(id)).filter(Boolean).map(p=>'['+titleFor(p,p.share.title)+'](v'+p.id+'.md)')
    if (refs.length) body.push('引用 '+refs.join(' · '),'')
    body.push(...trace(id))
    docs[name]=body.join('\n')
  }
  if(paired){
    // 只传递核准的摘要、固定分类与已公开的内部引用，禁止展开完整记录。
    const safe=publicRows.map(r=>({
      id:r.id,edition:r.edition,topic:'摘要',item:r.share.title,
      summary:r.share.summary,rule:r.share.rule,next:r.share.next,
      tags:r.tags,depends:r.depends.filter(id=>byId.has(id))
    }))
    const sections=libraryPages(safe,risk)
    for(const [file,body] of Object.entries(sections)){
      docs[file.replace('library/','sections/')]=body
    }
    progress.splice(2,0,'[六栏知识库](sections/README.md) · [处理规则](rules.md)','')
  }
  return {'README.md':progress.join('\n'),'rules.md':rules.join('\n'),...docs}
}

export function render(rows, tags, library=false) {
  const risk=problems(rows)
  const byId=new Map(rows.map(r=>[r.id,r]))
  const names=new Map()
  for (const t of tags) names.set(t.version,[...(names.get(t.version)||[]),t.name])
  const docs={},index=['# 本地研究进度','','仅在本地使用。由记录自动生成。',''],rules=['# 数据处理规则','']
  if(rows.length){
    index.push('## 研究项目健康总览','','|主题|当前成果|已登记文件的成果|来源或上游待复核|','|---|---:|---:|---:|')
    for(const [topic,items] of Object.entries(Object.groupBy(rows,r=>r.topic))){
      const name=topic.replace(/[|\r\n]/g,' ')
      index.push('|'+[name,items.length,items.filter(r=>r.files.length).length,items.filter(r=>risk.has(r.id)).length].join('|')+'|')
    }
    index.push('','文件登记情况不代表研究结论已通过验证。','','[数据资源与处理规则总目录](rules.md)','')
    const downstream=new Map()
    for(const r of rows)for(const id of r.depends){
      if(!downstream.has(id))downstream.set(id,new Set())
      downstream.get(id).add(r.id)
    }
    const cell=value=>String(value).replace(/[|\r\n]/g,' ').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('[','&#91;').replaceAll(']','&#93;')
    const ref=r=>'['+cell(r.topic+' · '+titleFor(r,r.item))+'](items/v'+r.id+'.md)'
    const scoped=rows.filter(r=>r.direction&&r.direction!=='公共')
    if(scoped.length){
      index.push('## 研究方向','','|总项目|方向|成果数|来源或上游待复核|最近成果|','|---|---|---:|---:|---|')
      for(const [topic,group] of Object.entries(Object.groupBy(scoped,r=>r.topic))){
        for(const [direction,items] of Object.entries(Object.groupBy(group,r=>r.direction))){
          const latest=items.reduce((a,b)=>a.id>b.id?a:b)
          index.push('|'+[cell(topic),cell(direction),items.length,items.filter(r=>risk.has(r.id)).length,ref(latest)].join('|')+'|')
        }
      }
      index.push('','仅列已指定方向的成果。公共资料和未分类成果保留在主题下。','')
    }
    rules.push('## 数据资源与处理规则总目录','','仅列当前事项。下游数量按已登记的直接和间接引用去重，旧版引用保留在原版。','','|成果|用途标签|来源文件数|处理规则|下游数|来源或上游|','|---|---|---:|---|---:|---|')
    for(const r of rows){
      const affected=new Set(downstream.get(r.id))
      for(const id of affected)for(const child of downstream.get(id)||[])affected.add(child)
      rules.push('|'+[ref(r),cell(r.tags.join('、')||'未标注'),r.files.length,cell(r.rule||'未登记'),affected.size,risk.has(r.id)?'待复核':'未标记异常'].join('|')+'|')
    }
    rules.push('','## 按主题查找相同规则','')
    for(const [topic,items] of Object.entries(Object.groupBy(rows.filter(r=>r.rule),r=>r.topic))){
      rules.push('### '+cell(topic),'')
      for(const [rule,linked] of Object.entries(Object.groupBy(items,r=>r.rule.trim().normalize('NFC')))){
        rules.push('- '+cell(rule)+' · '+linked.map(ref).join('、'))
      }
      rules.push('')
    }
  }
  for (const r of rows) {
    const title=r.topic+' · '+titleFor(r,r.item)+(risk.has(r.id)?' · 待复核':'')
    const name='items/v'+r.id+'.md'
    index.push('## ['+title+']('+name+')','',r.summary,'',r.next,'')
    if (r.rule) rules.push('## ['+title+']('+name+')','',r.rule,'')
    const lines=['# '+title,'','研究版本 '+(names.get(r.id)?.join('、')||'未命名'),'']
    if(r.direction)lines.push('研究方向　'+r.direction,'')
    for (const [k,label] of Object.entries({...titles,lesson:'可复用经验'})) if(r[k]) lines.push('## '+label,'',r[k],'')
    if (r.previous) lines.push('替代同一事项第'+(r.edition-1)+'版','')
    if (r.depends.length) lines.push('引用 '+r.depends.map(v=>{
      const p=byId.get(v)
      return p?'['+p.topic+' · '+titleFor(p,p.item)+'](v'+v+'.md)':'原依据 v'+v+' 已被替代，请复核'
    }).join('、'),'')
    lines.push(...trace(r.id))
    for (const f of r.files) lines.push('- '+f.path+' · SHA-256 '+f.sha)
    docs[name]=lines.join('\n')+'\n'
  }
  if(library){
    index.splice(4,0,'[科研知识库](library/README.md)','')
    Object.assign(docs,libraryPages(rows,risk))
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
    if(name.startsWith('library/'))fs.mkdirSync(inside('views/'+name.slice(0,name.lastIndexOf('/'))),{recursive:true})
    atomic(file,body)
  }
  atomic(manifest,JSON.stringify(next))
  if(library==='paired'){
    writeMirror(pages(rows,risk,true))
    localSummaries(rows,true)
  }
  return { pages:Object.keys(next).length, warnings:risk.size,...(library?{library:hub?inside('views/library/README.md'):'.research-memory/views/library/README.md'}:{}) }
}
