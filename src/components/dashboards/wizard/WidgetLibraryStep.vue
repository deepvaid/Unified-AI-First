<script setup lang="ts">
// Step 1 of Add widget: two ways to make a widget, side by side, then the ready-made ones, each drawn with what
// it would show on this dashboard.
import { computed, ref, useTemplateRef, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpIllustration from '@/components/MpIllustration.vue'
import { addBlockerMessage } from '@/davinci/widgetRequest'
import { useAccountsStore } from '@/stores/useAccounts'
import { DASHBOARD_SOURCE_META, isDashboardSourceAvailable } from '@/stores/dashboards/metricCatalog'
import { WIDGET_LIBRARY } from '@/stores/dashboards/widgetLibrary'
import type { DashboardFilterState, DashboardWidgetBlocker, DashboardWidgetLibraryEntry } from '@/stores/dashboards/types'
import WidgetLibraryCard from './WidgetLibraryCard.vue'

const props = defineProps<{
  accountId: string
  /** The dashboard's dates: the cards show its figures. */
  filters: DashboardFilterState
  /** Why the dashboard takes no more widgets, whichever is chosen. */
  blocker?: DashboardWidgetBlocker | null
}>()

const emit = defineEmits<{
  select: [entry: DashboardWidgetLibraryEntry]
  createWithAi: []
  build: []
}>()

type Category = DashboardWidgetLibraryEntry['category']
const CATEGORIES: Array<{ key: Category; label: string }> = [
  { key: 'commerce', label: 'Commerce' },
  { key: 'marketing', label: 'Marketing' },
  { key: 'service', label: 'Service' },
  { key: 'retail', label: 'Retail' },
  { key: 'merchandising', label: 'Merchandising' },
  { key: 'davinci', label: 'Da Vinci' },
]

const search = ref('')
const category = ref<Category | 'all'>('all')

const found = computed(() => {
  const asked = search.value?.trim().toLowerCase() ?? ''
  return WIDGET_LIBRARY.filter((entry) => (category.value === 'all' || entry.category === category.value)
    && (!asked || `${entry.title} ${entry.description}`.toLowerCase().includes(asked)))
})

/** The cloud a widget needs and the account does not have. */
const account = computed(() => useAccountsStore().accounts.find((entry) => entry.id === props.accountId))
const needsOf = (entry: DashboardWidgetLibraryEntry) => (isDashboardSourceAvailable(entry.dataSource, account.value) ? undefined : DASHBOARD_SOURCE_META[entry.dataSource].label)

/** Another list starts at its top: the cards may have been scrolled far past it. */
const start = useTemplateRef('start')
const find = useTemplateRef('find')
watch([category, search], () => {
  if (start.value && find.value && start.value.getBoundingClientRect().top < find.value.getBoundingClientRect().top) start.value.scrollIntoView({ block: 'start' })
}, { flush: 'post' })

/** The recommended ones first, then the rest by where they come from. One heading is enough for a search or one cloud. */
const groups = computed(() => {
  const browsing = category.value === 'all' && !search.value?.trim()
  if (!browsing) {
    const label = category.value === 'all' ? 'Found' : CATEGORIES.find((entry) => entry.key === category.value)!.label
    return [{ key: 'found', label, items: [...found.value].sort((a, b) => Number(!!needsOf(a)) - Number(!!needsOf(b)) || Number(!!b.recommended) - Number(!!a.recommended)) }]
  }
  return [
    { key: 'recommended', label: 'Recommended', items: found.value.filter((entry) => entry.recommended && !needsOf(entry)) },
    ...CATEGORIES.map(({ key, label }) => ({ key, label, items: found.value.filter((entry) => entry.category === key && !entry.recommended && !needsOf(entry)) })),
    { key: 'locked', label: 'Not on this account’s plan', items: found.value.filter(needsOf) },
  ].filter((group) => group.items.length)
})
</script>

<template>
  <div class="widget-library">
    <MpAlert v-if="blocker" tone="warning" title="This dashboard takes no more widgets" class="mb-4">{{ addBlockerMessage(blocker) }}</MpAlert>
    <div class="widget-library__ways">
      <button type="button" class="widget-library__way" @click="emit('createWithAi')">
        <MpIllustration name="ask-davinci" plain class="widget-library__picture" />
        <span class="widget-library__way-title">Create with Da Vinci<v-icon size="16">arrow-right</v-icon></span>
        <span class="widget-library__way-text">Describe what you want to see, and it makes the widget.</span>
      </button>
      <button type="button" class="widget-library__way" @click="emit('build')">
        <MpIllustration name="build-chart" plain class="widget-library__picture" />
        <span class="widget-library__way-title">Build your own<v-icon size="16">arrow-right</v-icon></span>
        <span class="widget-library__way-text">Finish a sentence, then pick the chart by looking.</span>
      </button>
    </div>

    <!-- It stays at the top while the cards scroll: there are more than sixty. -->
    <div ref="start" />
    <div ref="find" class="widget-library__find">
      <div class="widget-library__find-line">
        <h3 class="mp-section-title">Ready-made widgets</h3>
        <!-- A filter over a list, not a form field: its name is read out. -->
        <v-text-field
          v-model="search"
          class="widget-library__search"
          :placeholder="`Search ${WIDGET_LIBRARY.length} widgets`"
          aria-label="Search widgets"
          prepend-inner-icon="search"
          hide-details
          clearable
        />
      </div>
      <div class="widget-library__categories" role="group" aria-label="Where they come from">
        <button
          v-for="entry in [{ key: 'all' as const, label: 'All' }, ...CATEGORIES]"
          :key="entry.key"
          type="button"
          class="widget-library__category"
          :aria-pressed="category === entry.key"
          @click="category = entry.key"
        >
          {{ entry.label }}
        </button>
      </div>
    </div>

    <p v-if="!found.length" class="widget-library__none" role="status">
      No ready-made widget matches “{{ search }}”. You can <button type="button" class="mp-link" @click="emit('build')">build it yourself</button>.
    </p>
    <section v-for="group in found.length ? groups : []" :key="group.key" class="widget-library__group" :aria-labelledby="`widget-library-${group.key}`">
      <h4 :id="`widget-library-${group.key}`" class="widget-library__group-title">{{ group.label }} <span>{{ group.items.length }}</span></h4>
      <div class="widget-library__cards">
        <WidgetLibraryCard v-for="entry in group.items" :key="entry.id" :entry="entry" :filters="filters" :needs="needsOf(entry)" @select="emit('select', entry)" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.widget-library {
  container-type: inline-size;
}

.widget-library__ways,
.widget-library__cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-12);
}

