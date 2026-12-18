<script setup lang="ts">
// A dropdown whose list is a tree: categories with sub-categories, to any depth. A row has an
// arrow that opens its children, a checkbox when several values can be chosen, its name and how
// many children it has. Typing in the field searches every level at once.
//
// Transitional: the current app files things in trees. Future Maropost uses flat lists with
// folders (MpFolderSelect) and collections, so it has no tree to choose from.
//
// Built on v-autocomplete, so the field, its label, the menu panel and the chips are the same
// as every other field. With `multiple`, the value is the chosen leaves: choosing a branch
// chooses every leaf under it, and a branch shows checked, half-checked or empty from its leaves.
import { computed, ref } from 'vue'

export interface TreeItem {
  id: string
  title: string
  children?: TreeItem[]
}

interface Row {
  id: string
  title: string
  depth: number
  /** Names from the top level down to this one. */
  path: string[]
  ancestors: string[]
  hasChildren: boolean
  childCount: number
  /** Ids of the leaves under this row; its own id when it is a leaf. */
  leaves: string[]
}

const props = withDefaults(defineProps<{
  items: TreeItem[]
  label: string
  /** Choose several values. The value is then the ids of the chosen leaves. */
  multiple?: boolean
  /** With one value: only a row with no children can be chosen; a branch only opens. */
  leafOnly?: boolean
  /** With `multiple`: a first row that chooses or clears every value. */
  selectAll?: boolean
  /** With `multiple`: how many chips show before "+N more". All of them by default. */
  maxChips?: number
  /** Show a chosen value with the branches it is under ("Goods › Physical"). */
  showPath?: boolean
  placeholder?: string
}>(), {
  multiple: false,
  leafOnly: false,
  selectAll: false,
  maxChips: undefined,
  showPath: false,
})

/** One id, or with `multiple` the ids of the chosen leaves. */
const model = defineModel<string | string[] | null>({ default: null })

const rows = computed<Row[]>(() => {
  const out: Row[] = []
  const walk = (nodes: TreeItem[], depth: number, path: string[], ancestors: string[]): string[] => {
    const leavesHere: string[] = []
    for (const node of nodes) {
      const row: Row = {
        id: node.id,
        title: node.title,
        depth,
        path: [...path, node.title],
        ancestors,
        hasChildren: !!node.children?.length,
        childCount: node.children?.length ?? 0,
        leaves: [],
      }
      out.push(row)
      row.leaves = row.hasChildren ? walk(node.children!, depth + 1, row.path, [...ancestors, node.id]) : [node.id]
      leavesHere.push(...row.leaves)
    }
    return leavesHere
  }
  walk(props.items, 0, [], [])
  return out
})

const allLeaves = computed(() => rows.value.filter((row) => !row.hasChildren).map((row) => row.id))
const chosen = computed(() => new Set(Array.isArray(model.value) ? model.value : model.value ? [model.value] : []))

const expanded = ref(new Set<string>())
const search = ref('')
const menu = ref(false)

// A search shows every match, whatever is open; otherwise a row shows when its branches are open.
const isShown = (row: Row) => !!search.value || row.ancestors.every((id) => expanded.value.has(id))

