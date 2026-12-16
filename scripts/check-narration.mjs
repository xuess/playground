#!/usr/bin/env node
/**
 * 旁白完整性 & 一致性检查（零依赖，构建前自动运行）。
 *
 * 校验：
 *  1. src/lib/narration-lines.json 中每条台词都有对应指纹的 mp3 文件；
 *  2. manifest.json 与登记表、实际文件一致，没有缺失、过期或孤儿文件；
 *  3. 音频时长在正常范围内（拦截 TTS 偶发的超长/空音频）；
 *  4. 源码里 sayGroup('...') / useNarration('前缀', '开场组') 引用的组都存在。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const LINES_FILE = join(ROOT, 'src', 'lib', 'narration-lines.json')
const OUT_DIR = join(ROOT, 'public', 'narration')
const MANIFEST_FILE = join(OUT_DIR, 'manifest.json')

const errors = []

function speechHash(text) {
  const normalized = (text || '').normalize('NFKC')
  let h1 = 0x811c9dc5
  let h2 = 0xc2b2ae3d
  for (const ch of normalized) {
    if (/\s/u.test(ch) || /[\p{P}\p{Z}]/u.test(ch)) continue
    const cp = ch.codePointAt(0)
    h1 = Math.imul(h1 ^ cp, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ ((cp + 0x9e3779b9) >>> 0), 0x85ebca6b) >>> 0
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')
}

function durationBounds(text) {
  const chars = [...(text || '')].filter((ch) => !/\s/u.test(ch)).length
  return [0.35, Math.max(18, chars * 0.85 + 4)]
}

function collectSourceFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectSourceFiles(full))
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(full)
  }
  return out
}

if (!existsSync(LINES_FILE)) {
  console.error('✗ 找不到 src/lib/narration-lines.json')
  process.exit(1)
}
if (!existsSync(MANIFEST_FILE)) {
  console.error('✗ 找不到 public/narration/manifest.json')
  process.exit(1)
}

const data = JSON.parse(readFileSync(LINES_FILE, 'utf8'))
const manifest = JSON.parse(readFileSync(MANIFEST_FILE, 'utf8'))
const entries = manifest.entries || {}
const voices = data.voices || {}
const groups = data.lines || {}

const expected = new Map()
for (const [gid, group] of Object.entries(groups)) {
  if (!voices[group.character]) errors.push(`组 ${gid} 使用了未登记音色的角色 ${group.character}`)
  for (const text of group.texts || []) {
    if (!text || !text.trim()) continue
    const hash = speechHash(text)
    const key = `${group.character}:${hash}`
    const file = `narration/${group.character}_${hash}.mp3`
    if (!expected.has(key)) expected.set(key, { group: gid, character: group.character, hash, text, file })
  }
}

let totalBytes = 0
const expectedFiles = new Set()
for (const [key, item] of expected) {
  expectedFiles.add(item.file.replace(/^narration\//, ''))
  const fpath = join(OUT_DIR, `${item.character}_${item.hash}.mp3`)
  if (!existsSync(fpath)) {
    errors.push(`缺少音频：${item.file}（${item.group}）`)
    continue
  }
  const size = statSync(fpath).size
  totalBytes += size
  if (size <= 1024) errors.push(`音频文件过小：${item.file}（${size} 字节）`)

  const rec = entries[key]
  if (!rec) {
    errors.push(`manifest 缺少条目：${key}（${item.group}）`)
    continue
  }
  if (rec.status !== 'generated') errors.push(`manifest 状态不是 generated：${key} → ${rec.status}`)
  if (rec.file !== item.file) errors.push(`manifest 文件路径不一致：${key} → ${rec.file}，期望 ${item.file}`)
  if (rec.text !== item.text) errors.push(`manifest 文案不一致：${key}（${item.group}）`)
  if (rec.character !== item.character) errors.push(`manifest 角色不一致：${key}`)
  if (rec.voice !== voices[item.character]) errors.push(`manifest 音色不一致：${key}`)
  const duration = Number(rec.durationSec)
  const [lo, hi] = durationBounds(item.text)
  if (!Number.isFinite(duration) || duration < lo || duration > hi) {
    errors.push(`音频时长异常：${item.file}（${duration}s，期望 ${lo.toFixed(1)}–${hi.toFixed(1)}s，${item.group}）`)
  }
}

for (const key of Object.keys(entries)) {
  if (!expected.has(key)) errors.push(`manifest 有未登记/过期条目：${key}`)
}

const actualFiles = readdirSync(OUT_DIR).filter((name) => name.endsWith('.mp3'))
for (const name of actualFiles) {
  if (!expectedFiles.has(name)) errors.push(`发现孤儿音频：narration/${name}`)
}

// 源码引用校验：sayGroup / useNarration 里的字面量组名与前缀必须存在。
const allGroupIds = Object.keys(groups)
for (const file of collectSourceFiles(join(ROOT, 'src'))) {
  const source = readFileSync(file, 'utf8')
  const rel = relative(ROOT, file)
  for (const match of source.matchAll(/sayGroup\(([^)]*)\)/g)) {
    for (const lit of match[1].matchAll(/['"]([^'"]+)['"]/g)) {
      const token = lit[1]
      if (!token.includes('_') || token.endsWith('_')) continue
      if (!groups[token]) errors.push(`${rel} 引用了不存在的旁白组：${token}`)
    }
  }
  for (const match of source.matchAll(/useNarration\(([^)]*)\)/g)) {
    for (const lit of match[1].matchAll(/['"]([^'"]+)['"]/g)) {
      const token = lit[1]
      if (token.endsWith('_')) {
        if (!allGroupIds.some((id) => id.startsWith(token))) errors.push(`${rel} 的旁白前缀没有对应组：${token}`)
      } else if (token.includes('_') && !groups[token]) {
        errors.push(`${rel} 引用了不存在的旁白组：${token}`)
      }
    }
  }
}

if (errors.length) {
  console.error(`✗ 旁白检查失败（${errors.length} 项）：`)
  for (const err of errors.slice(0, 40)) console.error(`  - ${err}`)
  if (errors.length > 40) console.error(`  … 另有 ${errors.length - 40} 项`)
  process.exit(1)
}

console.log(
  `✅ 旁白检查通过：${Object.keys(groups).length} 组 / ${expected.size} 条 / ${actualFiles.length} 个音频（${(totalBytes / 1048576).toFixed(1)} MB）`,
)
