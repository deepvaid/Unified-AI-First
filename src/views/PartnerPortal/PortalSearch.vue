<script setup lang="ts">
// The search in the portal's top bar: a small field, and the panel of the app's own search. A narrow bar has a button
// in its place, which opens the same over the whole screen. What it finds is in src/partners/search.ts.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSearchBar, { type SearchBarItem } from '@/components/MpSearchBar.vue'
import type { Found, SearchIndex } from '@/partners/search'
import { find } from '@/partners/search'

const props = defineProps<{ index: SearchIndex }>()
const router = useRouter()

const query = ref('')
const open = ref(false)
const found = computed(() => find(query.value, props.index))
const none = computed(() => (query.value.trim().length < 2 ? 'Type at least two letters.' : `No matches for “${query.value.trim()}”.`))

/** On a narrow screen. */
const wide = ref(false)
watch(wide, () => { query.value = '' })
function choose(item: SearchBarItem) {
  // Enter while the panel is closed never opens a row nobody can see: it shows what was typed, if anything was.
  if (!open.value) {
    open.value = !!query.value.trim()
    return
  }
  open.value = false
  query.value = ''
  void router.push((item as Found).to)
}
</script>

<template>
  <div class="portal-search">
    <MpSearchBar v-model="query" v-model:open="open" :items="found" placeholder="Search" ariaLabel="Search the partner portal" shortcut="K" :panel-width="440" @select="choose">
      <template #empty>{{ none }}</template>
    </MpSearchBar>
  </div>
  <button type="button" class="portal-search__button" aria-label="Search the partner portal" @click="wide = true"><v-icon size="20" aria-hidden="true">search</v-icon></button>
  <MpDialog v-model="wide" title="Search" fullscreen>
    <!-- hide-details: the rows below say what was found. -->
    <v-text-field v-model="query" autofocus clearable hide-details prepend-inner-icon="search" placeholder="Search" aria-label="Search" @click:clear="query = ''" />
    <div>
      <template v-for="(item, index) in found" :key="item.id">
        <h3 v-if="item.sectionLabel !== found[index - 1]?.sectionLabel" class="portal-search__label">{{ item.sectionLabel }}</h3>
        <MpListRow :title="item.title" :subtitle="item.subtitle" :to="item.to" @click="wide = false">
          <template #lead><v-icon size="20" class="text-medium-emphasis">{{ item.icon }}</v-icon></template>
        </MpListRow>
      </template>
      <p v-if="!found.length" role="status" class="text-body-2 text-medium-emphasis mb-0">{{ none }}</p>
    </div>
  </MpDialog>
</template>

<style scoped>
/* A measure, not a spacing step: wide enough for a name, and quieter than the page's title. */
.portal-search {
  display: flex;
  flex: 0 1 260px;
}

.portal-search__button {
  display: none;
  align-items: center;
  justify-content: center;
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  border-radius: var(--mp-radius-full);
  color: var(--text-primary);
}

.portal-search__button:hover {
  background: var(--surface-interactive-hover);
}

.portal-search__button:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.portal-search__label {
  margin-block: var(--mp-space-12) var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

/* Beside the partner and its tier, a tablet's or a phone's bar has no room for the field. */
@media (max-width: 960px) {
  .portal-search {
    display: none;
  }

  .portal-search__button {
    display: inline-flex;
  }
}
</style>
