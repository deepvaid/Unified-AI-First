<script setup lang="ts">
// The search field of the app bar and the panel it opens: a flat list of results and actions
// under optional type tabs, moved through with the arrow keys. It was part of AppBar.
//
// It shows what it is given. The app decides what the items are, filters them as the query
// changes, and acts on `select`; this component owns the field, the panel and the keyboard.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { commandKey, isMac } from '@/utils/commandKey'

export interface SearchBarItem {
  id: string
  /** `ask` is the leading "ask the assistant" row, `action` does something, `nav` goes somewhere. */
  kind: 'ask' | 'action' | 'nav'
  /** Heading above the first item of a run with the same label. Empty for none. */
  sectionLabel: string
  /** Lucide icon. */
  icon: string
  title: string
  subtitle?: string
}

const props = withDefaults(defineProps<{
  /** The rows of the panel, already filtered for the query and the tab. */
  items: SearchBarItem[]
  /** Type tabs above the list. Fewer than two shows none. */
  tabs?: string[]
  placeholder?: string
  /** Names the field: it has no visible label. */
  ariaLabel: string
  /** The letter that, with ⌘ on a Mac and Ctrl elsewhere, goes to the field from anywhere on the page. The field shows it. */
  shortcut?: string
  /** How wide the panel is, in px. Narrower for a small field. */
  panelWidth?: number
}>(), {
  tabs: () => [],
  placeholder: 'Search',
  shortcut: '',
  panelWidth: 640,
})

const query = defineModel<string>({ default: '' })
const open = defineModel<boolean>('open', { default: false })
/** The chosen type tab. */
const tab = defineModel<string>('tab', { default: '' })

const emit = defineEmits<{ select: [item: SearchBarItem] }>()

// The combobox role belongs on the <input> alone. v-text-field's `role` prop also
// paints it on the .v-field wrapper — a second combobox with no aria-expanded
// (WCAG W-05) — so it is set here instead; the aria-* attrs reach the input as attrs.
// (A ref on the field itself would be overwritten by the menu activator's own ref.)
const root = ref<HTMLElement | null>(null)
onMounted(() => root.value?.querySelector('.appbar-search input')?.setAttribute('role', 'combobox'))

// Two things a menu does for its activator are wrong for a search field, so the field does them:
//  · a menu toggles on click, which closed the panel that focus had just opened. The menu is told
//    not to open on click; a click on the field, typing and Down open the panel. Focus alone does
//    not: a dialog that was opened from here gives focus back when it closes.
//  · a menu takes Up and Down and moves focus into its content, so the keys never reached this
//    field and the highlight never moved. Its keydown handler is left off the field. Focus stays
//    in the input, as a combobox needs; Tab still moves into the panel, to the type tabs.
function withoutMenuKeys(menuProps: Record<string, unknown>) {
  return { ...menuProps, onKeydown: undefined }
}

// The shortcut. Only the platform's own modifier: Ctrl+K in a Mac text field deletes to the end of the line.
function onShortcut(event: KeyboardEvent) {
  if (!props.shortcut || event.key.toLowerCase() !== props.shortcut.toLowerCase()) return
  if (event.defaultPrevented || event.altKey || event.shiftKey || event.metaKey !== isMac || event.ctrlKey === isMac) return
  // Not from under a dialog or a drawer.
  if (document.querySelector('.v-overlay--active > .v-overlay__scrim, .v-navigation-drawer__scrim')) return
  if (focusField()) event.preventDefault()
}

