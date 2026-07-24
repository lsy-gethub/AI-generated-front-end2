<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const onDark = computed(() => route.name === 'home')
</script>

<template>
  <nav class="nav" :class="{ dark: onDark }">
    <RouterLink to="/" class="brand">
      大词典 · 大辭典 · Dictionary
    </RouterLink>
    <div class="links">
      <RouterLink to="/">首页</RouterLink>
      <RouterLink to="/search">搜索</RouterLink>
    </div>
  </nav>
  <RouterView />
</template>

<style scoped>
.nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 30;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 1.1rem 2rem;
  color: #000;
  transition: color 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.nav.dark {
  color: #fff;
}

.brand {
  font-size: 1.05rem;
  letter-spacing: 0.12em;
  font-weight: 600;
}

.links {
  display: flex;
  gap: 1.6rem;
  font-size: 0.95rem;
  letter-spacing: 0.2em;
}

.links a {
  opacity: 0.55;
  transition: opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}

.links a:hover,
.links a.router-link-active {
  opacity: 1;
}
</style>
