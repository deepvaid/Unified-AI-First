<script setup lang="ts">
// A table whose cells are edited in place, like a small spreadsheet: every cell is a field, the
// arrow keys move between cells, a change is kept when the cell is left, and Undo takes it back.
//
// Transitional: the current app edits prices, stock and the like in grids. Future Maropost
// edits a record in a drawer and uses tables to read and select (the Data Table pattern); its
// one grid, the size chart, is a product surface of its own.
//
// The header and the row rhythm are the Data Table's (`component.table.*`). What a grid adds:
// a line between columns, a tighter cell inset, and a focus ring on the cell being edited.
import { computed, ref } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'

export type GridValue = string | number | boolean | null
export type GridRow = Record<string, GridValue>

export interface GridColumn {
  key: string
  title: string
  /** How the value is edited and aligned. `boolean` is a checkbox. */
  type?: 'text' | 'number' | 'currency' | 'boolean'
  /** Shown, not edited (an id, a computed total). */
  readonly?: boolean
  /** Text before the value, such as a currency sign. */
  prefix?: string
  /** Text after the value, such as a unit. */
  suffix?: string
}

export interface GridChange {
  row: GridRow
  key: string
  value: GridValue
  previous: GridValue
}

const props = withDefaults(defineProps<{
  columns: GridColumn[]
  /** The field of a row that identifies it. */
  itemKey?: string
  /** Names the grid: it has no visible title. */
  ariaLabel: string
  /** A search field above the grid that narrows the rows. */
  searchable?: boolean
  searchPlaceholder?: string
  /** Undo and Redo buttons above the grid. */
  history?: boolean
}>(), {
  itemKey: 'id',
  searchable: true,
  searchPlaceholder: 'Search',
  history: true,
})

const rows = defineModel<GridRow[]>('rows', { required: true })
const emit = defineEmits<{ change: [change: GridChange] }>()

const search = ref('')
const shown = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return rows.value
  return rows.value.filter((row) => props.columns.some((column) => String(row[column.key] ?? '').toLowerCase().includes(query)))
})

const isNumeric = (column: GridColumn) => column.type === 'number' || column.type === 'currency'

function display(row: GridRow, column: GridColumn): string {
  const value = row[column.key]
  if (value === null || value === undefined) return ''
  return column.type === 'currency' && typeof value === 'number' ? value.toFixed(2) : String(value)
}

/** A column is as wide as its longest value, within limits, so a name is not cut and a number is not lost in space. */
function widthOf(column: GridColumn): string | undefined {
  if (column.type === 'boolean') return undefined
  const longest = Math.max(column.title.length, ...rows.value.map((row) => display(row, column).length))
  return `${Math.min(Math.max(longest, 6), 36) + (column.prefix?.length ?? 0) + (column.suffix?.length ?? 0) + 4}ch`
}

// ── Changes, with a history to undo ──────────────────────────────────────
interface Step { id: GridValue; key: string; from: GridValue; to: GridValue }
const done = ref<Step[]>([])
const undone = ref<Step[]>([])

function write(id: GridValue, key: string, value: GridValue) {
  rows.value = rows.value.map((row) => (row[props.itemKey] === id ? { ...row, [key]: value } : row))
}

function set(row: GridRow, column: GridColumn, value: GridValue) {
  const previous = row[column.key] ?? null
  if (value === previous) return
  const id = row[props.itemKey] ?? null
  write(id, column.key, value)
  done.value = [...done.value, { id, key: column.key, from: previous, to: value }]
  undone.value = []
  emit('change', { row: { ...row, [column.key]: value }, key: column.key, value, previous })
}

/** Keeps what was typed, or puts the old value back when a number column is given something else. */
function commit(row: GridRow, column: GridColumn, event: Event) {
  const input = event.target as HTMLInputElement
  const text = input.value.trim()
  if (!isNumeric(column)) return set(row, column, text)
  const number = text === '' ? null : Number(text.replace(/,/g, ''))
  if (number !== null && Number.isNaN(number)) input.value = display(row, column)
  else set(row, column, number)
}

function undo() {
  const step = done.value[done.value.length - 1]
  if (!step) return
  write(step.id, step.key, step.from)
  done.value = done.value.slice(0, -1)
  undone.value = [...undone.value, step]
}