function toggleExpanded(id: string) {
  const next = new Set(expanded.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expanded.value = next
}

const isChecked = (row: Row) => row.leaves.every((id) => chosen.value.has(id))
const isPartlyChecked = (row: Row) => !isChecked(row) && row.leaves.some((id) => chosen.value.has(id))

function choose(row: Row) {
  if (!props.multiple) {
    if (props.leafOnly && row.hasChildren) return toggleExpanded(row.id)
    model.value = row.id
    menu.value = false
    return
  }
  const next = new Set(chosen.value)
  const clear = isChecked(row)
  for (const id of row.leaves) {
    if (clear) next.delete(id)
    else next.add(id)
  }
  model.value = allLeaves.value.filter((id) => next.has(id))
}

const everyChosen = computed(() => allLeaves.value.length > 0 && allLeaves.value.every((id) => chosen.value.has(id)))

function toggleAll() {
  model.value = everyChosen.value ? [] : [...allLeaves.value]
}

function remove(id: string) {
  if (Array.isArray(model.value)) model.value = model.value.filter((value) => value !== id)
}

const chipLimit = computed(() => props.maxChips ?? Number.POSITIVE_INFINITY)
const nameOf = (row: Row) => (props.showPath ? row.path.join(' › ') : row.title)
</script>

<template>
  <v-autocomplete
    v-model="model"
    v-model:search="search"
    v-model:menu="menu"
    class="mp-tree-dropdown"
    :items="rows"
    item-title="title"
    item-value="id"
    :label="label"
    :placeholder="placeholder"
    :multiple="multiple"
    :clearable="chosen.size > 0"
  >
    <template v-if="multiple && selectAll" #prepend-item>
      <!-- Pinned: the menu opens scrolled to the first chosen value, and Select all stays in reach. -->
      <div class="mp-tree-dropdown__all">
        <v-list-item class="mp-tree-dropdown__row" @click="toggleAll">
          <template #prepend>
            <v-checkbox-btn :model-value="everyChosen" :indeterminate="!everyChosen && chosen.size > 0" tabindex="-1" />
          </template>
          <span>Select all</span>
          <span class="mp-tree-dropdown__count">({{ allLeaves.length }})</span>
        </v-list-item>
        <v-divider class="mt-1" />
      </div>
    </template>

    <template #item="{ item, props: itemProps }">
      <v-list-item
        v-if="isShown(item.raw)"
        v-bind="{ ...itemProps, onClick: undefined, title: undefined }"
        class="mp-tree-dropdown__row"
        :style="{ '--mp-tree-depth': search ? 0 : item.raw.depth }"
        :active="!multiple && chosen.has(item.raw.id)"
        :aria-level="item.raw.depth + 1"
        :aria-expanded="item.raw.hasChildren ? expanded.has(item.raw.id) : undefined"
        @click="choose(item.raw)"
      >
        <template #prepend>
          <button
            v-if="item.raw.hasChildren && !search"
            type="button"
            class="mp-tree-dropdown__toggle mp-tree-dropdown__toggle--button"
            :aria-label="`${expanded.has(item.raw.id) ? 'Close' : 'Open'} ${item.raw.title}`"
            @click.stop="toggleExpanded(item.raw.id)"
          >
            <v-icon size="16">{{ expanded.has(item.raw.id) ? 'chevron-down' : 'chevron-right' }}</v-icon>
          </button>
          <span v-else-if="!search" class="mp-tree-dropdown__toggle" aria-hidden="true"></span>
          <v-checkbox-btn
            v-if="multiple"
            :model-value="isChecked(item.raw)"
            :indeterminate="isPartlyChecked(item.raw)"
            tabindex="-1"
          />
        </template>
        <span>{{ search ? item.raw.path.join(' › ') : item.raw.title }}</span>
        <span v-if="item.raw.hasChildren" class="mp-tree-dropdown__count">({{ item.raw.childCount }})</span>
      </v-list-item>
    </template>

    <template #selection="{ item, index }">
      <template v-if="multiple">
        <v-chip v-if="index < chipLimit" size="small" closable @click:close="remove(item.raw.id)">{{ nameOf(item.raw) }}</v-chip>
        <span v-else-if="index === chipLimit" class="mp-tree-dropdown__more">+{{ chosen.size - chipLimit }} more</span>
      </template>
      <span v-else class="mp-tree-dropdown__value">{{ nameOf(item.raw) }}</span>
    </template>
  </v-autocomplete>
</template>

<style scoped>
/* The rows are in the menu, which is teleported, but they are this component's own elements,
   so its scoped rules reach them. `.v-list .v-list-item` is there to outrank the global menu-row
   rule, which sets the row's inline padding. */
.v-list .v-list-item.mp-tree-dropdown__row {
  padding-inline-start: calc(var(--mp-component-listItem-paddingInline) + var(--mp-tree-depth, 0) * var(--mp-component-tree-indent));
}

/* The arrow's box. A row with no children keeps it as a blank, so names line up down a level. */
.mp-tree-dropdown__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 var(--mp-component-tree-toggleSize);
  width: var(--mp-component-tree-toggleSize);
  height: var(--mp-component-tree-toggleSize);
  margin-inline-end: var(--mp-space-4);
}

/* A plain button, not v-btn: the button baseline is the 40px control, and this is a 24px mark in a row. */
.mp-tree-dropdown__toggle--button {
  padding: 0;
  border: 0;
  border-radius: var(--mp-radius-4);
  background: transparent;
  color: var(--on-surface-muted);
  cursor: pointer;
  appearance: none;
}

.mp-tree-dropdown__toggle--button:hover {
  background: var(--surface-interactive-hover);
  color: var(--on-surface);
}

.mp-tree-dropdown__toggle--button:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}

.mp-tree-dropdown__all {
  position: sticky;
  top: 0;
  z-index: 1;
  margin-bottom: var(--mp-space-4);
  background: inherit;
}

.mp-tree-dropdown__count {
  margin-inline-start: var(--mp-space-6);
  color: var(--on-surface-muted);
}

/* While the field has focus, Vuetify keeps 64px free for the search after the chips; past
   "+N more" that sent the input to a second, empty line. It takes what the line has left. */
.mp-tree-dropdown :deep(.v-field--focused input) {
  min-width: var(--mp-space-24);
}

.mp-tree-dropdown__more {
  margin-inline-start: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  white-space: nowrap;
}

.mp-tree-dropdown__value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
