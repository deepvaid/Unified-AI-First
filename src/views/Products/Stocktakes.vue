<script lang="ts">
/** The list's columns. Inventory works out which of them have room: this view has no element of its own to measure. */
export const COUNT_HEADERS = [
  { title: 'Stocktake', key: 'id' }, { title: 'Name', key: 'name' }, { title: 'Location', key: 'site', hideBelow: 'md' as const }, { title: 'Scope', key: 'scope', hideBelow: 'md' as const },
  { title: 'Progress', key: 'done', hideBelow: 'sm' as const }, { title: 'Status', key: 'status', hideBelow: 'sm' as const },
  { title: 'Started by', key: 'owner', hideBelow: 'lg' as const }, { title: 'Started', key: 'started', hideBelow: 'lg' as const },
]
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDisplay } from 'vuetify'
import { useRoute, useRouter } from 'vue-router'
import { useCommerceStore } from '@/stores/useCommerce'
import { canPost, canSubmit, conflicts, difference, impact, isGone, isOpen, largestFirst, linesToPost, lineValue, movedSince, MULTIPLE_MATCHES, openLines, overlappingCounts, progress, readCountSheet, reopen, scan, splitScan, undoScan, validUnits, type CountLine, type ScanReceipt, type Stocktake } from '@/commerce/stocktake'
import { adjustmentStatus, anyOf, isAdjustment, unitsOff } from '@/commerce/stockAdjustment'
import { filterStockRows, stockDate, stockQuantity, stocktakeImpact } from '@/commerce/stockDisplay'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrencyCents } from '@/utils/formatCurrency'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { useToast } from '@/composables/useToast'
import { useNotifications } from '@/stores/useNotifications'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import StockAdjustmentRequest from '@/components/products/StockAdjustmentRequest.vue'

const props = defineProps<{
  visible: boolean
  locations: { id: string; name: string }[]
  actor: string
  /** This person can post a count. Anyone else submits it to one of `approvers`. */
  mayApprove: boolean
  approvers: string[]
  /** Whether the list has room for a column. One without it reads under the stocktake's name. */
  shows: (column: string) => boolean
}>()
const store = useCommerceStore()
const route = useRoute()
const { own, inventory, stocktakes } = useAccountRecords(() => String(route.params.accountId ?? '2000290'))
const { xs } = useDisplay()
const router = useRouter()
const toast = useToast()
const site = (id: string) => props.locations.find(l => l.id === id)?.name ?? id
const signed = (n: number) => (n > 0 ? '+' : '') + n.toLocaleString()
const search = ref('')
const filter = ref('all')
const scanner = ref('')
const editingRow = ref('')
const importing = ref(false)
const sheetError = ref('')
const upload = ref<File | null>(null)
function templateCsv() {
  if (take.value) downloadCsv(take.value.id + '-template', sheet.value, [
    { title: 'SKU', value: 'sku' }, { title: 'Counted', value: () => '' },
  ])
}
function openImport() {
  upload.value = null
  sheetError.value = ''
  importing.value = true
}
async function importCsv() {
  const t = take.value
  const file = upload.value
  if (!t || !file || !editing.value) return
  try {
    const text = await file.text()
    if (take.value !== t || !editing.value || !importing.value || upload.value !== file) return
    const changes = readCountSheet(text, t.lines)
    changes.forEach((qty, line) => { line.counted = qty })
    t.imports ??= []
    t.imports.unshift({ fileName: file.name, rowsChanged: changes.size, user: props.actor, at: new Date().toISOString() })
    importing.value = false
    clearSearch()
    toast.success(`Imported ${stockQuantity(changes.size, 'count')} for review`)
  } catch (e) {
    sheetError.value = e instanceof Error ? e.message : 'Unable to read this file.'
  }
}
const name = ref('')
const scanField = ref<{ focus: () => void; blur: () => void }>()
const recent = ref<ScanReceipt[]>([])
const scanError = ref('')
const invalidRow = ref('')
/** What was typed on the invalid row: it stays in the field beside its error. */
const invalidText = ref('')
const creating = ref(false)
const confirming = ref(false)
const cancelling = ref(false)
const recounting = ref(false)
const asking = ref(false)
const location = ref('')
const scope = ref('Full location')
const category = ref('')
const selected = ref<string[]>([])
const blind = ref(false)
const take = computed(() => props.visible ? stocktakes.value.find(t => t.id === route.query.count) : undefined)
const editing = computed(() => take.value?.status === 'In progress')
const reviewing = computed(() => take.value?.status === 'In review')
const waiting = computed(() => take.value?.status === 'Awaiting approval')
/**
 * Expected stock and differences are kept from whoever counts: in a blind count until it is approved
 * (a cancelled one never was), and in a recount until it is counted.
 */
const hidden = computed(() => {
  const t = take.value
  if (!t || t.status === 'Completed') return false
  if (t.status === 'Cancelled') return t.blind && !props.mayApprove
  return t.blind ? editing.value || !props.mayApprove : editing.value && !!t.recount
})
/** What is on the count sheet: while counting, only the lines still open. */
const sheet = computed(() => (!take.value ? [] : editing.value ? openLines(take.value) : take.value.lines))
/** A phone or a warehouse scanner: one screen made for the next scan, in place of the count sheet. */
const handheld = computed(() => xs.value && editing.value)
/** On a handheld, the product on screen: the last one scanned, or picked from the list. */
const current = ref<CountLine>()
const listing = ref(false)
/** The scan field opens no on-screen keyboard until someone asks to type a code. */
const typing = ref(false)
const quantity = ref('')
const quantityError = ref('')
const countable = computed(() => inventory.value.filter(row => !row.fromParts))
const eligible = computed(() => scope.value === 'Selected SKUs' ? countable.value : countable.value.filter(row => row.locationId === location.value || location.value in row.stockByLocation))
const categories = computed(() => [...new Set(eligible.value.map(row => row.category))].sort())
const scoped = computed(() => eligible.value.filter(row => scope.value === 'Full location'
  || (scope.value === 'Category' ? row.category === category.value : selected.value.includes(row.id))))
