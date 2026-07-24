<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { loadWords, pickFeatured, buildTrackPool } from '../data/dict.js'
import SearchBar from '../components/SearchBar.vue'

const router = useRouter()
const dict = ref([])
const homeQuery = ref('')

function goSearch(q) {
  router.push({ name: 'search', query: { q } })
}

// ---------- 背景轨道 ----------
// 屏幕被水平划分为宽度不一的竖栏，每栏是一条轨道：
// 队列元素为单字或单词，字号栏内统一，按各自速度与方向不间断流动。
const tracks = ref([])
const innerEls = []
let pool = { chars: [], enWords: [] }
let uid = 0

function nextWord() {
  const useEn =
    pool.enWords.length && (pool.chars.length === 0 || Math.random() < 0.45)
  if (useEn) return pool.enWords[(Math.random() * pool.enWords.length) | 0]
  return pool.chars[(Math.random() * pool.chars.length) | 0]
}

function makeTracks() {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const list = []
  let x = 0
  while (x < vw) {
    const width = 52 + Math.random() * 118 // 无规律栏宽
    const fontSize = 14 + Math.random() * 34 // 栏间大小不一、栏内统一
    const lineH = Math.round(fontSize * 1.35)
    const count = Math.ceil((vh * 1.1) / lineH) + 6
    list.push({
      id: uid++,
      width: Math.round(width),
      fontSize: Math.round(fontSize),
      lineH,
      dir: Math.random() < 0.5 ? 1 : -1, // 1 = 向上，-1 = 向下
      base: 10 + Math.random() * 40, // 基准速度 px/s
      f1: 0.25 + Math.random() * 0.5, // 速度脉动参数（非线性流动）
      f2: 0.6 + Math.random() * 0.9,
      p1: Math.random() * Math.PI * 2,
      p2: Math.random() * Math.PI * 2,
      offset: 0,
      init: false,
      items: Array.from({ length: count }, () => ({
        id: uid++,
        text: nextWord(),
        fading: false,
      })),
    })
    x += width
  }
  tracks.value = list
}

// 非线性流动：速度随两个正弦的乘积脉动，方向恒定但快慢起伏
let raf = 0
let last = -1
function frame(ts) {
  const t = ts / 1000
  const dt = last < 0 ? 0 : Math.min(t - last, 0.05)
  last = t
  for (let i = 0; i < tracks.value.length; i++) {
    const tr = tracks.value[i]
    const el = innerEls[i]
    if (!el) continue
    const H = el.scrollHeight / 2 // 单份队列高度（渲染两份实现无缝循环）
    if (!H) continue
    if (!tr.init) {
      tr.offset = Math.random() * H
      tr.init = true
    }
    const v = tr.base * (1 + 0.55 * Math.sin(t * tr.f1 + tr.p1) * Math.sin(t * tr.f2 + tr.p2))
    tr.offset += tr.dir * v * dt
    const m = ((tr.offset % H) + H) % H
    el.style.transform = `translate3d(0, ${tr.dir === 1 ? -m : m - H}px, 0)`
  }
  raf = requestAnimationFrame(frame)
}

// 随机更替：不定时把某栏中的某个词淡出换成新词
let swapTimer = 0
function swapWord() {
  const ts = tracks.value
  if (!ts.length) return
  const tr = ts[(Math.random() * ts.length) | 0]
  const it = tr.items[(Math.random() * tr.items.length) | 0]
  if (it.fading) return
  it.fading = true
  setTimeout(() => {
    it.text = nextWord()
    it.fading = false
  }, 420)
}

// ---------- 前景轮播 ----------
const featured = ref([])
const cur = ref(null)
let carouselTimer = 0
let idx = 0

function advance() {
  if (!featured.value.length) return
  cur.value = featured.value[idx % featured.value.length]
  idx++
}

let resizeTimer = 0
function onResize() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    innerEls.length = 0
    makeTracks()
  }, 200)
}

