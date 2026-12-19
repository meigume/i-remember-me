import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

export const home = '.research-memory'
export const root = process.cwd()
export const hash = text => createHash('sha256').update(text).digest('hex')
export const json = value => JSON.stringify(value, null, 2) + '\n'
export const safeName = name => {
  assert(typeof name === 'string' && /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,70}$/u.test(name)
    && !/[. ]$/.test(name) && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name), '名称只能使用文字、数字、空格、点、短横线或下划线')
  return name
}

// 所有路径相对项目根。不能通过路径拼接、链接、设备名或隐藏目录越界。
export function local(relative, internal = false) {
  assert(typeof relative === 'string' && relative.length <= 500 && !/[<>:"\\|?*\p{C}]/u.test(relative), '请使用项目内相对路径和正斜线')
  const parts = relative.split('/')
  assert(internal ? parts[0] === home : !parts[0].startsWith('.'), '目录范围不允许')
  let file = root
  for (const [i, part] of parts.entries()) {
    if (!internal || i > 0) {
      assert(part && !part.startsWith('.') && !/[. ]$/.test(part) &&
        !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part), '目录名不安全')
    }
    file = path.join(file, part)
    const stat = fs.lstatSync(file, { throwIfNoEntry: false })
    assert(!stat || !stat.isSymbolicLink(), '不支持链接或目录联接')
  }
  return file
}

export const inside = name => local(home + '/' + name, true)
export function evidence(relative) {
  assert(!/(^|\/)(node_modules|credentials?|secrets?|vault|id_rsa|passwords?)([./]|$)/i.test(relative)
    && /\.(csv|tsv|xlsx?|dta|sav|parquet|feather|rds|md|tex|txt|json|do|r|py|[cm]?js|sql|pdf|rtf|docx|png|svg)$/i.test(relative), '来源文件名或类型不受支持，请核对 files 中的名称和后缀')
  const file = local(relative)
  const before = fs.statSync(file, { bigint: true })
  assert(before.isFile(), '来源必须是普通文件')
  const sha = digestFile(file)
  const after = fs.statSync(file, { bigint: true })
  assert(before.size === after.size && before.mtimeNs === after.mtimeNs && before.ino === after.ino, '核对期间来源已改变')
  return { path: relative, bytes: String(before.size), sha }
}

export function digestFile(file) {
  const h = createHash('sha256')
  const fd = fs.openSync(file, 'r')
  try {
    const buffer = Buffer.allocUnsafe(1024 * 1024)
    let n
    while ((n = fs.readSync(fd, buffer)) > 0) h.update(buffer.subarray(0, n))
    return h.digest('hex')
  } finally { fs.closeSync(fd) }
}

export function atomic(file, content) {
  const tmp = path.join(path.dirname(file), 'writing-' + randomUUID())
  fs.writeFileSync(tmp, content, { flag: 'wx', mode: 0o600, flush: true })
  fs.renameSync(tmp, file)
}

export function readInput(file) {
  const input = fs.readFileSync(file === '-' ? 0 : local(file), 'utf8')
  assert(input.length <= 65536, '只接收短记录')
  try { return JSON.parse(input.replace(/^\uFEFF/, '')) }
  catch { throw Error('输入必须是 UTF-8 JSON') }
}

export function problems(records) {
  const seen = new Map()
  const current = new Set(records.map(r => r.id))
  const risk = new Map()
  for (const r of records.slice().sort((a,b) => a.id-b.id)) {
    const reasons = []
    for (const f of r.files) {
      if (!seen.has(f.path)) {
        try { seen.set(f.path, evidence(f.path).sha) }
        catch (err) {
          seen.set(f.path, err.code === 'ENOENT' ? 'missing' : 'unavailable')
        }
      }
      const now = seen.get(f.path)
      if (now !== f.sha) reasons.push({ file: f.path, issue: now.length === 64 ? 'changed' : now })
    }
    for (const id of r.depends) {
      if (!current.has(id) || risk.has(id)) reasons.push({ upstream: id, issue: current.has(id) ? 'review' : 'replaced' })
    }
    if (reasons.length) risk.set(r.id, reasons)
  }
  return risk
}
