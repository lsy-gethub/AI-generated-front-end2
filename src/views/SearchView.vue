<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loadWords, searchWords } from '../data/dict.js'
import SearchBar from '../components/SearchBar.vue'

const route = useRoute()
const router = useRouter()

const words = ref([])
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const results = ref([])
const loading = ref(true)
const searched = ref(false)

let timer = 0
// 输入防抖实时搜索
watch(query, () => {
  clearTimeout(timer)
  timer = setTimeout(runSearch, 180)
})

// 从首页提交跳转过来时（/?q= 变化），同步输入框并搜索
watch(
  () => route.query.q,
  (q) => {
    if (typeof q === 'string' && q !== query.value) query.value = q
  },
)

function runSearch() {
  const q = query.value.trim()
  searched.value = !!q
  results.value = q ? searchWords(words.value, q) : []
}

function onSubmit(q) {
  runSearch()
  // 把提交的关键词写进 URL，便于刷新/分享
  if (route.query.q !== q) router.replace({ query: { q } })
}

function langTag(w) {
  // 标注命中的是哪种语言
  if (w.match === 's') return '简体'
  if (w.match === 't') return '繁體'
  return 'EN'
}

onMounted(async () => {
  words.value = await loadWords()
  loading.value = false
  runSearch() // 词条加载完成后补一次搜索（处理带 ?q= 进入的情况）
})
</script>

<template>
  <div class="search-page">
    <header class="head">
      <h1>搜索 · 搜尋 · Search</h1>
      <p class="hint">输入简体、繁體或 English — 自动识别语言，返回三语对照</p>
    </header>

    <SearchBar
      v-model="query"
      class="page-search"
      variant="line"
      :words="words"
      autofocus
      @submit="onSubmit"
    />

    <p v-if="loading" class="status">词典加载中…</p>
    <p v-else-if="searched" class="status">
      {{ results.length ? `共 ${results.length} 条结果` : '没有找到匹配词条' }}
    </p>

    <TransitionGroup name="list" tag="ul" class="results">
      <li v-for="w in results" :key="w.s + '|' + w.t + '|' + w.e" class="row">
        <span class="cell zh" :class="{ hit: w.match === 's' }">{{ w.s }}</span>
        <span class="cell zh" :class="{ hit: w.match === 't' }">{{ w.t }}</span>
        <span class="cell en" :class="{ hit: w.match === 'e' }">{{ w.e }}</span>
        <span class="tag">{{ langTag(w) }}</span>
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.search-page {
  min-height: 100vh;
  padding: 7rem clamp(1.2rem, 8vw, 8rem) 4rem;
  background: #fff;
}

.head h1 {
  font-size: clamp(1.8rem, 4vw, 2.6rem);
  letter-spacing: 0.1em;
}

.hint {
  margin-top: 0.6em;
  font-size: 0.95rem;
  opacity: 0.55;
  letter-spacing: 0.06em;
}

.page-search {
  margin-top: 2.2rem;
}

.status {
  margin-top: 1rem;
  font-size: 0.9rem;
  opacity: 0.5;
  letter-spacing: 0.08em;
}

.results {
  margin-top: 1.6rem;
  list-style: none;
}

.row {
  display: grid;
  grid-template-columns: minmax(5em, 1fr) minmax(5em, 1fr) 2.2fr auto;
  gap: 1.2em;
  align-items: baseline;
  padding: 0.55em 0.2em;
  border-bottom: 1px solid rgba(0, 0, 0, 0.12);
  font-size: clamp(1.05rem, 2.2vw, 1.35rem);
}

.cell {
  transition: opacity 0.3s;
  opacity: 0.45;
}

.cell.hit {
  opacity: 1;
  font-weight: 700;
}

.cell.en {
  font-style: italic;
  letter-spacing: 0.03em;
}

.tag {
  font-size: 0.68rem;
  letter-spacing: 0.18em;
  opacity: 0.4;
  border: 1px solid rgba(0, 0, 0, 0.35);
  padding: 0.15em 0.55em;
  border-radius: 999px;
}

/* 结果列表的非线性入场 */
.list-enter-active {
  transition: opacity 0.55s cubic-bezier(0.2, 1.2, 0.3, 1),
    transform 0.55s cubic-bezier(0.2, 1.2, 0.3, 1);
}

.list-enter-from {
  opacity: 0;
  transform: translateY(18px) scale(0.97);
}

.list-leave-active {
  transition: opacity 0.2s ease-in;
}

.list-leave-to {
  opacity: 0;
}
</style>
