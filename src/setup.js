import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {inside, local} from './files.js'
import {templates} from './library.js'

// 仅安装随发行包提供的运行文件，不遍历用户目录，也不替换已有文件。
const runtime = [
  'src/library.js',...templates,
  'LICENSE','package.json','bin/research-memory.js',
  'src/files.js','src/github.js','src/snapshot.js','src/store.js','src/views.js','src/setup.js',
  'src/projects.mjs','skills/research-memory/SKILL.md','adapters/project.md'
]
function matches(target, data) {
  const stat = fs.lstatSync(target, {throwIfNoEntry:false})
  if (!stat) return false
  assert(stat.isFile(), '目标必须是普通文件')
  return stat.size === data.length && fs.readFileSync(target).equals(data)
}

export function setup() {
  const rules = local('AGENTS.md')
  const source = name => fs.readFileSync(new URL('../'+name, import.meta.url))
  const instructions = source('adapters/project.md')
  const files = runtime.map(name=>{
    const target = inside('tool/'+name)
    const data = source(name)
    const installed = matches(target, data)
    assert(installed || !fs.existsSync(target), '项目工具文件有差异，已保留原文件，请核对 '+name)
    return {target,data,installed}
  })
  for (const {target,data,installed} of files) if (!installed) {
    fs.mkdirSync(path.dirname(target), {recursive:true})
    fs.writeFileSync(target, data, {flag:'wx'})
  }
  const existing = fs.existsSync(rules)
  const same = matches(rules, instructions)
  if (!existing) fs.writeFileSync(rules, instructions, {flag:'wx'})
  const merge = existing && !same
  return {
    instructions:merge?'merge-required':same?'unchanged':'created',
    command:'node .research-memory/tool/bin/research-memory.js',
    next:merge?'保留了原 AGENTS.md。请审核并手动合并 .research-memory/tool/adapters/project.md 后重新打开项目。':
      '请在支持读取 AGENTS.md 的助手中重新打开当前目录，完成首个任务后检查 audit 和 status。'
  }
}