/** Goes to the field and opens the panel. False on a narrow screen, where the field is hidden. */
function focusField(): boolean {
  const input = root.value?.querySelector<HTMLInputElement>('.appbar-search input')
  if (!input?.offsetParent) return false
  input.focus()
  input.select()
  open.value = true
  return true
}
defineExpose({ focusField })
onMounted(() => window.addEventListener('keydown', onShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', onShortcut))

// The field's clear button gives null; the query is always text.
function onType(text: string | null) {
  query.value = text ?? ''
  open.value = true
}

const activeIndex = ref(0)

// Land on the first real result when a query is present (type → Enter goes
// there); otherwise highlight the Ask row so Enter asks.
function resetActiveIndex() {
  const firstResult = props.items.findIndex(i => i.kind !== 'ask')
  activeIndex.value = query.value.trim() && firstResult !== -1 ? firstResult : 0
}
watch(query, resetActiveIndex, { flush: 'post' })
watch(tab, resetActiveIndex, { flush: 'post' })
watch(open, (isOpen) => {
  if (isOpen) resetActiveIndex()
  // Closing goes back to the first tab. With no tabs there is nothing to go back to.
  else if (props.tabs.length) tab.value = props.tabs[0]!
})

function moveActive(delta: number) {
  const n = props.items.length
  if (!n) return
  activeIndex.value = (activeIndex.value + delta + n) % n
  nextTick(() => {
    document.getElementById(`palette-opt-${activeIndex.value}`)?.scrollIntoView({ block: 'nearest' })
  })
}

function onSearchKeydown(event: KeyboardEvent) {
  switch (event.key) {
    case 'ArrowDown': event.preventDefault(); open.value = true; moveActive(1); break
    case 'ArrowUp': event.preventDefault(); moveActive(-1); break
    case 'Enter': {
      event.preventDefault()
      const item = props.items[activeIndex.value]
      if (item) emit('select', item)
      break
    }
    case 'Escape': open.value = false; break
    // With no row and no tabs in it, the panel has nothing to go to: it would stay open over what comes next.
    case 'Tab': if (!props.items.length && props.tabs.length < 2) open.value = false; break
  }
}
</script>

<template>
  <div ref="root" class="mp-search-bar">
    <!-- The menu does not open on click or take the arrow keys: the field does both itself (see the script). -->
    <v-menu v-model="open" location="bottom start" offset="8" :close-on-content-click="false" :open-on-click="false">
      <template #activator="{ props: menuProps }">
        <!-- App-shell search, not a form field: the pill is label-free by
             design (see .appbar-search) and suppresses details so the app bar
             row height can never shift. -->
        <v-text-field
          v-bind="withoutMenuKeys(menuProps)"
          :model-value="query"
          hide-details
          prepend-inner-icon="search"
          :placeholder="placeholder"
          :aria-label="ariaLabel"
          class="appbar-search appbar-search--inline"
          bg-color="surface"
          clearable
          aria-haspopup="listbox"
          aria-controls="cmd-palette-list"
          :aria-expanded="open"
          :aria-activedescendant="open && items.length ? `palette-opt-${activeIndex}` : undefined"
          @click:control="open = true"
          @update:model-value="onType"
          @keydown="onSearchKeydown"
        >
          <template #append-inner>
            <kbd v-if="shortcut" class="appbar-search-cmd">{{ commandKey(shortcut) }}</kbd>
          </template>
        </v-text-field>
      </template>
      <v-card :width="panelWidth" max-width="calc(100vw - 32px)" rounded="lg" flat border class="cmd-palette">
        <div v-if="tabs.length > 1" class="cmd-palette__tabs" role="group" aria-label="Filter results by type">
          <button
            v-for="entry in tabs"
            :key="entry"
            type="button"
            class="cmd-palette__tab"
            :class="{ 'cmd-palette__tab--active': entry === tab }"
            :aria-pressed="entry === tab"
            @mousedown.prevent
            @click="tab = entry"
          >{{ entry }}</button>
        </div>
        <ul id="cmd-palette-list" class="cmd-palette__list" role="listbox" aria-label="Search results and actions">
          <template v-for="(item, i) in items" :key="item.id">
            <li
              v-if="item.sectionLabel && item.sectionLabel !== items[i - 1]?.sectionLabel"
              class="cmd-palette__section-label"
              role="presentation"
            >
              {{ item.sectionLabel }}
            </li>
            <li role="presentation">
              <button
                :id="`palette-opt-${i}`"
                type="button"
                role="option"
                :aria-selected="i === activeIndex"
                class="cmd-row"
                :class="{ 'cmd-row--active': i === activeIndex, 'cmd-row--ask': item.kind === 'ask' }"
                @click="emit('select', item)"
                @mouseenter="activeIndex = i"
              >
                <span class="cmd-row__icon" :class="{ 'cmd-row__icon--ask': item.kind === 'ask' }">
                  <v-icon size="17">{{ item.icon }}</v-icon>
                </span>
                <span class="cmd-row__body">
                  <span class="cmd-row__title">{{ item.title }}</span>
                  <span v-if="item.subtitle" class="cmd-row__sub">{{ item.subtitle }}</span>
                </span>
                <kbd v-if="i === activeIndex" class="cmd-row__enter">↵</kbd>
                <v-icon v-else-if="item.kind === 'nav'" size="15" class="cmd-row__chev">arrow-right</v-icon>
              </button>
            </li>
          </template>
        </ul>
        <p v-if="!items.length && $slots.empty" class="cmd-palette__empty" role="status"><slot name="empty" /></p>
        <div class="cmd-palette__footer">
          <span class="cmd-hint"><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
          <span class="cmd-hint"><kbd>↵</kbd> Open</span>
          <span class="cmd-hint"><kbd>esc</kbd> Close</span>
          <span v-if="$slots.brand" class="cmd-palette__brand"><slot name="brand" /></span>
        </div>
      </v-card>
    </v-menu>
  </div>
</template>

<style scoped>
/* The wrapper is here for the scoped styles and the ref. It makes no box, so the field is
   laid out by whatever holds the search bar (the bar's leading group). */
.mp-search-bar {
  display: contents;
}

.appbar-search {
  flex: 1 1 auto;
  min-width: 200px;
}

:deep(.appbar-search .v-field) {
  border-radius: var(--r-pill);
  background: var(--surface-secondary);
  border: 1px solid var(--border-default);
}

:deep(.appbar-search .v-field__outline) {
  --v-field-border-opacity: 0;
}

:deep(.appbar-search .v-field--focused .v-field__outline) {
  --v-field-border-opacity: 0;
}

:deep(.appbar-search .v-field--focused) {
  background: var(--surface-primary);
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-color: var(--accent);
}

/* P4-7/P4-4: the app bar's search and the data-table toolbar's search are the
   two search fields in the product — both now resolve to the same control-height
   token, so they cannot drift. This one was 34 + padding; that one was 38. */
:deep(.appbar-search .v-field) {
  box-sizing: border-box;
  min-height: var(--mp-component-control-height);
}

/* Vuetify's field wrapper top-aligns its content (align-items: flex-start,
   for the floating label this pill doesn't have). With the input flattened to
   its line box below, that pinned the text to the top of the 40px pill while
   the prepend icon and ⌘K chip stayed centred — so centre the wrapper, as the
   toolbar search already does. */
:deep(.appbar-search .v-field__field) {
  align-items: center;
}

:deep(.appbar-search .v-field__input) {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  min-height: 0 !important;
  padding-block: 0 !important;
}

:deep(.appbar-search input::placeholder) {
  /* Same 14px as the input text — a smaller placeholder read as a second type
     size in the one control (field-rework sweep). */
  color: var(--muted);
  font-weight: var(--mp-fontWeight-medium);
  opacity: 1;
}

:deep(.appbar-search .v-field__prepend-inner .v-icon) {
  color: var(--muted);
}

.appbar-search-cmd {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: var(--mp-space-2) var(--mp-space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--r-pill);
  background: transparent;
  color: var(--muted);
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-medium);
  white-space: nowrap;
}

/* ── Command palette (desktop universal search) ─────────────────────── */
.cmd-palette {
  border-color: var(--border-subtle);
  overflow: hidden;
  box-shadow: var(--elevation-modal);
}

.cmd-palette__list {
  max-height: min(60vh, 480px);
  overflow-y: auto;
  padding: var(--mp-space-6);
  margin: 0;
  list-style: none;
}

.cmd-palette__tabs {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
  padding: var(--mp-space-8) var(--mp-space-10);
  overflow-x: auto;
  border-bottom: 1px solid var(--border-subtle);
}

.cmd-palette__tab {
  flex-shrink: 0;
  padding: var(--mp-space-4) var(--mp-space-10);
  border: 0;
  border-radius: var(--mp-radius-full);
  background: transparent;
  color: var(--muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  cursor: pointer;
  transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease);
}

.cmd-palette__tab:hover {
  background: var(--surface-interactive-hover);
  color: var(--text-primary);
}

/* The selected-state fill: `interactive-active` is the panel's own white, which left the
   chosen tab marked by its text colour alone. */
.cmd-palette__tab--active {
  background: var(--surface-interactive-selected);
  color: var(--text-primary);
}

.cmd-palette__tab:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--focus-ring);
}

