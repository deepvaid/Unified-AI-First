<script setup lang="ts" generic="T extends object">
// A live table, redrawn: a card, the live columns in the live order, the live footer wording, and the
// design system's empty state with the live sentence. It adds nothing the live table lacks: no
// toolbar, no search, no select column, no bulk bar. `title` and `meta` are the card header some
// newer pages have ("Sales Orders" / "921 records"); `#actions` sits at its right (a folder menu),
// `#filters` is a row under it. Cell templates
// (`#item.<key>`, `#header.<key>`, `#expanded-row`) and v-data-table props (`sort-by`, `show-expand`, …)
// pass through.
import MpEmptyState from '@/components/MpEmptyState.vue'

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  headers: { title: string; key: string; align?: 'start' | 'center' | 'end'; sortable?: boolean; width?: string | number }[]
  items: T[]
  itemValue?: string
  /** The card's own title, on the newer pages. */
  title?: string
  /** The line under the card title, painted uppercase ("921 records"). */
  meta?: string
  /** The live empty sentence ("No data available", "No records found"). */
  emptyText?: string
  /** The second line of the live empty state, where it has one. */
  emptyDescription?: string
  /** The live empty state's icon. */
  emptyIcon?: string
  itemsPerPage?: number
}>(), {
  itemValue: 'id',
  emptyText: 'No data available',
  emptyIcon: 'inbox',
  itemsPerPage: 10,
})

const PER_PAGE = [5, 10, 25, 50, 100].map((value) => ({ value, title: String(value) }))
/** The page's cell, header and expanded-row templates, handed on to the table. */
const cellSlots = (slots: Record<string, unknown>) =>
  Object.keys(slots).filter((name) => name.startsWith('item.') || name.startsWith('header.') || name === 'expanded-row')
</script>

<template>
  <v-card flat border rounded="lg" class="cur-table">
    <div v-if="title || $slots.actions || $slots.filters" class="cur-table__head">
      <div v-if="title || $slots.actions" class="cur-table__title-row">
        <div v-if="title">
          <h2 class="cur-table__title">{{ title }}</h2>
          <div v-if="meta" class="mp-meta-label">{{ meta }}</div>
        </div>
        <div v-if="$slots.actions" class="cur-table__actions"><slot name="actions" /></div>
      </div>
      <slot name="filters" />
    </div>
    <!-- No pinned header: live's tables scroll with the page, and the theme's pinned header breaks a
         table that scrolls sideways (its first header cell stays put while the rows move). Before
         $attrs, so a page can still ask for one. -->
    <v-data-table
      :fixed-header="false"
      v-bind="$attrs"
      :class="{ 'cur-table--clickable': 'onClick:row' in $attrs }"
      :headers="headers"
      :items="items"
      :item-value="itemValue"
      :items-per-page="itemsPerPage"
      :items-per-page-options="PER_PAGE"
      items-per-page-text="Rows per page:"
    >
      <template v-for="name in cellSlots($slots)" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps ?? {}" />
      </template>
      <template #no-data>
        <MpEmptyState :icon="emptyIcon" :title="emptyText" :description="emptyDescription" :heading-level="3" />
      </template>
    </v-data-table>
  </v-card>
</template>

<style scoped>
.cur-table__head {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-space-12);
}

.cur-table__title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mp-space-12);
}

.cur-table__actions {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  margin-inline-start: auto;
}

.cur-table--clickable :deep(tbody tr) {
  cursor: pointer;
}

.cur-table__title {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}
</style>