function redo() {
  const step = undone.value[undone.value.length - 1]
  if (!step) return
  write(step.id, step.key, step.to)
  undone.value = undone.value.slice(0, -1)
  done.value = [...done.value, step]
}

// ── Moving between cells ─────────────────────────────────────────────────
// The root is the card, a component: its element is `$el`.
const root = ref<{ $el: HTMLElement } | null>(null)

function focusCell(rowIndex: number, columnIndex: number) {
  const cell = root.value?.$el.querySelector<HTMLElement>(`[data-cell="${rowIndex}:${columnIndex}"]`)
  if (!cell) return false
  cell.focus()
  if (cell instanceof HTMLInputElement) cell.select()
  return true
}

/** Up, Down and Enter move by a row. Left and Right move by a cell once the caret is at the edge of the text. */
function onKeydown(event: KeyboardEvent, rowIndex: number, columnIndex: number, row: GridRow, column: GridColumn) {
  const input = event.target instanceof HTMLInputElement && event.target.type === 'text' ? event.target : null
  const step = (dr: number, dc: number) => {
    let c = columnIndex + dc
    // Skip the columns that hold no control.
    while (dc && props.columns[c]?.readonly) c += dc
    if (focusCell(rowIndex + dr, c)) event.preventDefault()
  }
  switch (event.key) {
    case 'ArrowUp': return step(-1, 0)
    case 'ArrowDown':
    case 'Enter': return step(1, 0)
    case 'ArrowLeft': if (!input || (input.selectionStart === 0 && input.selectionEnd === 0)) step(0, -1); return
    case 'ArrowRight': if (!input || input.selectionStart === input.value.length) step(0, 1); return
    case 'Escape': if (input) { input.value = display(row, column); input.select() }
  }
}
</script>

<template>
  <v-card ref="root" variant="flat" border rounded="lg" class="mp-grid-table overflow-hidden">
    <div v-if="searchable || history" class="mp-grid-table__toolbar">
      <!-- Toolbar search, not a form field: no label by design, and no details row so the bar keeps its height. -->
      <v-text-field
        v-if="searchable"
        v-model="search"
        class="mp-grid-table__search"
        prepend-inner-icon="search"
        :placeholder="searchPlaceholder"
        :aria-label="`${searchPlaceholder} ${ariaLabel}`"
        clearable
        hide-details
      />
      <v-spacer />
      <template v-if="history">
        <v-tooltip text="Undo" location="bottom">
          <template #activator="{ props: tip }">
            <v-btn v-bind="tip" icon variant="text" aria-label="Undo" :disabled="!done.length" @click="undo">
              <v-icon>undo-2</v-icon>
            </v-btn>
          </template>
        </v-tooltip>
        <v-tooltip text="Redo" location="bottom">
          <template #activator="{ props: tip }">
            <v-btn v-bind="tip" icon variant="text" aria-label="Redo" :disabled="!undone.length" @click="redo">
              <v-icon>redo-2</v-icon>
            </v-btn>
          </template>
        </v-tooltip>
      </template>
    </div>

    <v-table v-if="shown.length" class="mp-grid-table__table">
      <!-- The wrapper slot, so the table element is ours to name. -->
      <template #wrapper>
      <div class="v-table__wrapper">
      <table :aria-label="ariaLabel">
        <thead>
          <tr>
            <th
              v-for="column in columns"
              :key="column.key"
              scope="col"
              :class="{ 'mp-grid-table__cell--end': isNumeric(column), 'mp-grid-table__cell--center': column.type === 'boolean' }"
            >{{ column.title }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in shown" :key="String(row[itemKey])">
            <td
              v-for="(column, columnIndex) in columns"
              :key="column.key"
              class="mp-grid-table__cell"
              :style="{ minWidth: widthOf(column) }"
              :class="{
                'mp-grid-table__cell--end': isNumeric(column),
                'mp-grid-table__cell--center': column.type === 'boolean',
                'mp-grid-table__cell--readonly': column.readonly,
              }"
            >
              <span v-if="column.readonly" class="mp-grid-table__text">{{ column.prefix }}{{ display(row, column) }}{{ column.suffix }}</span>
              <v-checkbox-btn
                v-else-if="column.type === 'boolean'"
                density="compact"
                :model-value="!!row[column.key]"
                :data-cell="`${rowIndex}:${columnIndex}`"
                :aria-label="`${column.title}, row ${rowIndex + 1}`"
                @update:model-value="(value: boolean | null) => set(row, column, !!value)"
                @keydown="onKeydown($event, rowIndex, columnIndex, row, column)"
              />
              <label v-else class="mp-grid-table__field">
                <span v-if="column.prefix" class="mp-grid-table__affix" aria-hidden="true">{{ column.prefix }}</span>
                <input
                  type="text"
                  class="mp-grid-table__input"
                  :inputmode="isNumeric(column) ? 'decimal' : undefined"
                  :value="display(row, column)"
                  :data-cell="`${rowIndex}:${columnIndex}`"
                  :aria-label="`${column.title}, row ${rowIndex + 1}`"
                  @change="commit(row, column, $event)"
                  @keydown="onKeydown($event, rowIndex, columnIndex, row, column)"
                />
                <span v-if="column.suffix" class="mp-grid-table__affix" aria-hidden="true">{{ column.suffix }}</span>
              </label>
            </td>
          </tr>
        </tbody>
      </table>
      </div>
      </template>
    </v-table>

    <MpEmptyState
      v-else
      icon="search-x"
      :title="rows.length ? 'No rows match' : 'No rows yet'"
      :description="rows.length ? `Nothing here contains “${search.trim()}”.` : undefined"
      :action-label="rows.length ? 'Clear search' : undefined"
      @action="search = ''"
    />
  </v-card>