.cmd-palette__section-label {
  padding: var(--mp-space-10) var(--mp-space-10) var(--mp-space-4);
  color: var(--muted);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.cmd-row {
  display: grid;
  grid-template-columns: var(--mp-space-32) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--mp-component-listItem-gap);
  width: 100%;
  min-height: var(--mp-component-listItem-minHeight);
  padding: var(--mp-component-listItem-paddingBlock) var(--mp-space-10);
  border: 0;
  border-radius: var(--mp-component-nav-itemRadius);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
  font: inherit;
  text-align: left;
  scroll-margin: var(--mp-space-6);
  transition: background var(--dur-fast) var(--ease);
}

.cmd-row--active {
  background: var(--surface-interactive-hover);
}

.cmd-row:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--focus-ring);
}

.cmd-row__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-interactive);
  color: var(--text-primary);
}

.cmd-row--active .cmd-row__icon {
  background: var(--surface-interactive-active);
}

.cmd-row__icon--ask,
.cmd-row--active .cmd-row__icon--ask {
  background: var(--dv-action-gradient);
  color: var(--dv-action-on-gradient);
}

.cmd-row__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.cmd-row__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cmd-row--ask .cmd-row__title {
  font-weight: var(--mp-fontWeight-semibold);
}

.cmd-row__sub {
  margin-top: var(--mp-space-2);
  font-size: var(--mp-fontSize-12);
  line-height: 1.3;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cmd-row__chev {
  color: var(--muted);
  opacity: 0;
}

.cmd-row:hover .cmd-row__chev {
  opacity: 0.55;
}

.cmd-row__enter,
.cmd-palette__footer kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--mp-component-chip-height-sm);
  height: var(--mp-component-chip-height-sm);
  padding: 0 var(--mp-space-6);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-4);
  background: var(--surface-primary);
  color: var(--muted);
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-11);
  line-height: 1;
}

/* Said in place of the list when nothing fits. */
.cmd-palette__empty {
  margin: 0;
  padding: var(--mp-space-16) var(--mp-space-20);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

.cmd-palette__footer {
  display: flex;
  align-items: center;
  gap: var(--mp-space-14);
  padding: var(--mp-space-8) var(--mp-space-12);
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-secondary);
}

.cmd-hint {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
}

.cmd-palette__brand {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--muted);
}
</style>
