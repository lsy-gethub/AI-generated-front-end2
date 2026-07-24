// 词典数据加载与三语搜索
let cache = null

export async function loadWords() {
  if (cache) return cache
  const res = await fetch(`${import.meta.env.BASE_URL}data/words.json`)
  if (!res.ok) throw new Error(`词典数据加载失败: HTTP ${res.status}`)
  const raw = await res.json()
  cache = raw.map(([s, t, e]) => ({ s, t, e }))
  return cache
}

// 判断输入属于哪种语言：含 CJK 字符视为中文，否则视为英文
export function detectLang(q) {
  return /[一-鿿㐀-䶿豈-﫿]/.test(q) ? 'zh' : 'en'
}

/**
 * 三语搜索：任一语言输入，返回带匹配来源标注的结果。
 * 中文匹配简体/繁体包含；英文按 整词 > 词首 > 包含 排序。
 */
export function searchWords(words, query, limit = 100) {
  const q = query.trim()
  if (!q) return []
  const lang = detectLang(q)
  const out = []
  if (lang === 'zh') {
    for (const w of words) {
      const hitS = w.s.includes(q)
      const hitT = w.t.includes(q)
      if (!hitS && !hitT) continue
      let score = 0
      if (w.s === q || w.t === q) score = 2
      else if (w.s.startsWith(q) || w.t.startsWith(q)) score = 1
      out.push({ ...w, match: hitS ? 's' : 't', score })
    }
  } else {
    const needle = q.toLowerCase()
    for (const w of words) {
      const e = w.e.toLowerCase()
      const idx = e.indexOf(needle)
      if (idx === -1) continue
      let score = 0
      if (e === needle) score = 3
      else if (new RegExp(`\\b${escapeRe(needle)}\\b`).test(e)) score = 2
      else if (idx === 0 || e[idx - 1] === ' ') score = 1
      out.push({ ...w, match: 'e', score })
    }
  }
  out.sort((a, b) => b.score - a.score || a.s.length - b.s.length)
  return out.slice(0, limit)
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// 首页轮播：挑“中文 1-4 字 + 英文单词”的干净词条
export function pickFeatured(words, count = 24) {
  const good = words.filter(
    (w) => w.s.length >= 1 && w.s.length <= 4 && /^[A-Za-z][A-Za-z-]{2,19}$/.test(w.e),
  )
  const pool = [...good]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

// 首页轨道词池：中文单字 + 英文单词
export function buildTrackPool(featured) {
  const chars = new Set()
  const enWords = []
  for (const w of featured) {
    for (const ch of w.s) chars.add(ch)
    enWords.push(w.e.toLowerCase())
  }
  return { chars: [...chars], enWords }
}