.widget-library__way {
  display: flex;
  flex-direction: column;
  padding: 0 0 var(--mp-space-16);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.widget-library__way:hover {
  border-color: var(--accent-default);
}

.widget-library__way:focus-visible,
.widget-library__category:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.widget-library__picture {
  align-self: center;
  margin-block: var(--mp-space-8);
}

.widget-library__way-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-inline: var(--mp-space-16);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
}

.widget-library__way-title > :last-child {
  color: var(--text-muted);
  transition: transform var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.widget-library__way:hover .widget-library__way-title > :last-child {
  color: var(--accent-default);
  transform: translateX(var(--mp-space-2));
}

.widget-library__way-text {
  padding-inline: var(--mp-space-16);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-compact);
  text-wrap: pretty;
}

.widget-library__find {
  position: sticky;
  z-index: 1;
  top: calc(var(--mp-component-dialog-padding) * -1);
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding-block: var(--mp-space-24) var(--mp-space-16);
  /* The drawer's own surface: the cards pass under it. */
  background: var(--surface-overlay);
}

.widget-library__find-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8) var(--mp-space-16);
}

.widget-library__search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
}

.widget-library__categories {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6);
}

.widget-library__category {
  padding: var(--mp-space-6) var(--mp-space-10);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-space-20);
  cursor: pointer;
}

.widget-library__category:hover {
  border-color: var(--accent-default);
}

.widget-library__category[aria-pressed='true'] {
  border-color: var(--accent-default);
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.widget-library__group + .widget-library__group {
  margin-block-start: var(--mp-space-24);
}

.widget-library__group-title {
  margin: 0 0 var(--mp-space-8);
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.widget-library__group-title > span {
  margin-inline-start: var(--mp-space-4);
  color: var(--text-muted);
  font-weight: var(--mp-fontWeight-regular);
}

.widget-library__none {
  margin: 0;
  padding-block: var(--mp-space-32);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-14);
  text-align: center;
}

.widget-library__none > button {
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
}

@container (max-width: 480px) {
  .widget-library__cards,
  .widget-library__ways {
    grid-template-columns: minmax(0, 1fr);
  }

  .widget-library__search {
    flex-basis: 100%;
  }
}
</style>
