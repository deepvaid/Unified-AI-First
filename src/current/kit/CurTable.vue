<script setup lang="ts" generic="T extends object">
// A live table in the target app's list card (the product owner's ask, 16 Dec 2026): a head row
// with the card's title and record count and `#actions` beside them (where a table's folder menu
// goes: kit/CurFolders.vue), then the live columns in the live order and the design system's empty
// state with the live sentence. `#filters` is a row under the head. Nothing live lacks: search is
// off unless the live page searches this table (`searchable` draws the design system's toolbar
// with its search), and there is no column picker (checked against UAT, 16 Dec 2026). Cell templates (`#item.<key>`, `#header.<key>`,
// `#expanded-row`) and v-data-table props (`sort-by`, `show-select`, `show-expand`, …) pass through.
import { computed } from 'vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** `fixed: 'end'` on the last one (a row menu) keeps it in view while the others scroll sideways. */
  headers: { title: string; key: string; align?: 'start' | 'center' | 'end'; sortable?: boolean; width?: string | number; fixed?: 'end' }[]
  items: T[]
  itemValue?: string
  /** The card's own title ("All products"). */
  title?: string
  /** Said in place of the record count, where live states a total of its own ("921 records"). */
  meta?: string
  /** The live empty sentence ("No data available", "No records found"). */
  emptyText?: string
  /** The second line of the live empty state, where it has one. */
  emptyDescription?: string
  /** The live empty state's icon. */
  emptyIcon?: string
  itemsPerPage?: number
  /** The toolbar's search, only where the live page searches this table. */
  searchable?: boolean
  searchPlaceholder?: string
}>(), {
  itemValue: 'id',
  emptyText: 'No data available',
  emptyIcon: 'inbox',
  itemsPerPage: 10,
  searchable: false,
  searchPlaceholder: 'Search',
})

const PER_PAGE = [5, 10, 25, 50, 100].map((value) => ({ value, title: String(value) }))
/** The page's cell, header and expanded-row templates, handed on to the table. */
const cellSlots = (slots: Record<string, unknown>) =>
  Object.keys(slots).filter((name) => name.startsWith('item.') || name.startsWith('header.') || name === 'expanded-row')

/** What is typed in the toolbar's search; a page that draws the rows another way too can share it. */
const search = defineModel<string>('search', { default: '' })
/** A row matches when any of its columns' plain values holds what was typed. */
const shownItems = computed(() => {
  const text = search.value.trim().toLowerCase()
  if (!text) return props.items
  return props.items.filter((item) =>
    props.headers.some(({ key }) => {
      const value = (item as Record<string, unknown>)[key]
      return (typeof value === 'string' || typeof value === 'number') && String(value).toLowerCase().includes(text)
    }),
  )
})
</script>

<template>
  <v-card flat border rounded="lg" class="cur-table">
    <MpDataTableToolbar
      v-if="searchable"
      v-model:search="search"
      :title="title"
      :total-count="meta ? undefined : shownItems.length"
      :search-placeholder="searchPlaceholder"
    >
      <template v-if="meta" #title><div class="mp-meta-label text-medium-emphasis">{{ meta }}</div></template>
      <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    </MpDataTableToolbar>
    <!-- The toolbar's head without its search: the same title, count and spacing. A table without a
         title or controls (a matrix, a tab's table) has no head. -->
    <div v-else-if="title || meta || $slots.actions" class="cur-table__head">
      <div>
        <h2 v-if="title" class="cur-table__title">{{ title }}</h2>
        <div class="mp-meta-label text-medium-emphasis">{{ meta ?? `${shownItems.length.toLocaleString('en-US')} ${shownItems.length === 1 ? 'record' : 'records'}` }}</div>
      </div>
      <div v-if="$slots.actions" class="cur-table__actions"><slot name="actions" /></div>
    </div>
    <div v-if="$slots.filters" class="cur-table__filters"><slot name="filters" /></div>
    <!-- No pinned header: live's tables scroll with the page, and the theme's pinned header breaks a
         table that scrolls sideways (its first header cell stays put while the rows move). Before
         $attrs, so a page can still ask for one. -->
    <v-data-table
      :fixed-header="false"
      v-bind="$attrs"
      :class="{ 'cur-table--clickable': 'onClick:row' in $attrs }"
      :headers="headers"
      :items="shownItems"
      :item-value="itemValue"
      :items-per-page="itemsPerPage"
      :items-per-page-options="PER_PAGE"
      items-per-page-text="Rows per page:"
    >
      <template v-for="name in cellSlots($slots)" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps ?? {}" />
      </template>
      <template #no-data>
        <MpEmptyState
          v-if="search.trim()"
          icon="search"
          title="No results found"
          :description="`Nothing in this table matches “${search.trim()}”.`"
          :heading-level="3"
        />
        <MpEmptyState v-else :icon="emptyIcon" :title="emptyText" :description="emptyDescription" :heading-level="3" />
      </template>
    </v-data-table>
  </v-card>
</template>

<style scoped>
.cur-table__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-24);
  min-height: var(--mp-component-toolbar-minHeight);
  padding: var(--mp-space-24) var(--mp-space-24) var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
}

.cur-table__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  margin-inline-start: auto;
}

.cur-table__filters {
  padding: var(--mp-space-12) var(--mp-component-card-padding);
  border-bottom: 1px solid var(--border-subtle);
}

.cur-table--clickable :deep(tbody tr) {
  cursor: pointer;
}

/* A pinned column covers what scrolls under it. The theme's header and hover fills are see-through, so
   here they lie on the card's own colour. */
.cur-table :deep(.v-table__wrapper > table > * > tr > .v-data-table-column--fixed-end) {
  background-color: rgb(var(--v-theme-surface));
}

.cur-table :deep(.v-table__wrapper > table > tbody > tr:hover > .v-data-table-column--fixed-end) {
  background-image: linear-gradient(rgba(var(--v-theme-on-surface), 0.02), rgba(var(--v-theme-on-surface), 0.02));
}

.cur-table__title {
  margin: 0;
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--on-surface);
}
</style>
