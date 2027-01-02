<script lang="ts">
/** One choice, and what helps to make it: what a figure comes to, or what a field holds. */
export interface Choice<Value extends string = string> {
  value: Value
  title: string
  /** Said under the list for the choice you are on. */
  help?: string
  /** The heading it is under. */
  group?: string
  icon?: string
  /** At the end of the row: "$493,978", "Online Store +7". */
  note?: string
  /** Its shape over the period, drawn before the note. */
  line?: readonly number[]
}
</script>

<script setup lang="ts" generic="Value extends string">
// The list behind a word of the builder's sentence. Every row is one line and shows what the choice would
// give, so it is made by looking; what it means is said once, under the list, for the row you are on.
//
// The keyboard stays in the search field, or on the list where there is none: arrows move, Enter chooses.
// So a row never takes focus, and is not a v-list-item. It has a menu row's own measures.
import { computed, nextTick, onMounted, ref, useId, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  items: Choice<Value>[]
  /** What is being chosen, for a screen reader: "Figure". */
  name: string
  /** The chosen one. A list of them lets several be chosen. */
  modelValue?: Value | Value[]
  /** What its search says: "Search figures". A list without one is not searched. */
  searchLabel?: string
  /** What the end of each row is: "Last 30 days". */
  caption?: string
}>()

const emit = defineEmits<{ choose: [value: Value] }>()
const search = defineModel<string>('search', { default: '' })

const id = useId()
const scroller = useTemplateRef('scroller')
const several = computed(() => Array.isArray(props.modelValue))
const isChosen = (value: Value) => (Array.isArray(props.modelValue) ? props.modelValue.includes(value) : props.modelValue === value)

/** The choices that match, under their headings. Those without one come first. */
const sections = computed(() => {
  const asked = search.value.trim().toLowerCase()
  const found = new Map<string, Choice<Value>[]>([['', []]])
  for (const item of props.items) {
    if (asked && !`${item.title} ${item.help ?? ''} ${item.group ?? ''} ${item.note ?? ''}`.toLowerCase().includes(asked)) continue
    const group = item.group ?? ''
    found.set(group, [...(found.get(group) ?? []), item])
  }
  return [...found].filter(([, items]) => items.length).map(([group, items]) => ({ group, items }))
})
const shown = computed(() => sections.value.flatMap((section) => section.items))

/** The row you are on. It starts on the one that is chosen. */
const on = ref(Math.max(0, several.value ? 0 : shown.value.findIndex((item) => isChosen(item.value))))
const current = computed(() => shown.value[on.value])
const hasHelp = computed(() => props.items.some((item) => item.help))
const rowId = (value: Value) => `${id}-${value.replace(/\W+/g, '-')}`

const bringIntoView = () => nextTick(() => scroller.value?.querySelector('.choice-list__row--on')?.scrollIntoView({ block: 'nearest' }))
function move(to: number) {
  on.value = Math.min(Math.max(to, 0), shown.value.length - 1)
  bringIntoView()
}
watch(search, () => move(0))
onMounted(bringIntoView)

function onKey(event: KeyboardEvent) {
  const to = { ArrowDown: on.value + 1, ArrowUp: on.value - 1, ...(props.searchLabel ? {} : { Home: 0, End: shown.value.length - 1 }) }[event.key]
  const chooses = event.key === 'Enter' || (!props.searchLabel && event.key === ' ')
  if (to === undefined && !chooses) return
  event.preventDefault()
  event.stopPropagation()
  if (to !== undefined) move(to)
  else if (current.value) emit('choose', current.value.value)
}

const W = 48
const H = 16
const POINTS = 12
/** A few points, each the average of its days: thirty in this width are only noise. Over its own range, as the
 *  chart tiles draw it. */