const overlaps = computed(() => creating.value ? overlappingCounts(store.stocktakes, location.value, scoped.value) : [])
const choices = computed(() => eligible.value.map(row => ({ title: row.sku + ' · ' + row.name, value: row.id })))
const posting = computed(() => (take.value ? linesToPost(take.value, store.inventoryById) : []))
const summary = computed(() => progress(editing.value ? sheet.value : posting.value))
const stale = computed(() => take.value && isOpen(take.value) ? conflicts(take.value, store.inventoryById, store.stockHistory) : [])
const ready = computed(() => !!take.value && canPost(take.value, store.inventoryById, store.stockHistory))
/** What the differences come to. Cost prices are for people who can approve. */
const countedHere = computed(() => progress(sheet.value).done)
const hiddenUntil = computed(() => (take.value?.blind && !props.mayApprove ? 'it is approved' : 'review'))
/** An item is gone from an open line, so the count cannot go on. */
const goneText = computed(() => 'A SKU was removed or replaced. ' + (mayCancel.value ? 'Cancel this count and start a new one.' : `Ask ${anyOf(props.approvers)} to cancel this count.`))
const worth = computed(() => impact(posting.value))
const money = (value: number) => (value < 0 ? '−' : '') + formatCurrencyCents(Math.abs(value))
const inWords = (units: number) => (!units ? 'matched' : `${Math.abs(units).toLocaleString()} ${units < 0 ? 'missing' : 'found'}`)
/** Under who submitted it: what happens next, and for whoever cannot approve, who can. */
const waitingText = computed(() => ['Stock has not changed yet.', ...(props.mayApprove ? [] : [
  props.approvers.length ? `${anyOf(props.approvers)} can approve it.` : '',
  take.value?.note ? `Note: ${take.value.note}` : '',
])].filter(Boolean).join(' '))
/** Someone who can approve is looking at a count that is counted. */
const judging = computed(() => (waiting.value || reviewing.value) && props.mayApprove)
const moved = (line: CountLine) => (judging.value && take.value ? movedSince(line, take.value.location, store.stockHistory) : 0)
const missing = computed(() => stale.value.some(line => store.inventoryById.get(line.id)?.sku !== line.sku))
const recountLines = computed(() => stale.value.length ? stale.value
  : take.value ? openLines(take.value).filter(l => l.counted != null && l.expected !== l.counted) : [])
const tabs = computed(() => [
  { label: 'All items', key: 'all', count: sheet.value.length },
  { label: 'Uncounted', key: 'blank', count: sheet.value.filter(l => l.counted == null).length },
  { label: 'Counted', key: 'done', count: sheet.value.filter(l => l.counted != null).length },
  ...(hidden.value ? [] : [{ label: 'Differences', key: 'variance', count: progress(sheet.value).differences }]),
])
const filtered = computed(() => (editing.value || hidden.value ? sheet.value : largestFirst(sheet.value)).filter(l => filter.value === 'all' || l.id === editingRow.value
  || (filter.value === 'blank' ? l.counted == null : l.counted != null && (filter.value === 'done' || l.expected !== l.counted))))
function actionLabel(t: Pick<Stocktake, 'recount'> & { status: string }) {
  if (t.status === 'In progress') return t.recount ? 'Recount' : 'Resume'
  return t.status === 'In review' ? 'Review' : t.status === 'Awaiting approval' && props.mayApprove ? 'Approve' : 'View'
}
/** Nothing counted yet in an account someone signed up for, which has none of the demo company's sample counts to try. */
const none = computed(() => own.value && !stocktakes.value.length)
const list = computed(() => stocktakes.value.map(t => ({ ...t, site: site(t.location), done: progress(t.lines).done,
  ...(isAdjustment(t) ? { scope: `Take ${unitsOff(t)} off · ${t.note}`, status: adjustmentStatus(t) } : {}) }))
  .sort((a, b) => Number(!!a.closed) - Number(!!b.closed) || Number(b.status === 'Awaiting approval') - Number(a.status === 'Awaiting approval')))
const tableHeaders = computed(() => [
  ...COUNT_HEADERS.filter(h => h.key !== 'name' && props.shows(h.key)),
  { title: '', key: 'actions', sortable: false },
])
/** Closed one-item adjustments soon outnumber the counts. */
const kinds = ref<string[]>([])
const KIND_FILTER = { key: 'kind', label: 'Type', options: [{ label: 'Stocktakes', value: 'count' }, { label: 'Adjustments', value: 'adjustment' }] }
const kindFilters = computed(() => (kinds.value.length ? [{ key: 'kind', label: 'Type: ' + KIND_FILTER.options.filter(o => kinds.value.includes(o.value)).map(o => o.label).join(', ') }] : []))
const ofKind = computed(() => list.value.filter(t => !kinds.value.length || kinds.value.includes(t.kind ?? 'count')))
const matchingCounts = computed(() => filterStockRows(ofKind.value, search.value,
  t => [t.name, t.id, t.site, t.scope, t.owner, t.status, stockDate(t.started)]))
