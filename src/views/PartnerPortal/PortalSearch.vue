<script setup lang="ts">
// The search in the portal's top bar: a small field, and the panel of the app's own search. What it finds is in
// src/partners/search.ts.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpSearchBar, { type SearchBarItem } from '@/components/MpSearchBar.vue'
import type { Found, SearchIndex } from '@/partners/search'
import { find } from '@/partners/search'

const props = defineProps<{ index: SearchIndex }>()
const router = useRouter()

const query = ref('')
const open = ref(false)
const found = computed(() => find(query.value, props.index))
function choose(item: SearchBarItem) {
  open.value = false
  query.value = ''
  void router.push((item as Found).to)
}
</script>

<template>
  <div class="portal-search">
    <MpSearchBar v-model="query" v-model:open="open" :items="found" placeholder="Search" ariaLabel="Search the partner portal" shortcut="K" :panel-width="440" @select="choose">
      <template #empty>Nothing here is called “{{ query.trim() }}”.</template>
    </MpSearchBar>
  </div>
</template>

<style scoped>
/* A measure, not a spacing step: wide enough for a name, and quieter than the page's title. */
.portal-search {
  display: flex;
  flex: 0 1 260px;
}

/* A phone's bar has no room for it; its menu lists every page. */
@media (max-width: 640px) {
  .portal-search {
    display: none;
  }
}
</style>