function pointsOf(days: readonly number[]): string {
  const line = days.length <= POINTS ? days : Array.from({ length: POINTS }, (_, at) => {
    const part = days.slice(Math.floor((at * days.length) / POINTS), Math.floor(((at + 1) * days.length) / POINTS))
    return part.reduce((sum, size) => sum + size, 0) / part.length
  })
  const low = Math.min(...line)
  const reach = Math.max(...line) - low || 1
  return line.map((size, at) => `${((at / Math.max(line.length - 1, 1)) * (W - 2) + 1).toFixed(1)},${(H - 2 - ((size - low) / reach) * (H - 4)).toFixed(1)}`).join(' ')
}
</script>

<template>
  <div class="choice-list" @keydown="onKey">
    <div v-if="searchLabel || caption" class="choice-list__head">
      <template v-if="searchLabel">
        <v-icon size="16" class="choice-list__glass">search</v-icon>
        <!-- A search, not a form field: no box of its own, and its line takes the focus mark. -->
        <input
          v-model="search"
          class="choice-list__search"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          autocomplete="off"
          :aria-controls="id"
          :aria-activedescendant="current && rowId(current.value)"
          :aria-label="searchLabel"
          :placeholder="searchLabel"
        >
      </template>
      <span v-else class="choice-list__name" aria-hidden="true">{{ name }}</span>
      <span v-if="caption" class="choice-list__caption">{{ caption }}</span>
    </div>

    <div
      v-show="shown.length"
      :id="id"
      ref="scroller"
      class="choice-list__rows"
      role="listbox"
      :aria-label="name"
      :aria-multiselectable="several || undefined"
      :tabindex="searchLabel ? -1 : 0"
      :aria-activedescendant="!searchLabel && current ? rowId(current.value) : undefined"
    >
      <div v-for="section in sections" :key="section.group" class="choice-list__section" :role="section.group ? 'group' : 'presentation'" :aria-label="section.group || undefined">
        <div v-if="section.group" class="choice-list__group" aria-hidden="true">{{ section.group }}</div>
        <!-- mousemove, not mouseenter: a list that scrolls under a still pointer keeps its row. -->
        <div
          v-for="item in section.items"
          :id="rowId(item.value)"
          :key="item.value"
          class="choice-list__row"
          :class="{ 'choice-list__row--on': item === current, 'choice-list__row--chosen': isChosen(item.value) }"
          role="option"
          :aria-selected="isChosen(item.value)"
          :aria-describedby="item === current && item.help ? `${id}-help` : undefined"
          @mousemove="on = shown.indexOf(item)"
          @mousedown.prevent
          @click="emit('choose', item.value)"
        >
          <v-icon v-if="item.icon" size="18" class="choice-list__icon">{{ item.icon }}</v-icon>
          <span class="choice-list__title">{{ item.title }}</span>
          <svg v-if="item.line" class="choice-list__line" :class="{ 'choice-list__line--alone': !item.note }" :viewBox="`0 0 ${W} ${H}`" aria-hidden="true"><polyline :points="pointsOf(item.line)" /></svg>
          <span v-if="item.note" class="choice-list__note">{{ item.note }}</span>
          <v-icon v-if="isChosen(item.value)" size="16" class="choice-list__check">check</v-icon>
        </div>
      </div>
    </div>
    <p v-if="!shown.length" class="choice-list__none" role="status">Nothing matches “{{ search }}”.</p>

    <p v-if="hasHelp && current" :id="`${id}-help`" class="choice-list__help">{{ current.help }}</p>
  </div>
</template>

<style scoped>
/* The panel is raised, and the dark theme's hairline is the panel's own colour there: this one is seen on both. */
.choice-list {
  --choice-rule: color-mix(in srgb, var(--text-muted) 22%, transparent);

  display: flex;
  flex-direction: column;
  min-height: 0;
}

.choice-list__head {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
  padding-inline: var(--mp-space-16);
  border-block-end: 1px solid var(--choice-rule);
}

.choice-list__head:focus-within {
  border-block-end-color: var(--focus-ring);
  box-shadow: inset 0 -1px 0 var(--focus-ring);
}

.choice-list__glass {
  color: var(--text-muted);
}

.choice-list__search {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: none;
  color: var(--text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-14);
}

.choice-list__search::placeholder {
  color: var(--text-muted);
  opacity: 1;
}

