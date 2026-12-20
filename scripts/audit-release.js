// 检查待发行树。仅输出相对文件名和错误种类，不输出可能敏感的正文。
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

const root=process.argv[2]?path.resolve(process.argv[2]):fileURLToPath(new URL('../',import.meta.url))
const sourceOnly=['.gitattributes','.gitignore','.github/workflows/check.yml','scripts/audit-release.js','test/cli.test.js']
const shared=['CHANGELOG.md','CONTRIBUTING.md','LICENSE','package.json','README_EN.md','README.md','SECURITY.md',
  'adapters/codex.md','adapters/dsh.md','bin/research-memory.js','docs/assistants.md','docs/cli.md','docs/release.md',
  'examples/demo.js','examples/README.md','examples/teaching.json','skills/research-memory/SKILL.md',
  'skills/research-memory/agents/openai.yaml','src/files.js','src/github.js','src/snapshot.js','src/store.js',
  'src/views.js','src/setup.js','src/projects.mjs','adapters/project.md','templates/record.json']
const isPack=process.argv[3]==='--package'
const allowed=new Set(isPack?shared:[...shared,...sourceOnly])
const found=new Set()
function walk(relative=''){
  const dir=path.join(root,relative)
  for(const ent of fs.readdirSync(dir,{withFileTypes:true})) {
    if(!relative && !process.argv[2] && (['.git','.checks'].includes(ent.name)||ent.name.startsWith('research-demo-')))continue
    const name=relative?relative+'/'+ent.name:ent.name
    assert(!ent.isSymbolicLink(), '禁止链接 '+name)
    if(ent.isDirectory()){
      assert([...allowed].some(f=>f.startsWith(name+'/')), '目录不在清单 '+name)
      walk(name)
    }else{
      assert(ent.isFile() && allowed.has(name),'文件不在清单 '+name)
      found.add(name)
    }
  }
}
walk()
assert.deepEqual(found,allowed,'发行清单不一致')
const privacy=[
  ['个人路径',/[A-Za-z]:[\\/]Users[\\/]|\/(?:Users|home)\/[\w.-]+\/|(?:[a-z]:\\|\\\\)[\p{L}\p{N}_. -]{1,100}\\/iu],
  ['访问凭据',/gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[a-z0-9_]{20,}|sk-[a-z0-9_-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/i],
  ['账号或会话',/wxid_[a-z0-9]+|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/i],
  ['长编号',/\b(?:1[3-9]\d{9}|\d{17}[\dXx]|[a-f0-9]{40,64})\b/],
  ['二进制或编码异常',/\x00|\uFFFD/]
]
let links=0
for(const name of found) {
  const text=fs.readFileSync(path.join(root,name),'utf8')
  for (const [label,re] of privacy)assert(!re.test(text),label+' '+name)
  if(name.endsWith('.json'))JSON.parse(text)
  if(name.endsWith('.md'))for(const m of text.matchAll(/\]\(([^)\s]+)\)/g)){
    const ref=m[1].split('#')[0]
    if(!ref || ref.startsWith('https://'))continue
    const link=path.posix.normalize(path.posix.join(path.posix.dirname(name),ref))
    assert(found.has(link),'链接缺少目标 '+name+' '+link)
    links++
  }
}
const readme=fs.readFileSync(path.join(root,'README.md'),'utf8')
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'))).license,'MIT')
assert.deepEqual(fs.readFileSync(path.join(root,'LICENSE')),fs.readFileSync(new URL('../LICENSE',import.meta.url)))
for (const page of ['README.md','README_EN.md']) assert(fs.readFileSync(path.join(root,page),'utf8').includes('](LICENSE)'))
assert(readme.includes('mermaid') && readme.includes('flowchart TD'))
console.log('清单与模式扫描通过',found.size,'个文件，',links,'个相对链接。仍须人工核对披露范围。')
