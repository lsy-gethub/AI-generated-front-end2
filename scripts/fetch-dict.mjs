// 从 CC-CEDICT（公开词典数据，CC BY-SA 4.0）下载并解析词条，
// 生成 public/data/words.json，格式为 [[简体, 繁体, 英文释义], ...]
import { gunzipSync } from 'node:zlib'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const URL = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outFile = join(root, 'public', 'data', 'words.json')
const cacheFile = join(root, 'scripts', '.cache', 'cedict.txt')

// 保留全部通过过滤的词条（约 10 万条）
const MAX_ENTRIES = 120000
// 只保留较短的中文词条，保证展示与搜索体验
const MAX_ZH_LEN = 6
// 跳过非独立词条的释义
const SKIP_GLOSS = /^(variant of|old variant|see |surname |abbr\.|erhua|archaic)/i

let text
if (existsSync(cacheFile)) {
  console.log('使用本地缓存 scripts/.cache/cedict.txt')
  text = readFileSync(cacheFile, 'utf8')
} else {
  console.log('下载 CC-CEDICT ...')
  const res = await fetch(URL)
  if (!res.ok) throw new Error(`下载失败: HTTP ${res.status}`)
  const buf = gunzipSync(Buffer.from(await res.arrayBuffer()))
  text = buf.toString('utf8')
  mkdirSync(dirname(cacheFile), { recursive: true })
  writeFileSync(cacheFile, text)
}
console.log(`共 ${text.split('\n').length} 行`)

const entries = []
const seen = new Set()

for (const rawLine of text.split('\n')) {
  const line = rawLine.trim()
  if (!line || line.startsWith('#')) continue
  // 格式: 繁体 简体 [pin1 yin1] /释义1/释义2/
  const m = line.match(/^(\S+)\s+(\S+)\s+\[[^\]]*\]\s+\/(.+)\/$/)
  if (!m) continue
  const [, trad, simp, glossRaw] = m
  if (simp.length > MAX_ZH_LEN) continue
  const glosses = glossRaw.split('/').filter(Boolean)
  if (!glosses.length || SKIP_GLOSS.test(glosses[0])) continue
  let eng = glosses[0].trim()
  if (!eng || eng.length > 60) continue
  const key = simp + '|' + trad
  if (seen.has(key)) continue
  seen.add(key)
  entries.push([simp, trad, eng])
  if (entries.length >= MAX_ENTRIES) break
}

// 把“单英文词”词条排到前面，首页轮播与轨道取词更干净
const singleWord = /^[A-Za-z][A-Za-z' -]*$/
entries.sort((a, b) => {
  const as = singleWord.test(a[2]) && !a[2].includes(' ') ? 0 : 1
  const bs = singleWord.test(b[2]) && !b[2].includes(' ') ? 0 : 1
  return as - bs || a[0].length - b[0].length
})

mkdirSync(dirname(outFile), { recursive: true })
writeFileSync(outFile, JSON.stringify(entries))
const mb = (Buffer.byteLength(JSON.stringify(entries)) / 1024 / 1024).toFixed(2)
console.log(`已写出 ${entries.length} 条词条 -> public/data/words.json (${mb} MB)`)