const shown = computed(() => {
  const term = search.value.trim().toLowerCase()
  return filtered.value.filter(l => (l.name + ' ' + l.sku + ' ' + (l.barcode ?? '')).toLowerCase().includes(term))
})
const lineHeaders = computed(() => [
  { title: 'Product / SKU', key: 'name', minWidth: '155px' },
  ...(hidden.value || xs.value ? [] : [{ title: 'Expected', key: 'expected', align: 'end' as const }]),
  { title: 'Counted', key: 'counted', width: 130, sortable: false, align: 'end' as const },
  ...(hidden.value || xs.value ? [] : [{ title: 'Difference', key: 'delta', sortable: false, align: 'end' as const }]),
  ...(hidden.value || xs.value || editing.value || !props.mayApprove ? [] : [{ title: 'Value at cost', key: 'value', sortable: false, align: 'end' as const }]),
])
function clearSearch() {
  filter.value = 'all'
  search.value = scanner.value = scanError.value = editingRow.value = invalidRow.value = invalidText.value = ''
  recent.value = []
  current.value = undefined
  listing.value = typing.value = false
}
watch([take, () => props.visible], () => {
  clearSearch()
  if (!editing.value && !hidden.value && summary.value.differences) filter.value = 'variance'
  importing.value = cancelling.value = confirming.value = recounting.value = asking.value = false
}, { immediate: true })
watch(() => take.value?.id, () => {
  if (props.visible) window.scrollTo({ top: 0 })
}, { flush: 'post' })
// Start, Review, Edit counts and Post each take their own button away.
watch(() => [take.value?.id, take.value?.status], () => void keepFocusOnPage())
function create(sample = false) {
  name.value = ''
  // Where there is something to count, or a sheet would open empty.
  location.value = sample ? 'loc-bondi' : (props.locations.find(l => countable.value.some(row => l.id in row.stockByLocation)) ?? props.locations[0])?.id ?? ''
  scope.value = sample ? 'Category' : 'Full location'
  category.value = sample ? 'Retail POS' : ''
  selected.value = []
  blind.value = false
  creating.value = true
}
function open(id?: string) {
  creating.value = false
  router.push({ query: { view: 'stocktakes', count: id } })
}
function start() {
  if (!scoped.value.length || overlaps.value.length) return
  const label = scope.value === 'Category' ? category.value : scope.value
  const id = store.startStocktake(scoped.value, location.value, label, blind.value, props.actor, name.value)
  if (id) open(id)
}
function enter(line: CountLine, raw: string | number | null) {
  recent.value = []
  const blank = raw == null || raw === ''
  const n = Number(raw)
  const invalid = !blank && !validUnits(n)
  invalidRow.value = invalid ? line.id : ''
  invalidText.value = invalid ? String(raw) : ''
  line.counted = blank || invalid ? null : n
}
function addScan(code = scanner.value.trim()) {
  if (!take.value || !editing.value || !code) return
  const result = scan(sheet.value, code)
  scanner.value = ''
  if (typing.value) {
    // Leaving the field and coming back puts the on-screen keyboard away after a typed code.
    scanField.value?.blur()
    void nextTick(() => scanField.value?.focus())
  } else scanField.value?.focus()
  if (typeof result === 'string') {
    scanError.value = code + ' · ' + (take.value.recount && result !== MULTIPLE_MATCHES ? 'Not part of this recount.' : result)
    if (result === MULTIPLE_MATCHES) openList('all', code)
    return
  }
  if (invalidRow.value === result.line.id) invalidRow.value = invalidText.value = ''
  show(result.line)
  recent.value = [result, ...recent.value.slice(0, 4)]
}
function undoLast() {
  const last = recent.value.shift()
  if (!last || !editing.value) return
  const undone = undoScan(last)
  show(last.line)
  scanError.value = undone ? '' : 'This count changed. Check the quantity on the row.'
  scanField.value?.focus()
}
function show(line: CountLine) {
  current.value = line
  listing.value = false
  scanError.value = ''
}
function openList(key: string, term = '') {
  filter.value = key
  search.value = term
  listing.value = true
}
async function typeCode() {
  typing.value = true
  await nextTick()
  scanField.value?.focus()
}
function setCount(line: CountLine, next: number | null) {
  if (!validUnits(next) && next !== null || next === line.counted) return
  recent.value = [{ line, before: line.counted, after: next }, ...recent.value.slice(0, 4)]
  line.counted = next
}
function resetQuantity() {
  quantity.value = String(current.value?.counted ?? '')
  quantityError.value = ''
}
watch([current, () => current.value?.counted], resetQuantity)
function saveQuantity() {
  const line = current.value
  if (!take.value || !line) return
  const { typed, code } = splitScan(quantity.value, take.value.lines)
  if (typed || !code) {
    const next = typed ? Number(typed) : null
    if (next !== null && !validUnits(next)) {
      quantityError.value = 'Use whole units, 0 or more'
      return
    }
    setCount(line, next)
  }
  resetQuantity()
  if (code) addScan(code)
}
function scanFromSearch() {
  const { code } = splitScan(search.value, take.value?.lines ?? [])
  if (!code) return
  search.value = ''
  addScan(code)
}
/** After a tap on the handheld screen, the scan field takes the next scan again. */
function readyToScan(event: MouseEvent) {
  // A click from the keyboard has no detail: leave the focus where that person put it.
  if (event.detail && !(event.target as Element).closest('.v-input')) scanField.value?.focus()
}
/** A scanner types wherever the focus is. Outside a field, a menu or a dialog, that is the scan field. */
function catchScan(event: KeyboardEvent) {
  if (!handheld.value || event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return
  if (!(event.target as Element).closest('input, textarea, [role="menu"], [role="dialog"]')) scanField.value?.focus()
}
onMounted(() => window.addEventListener('keydown', catchScan))
onBeforeUnmount(() => window.removeEventListener('keydown', catchScan))
// Opening a count, and closing a dialog over it, leaves the scan field ready.
watch(() => handheld.value && !importing.value && !cancelling.value && !recounting.value && take.value?.id, async ready => {
  if (!ready) return
  await nextTick()
  scanField.value?.focus()
}, { immediate: true, flush: 'post' })
function showRemaining() {
  search.value = ''
  filter.value = 'blank'
}
function recount() {
  const t = take.value
  if (!t || missing.value || !(editing.value || reviewing.value) || !recountLines.value.length) return
  reopen(t, recountLines.value, store.inventoryById)
  clearSearch()
  filter.value = 'blank'
}
function review(t: Stocktake) {
  if (!summary.value.complete || stale.value.length) return
  t.status = 'In review'
  clearSearch()
  if (!hidden.value && summary.value.differences) filter.value = 'variance'
}
function send() {
  if (!take.value || !store.submitStocktake(take.value.id, props.actor)) {
    toast.warning('Check the quantities before sending the count for approval.')
    return
  }
  toast.success('Sent for approval. Stock has not changed yet.')
  clearSearch()
  if (!hidden.value && summary.value.differences) filter.value = 'variance'
}
// ── Asking for a recount ─────────────────────────────────────────
const askFor = ref<string[]>([])
const askMessage = ref('')
/** What the approver can ask for: every difference, and what can no longer be posted as it is. */
const askable = computed(() => largestFirst(posting.value.filter(l => difference(l) || stale.value.includes(l))))
function openAsk() {
  askFor.value = (stale.value.length ? stale.value : askable.value).map(l => l.id)
  askMessage.value = ''
  asking.value = true
}
function askRecount() {
  if (!take.value || !store.askForRecount(take.value.id, askFor.value, props.actor, askMessage.value)) return
  toast.success(`Recount asked for ${stockQuantity(askFor.value.length, 'SKU')}.`)
  open()
}
function post() {
  if (!take.value || !store.postStocktake(take.value.id, props.actor)) {
    toast.warning('Check the quantities and review changes before posting.')
    return
  }
  toast.success(summary.value.differences
    ? `Stocktake posted. Updated ${stockQuantity(summary.value.differences, 'SKU')}.`
    : 'Stocktake completed. No stock changes were needed.')
  clearSearch()
}
/** Once it has been submitted, only someone who can approve it can throw it away. */
const mayCancel = computed(() => !!take.value && isOpen(take.value) && (props.mayApprove || !take.value.submitted))
function cancel() {
  if (!take.value || !mayCancel.value || !store.cancelStocktake(take.value.id, props.actor)) return
  open()
}
function exportReport() {
  const t = take.value
  if (!t) return downloadCsv('stocktakes', matchingCounts.value.map(row => ({
    ...row, done: isAdjustment(row) ? '' : `${row.done} of ${row.lines.length}`,
  })), COUNT_HEADERS.map(h => ({ title: h.title, value: h.key as keyof typeof list.value[number] })))
  downloadCsv(t.id, t.lines, [
    { title: 'Location', value: () => site(t.location) }, { title: 'SKU', value: 'sku' }, { title: 'Product', value: 'name' },
    { title: 'Counted', value: 'counted' },
    { title: 'Expected', value: l => hidden.value ? null : l.expected },
    { title: 'Difference', value: l => hidden.value || l.counted == null || l.leftOut ? null : l.counted - l.expected },
    ...(props.mayApprove && !hidden.value ? [{ title: 'Value at cost', value: (l: CountLine) => (l.leftOut ? null : lineValue(l)) }] : []),
    { title: 'Status', value: l => (l.leftOut ? 'Not posted' : t.status) }, { title: 'Note', value: () => t.note },
  ])
}
/** Something waits for whoever can approve: it is in the bell, which opens it. */
function tellApprover(id: string, what: string) {
  useNotifications().push({
    id: `stocktake-${id}-${store.stocktakes.find(c => c.id === id)?.submitted?.at}`,
    title: `${what} is waiting for your approval`,
    to: { name: 'Inventory', params: { accountId: route.params.accountId as string }, query: { view: 'stocktakes', count: id } },
  })
}
/** A finished count from another store and one damaged item, as a Stock Counter would send them, so approving can be tried at once. */
function trySamples() {
  const count = sampleCount()
  const adjustment = store.stocktakes.some(t => isAdjustment(t) && isOpen(t)) || sampleAdjustment()
  if (count || adjustment) toast.success('Jake Thompson sent these for your approval.')
  else toast.info(`Finish or cancel the open count at ${site('loc-chadstone')} first.`)
}
function sampleAdjustment() {
  const row = countable.value.find(r => r.category !== 'Retail POS' && r.cost && r.stockByLocation[r.locationId]! > 2)
  const id = row && store.requestAdjustment(row.id, row.stockByLocation[row.locationId]! - 2, row.locationId, 'Jake Thompson', 'Damaged', 'Crushed in delivery. They are in the returns bin.')
  if (id) tellApprover(id, `Taking 2 ${row.name} off at ${site(row.locationId)}`)
  return !!id
}
function sampleCount() {
  const at = 'loc-chadstone'
  const rows = store.inventory.filter(row => row.category === 'Retail POS')
  const held = overlappingCounts(store.stocktakes, at, rows)[0]
  if (held) return !!held.submitted
  const id = store.startStocktake(rows, at, 'Retail POS', false, 'Jake Thompson', 'Friday close')
  const t = store.stocktakes.find(c => c.id === id)
  if (!t) return false
  const off: Record<string, number> = { 'BAG-LTH-BLK': -2, 'JACK-220-OLI-M': -1, 'TEE-001-WHT-M': -4, 'CAP-001-NVY': 3 }
  for (const line of t.lines) line.counted = Math.max(0, line.expected + (off[line.sku] ?? 0))
  t.note = 'Counted twice. Totes are not in the back room either.'
  t.status = 'In review'
  store.submitStocktake(id, 'Jake Thompson')
  tellApprover(id, `${t.name} at ${site(at)}`)
  return true
}
defineExpose({ create, exportReport })
</script>

<template>
  <template v-if="visible">
    <template v-if="!take">
      <v-card v-if="!own && (!xs || !list.length)" flat border rounded="lg" class="mp-card-inset d-flex flex-wrap align-center ga-4">
        <v-avatar color="primary" variant="tonal" rounded="lg"><v-icon>clipboard-list</v-icon></v-avatar>
        <div class="flex-grow-1">
          <h2 class="text-h6">Count stock by location</h2>
          <p class="text-body-2 text-medium-emphasis">Count by location, category or SKU. Enter units, scan SKUs or import a CSV before review.</p>
        </div>
        <div class="d-flex flex-wrap ga-2">
          <v-btn v-if="mayApprove" variant="text" @click="trySamples">Try approving</v-btn>
          <v-btn variant="outlined" prepend-icon="store" @click="create(true)">Count Bondi POS items</v-btn>
        </div>
      </v-card>
      <v-card flat border rounded="lg">
        <MpDataTableToolbar v-if="!none" v-model:search="search" v-model:quick-filter-value="kinds" :quick-filter="list.some(isAdjustment) ? KIND_FILTER : undefined" :active-filters="kindFilters"
          title="Stocktakes" search-placeholder="Search stocktakes" :total-count="matchingCounts.length" @remove-filter="kinds = []" @clear-filters="kinds = []" />
        <v-data-table :items="matchingCounts" :headers="tableHeaders" :hide-default-header="none" :hide-default-footer="none" density="comfortable" class="mp-table">
          <template #item.id="{ item }">
            <div class="py-2">
              <router-link class="mp-link font-weight-medium" :class="{ 'text-break': !shows('status') }" :to="{ query: { view: 'stocktakes', count: item.id } }">{{ item.name || item.id }}</router-link>
              <div v-if="item.name" class="text-caption text-medium-emphasis">{{ item.id }}</div>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!shows('site')" class="text-body-2">{{ item.site }} · {{ item.scope }}</div>
              <div v-if="!shows('owner')" class="text-caption text-medium-emphasis">Started by {{ item.owner }}, {{ stockDate(item.started) }}</div>
              <div v-if="!shows('status')" class="d-flex align-center flex-wrap ga-1 mt-1">
                <MpStatusChip :status="item.status" size="sm" />
                <span v-if="!isAdjustment(item)" class="text-caption">{{ item.done }} / {{ item.lines.length }}</span>
              </div>
            </div>
          </template>
          <template #item.actions="{ item }">
            <v-btn :variant="item.closed ? 'text' : 'tonal'" color="primary" size="small" @click="open(item.id)">{{ actionLabel(item) }}</v-btn>
          </template>
          <template #item.done="{ item }">
            <span v-if="isAdjustment(item)">—</span>
            <template v-else>
              <span class="num">{{ item.done }} / {{ item.lines.length }}</span>
              <v-progress-linear class="mt-1" rounded color="primary" :model-value="100 * item.done / item.lines.length" />
            </template>
          </template>
          <template #item.started="{ item }">{{ stockDate(item.started) }}</template>
          <template #item.status="{ item }"><MpStatusChip :status="item.status" size="sm" /></template>
          <template #no-data>
            <MpEmptyState
              :emphasis="search || kinds.length ? 'default' : 'prominent'"
              illustration="empty-products" icon="clipboard-list" :title="search || kinds.length ? 'No matching stocktakes' : 'No stocktakes yet'"
              :description="search || kinds.length ? 'Try another name, location, type or stocktake ID.' : own ? 'Count what is on your shelves, then correct the stock from it.' : 'Counts saved in this browser appear here. Open a stocktake to resume or review it.'"
              :action-label="none && countable.length ? 'New stocktake' : undefined"
              action-icon="clipboard-list"
              @action="create()" />
          </template>
        </v-data-table>
      </v-card>
    </template>
    <StockAdjustmentRequest v-else-if="isAdjustment(take)" :key="take.id" :take="take" :site="site(take.location)" :actor="actor" :may-approve="mayApprove" :approvers="approvers" @close="open()" />
    <div v-else-if="handheld" class="mp-frame-fill stocktake-handheld" @click="readyToScan">
      <div class="d-flex align-center ga-2">
        <div class="flex-grow-1">
          <MpPageHeader density="compact" :back-to="{ query: { view: 'stocktakes' } }" :title="take.name || site(take.location)"
            :subtitle="[take.name && site(take.location), take.scope, take.blind && 'Blind count'].filter(Boolean).join(' · ')" />
        </div>
        <MpRowActionsMenu ariaLabel="Stocktake actions" :itemLabel="take.name || take.id">
          <MpMenuItem icon="list" title="Count sheet" @click="openList('all')" />
          <MpMenuItem icon="upload" title="Import counts" @click="openImport" />
          <MpMenuItem icon="download" title="Export full count sheet" @click="exportReport" />
          <template v-if="mayCancel">
            <v-divider class="my-1" />
            <MpMenuItem icon="circle-x" title="Cancel count" danger @click="cancelling = true" />
          </template>
        </MpRowActionsMenu>
      </div>
      <div class="d-flex align-center ga-3">
        <div class="flex-grow-1">
          <strong class="text-body-1 font-weight-bold">{{ summary.done }} of {{ sheet.length }} {{ take.recount ? 'recounted' : 'counted' }}</strong>
          <v-progress-linear rounded class="mt-1" color="primary" :model-value="100 * summary.done / sheet.length" aria-label="Stocktake progress" />
        </div>
        <v-btn v-if="listing" size="large" variant="outlined" @click="listing = false">Back to scan</v-btn>
        <v-btn v-else-if="summary.complete" size="large" color="primary" variant="flat" :disabled="!!stale.length" @click="review(take)">Review count</v-btn>
        <v-btn v-else size="large" color="primary" variant="tonal" append-icon="chevron-right" @click="openList('blank')">{{ (sheet.length - summary.done).toLocaleString() }} left</v-btn>
      </div>
      <div class="d-flex align-center ga-2">
        <!-- Chrome, as on the desktop page: named by its placeholder, its error is the alert below. -->
        <v-text-field ref="scanField" v-model="scanner" density="default" bg-color="surface" :placeholder="typing ? 'Type a barcode or SKU' : 'Scan a product'" aria-label="Scan or type a barcode or SKU"
          prepend-inner-icon="scan-barcode" :inputmode="typing ? 'text' : 'none'" enterkeyhint="done" autocomplete="off" hide-details
          @blur="typing = false" @keydown.enter.prevent="addScan()" />
        <v-btn icon="keyboard" variant="outlined" class="bg-surface" aria-label="Type a code" @click.stop="typeCode" />
      </div>
      <div role="status" class="d-sr-only">{{ current && !listing ? `${current.name}, ${current.counted ?? 'not'} counted` : '' }}</div>
      <MpAlert v-if="scanError" tone="error">{{ scanError }}</MpAlert>
      <MpAlert v-if="take.recount && !listing" tone="info" live="off" :class="{ 'order-last': !!current }" :title="`${take.recount.by} asked for a recount`">{{ take.recount.message || 'Count these items again.' }}</MpAlert>
      <!-- Blocks only the review, so it stays under the product until everything is counted. -->
      <MpAlert v-if="stale.length" tone="warning" :class="{ 'order-last': !summary.complete }">
        {{ missing ? goneText : `${stockQuantity(stale.length, 'stock record')} changed since the count began. Recount before posting.` }}
        <template v-if="!missing" #actions>
          <v-btn variant="outlined" size="large" @click="recounting = true">{{ stale.length === 1 ? 'Recount changed item' : 'Recount changed items' }}</v-btn>
        </template>
      </MpAlert>
      <template v-if="listing">
        <div class="d-flex ga-2 stocktake-handheld__find">
          <v-select v-model="filter" density="default" bg-color="surface" hide-details aria-label="Show count lines" :items="tabs" item-title="label" item-value="key" />
          <v-text-field v-model="search" density="default" bg-color="surface" hide-details placeholder="Find product" aria-label="Find product or SKU" autocomplete="off" @keydown.enter.prevent="scanFromSearch" />
        </div>
        <v-card flat border rounded="lg" class="stocktake-handheld__list">
          <v-virtual-scroll v-if="shown.length" :items="shown" item-key="id" class="h-100 mp-card-inset mp-card-inset--compact">
            <template #default="{ item }">
              <MpListRow clickable :title="item.name" :subtitle="hidden ? item.sku : `${item.sku} · Expected ${item.expected}`" @click="show(item)">
                <template #trailing><strong class="text-body-1 font-weight-bold">{{ item.counted ?? '—' }}</strong></template>
              </MpListRow>
            </template>
          </v-virtual-scroll>
          <MpEmptyState v-else-if="filter === 'blank' && summary.complete" icon="check-circle" title="All items counted" description="Review the count before posting changes." />
          <MpEmptyState v-else icon="search" title="No matching items" description="Choose All items or clear your search." />
        </v-card>
      </template>
      <v-card v-else-if="current" flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <div>
          <h2 class="text-h6 font-weight-bold">{{ current.name }}</h2>
          <div class="text-body-2">{{ current.sku }}</div>
          <div class="text-body-2 text-medium-emphasis">{{ [current.barcode, !hidden && `Expected ${current.expected}`].filter(Boolean).join(' · ') }}</div>
        </div>
        <div class="d-flex align-start ga-2">
          <v-btn icon="minus" variant="outlined" aria-label="Take one off" :disabled="current.counted === 0" @click="setCount(current, Math.max(0, (current.counted ?? 0) - 1))" />
          <v-text-field v-model="quantity" density="default" class="stocktake-handheld__quantity" aria-label="Quantity counted" placeholder="—" inputmode="numeric" enterkeyhint="done"
            autocomplete="off" :error-messages="quantityError" @focus="($event.target as HTMLInputElement).select()" @blur="saveQuantity" @keydown.enter.prevent="scanField?.focus()" />
          <v-btn icon="plus" variant="outlined" aria-label="Add one" @click="setCount(current, (current.counted ?? 0) + 1)" />
        </div>
        <v-btn v-if="recent.length" size="large" variant="text" class="align-self-center" prepend-icon="undo-2" @click="undoLast">Undo last change</v-btn>
        <span v-else-if="current.counted == null" class="text-body-2 text-medium-emphasis text-center">Enter 0 for an empty shelf.</span>
      </v-card>
      <MpEmptyState v-else-if="summary.complete" icon="check-circle" title="All items counted" description="Review the count before posting changes." />
      <MpEmptyState v-else icon="scan-barcode" title="Ready to scan"
        :description="'Each scan adds one.' + (hidden ? ` Expected stock stays hidden until ${hiddenUntil}.` : '')" />
    </div>
    <template v-else>
      <MpPageHeader density="compact" :back-to="{ query: { view: 'stocktakes' } }"
        :title="take.name || site(take.location)"
        :subtitle="[take.name && site(take.location), take.scope, take.id, take.blind && 'Blind count', `Started by ${take.owner}, ${stockDate(take.started)}`].filter(Boolean).join(' · ')">
        <template #title-append><MpStatusChip :status="take.status" /></template>
        <template #actions>
          <MpRowActionsMenu ariaLabel="Stocktake actions" :itemLabel="take.name || take.id">
            <MpMenuItem icon="download" title="Export full count sheet" @click="exportReport" />
            <MpMenuItem v-if="reviewing && mayApprove" icon="send" title="Send for approval" :disabled="!canSubmit(take, store.inventoryById, store.stockHistory)" @click="send" />
            <template v-if="mayCancel">
              <v-divider class="my-1" />
              <MpMenuItem icon="circle-x" title="Cancel count" danger @click="cancelling = true" />
            </template>
          </MpRowActionsMenu>
          <template v-if="editing">
            <v-btn variant="outlined" prepend-icon="pause" @click="open()">Pause &amp; exit</v-btn>
            <v-btn color="primary" variant="flat" :disabled="!summary.complete || !!stale.length" @click="review(take)">Review count</v-btn>
          </template>
          <template v-if="reviewing">
            <v-btn variant="outlined" @click="take.status = 'In progress'; clearSearch()">Edit counts</v-btn>
            <v-btn v-if="!xs && mayApprove" color="primary" variant="flat" :disabled="!ready" @click="confirming = true">Post stocktake</v-btn>
            <v-btn v-else-if="!xs" color="primary" variant="flat" :disabled="!canSubmit(take, store.inventoryById, store.stockHistory)" @click="send">Submit for approval</v-btn>
          </template>
          <template v-if="waiting && mayApprove && !xs">
            <v-btn v-if="askable.length" variant="outlined" @click="openAsk">Ask for a recount</v-btn>
            <v-btn color="primary" variant="flat" :disabled="!ready" @click="confirming = true">Approve and post</v-btn>
          </template>
        </template>
      </MpPageHeader>
      <MpAlert v-if="take.recount && isOpen(take)" tone="info" live="off" :title="`${take.recount.by} asked for a recount`">{{ take.recount.message || 'Count these items again.' }}</MpAlert>
      <MpAlert v-if="waiting && take.submitted" tone="info" live="off" :title="`Submitted by ${take.submitted.by}, ${stockDate(take.submitted.at)}`">
        {{ waitingText }}
      </MpAlert>
      <v-card v-if="editing" flat border rounded="lg" class="mp-card-inset">
        <div class="d-flex align-center ga-2 flex-wrap">
          <strong class="text-body-2 font-weight-bold">{{ summary.done }} of {{ stockQuantity(sheet.length, 'SKU') }} {{ take.recount ? 'recounted' : 'counted' }}</strong>
          <v-btn v-if="!summary.complete" size="small" variant="text" color="primary" @click="showRemaining">{{ sheet.length - summary.done }} remaining</v-btn>
          <span v-else class="text-body-2 text-success">All items counted</span>
          <v-spacer />
          <span class="text-caption text-medium-emphasis">Autosaved in this browser</span>
        </div>
        <v-progress-linear rounded class="mt-2 mb-2" color="primary" :model-value="100 * summary.done / sheet.length" aria-label="Stocktake progress" />
        <div class="d-flex align-center ga-2 flex-wrap">
          <v-btn variant="text" class="order-sm-last" prepend-icon="upload" @click="openImport">Import counts</v-btn>
          <div class="d-flex align-center ga-2 flex-grow-1">
            <!-- Chrome, not a form field: named by its placeholder, so it sits level with its button.
                 `hide-details` is deliberate: its error is the alert line below the row. -->
            <v-text-field ref="scanField" v-model="scanner" placeholder="Scan or enter SKU" aria-label="Scan or enter SKU" prepend-inner-icon="scan-barcode"
              autocomplete="off" hide-details @keydown.enter.prevent="addScan()" />
            <v-btn variant="outlined" :disabled="!scanner.trim()" @click="addScan()">Add one</v-btn>
          </div>
        </div>
        <div v-if="scanError" role="alert" class="text-body-2 text-error mt-2">{{ scanError }}</div>
        <div role="status" class="text-body-2 mt-2 d-flex align-center flex-wrap ga-2">
          <template v-if="recent[0]">
            <v-icon size="small" color="success">check-circle</v-icon>
            <strong>{{ recent[0].line.name }}</strong>
            <span>{{ recent[0].line.sku }} · {{ recent[0].after }} counted</span>
            <v-btn variant="text" size="small" prepend-icon="undo-2" @click="undoLast">Undo last scan</v-btn>
          </template>
          <span v-else class="text-medium-emphasis">Each scan adds one. Enter 0 for empty stock.</span>
        </div>
        <span v-if="hidden" class="text-caption">{{ take.recount ? 'Recount' : 'Blind count' }} · Expected stock and differences stay hidden until {{ hiddenUntil }}.</span>
      </v-card>
      <v-card v-else-if="xs || hidden" flat border rounded="lg" class="mp-card-inset mp-card-inset--compact text-body-2">
        <strong>{{ countedHere }} of {{ stockQuantity(take.lines.length, 'SKU') }} counted<template v-if="!hidden"> · {{ stockQuantity(worth.differences, 'difference') }}</template></strong>
        <template v-if="!hidden && worth.differences">
          <div class="mt-1">{{ stockQuantity(worth.missing.units, 'unit') }} missing<template v-if="mayApprove">, {{ money(worth.missing.value) }}</template></div>
          <div>{{ stockQuantity(worth.found.units, 'unit') }} found<template v-if="mayApprove">, {{ money(worth.found.value) }}</template></div>
          <div v-if="mayApprove && worth.unpriced">{{ stockQuantity(worth.unpriced, 'unit') }} with no cost price</div>
        </template>
      </v-card>
      <v-row v-else dense>
        <v-col cols="6" md="3"><MpKpiCard label="Differences" :value="worth.differences" icon="git-compare" :sub-stat="`of ${stockQuantity(countedHere, 'SKU')} counted`" /></v-col>
        <v-col cols="6" md="3"><MpKpiCard label="Missing" :value="mayApprove ? money(worth.missing.value) : worth.missing.units" icon="package-minus" :sub-stat="mayApprove ? `${stockQuantity(worth.missing.units, 'unit')} at cost` : 'units'" /></v-col>
        <v-col cols="6" md="3"><MpKpiCard label="Found" :value="mayApprove ? money(worth.found.value) : worth.found.units" icon="package-plus" :sub-stat="mayApprove ? `${stockQuantity(worth.found.units, 'unit')} at cost` : 'units'" /></v-col>
        <v-col cols="6" md="3"><MpKpiCard label="Net change" :value="mayApprove ? money(worth.found.value - worth.missing.value) : signed(worth.found.units - worth.missing.units)" icon="scale"
          :sub-stat="mayApprove && worth.unpriced ? `${stockQuantity(worth.unpriced, 'unit')} with no cost price left out` : mayApprove ? `${signed(worth.found.units - worth.missing.units)} units` : 'units'" /></v-col>
      </v-row>
      <MpAlert v-if="stale.length" tone="warning">
        <template v-if="missing">{{ goneText }}</template>
        <template v-else-if="waiting">
          {{ stale.slice(0, 3).map(l => l.name).join(', ') }}{{ stale.length > 3 ? ` and ${stale.length - 3} more` : '' }}: stock was corrected by hand, or more sold than the system had. The count can’t be approved until {{ stale.length === 1 ? 'it is' : 'they are' }} counted again.
        </template>
        <template v-else>{{ stockQuantity(stale.length, 'stock record') }} changed since the count began. Recount before posting.</template>
        <template v-if="waiting && mayApprove" #actions>
          <v-btn variant="outlined" size="small" @click="openAsk">Ask for a recount</v-btn>
        </template>
        <template v-else-if="!missing && !waiting" #actions>
          <v-btn variant="outlined" size="small" @click="recounting = true">{{ stale.length === 1 ? 'Recount changed item' : 'Recount changed items' }}</v-btn>
        </template>
      </MpAlert>
      <v-card v-if="reviewing || waiting && mayApprove" flat border rounded="lg" class="mp-card-inset d-flex flex-wrap align-end ga-3">
        <v-text-field v-model="take.note" :class="{ 'w-100': xs }" :label="!mayApprove ? 'Note for the approver (optional)' : worth.differences ? 'Reason for adjustment *' : 'Review note (optional)'" />
        <!-- On a phone, the last step sits under the reason it waits for. -->
        <v-btn v-if="xs && mayApprove" size="large" class="w-100" color="primary" variant="flat" :disabled="!ready" @click="confirming = true">{{ waiting ? 'Approve and post' : 'Post stocktake' }}</v-btn>
        <v-btn v-else-if="xs" size="large" class="w-100" color="primary" variant="flat" :disabled="!canSubmit(take, store.inventoryById, store.stockHistory)" @click="send">Submit for approval</v-btn>
        <v-btn v-if="waiting && xs && askable.length" variant="outlined" size="large" class="w-100" @click="openAsk">Ask for a recount</v-btn>
        <v-btn v-if="reviewing && !hidden && recountLines.length && !stale.length" variant="outlined" :size="xs ? 'large' : 'default'" :class="{ 'w-100': xs }" @click="recounting = true">{{ recountLines.length === 1 ? 'Recount item' : 'Recount differences' }}</v-btn>
      </v-card>
      <div v-if="take.closed" class="text-body-2">{{ take.submitted && take.status === 'Completed' ? `Counted by ${take.submitted.by}, approved` : take.status }} by {{ take.reviewer }} · {{ stockDate(take.closed) }}<span v-if="take.note"> · {{ take.note }}</span></div>
      <!-- A phone has no room for four tabs: the same filter as a select. `hide-details`: it never has a message. -->
      <v-select v-if="xs" v-model="filter" hide-details aria-label="Show count lines"
        :items="tabs.map(t => ({ title: t.label + ' (' + t.count + ')', value: t.key }))" />
      <MpFilterTabs v-else v-model="filter" :tabs="tabs" aria-label="Count lines" />
      <v-card flat border rounded="lg">
        <MpDataTableToolbar v-model:search="search" title="Count sheet" search-placeholder="Find product or SKU" :total-count="shown.length" />
        <v-data-table :items="shown" :headers="lineHeaders" item-value="id" class="mp-table" density="comfortable">
          <template #item.name="{ item }">
            <div class="py-2 font-weight-medium">
              {{ item.name }}
              <div class="text-caption text-medium-emphasis">{{ item.sku }}</div>
              <div v-if="xs && !hidden" class="text-caption">
                Expected {{ item.expected }}<span v-if="item.counted != null"> · {{ inWords(difference(item)) }}</span><span v-if="mayApprove && !editing && difference(item)"> · {{ item.cost === undefined ? 'no cost price' : money(lineValue(item) ?? 0) }}</span>
              </div>
              <div v-if="item.leftOut" class="text-caption">No longer in the catalogue{{ take.status === 'Completed' ? ', so it was not posted' : '' }}.</div>
              <div v-else-if="isOpen(take) && item.settled !== undefined && isGone(item, store.inventoryById)" class="text-caption">No longer in the catalogue, so it will not be posted.</div>
              <template v-else-if="judging">
                <div v-for="(was, i) in item.earlier" :key="i" class="text-caption">Before the recount: {{ inWords(was.counted - was.expected) }}</div>
                <div v-if="moved(item) && !stale.includes(item)" class="text-caption">Stock went from {{ item.expected }} to {{ item.expected + moved(item) }} since the count. It will be {{ item.expected + moved(item) + difference(item) }}.</div>
              </template>
            </div>
          </template>
          <template #item.counted="{ item }">
            <v-text-field v-if="editing" :model-value="invalidRow === item.id ? invalidText : item.counted" :aria-label="'Count ' + item.sku" type="number" min="0" step="1" inputmode="numeric"
              :error-messages="invalidRow === item.id ? 'Use whole units, 0 or more' : ''"
              density="compact" hide-details="auto" placeholder="—" @focus="editingRow = item.id" @blur="editingRow = ''" @update:model-value="enter(item, $event)" />
            <span v-else>{{ item.counted ?? '—' }}</span>
          </template>
          <template #item.delta="{ item }">
            <span v-if="item.counted != null" class="num font-weight-medium" :class="item.counted < item.expected ? 'text-error' : item.counted > item.expected ? 'text-success' : ''">{{ signed(item.counted - item.expected) }}</span>
            <span v-else>—</span>
          </template>
          <template #item.value="{ item }">
            <span v-if="!difference(item)">—</span>
            <span v-else-if="item.cost === undefined" class="text-medium-emphasis">No cost price</span>
            <span v-else class="num font-weight-medium">{{ money(lineValue(item) ?? 0) }}</span>
          </template>
          <template #no-data>
            <MpEmptyState v-if="filter === 'blank' && summary.complete" icon="check-circle" title="All items counted"
              :description="editing ? 'Review the count before posting changes.' : 'Every SKU has a quantity.'" />
            <MpEmptyState v-else-if="filter === 'variance' && !summary.differences" icon="check-circle" title="No differences" :description="summary.done ? 'Counted quantities match expected stock.' : 'Enter a quantity to compare it with expected stock.'" />
            <MpEmptyState v-else icon="search" title="No matching items" description="Choose All items or clear your search."
              action-label="Show all items" @action="filter = 'all'; search = ''" />
          </template>
        </v-data-table>
      </v-card>
    </template>
  </template>
  <MpDrawerWrapper v-model="creating" title="New stocktake" subtitle="Choose what to count at one location.">
    <MpFormGrid>
      <v-text-field v-model="name" label="Count name (optional)" placeholder="e.g. Back room, Friday close" maxlength="60" />
      <v-select v-model="location" label="Location" :items="locations" item-title="name" item-value="id" @update:model-value="category = ''; selected = []" />
      <v-select v-model="scope" label="Count scope" :items="['Full location', 'Category', 'Selected SKUs']" />
      <v-autocomplete v-if="scope === 'Category'" v-model="category" label="Category" :items="categories" />
      <v-autocomplete v-if="scope === 'Selected SKUs'" v-model="selected" label="Products or SKUs" :items="choices" multiple chips closable-chips />
      <v-checkbox v-model="blind" label="Blind count" hint="Hide expected quantities from the person counting." persistent-hint />
    </MpFormGrid>
    <MpAlert v-if="overlaps.length" tone="warning" title="Stocktake already open">
      Continue the existing count or choose other items.
      <template #actions>
        <v-btn v-for="other in overlaps" :key="other.id" variant="outlined" size="small" @click="open(other.id)">
          {{ actionLabel(other) }} {{ other.name || other.id }}
        </v-btn>
      </template>
    </MpAlert>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <strong>{{ stockQuantity(scoped.length, 'SKU') }} at {{ site(location) }}</strong>
      <p class="text-body-2 mt-2">Count the units on the shelf. Leave out web orders packed or waiting to ship, and incoming deliveries. Enter 0 for an empty shelf.</p>
      <p v-if="!mayApprove" class="text-body-2 mt-2">A manager approves the count before stock changes.</p>
      <p class="text-body-2 mt-2">Start when the floor is quiet. If stock changes, only affected items need a recount.</p>
    </v-card>
    <template #footer>
      <v-btn variant="text" @click="creating = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!scoped.length || !!overlaps.length" @click="start">Start count</v-btn>
    </template>
  </MpDrawerWrapper>
  <MpDrawerWrapper v-model="importing" title="Import counts" :subtitle="take?.id">
    <p>Download the SKU list, fill in Counted and upload the CSV. Each quantity replaces that SKU’s draft count. Blank cells leave counts unchanged.</p>
    <v-btn variant="outlined" prepend-icon="download" @click="templateCsv">Download count sheet</v-btn>
    <v-file-input v-model="upload" label="Count sheet" accept=".csv,text/csv" :error-messages="sheetError" @update:model-value="sheetError = ''" />
    <template #footer>
      <v-btn variant="text" @click="importing = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!upload" @click="importCsv">Import into draft</v-btn>
    </template>
  </MpDrawerWrapper>
  <MpConfirmDialog v-model="recounting" title="Start a recount?" confirm-label="Start recount" cancel-label="Keep counts"
    :message="`Reset the count for ${stockQuantity(recountLines.length, 'SKU')} and count again? All other counts and your note will be kept.`" @confirm="recount" />
  <MpConfirmDialog v-model="confirming" :title="waiting ? 'Approve and post?' : 'Post stocktake?'" confirm-label="Confirm and post"
    :message="stocktakeImpact(site(take?.location ?? ''), summary) + (posting.some(moved) ? ' Sales and transfers since the count stay as they are.' : '')" @confirm="post" />
  <MpDrawerWrapper v-model="asking" title="Ask for a recount" :subtitle="take && `${take.name || take.id}, counted by ${take.submitted?.by ?? take.owner}`">
    <MpFormField label="Items to count again" hint="The other counts stay as they are.">
      <template #default="{ labelId, descriptionId }">
        <div role="group" :aria-labelledby="labelId" :aria-describedby="descriptionId">
          <v-checkbox v-for="l in askable" :key="l.id" v-model="askFor" :value="l.id" hide-details
            :label="`${l.name}: ${inWords(difference(l))}${difference(l) && l.cost !== undefined ? ', ' + money(lineValue(l) ?? 0) : ''}`" />
        </div>
      </template>
    </MpFormField>
    <v-textarea v-model="askMessage" label="Message (optional)" placeholder="e.g. Check the back room too" rows="3" maxlength="200" />
    <template #footer>
      <v-btn variant="text" @click="asking = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!askFor.length" @click="askRecount">Ask for a recount</v-btn>
    </template>
  </MpDrawerWrapper>
  <MpConfirmDialog v-model="cancelling" title="Cancel stocktake?" danger confirm-label="Cancel stocktake" cancel-label="Keep counting"
    message="This closes the count without changing any stock. You can still view the count sheet." @confirm="cancel" />
</template>

<style scoped>
/* The handheld counting screen fills the window, so progress and the scan field never scroll away. */
.stocktake-handheld {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-layout-shellInsetCompact);
  overflow-y: auto;
}

.stocktake-handheld :deep(.mp-page-header__back),
.stocktake-handheld :deep(.mp-row-actions__trigger) {
  width: var(--mp-component-control-touchTarget);
  height: var(--mp-component-control-touchTarget);
}

/* A count's name can be 60 characters: at the page title's size it pushed the scan field down. */
.stocktake-handheld :deep(.mp-page-header__title) {
  font-size: var(--mp-fontSize-18);
}

.stocktake-handheld :deep(.mp-page-header__back) {
  grid-row: 1 / span 2;
}

.stocktake-handheld > * {
  flex: none;
}

.stocktake-handheld__find > * {
  flex: 1 1 0;
}

.stocktake-handheld__list.v-card {
  flex: 1 1 0;
  min-height: var(--mp-component-state-minHeight);
}

.stocktake-handheld__quantity :deep(input) {
  height: var(--mp-component-field-height-lg);
  padding-block: 0;
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-bold);
  text-align: center;
}
</style>
