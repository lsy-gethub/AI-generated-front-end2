<script setup>
import { ref, computed } from 'vue'
import { searchWords } from '../data/dict.js'

// 可复用搜索框：三语输入 + 联想建议 + 提交
// variant: 'pill'（首页白胶囊）| 'line'（搜索页下划线）
const props = defineProps({
  variant: { type: String, default: 'pill' },
  words: { type: Array, default: () => [] },
  autofocus: { type: Boolean, default: false },
  placeholder: { type: String, default: '搜索简体、繁體或 English …' },
})
const emit = defineEmits(['submit'])
const query = defineModel({ type: String, default: '' })

const focused = ref(false)
const activeIdx = ref(-1)

const suggestions = computed(() => {
  const q = query.value.trim()
  if (!q || !props.words.length) return []
  return searchWords(props.words, q, 8)
})

const open = computed(() => focused.value && suggestions.value.length > 0)

function submit() {
  const q = query.value.trim()
  if (!q) return
  focused.value = false
  activeIdx.value = -1
  emit('submit', q)
}

function pick(w) {
  query.value = w.match === 'e' ? w.e : w.match === 't' ? w.t : w.s
  submit()
}

function onKeydown(e) {
  if (e.key === 'ArrowDown' && open.value) {
    e.preventDefault()
    activeIdx.value = (activeIdx.value + 1) % suggestions.value.length
  } else if (e.key === 'ArrowUp' && open.value) {
    e.preventDefault()
    activeIdx.value =
      (activeIdx.value - 1 + suggestions.value.length) % suggestions.value.length
  } else if (e.key === 'Enter') {
    if (activeIdx.value >= 0 && open.value) pick(suggestions.value[activeIdx.value])
    else submit()
  } else if (e.key === 'Escape') {
    activeIdx.value = -1
    e.target.blur()
  }
}
</script>

<template>
  <div class="searchbar" :class="[variant, { open }]">
    <svg
      v-if="variant === 'pill'"
      class="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" />
    </svg>
    <input
      v-model="query"
      type="text"
      :placeholder="placeholder"
      :autofocus="autofocus"
      autocomplete="off"
      spellcheck="false"
      @focus="focused = true"
      @blur="focused = false"
      @keydown="onKeydown"
      @input="activeIdx = -1"
    />
    <span v-if="variant === 'pill'" class="ste">STE</span>

    <Transition name="drop">
      <ul v-if="open" class="dropdown">
        <li
          v-for="(w, i) in suggestions"
          :key="w.s + '|' + w.t + '|' + w.e"
          :class="{ active: i === activeIdx }"
          @mousedown.prevent="pick(w)"
          @mouseenter="activeIdx = i"
        >
          <span class="s" :class="{ hit: w.match === 's' }">{{ w.s }}</span>
          <span class="t" :class="{ hit: w.match === 't' }">{{ w.t }}</span>
          <span class="e" :class="{ hit: w.match === 'e' }">{{ w.e }}</span>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.searchbar {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  font-family: var(--serif);
}

input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-family: var(--serif);
  color: #000;
}

/* ---------- pill：首页白胶囊 ---------- */
.pill {
  gap: 0.7em;
  padding: 0.85em 1.5em;
  background: #fff;
  border-radius: 999px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.45);
  transition: transform 0.5s cubic-bezier(0.2, 1.2, 0.3, 1),
    box-shadow 0.5s cubic-bezier(0.2, 1.2, 0.3, 1);
}

.pill:focus-within {
  transform: translateY(-3px) scale(1.015);
  box-shadow: 0 16px 54px rgba(0, 0, 0, 0.55);
}

.pill .icon {
  width: 1.1em;
  height: 1.1em;
  flex: none;
  opacity: 0.55;
}

.pill input {
  font-size: clamp(1rem, 2vw, 1.2rem);
  letter-spacing: 0.04em;
}

.pill input::placeholder {
  color: rgba(0, 0, 0, 0.38);
}

.pill .ste {
  flex: none;
  font-size: 0.66rem;
  letter-spacing: 0.26em;
  opacity: 0.42;
}

/* ---------- line：搜索页下划线（沿用原搜索页样式） ---------- */
.line {
  border-bottom: 2px solid #000;
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}

.line:focus-within {
  transform: translateY(-2px);
}

.line input {
  font-size: clamp(1.6rem, 4vw, 2.4rem);
  padding: 0.4em 0.1em;
}

.line input::placeholder {
  color: rgba(0, 0, 0, 0.28);
}

/* ---------- 联想建议 ---------- */
.dropdown {
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  right: 0;
  z-index: 40;
  list-style: none;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5);
  overflow: hidden;
  padding: 0.3em 0;
  text-align: left;
}

.dropdown li {
  display: grid;
  grid-template-columns: minmax(4em, 1fr) minmax(4em, 1fr) 2fr;
  gap: 1em;
  align-items: baseline;
  padding: 0.5em 1.4em;
  font-size: 1rem;
  color: #000;
  cursor: pointer;
  transition: background 0.18s ease;
}

.dropdown li.active {
  background: rgba(0, 0, 0, 0.07);
}

.dropdown .s,
.dropdown .t,
.dropdown .e {
  opacity: 0.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dropdown .e {
  font-style: italic;
}

.dropdown .hit {
  opacity: 1;
  font-weight: 700;
}

.drop-enter-active {
  transition: opacity 0.4s cubic-bezier(0.2, 1.2, 0.3, 1),
    transform 0.4s cubic-bezier(0.2, 1.2, 0.3, 1);
}

.drop-leave-active {
  transition: opacity 0.18s ease-in, transform 0.18s ease-in;
}

.drop-enter-from,
.drop-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}
</style>
