<script setup lang="ts">
// Settings — live /accounts/:accountId/settings (docs/current-app/specs/settings.md).
// The newer layout: the title with a keyword search beside it, eight tabs that scroll to their
// section (they do not filter), and per section a grid of link cards. No actions, as live.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../kit/CurPage.vue'
import { cur } from '../../../paths'
import { SECTIONS, type SettingsCard } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const target = (card: SettingsCard) => cur(`/${card.scope}/${accountId}${card.path}`)

// Live filters the cards as you type; a section with no match goes.
const search = ref('')
const sections = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return SECTIONS
  return SECTIONS.map((section) => ({ ...section, cards: section.cards.filter((card) => card.label.toLowerCase().includes(query)) }))
    .filter((section) => section.cards.length)
})

// A tab scrolls to its section; every section stays on the page. The selection follows clicks.
const tabs = SECTIONS.map((section) => ({ key: section.key, label: section.title }))
const tab = ref('connections')
const sectionId = (key: string) => `settings-section-${key}`
function goTo(key: string) {
  tab.value = key
  document.getElementById(sectionId(key))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <CurPage title="Settings">
    <template #title-append>
      <!-- Chrome beside the title: no label and no message line, so it sits flush in the title row. -->
      <v-text-field
        v-model="search"
        class="cur-settings__search"
        prepend-inner-icon="search"
        placeholder="Search by keyword"
        aria-label="Search by keyword"
        hide-details
      />
    </template>

    <template #tabs>
      <MpFilterTabs :model-value="tab" :tabs="tabs" aria-label="Settings sections" @update:model-value="goTo" />
    </template>

    <div class="cur-settings">
      <section v-for="section in sections" :id="sectionId(section.key)" :key="section.key" class="cur-settings__section">
        <MpSectionHeader :title="section.title" :icon="section.icon" />
        <v-row>
          <v-col v-for="card in section.cards" :key="card.label" cols="12" sm="6" md="4">
            <MpOptionCard :title="card.label" :icon="card.icon" :to="target(card)" class="h-100" />
          </v-col>
        </v-row>
      </section>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-settings__search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: var(--mp-component-toolbar-searchMinWidth);
}

.cur-settings {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-32);
}

/* A tab's scroll lands the heading below the fixed top bar, not under it. */
.cur-settings__section {
  scroll-margin-top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-16));
}
</style>