</template>

<style scoped>
.mp-grid-table__toolbar {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
  min-height: var(--mp-component-toolbar-minHeight);
  padding: var(--mp-space-12) var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
}

.mp-grid-table__search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: 0;
}

/* A line between columns is what tells a grid from a table. */
.mp-grid-table__table :is(th, td) + :is(th, td) {
  border-inline-start: 1px solid var(--border-subtle);
}

.mp-grid-table__table table {
  width: 100%;
}

.mp-grid-table__table th {
  min-width: var(--mp-component-grid-columnMinWidth);
  white-space: nowrap;
}

/* A header sits on its column's axis: the cells' inset and the cells' alignment. The long
   selector outranks the table baseline's own header rules (its 16px inset, start alignment). */
.mp-grid-table .mp-grid-table__table > .v-table__wrapper > table > thead > tr > th {
  padding-inline: var(--mp-component-grid-cellPaddingInline);
}

.mp-grid-table .mp-grid-table__table > .v-table__wrapper > table > thead > tr > th.mp-grid-table__cell--end {
  text-align: end;
}

.mp-grid-table .mp-grid-table__table > .v-table__wrapper > table > thead > tr > th.mp-grid-table__cell--center {
  text-align: center;
}

/* The cell has no inset of its own: its field fills it, so the whole cell is the click target
   and the focus ring sits on the cell's edge. The long selector outranks the table baseline,
   which sets a cell's height and inset by the same chain. */
.mp-grid-table__table > .v-table__wrapper > table > tbody > tr > td.mp-grid-table__cell {
  box-sizing: border-box;
  height: var(--mp-component-control-height);
  padding: 0;
}

.mp-grid-table__cell--end {
  text-align: end;
}

.mp-grid-table__cell--center {
  text-align: center;
}

.mp-grid-table__cell--center :deep(.v-selection-control) {
  justify-content: center;
}

.mp-grid-table__field {
  display: flex;
  align-items: center;
  gap: var(--mp-space-2);
  height: 100%;
  padding-inline: var(--mp-component-grid-cellPaddingInline);
  cursor: text;
}

.mp-grid-table__field:focus-within {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
  background: var(--surface-primary);
}

.mp-grid-table__field:hover:not(:focus-within) {
  background: var(--surface-interactive-hover);
}

.mp-grid-table__input {
  flex: 1 1 0;
  min-width: 0;
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--on-surface);
  font: inherit;
  font-variant-numeric: tabular-nums;
  text-align: inherit;
}

.mp-grid-table__affix {
  flex-shrink: 0;
  color: var(--on-surface-muted);
}

.mp-grid-table__text {
  display: block;
  padding-inline: var(--mp-component-grid-cellPaddingInline);
  color: var(--on-surface-muted);
  font-variant-numeric: tabular-nums;
}
</style>