.choice-list__name {
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.choice-list__caption {
  margin-inline-start: auto;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
}

/* One grid for every row, so the drawings and the figures stand in columns: icon, name, line, note, check. */
.choice-list__rows {
  display: grid;
  grid-template-columns: auto minmax(max-content, 1fr) auto minmax(0, max-content) auto;
  align-content: start;
  min-height: 0;
  padding: var(--mp-space-4);
  overflow-y: auto;
  /* The row you are on is brought clear of the fade. */
  scroll-padding-block: var(--mp-space-32);
  outline: 0;
  scrollbar-color: var(--border-default) transparent;
  scrollbar-width: thin;
  container-type: scroll-state;
}

/* More below: the last row fades instead of being cut. */
.choice-list__rows::after {
  position: sticky;
  grid-column: 1 / -1;
  inset-block-end: calc(var(--mp-space-4) * -1);
  height: var(--mp-space-32);
  margin-block-start: calc(var(--mp-space-32) * -1);
  background: linear-gradient(to top, var(--surface-overlay), transparent);
  content: '';
  opacity: 0;
  pointer-events: none;
}

.choice-list__section {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}

.choice-list__section + .choice-list__section {
  margin-block-start: var(--mp-space-4);
  padding-block-start: var(--mp-space-4);
  border-block-start: 1px solid var(--choice-rule);
}

.choice-list__group {
  grid-column: 1 / -1;
  padding: var(--mp-space-6) var(--mp-component-listItem-paddingInline) var(--mp-space-2);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
}

.choice-list__row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-content: center;
  align-items: baseline;
  min-height: var(--mp-component-menu-itemHeight);
  padding-inline: var(--mp-component-listItem-paddingInline);
  border-radius: var(--mp-component-chip-radius);
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  cursor: pointer;
}

.choice-list__row--on {
  background: rgba(var(--v-theme-on-surface), var(--v-hover-opacity));
}

/* The same tint as the word it was opened from, and as the chosen chart. */
.choice-list__row--chosen {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.choice-list__row--chosen.choice-list__row--on {
  background: color-mix(in srgb, var(--accent-default) 6%, var(--accent-container));
}

.choice-list__icon,
.choice-list__line,
.choice-list__check {
  align-self: center;
}

.choice-list__icon {
  grid-column: 1;
  margin-inline-end: var(--mp-component-listItem-gap);
  color: var(--text-muted);
}

.choice-list__title {
  grid-column: 2;
  font-weight: var(--mp-fontWeight-medium);
}

.choice-list__line {
  grid-column: 3;
  width: var(--mp-space-48);
  margin-inline-start: var(--mp-space-12);
  overflow: visible;
  fill: none;
  stroke: color-mix(in srgb, var(--accent-default) 60%, var(--surface-primary));
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.5;
}

/* Without a note it takes the note's place, so one drawing does not cost every row a column. */
.choice-list__line--alone {
  grid-column: 4;
  justify-self: end;
}

.choice-list__row--on .choice-list__line,
.choice-list__row--chosen .choice-list__line {
  stroke: var(--accent-default);
}

.choice-list__note {
  grid-column: 4;
  margin-inline-start: var(--mp-space-16);
  overflow: hidden;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  font-variant-numeric: tabular-nums;
  text-align: end;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:is(.choice-list__row--on, .choice-list__row--chosen) > :is(.choice-list__icon, .choice-list__note) {
  color: inherit;
}

.choice-list__check {
  grid-column: 5;
  margin-inline-start: var(--mp-space-8);
  color: var(--accent-default);
}

.choice-list__none {
  margin: 0;
  padding: var(--mp-space-16);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-14);
}

.choice-list__help {
  flex: none;
  min-height: var(--mp-component-menu-itemHeight);
  margin: 0;
  padding: var(--mp-space-8) var(--mp-space-16);
  border-block-start: 1px solid var(--choice-rule);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-space-20);
}

@container scroll-state(scrollable: bottom) {
  .choice-list__rows::after {
    opacity: 1;
  }
}
</style>