onMounted(async () => {
  const words = await loadWords()
  dict.value = words
  featured.value = pickFeatured(words, 24)
  pool = buildTrackPool(pickFeatured(words, 400))
  makeTracks()
  advance()
  raf = requestAnimationFrame(frame)
  carouselTimer = setInterval(advance, 4200)
  swapTimer = setInterval(() => {
    swapWord()
    if (Math.random() < 0.5) swapWord()
  }, 900)
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearInterval(carouselTimer)
  clearInterval(swapTimer)
  clearTimeout(resizeTimer)
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <div class="home">
    <!-- 背景：白底黑字的三语文字轨道 -->
    <div class="tracks" aria-hidden="true">
      <div
        v-for="(tr, i) in tracks"
        :key="tr.id"
        class="track"
        :style="{ width: tr.width + 'px' }"
      >
        <div class="track-inner" :ref="(el) => (innerEls[i] = el)">
          <div v-for="copy in 2" :key="copy" class="copy">
            <span
              v-for="it in tr.items"
              :key="it.id"
              class="word"
              :class="{ fading: it.fading }"
              :style="{ fontSize: tr.fontSize + 'px', lineHeight: tr.lineH + 'px' }"
              >{{ it.text }}</span
            >
          </div>
        </div>
      </div>
    </div>

    <!-- 黑色透明遮罩，隔开背景与前景 -->
    <div class="overlay"></div>

    <!-- 前景：定时更替的三语对照 + 搜索框 -->
    <div class="stage">
      <div class="center">
        <Transition name="triple" mode="out-in">
          <div v-if="cur" :key="cur.s + '|' + cur.e" class="triple">
            <div class="line simp">{{ cur.s }}</div>
            <div class="line trad">{{ cur.t }}</div>
            <div class="line eng">{{ cur.e }}</div>
          </div>
        </Transition>

        <!-- 搜索框：复用 SearchBar，提交后跳转搜索页 -->
        <SearchBar
          v-model="homeQuery"
          class="home-search"
          variant="pill"
          :words="dict"
          @submit="goSearch"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: #fff;
}

/* ---------- 背景轨道 ---------- */
.tracks {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: stretch;
}

.track {
  flex: none;
  height: 100%;
  overflow: hidden;
}

.track-inner {
  will-change: transform;
}

.copy {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.word {
  display: block;
  color: #000;
  white-space: nowrap;
  writing-mode: horizontal-tb;
  transition: opacity 0.42s cubic-bezier(0.55, 0, 1, 0.45),
    transform 0.42s cubic-bezier(0.55, 0, 1, 0.45);
}

.word.fading {
  opacity: 0;
  transform: scale(0.6);
}

/* ---------- 遮罩 ---------- */
.overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
}

/* ---------- 前景 ---------- */
.stage {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #fff;
}

.center {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.triple .line {
  text-shadow: 0 2px 24px rgba(0, 0, 0, 0.6);
}

.home-search {
  width: clamp(320px, 48vw, 640px);
  margin-top: clamp(2.2rem, 6vh, 3.6rem);
}

.simp {
  font-size: clamp(3rem, 9vw, 6.5rem);
  font-weight: 700;
  letter-spacing: 0.08em;
}

.trad {
  margin-top: 0.4em;
  font-size: clamp(1.6rem, 4.5vw, 3rem);
  opacity: 0.82;
  letter-spacing: 0.14em;
}

.eng {
  margin-top: 0.9em;
  font-size: clamp(1.1rem, 2.6vw, 1.7rem);
  font-style: italic;
  letter-spacing: 0.34em;
  text-transform: lowercase;
  opacity: 0.68;
}

/* ---------- 非线性轮播动画 ---------- */
.triple-enter-active {
  transition: opacity 0.9s cubic-bezier(0.2, 1.35, 0.3, 1),
    transform 0.9s cubic-bezier(0.2, 1.35, 0.3, 1),
    filter 0.9s cubic-bezier(0.2, 1.35, 0.3, 1);
}

.triple-leave-active {
  transition: opacity 0.55s cubic-bezier(0.55, 0, 1, 0.45),
    transform 0.55s cubic-bezier(0.55, 0, 1, 0.45),
    filter 0.55s cubic-bezier(0.55, 0, 1, 0.45);
}

.triple-enter-from {
  opacity: 0;
  transform: translateY(56px) scale(0.72);
  filter: blur(10px);
}

.triple-leave-to {
  opacity: 0;
  transform: translateY(-40px) scale(1.18);
  filter: blur(8px);
}
</style>
