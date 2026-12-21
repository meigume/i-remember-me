import fs from 'node:fs'

const sections={
  论文知识图谱:'graph',论文精读:'reading',文献脉络:'literature',
  研究想法:'ideas',研究项目:'projects',数据资源:'data'
}
const paths=['README.md',...Object.values(sections).map(s=>s+'/README.md')]
export const templates=paths.map(p=>'templates/library/'+p)
const template=p=>fs.readFileSync(new URL('../templates/library/'+p,import.meta.url),'utf8').trimEnd()
const title=r=>r.topic+' · '+r.item+' · 第'+r.edition+'版'
const link=r=>'['+title(r)+'](../../items/v'+r.id+'.md)'
const plain=s=>s.replace(/[^\p{L}\p{N} ，。？！、：；（）-]/gu,c=>'&#'+c.codePointAt(0)+';')

export function libraryPages(rows,risk){
  const groups=new Map(Object.keys(sections).map(s=>[s,[]]))
  for(const r of rows){
    const labels=r.tags.filter(t=>groups.has(t)&&t!=='论文知识图谱')
    for(const label of labels.length?labels:['研究项目'])groups.get(label).push(r)
  }
  const readings=new Map(groups.get('论文精读').map(r=>[r.id,r]))
  const graph=['```mermaid','flowchart LR']
  for(const r of readings.values()){
    graph.push('    p'+r.id+'(("'+r.item.replace(/[^\p{L}\p{N} ._-]/gu,' ')+'"))')
    graph.push('    click p'+r.id+' href "../../items/v'+r.id+'.md"')
  }
  // 仅在两篇当前论文、关系说明和依据均有效时画无向边，避免暗示因果方向。
  for(const r of groups.get('文献脉络')){
    if(!r.tags.includes('已核关系')||!r.rule||risk.has(r.id)||r.depends.length!==2)continue
    const [a,b]=r.depends
    if(!readings.has(a)||!readings.has(b)||risk.has(a)||risk.has(b))continue
    graph.push('    p'+a+' ---|"'+r.item.replace(/[^\p{L}\p{N} ._-]/gu,' ')+'"| p'+b)
    groups.get('论文知识图谱').push(r)
  }
  graph.push('```')
  const docs={},home=[template('README.md'),'']
  for(const [label,dir] of Object.entries(sections)){
    const file=dir+'/README.md',items=groups.get(label)
    const count=dir==='graph'?readings.size+' 篇 · '+items.length+' 条关系':items.length+' 项'
    home.push('- ['+label+']('+file+') · '+count)
    const lines=[template(file),'','[返回知识库](../README.md)','']
    if(dir==='graph'&&readings.size){
      lines.push(...graph,'','## 论文入口','')
      for(const r of readings.values())lines.push('- '+link(r)+(risk.has(r.id)?' · 待复核':''))
      lines.push('','## 关系依据','')
    }
    if(!items.length)lines.push('暂无记录。')
    for(const r of items){
      lines.push('### '+link(r)+(risk.has(r.id)?' · 待复核':''),'',plain(r.summary),'')
      if(r.rule)lines.push('依据与口径　'+plain(r.rule),'')
      if(r.next)lines.push('下一步　'+plain(r.next),'')
    }
    docs['library/'+file]=lines.join('\n')+'\n'
  }
  docs['library/README.md']=home.join('\n')+'\n'
  return docs
}
