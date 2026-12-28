<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCommerceStore, SALES_CHANNELS, type Order } from '@/stores/useCommerce'
import { useRetailStore } from '@/stores/useRetail'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { ORDER_SOURCE_CHANNELS } from '@/marketplace/seeds'
import { downloadCsv } from '@/utils/exportCsv'
import { formatMoneyParts } from '@/utils/formatMoneyParts'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useProductStores } from '@/composables/useProductStores'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { useChannelLabel } from '@/composables/useChannelLabel'
import { useToast } from '@/composables/useToast'
import { ORDER_KINDS, orderKind } from '@/subscriptions/orders'
import type { OrderKind } from '@/subscriptions/orders'
import { calendarDay } from '@/utils/displayDate'
import { inControlCell } from '@/utils/rowClick'
import { leftToRefund, orderStatusOf, skippedText, splitByState } from '@/commerce/orderRules'
import { orderTotal, totalRows } from '@/commerce/registerSales'
import { isUnpaid } from '@/b2b/invoices'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { cancelConsequences } from './cancelOrder'
import MarkFulfilledDialog from './MarkFulfilledDialog.vue'
import { matchingRows, selectedWith } from '@/utils/matchingCount'

const store = useCommerceStore()
const retail = useRetailStore()
const route = useRoute()
const router = useRouter()
const accountId = computed(() => route.params.accountId as string)

/**
 * POS mode renders the same orders list as the retail transactions log: scoped
 * to in-store sales for the rail's active location, with register context in
 * place of the fulfillment column.
 */
const posMode = computed(() => route.name === 'RetailTransactions')
const { own, orders: accountOrders } = useAccountRecords(accountId)
/** The channels to filter by: the shop's usual ones, then the web stores with products of their own and the marketplaces connected here, by id. */
const salesChannels = useSalesChannelsStore()
const channelLabel = useChannelLabel()
const webStores = useProductStores(accountId).stores
const channelOptions = computed(() => [
  ...(own.value ? [] : SALES_CHANNELS).map((name) => ({ title: name, value: name })),
  ...(posMode.value ? [] : webStores.value.map((channel) => ({ title: channel.name, value: channel.id }))),
  ...salesChannels.marketplaceChannels(accountId.value)
    .filter((channel) => !Object.values(ORDER_SOURCE_CHANNELS).includes(channel.id))
    .map((channel) => ({ title: channel.name, value: channel.id })),
])
/** Opened from a marketplace channel's "View in Orders" (?channel=<its id>): that channel's orders, with the Sales Channel column showing. */
const linkedChannel = Object.entries(ORDER_SOURCE_CHANNELS).find(([, id]) => id === route.query.channel)?.[0] ?? route.query.channel
const channelFromRoute = channelOptions.value.find((option) => option.value === linkedChannel)?.value ?? null

/** The order set this page works over. */
const baseOrders = computed(() => {
  if (!posMode.value) return accountOrders.value
  return store.posOrders.filter((o) => retail.scopedLocationIds.includes(o.pos?.locationId ?? ''))
})
/** Nothing sold yet: nothing to filter, export or add up. */
const none = computed(() => !baseOrders.value.length)
function goCreateDraft() {
  router.push({ name: 'CreateDraftOrder', params: { accountId: accountId.value } })
}
function goToOrder(id: number) {
  router.push({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(id) } })
}
const search = ref('')
const expanded = ref<string[]>([])
const selected = ref<number[]>([])
const activeTab = ref('all')
const { loading } = useInitialLoad()

const toast = useToast()
function notify(text: string) { toast.success(text) }

// Tabs matching real Maropost app
const tabs = computed(() =>
  posMode.value
    ? [
        { label: 'All', key: 'all', count: tabCount('all') },
        { label: 'Sales', key: 'sales', count: tabCount('sales') },
        { label: 'Returns', key: 'returns', count: tabCount('returns') },
        { label: 'Voided', key: 'voided', count: tabCount('voided') },
        { label: 'BORIS', key: 'boris', count: tabCount('boris') },
      ]
    : [
        { label: 'All Orders', key: 'all', count: tabCount('all') },
        { label: 'Completed', key: 'completed', count: tabCount('completed') },
        { label: 'Processing', key: 'processing', count: tabCount('processing') },
        { label: 'Not Fulfilled', key: 'not_fulfilled', count: tabCount('not_fulfilled') },
      ],
)

const posHeaders = [
  { title: 'Sale', key: 'orderNumber', sortable: true, width: 120, nowrap: true },
  { title: 'Date', key: 'date', sortable: true, hideBelow: 'md' as const },
  { title: 'Customer', key: 'customer.name', hideBelow: 'sm' as const },
  { title: 'Location', key: 'pos.locationId', value: (o: Order) => (o.pos ? retail.locationName(o.pos.locationId) : ''), hideBelow: 'lg' as const },
  { title: 'Staff', key: 'pos.staffId', value: (o: Order) => (o.pos ? retail.staffName(o.pos.staffId) : ''), hideBelow: 'lg' as const },
  { title: 'Items', key: 'itemCount', align: 'end' as const, width: 70, hideBelow: 'lg' as const },
  { title: 'Total', key: 'total', align: 'end' as const, sortable: true, hideBelow: 'sm' as const },
  { title: 'Tender', key: 'paymentMethod', hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', value: orderStatusOf, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
  { title: 'Details', key: 'data-table-expand', headerProps: { class: 'mp-th-sr' }, width: 40 },
]

/** What the order's own page shows: its fulfillment's status, where it has one. */
const fulfillmentStatusOf = (o: Order): string => store.shownFulfillmentOf(o).status

const headers = [
  { title: 'Order', key: 'orderNumber', sortable: true, width: 110 },
  { title: 'Date', key: 'date', sortable: true, hideBelow: 'md' as const },
  { title: 'Customer', key: 'customer.name', hideBelow: 'sm' as const },
  { title: 'Items', key: 'itemCount', align: 'end' as const, width: 70, hideBelow: 'lg' as const },
  { title: 'Total', key: 'total', align: 'end' as const, sortable: true, hideBelow: 'sm' as const },
  { title: 'Fulfillment', key: 'fulfillmentStatus', value: (o: Order) => fulfillmentStatusOf(o), hideBelow: 'md' as const },
  { title: 'Payment', key: 'paymentStatus', hideBelow: 'md' as const },
  { title: 'Status', key: 'status', value: orderStatusOf, hideBelow: 'sm' as const },
  { title: 'Sales Channel', key: 'salesChannel', value: (o: Order) => channelLabel(o), hideBelow: 'lg' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
  { title: 'Details', key: 'data-table-expand', headerProps: { class: 'mp-th-sr' }, width: 40 },
]

// Payment + Sales Channel are demoted from the default scan (both surface in the
// expanded row / order detail); users can re-enable them via the column menu.
// Keeps the table free of horizontal scroll at common widths.
// The register's list starts without Staff and Items for the same reason: the Retail rail narrows it.
const hiddenColumns = ref<string[]>(posMode.value ? ['pos.staffId', 'itemCount'] : channelFromRoute ? ['paymentStatus'] : ['paymentStatus', 'salesChannel'])
const tableHeaders = computed<((typeof headers)[number] | (typeof posHeaders)[number])[]>(() => (posMode.value ? posHeaders : headers))
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(tableHeaders, hiddenColumns)
/** The table is too narrow for this column, which then reads under the order number. One turned off in the column menu stays off. */
const folded = (key: string) => !isVisible(key) && !hiddenColumns.value.includes(key)


// Quiet dot+label treatment for secondary statuses (order status keeps the chip)
const fulfillmentDots: Record<string, string> = {
  'Delivered': 'var(--pos)',
  'Shipped': 'var(--pos)',
  'Label Created': 'var(--accent-default)',
  'Packed': 'var(--accent-default)',
  'Picked': 'var(--warn)',
  'Ready For Fulfillment': 'var(--accent-default)',
  'Not Ready': 'var(--warn)',
  'Return Requested': 'var(--warn)',
  'Cancelled': 'var(--neg)',
  'Unapproved': 'var(--text-disabled)',
}
const paymentDots: Record<string, string> = {
  'Paid': 'var(--pos)',
  'Refunded': 'var(--neg)',
  'Partially Refunded': 'var(--warn)',
  'Pending': 'var(--warn)',
  'Voided': 'var(--text-disabled)',
}

/** Some of its money is back while the order's own status stays as it was: said beside it, unless the Payment column does. */
const partlyRefunded = (o: Order) => o.paymentStatus === 'Partially Refunded' && !isVisible('paymentStatus')

// Orders whose total should read as struck-through (money no longer collected)
const isVoidedTotal = (o: Order) => ['Cancelled', 'Refunded'].includes(orderStatusOf(o))

// Split a stored string amount ("1,234.50") into money parts for the .mp-money treatment, in the order's own currency
const money = (value: string, currency?: string) => formatMoneyParts(parseFloat(value.replace(/,/g, '')) || 0, currency)

// Line-item total for the expanded row
const lineTotal = (qty: number, price: string, currency?: string) => money((qty * parseFloat(price)).toFixed(2), currency)

// ─── Tab + Filter Filtering ───────────────────────────────────────────────────
function matchesTab(o: Order, key: string): boolean {
  switch (key) {
    case 'completed':     return orderStatusOf(o) === 'Completed'
    case 'processing':    return orderStatusOf(o) === 'Processing'
    case 'not_fulfilled': return store.isToSend(o)
    case 'sales':         return o.status === 'Completed' && o.paymentStatus === 'Paid'
    case 'returns':       return o.paymentStatus === 'Refunded' || o.paymentStatus === 'Partially Refunded'
    case 'voided':        return o.status === 'Cancelled'
    case 'boris':         return o.pos?.origin === 'boris'
    default:              return true
  }
}

const filteredOrders = computed(() => {
  let orders = baseOrders.value.filter(o => matchesTab(o, activeTab.value))

  // Drawer-level filters (aligned to store enum values)
  if (statusFilter.value.length) orders = orders.filter(o => statusFilter.value.includes(orderStatusOf(o)))
  if (filters.value.fulfillment) orders = orders.filter(o => fulfillmentStatusOf(o) === filters.value.fulfillment)
  if (filters.value.payment) orders = orders.filter(o => o.paymentStatus === filters.value.payment)
  if (filters.value.channel) orders = orders.filter(o => o.salesChannel === filters.value.channel || o.channelId === filters.value.channel)
  if (filters.value.orderType) orders = orders.filter(o => orderKind(o.tags) === filters.value.orderType)

  return orders
})
/** The rows the search leaves: what is counted, exported and added by Select all. Worked out once per search: the list holds tens of thousands of orders. */
const shownOrders = computed(() => matchingRows(filteredOrders.value, tableHeaders.value, search.value))

/** The chip a subscription order carries in the order cell; none on a one-time order. */
const ORDER_KIND_CHIPS: Partial<Record<OrderKind, string>> = {
  'Subscription first order': 'Subscription · first',
  'Subscription recurring': 'Subscription · renewal',
}

const tabCount = (key: string) => baseOrders.value.filter(o => matchesTab(o, key)).length

// ─── Filters ──────────────────────────────────────────────────────────────────
// Order Status is the promoted filter: a multi-select pill in the toolbar, so the
// cut people make most often doesn't cost a trip to the drawer.
const statusQuickFilter = {
  key: 'status',
  label: 'Order Status',
  options: (['Processing', 'Completed', 'On Hold', 'Cancelled', 'Refunded']).map((v) => ({ label: v, value: v })),
}
const statusFilter = ref<string[]>([])

const filters = ref({
  fulfillment: null as string | null,
  payment: null as string | null,
  channel: channelFromRoute,
  /** One-time, or a subscription's first order or renewal (web orders only: a register sale is one-time). */
  orderType: null as OrderKind | null,
})

// Opened by Da Vinci on the orders it counted ("168 orders to ship"): just those, as if the tab or filter had been pressed.
watch(() => route.query.show, (show) => {
  if (posMode.value || typeof show !== 'string') return
  clearAllFilters()
  search.value = '' // a search typed before would hide some of the orders that were counted
  activeTab.value = show === 'to-ship' ? 'not_fulfilled' : 'all'
  if (show === 'returns') {
    filters.value.fulfillment = 'Return Requested'
    statusFilter.value = ['Processing', 'Completed', 'On Hold', 'Cancelled'] // as counted: all but the refunded ones
  }
  if (show === 'unpaid') filters.value.payment = 'Pending'
  // Said once: with it left in the address, the same row pressed again after Clear would go nowhere.
  const { show: _show, ...query } = route.query
  void router.replace({ query })
}, { immediate: true })

const filterOptions = computed(() => ({
  // A fulfillment's own steps, and the words of an order without one.
  fulfillment: ['Not Ready', 'Picked', 'Packed', 'Label Created', 'Ready For Fulfillment', 'Shipped', 'Delivered', 'Return Requested', 'Cancelled', 'Unapproved'],
  // Aligned to useCommerce.ts paymentStatus logic
  payment: ['Paid', 'Partially Refunded', 'Pending', 'Refunded', 'Voided'],
  channel: channelOptions.value,
}))

const filterLabels: Record<string, string> = {
  status: 'Order Status',
  fulfillment: 'Fulfillment',
  payment: 'Payment',
  channel: 'Sales Channel',
  orderType: 'Order type',
}

const activeFilterEntries = computed(() => {
  const entries =
    Object.entries(filters.value)
      .filter(([, v]) => v !== null)
      .map(([key, value]) => ({ key, label: `${filterLabels[key]}: ${(key === 'channel' && channelOptions.value.find((option) => option.value === value)?.title) || value}` }))
  if (statusFilter.value.length) {
    entries.unshift({ key: 'status', label: `Order Status: ${statusFilter.value.join(', ')}` })
  }
  return entries
})

function removeFilter(key: string) {
  if (key === 'status') {
    statusFilter.value = []
    return
  }
  filters.value[key as keyof typeof filters.value] = null
}

function clearAllFilters() {
  statusFilter.value = []
  filters.value = { fulfillment: null, payment: null, channel: null, orderType: null }
}

/** What Select all would leave ticked. The bar offers it while that is more than is ticked now. */
const withAllShown = computed(() => selectedWith(selected.value, shownOrders.value))

// ─── Row / bulk actions ───────────────────────────────────────────────────────
const trade = useTradeAccountsStore()
const ordersText = (count: number) => `${count} order${count === 1 ? '' : 's'}`

const fulfillDialog = ref(false)
const fulfillOrder = ref<Order | null>(null)
function markFulfilled(order: Order) {
  fulfillOrder.value = order
  fulfillDialog.value = true
}

/** The selected orders an action applies to; the others are named, with the reason, before and after it. */
const skippedNote = ref('')
const skippedNotes = computed(() => (skippedNote.value ? [skippedNote.value] : []))
function pickSelected(stateOf: (order: Order) => ReturnType<typeof store.cancelStateOf>): Order[] {
  const ids = new Set(selected.value)
  const { allowed, skipped } = splitByState(baseOrders.value.filter((o) => ids.has(o.id)), stateOf, (o) => o.orderNumber)
  skippedNote.value = skippedText(skipped)
  return allowed
}

const cancelDialog = ref(false)
const cancelling = ref<Order[]>([])
function askCancelRow(order: Order) {
  cancelling.value = [order]
  skippedNote.value = ''
  cancelDialog.value = true
}
function askCancelBulk() {
  cancelling.value = pickSelected(store.cancelStateOf)
  if (cancelling.value.length) cancelDialog.value = true
  else toast.warning(`None of the selected orders can be cancelled. ${skippedNote.value}`)
}
const cancelMessage = computed(() => {
  const [first] = cancelling.value
  return cancelling.value.length === 1 && first
    ? `Cancel ${first.orderNumber} for ${first.customer.name}? Nothing more is sent for it. This cannot be undone.`
    : 'Nothing more is sent for them. This cannot be undone.'
})
const cancelNotes = computed(() => {
  const [first] = cancelling.value
  if (cancelling.value.length === 1 && first) return [...cancelConsequences(first, trade.invoiceFor(first.channelId, first.id)), ...skippedNotes.value]
  const paid = cancelling.value.filter((o) => !o.pos && leftToRefund(o) > 0).length
  const billed = cancelling.value.filter((o) => {
    const invoice = trade.invoiceFor(o.channelId, o.id)
    return invoice && isUnpaid(invoice)
  }).length
  return [
    ...(paid ? [`Cancelling does not refund the ${paid} paid order${paid === 1 ? ': refund it' : 's: refund each'} from its page.`] : []),
    ...(billed ? [`${billed} unpaid invoice${billed === 1 ? ' is' : 's are'} voided.`] : []),
    ...skippedNotes.value,
  ]
})
function confirmCancel() {
  const ids = cancelling.value.map((o) => o.id)
  const done = new Set(store.cancelOrders(ids))
  selected.value = selected.value.filter((id) => !done.has(id))
  notify([`${ids.length === 1 ? cancelling.value[0]!.orderNumber : ordersText(done.size)} cancelled.`, skippedNote.value].filter(Boolean).join(' '))
}

const bulkFulfillDialog = ref(false)
const fulfilling = ref<Order[]>([])
function askFulfillBulk() {
  fulfilling.value = pickSelected(store.fulfillStateOf)
  if (fulfilling.value.length) bulkFulfillDialog.value = true
  else toast.warning(`None of the selected orders can be marked fulfilled. ${skippedNote.value}`)
}
const fulfillMessage = computed(() => {
  const unlabelled = fulfilling.value.filter((o) => !store.shownFulfillmentOf(o).tracking).length
  if (!unlabelled) return 'Each one leaves with the label it has.'
  const which = unlabelled === fulfilling.value.length ? (unlabelled === 1 ? 'It has' : 'They have') : `${unlabelled} of them ${unlabelled === 1 ? 'has' : 'have'}`
  return `${which} no tracking number yet, so ${unlabelled === 1 ? 'it gets' : 'each gets'} its country’s usual carrier and a sample number. To enter a real one, mark that order fulfilled from its own menu.`
})
function confirmBulkFulfill() {
  const done = new Set(store.markOrdersFulfilled(fulfilling.value.map((o) => o.id)))
  selected.value = selected.value.filter((id) => !done.has(id))
  notify([`${ordersText(done.size)} marked fulfilled.`, skippedNote.value].filter(Boolean).join(' '))
}

function printInvoice(order: Order) {
  notify(`Invoice for ${order.orderNumber} sent to printer`)
}

// Export the currently visible (tab + filter + search) rows
function exportOrders() {
  downloadCsv('sales-orders', shownOrders.value, [
    { title: 'Order', value: 'orderNumber' },
    { title: 'Date', value: 'date' },
    { title: 'Customer', value: (o) => o.customer.name },
    { title: 'Email', value: (o) => o.customer.email },
    { title: 'Items', value: 'itemCount' },
    { title: 'Total', value: 'total' },
    { title: 'Fulfillment Status', value: fulfillmentStatusOf },
    { title: 'Payment Status', value: 'paymentStatus' },
    { title: 'Status', value: orderStatusOf },
    { title: 'Sales Channel', value: channelLabel },
    { title: 'Tags', value: (o) => o.tags.join('; ') },
  ])
  notify(`Exported ${ordersText(shownOrders.value.length)}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <!-- Page Header -->
    <MpPageHeader
      :eyebrow="posMode ? 'Retail · Sell' : 'Commerce · Orders'"
      :title="posMode ? 'Transactions' : 'Sales Orders'"
      :subtitle="none ? undefined : posMode
        ? `${baseOrders.length.toLocaleString('en-US')} in-store sales · ${retail.isAllLocations ? 'all locations' : retail.activeLocation.name}`
        : `${accountOrders.length.toLocaleString('en-US')} ${accountOrders.length === 1 ? 'order' : 'orders'} on record · Gross sales $${Math.round(accountOrders.reduce((a,o) => a + parseFloat(o.total), 0)).toLocaleString('en-US')}`"
    >
      <template #actions>
        <v-btn v-if="!none" variant="outlined" prepend-icon="download" class="text-none" @click="exportOrders">Export</v-btn>
        <v-btn v-if="!posMode" color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="goCreateDraft">Create Draft Order</v-btn>
      </template>
      <template v-if="!none" #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" />
      </template>
    </MpPageHeader>

    <!-- Main Table Card -->
    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden mp-enter">
      <!-- Toolbar -->
      <MpDataTableToolbar
        v-if="!none"
        v-model:quick-filter-value="statusFilter"
        :quick-filter="statusQuickFilter"
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        :headers="tableHeaders"
        :active-filters="activeFilterEntries"
        :total-count="shownOrders.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      >
        <template #filter-content>
          <!-- Toolbar filters stay compact and suppress details deliberately: this is a
               dense popover, not a form, and no select here carries validation. -->
          <MpFormGrid>
            <v-select
              v-for="(options, key) in filterOptions"
              :key="key"
              v-model="filters[key as keyof typeof filters]"
              :label="filterLabels[key]"
              :items="options"
              hide-details
              clearable
              placeholder="All"
            />
            <v-select
              v-if="!posMode"
              v-model="filters.orderType"
              :label="filterLabels.orderType"
              :items="[...ORDER_KINDS]"
              hide-details
              clearable
              placeholder="All"
            />
          </MpFormGrid>
        </template>
      </MpDataTableToolbar>

      <MpTableSkeleton v-if="loading" :rows="8" :columns="6" />

      <v-data-table
        v-else
        :key="activeTab"
        v-model="selected"
        v-model:expanded="expanded"
        :headers="visibleHeaders"
        :items="shownOrders"
        :hide-default-header="none"
        :hide-default-footer="none"
        :search="search"
        no-filter
        item-value="id"
        show-select
        show-expand
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1 orders-table"
        @click:row="(e: Event, { item }: { item: Order }) => { if (!inControlCell(e)) goToOrder(item.id) }"
      >
        <!-- Labelled select boxes (WCAG W-04). aria-checked is dropped: Vuetify's "mixed" is invalid on a native checkbox. -->
        <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
          <v-checkbox-btn
            :model-value="allSelected"
            :indeterminate="someSelected && !allSelected"
            :aria-checked="undefined"
            aria-label="Select all rows"
            @update:model-value="selectAll(!allSelected)"
          />
        </template>
        <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
          <v-checkbox-btn
            :model-value="isSelected(internalItem)"
            :aria-label="`Select order ${internalItem.raw.orderNumber}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <!-- Order number — the row's keyboard-operable link (the row itself also opens on click) -->
        <template v-slot:item.orderNumber="{ item }">
          <div class="d-flex flex-column align-start ga-1">
            <router-link
              :to="{ name: 'OrderDetail', params: { accountId, orderId: String(item.id) } }"
              class="mp-link font-weight-bold num"
              @click.stop
            >{{ item.orderNumber }}</router-link>
            <v-chip v-if="!posMode && ORDER_KIND_CHIPS[orderKind(item.tags)]" size="x-small" variant="tonal" label prepend-icon="repeat">{{ ORDER_KIND_CHIPS[orderKind(item.tags)] }}</v-chip>
            <!-- What has no room for its own column is said here. -->
            <span v-if="folded('customer.name')" class="ord-customer">{{ item.customer.name }}</span>
            <span v-if="folded('date')" class="text-caption text-medium-emphasis">{{ calendarDay(item.date) }}</span>
            <span v-if="posMode && item.pos && folded('pos.locationId')" class="text-caption text-medium-emphasis">{{ retail.locationName(item.pos.locationId) }}</span>
            <span v-if="folded('total')" class="mp-money text-body-2" :class="{ 'mp-strike': isVoidedTotal(item) }">{{ money(item.total, item.currency).formatted }}</span>
            <MpStatusChip v-if="folded('status')" :status="orderStatusOf(item)" type="order" size="sm" />
            <span v-if="folded('status') && partlyRefunded(item)" class="ord-dot-label">
              <span class="ord-dot" :style="{ background: paymentDots[item.paymentStatus] }" />
              {{ item.paymentStatus }}
            </span>
          </div>
        </template>

        <!-- Date — muted, humane, single line -->
        <template v-slot:item.date="{ item }">
          <span class="text-medium-emphasis text-body-2 text-no-wrap">{{ calendarDay(item.date) }}</span>
        </template>

        <!-- Customer — ink-strong name; email lives in the expanded row. A narrow table lets it wrap. -->
        <template v-slot:item.customer.name="{ item }">
          <span class="ord-customer" :class="{ 'text-no-wrap': !posMode && isVisible('date') }">{{ item.customer.name }}</span>
        </template>

        <!-- Items count — right-aligned tabular figure -->
        <template v-slot:item.itemCount="{ item }">
          <span class="text-body-2 text-medium-emphasis ord-tnum">{{ item.itemCount }}</span>
        </template>

        <!-- Total — .mp-money with demoted cents; struck through when no longer collected -->
        <template v-slot:item.total="{ item }">
          <span class="mp-money font-weight-semibold text-no-wrap" :class="{ 'mp-strike': isVoidedTotal(item) }">
            {{ money(item.total, item.currency).symbol }}{{ money(item.total, item.currency).integer }}<span class="mp-money__cents">.{{ money(item.total, item.currency).cents }}</span>
          </span>
        </template>

        <!-- Fulfillment — quiet dot + label (order status keeps the chip) -->
        <template v-slot:item.fulfillmentStatus="{ item }">
          <span class="ord-dot-label">
            <span class="ord-dot" :style="{ background: fulfillmentDots[fulfillmentStatusOf(item)] ?? 'var(--text-disabled)' }" />
            {{ fulfillmentStatusOf(item) }}
          </span>
        </template>

        <!-- Payment — quiet dot + label -->
        <template v-slot:item.paymentStatus="{ item }">
          <span class="ord-dot-label text-no-wrap">
            <span class="ord-dot" :style="{ background: paymentDots[item.paymentStatus ?? ''] ?? 'var(--text-disabled)' }" />
            {{ item.paymentStatus }}
          </span>
        </template>

        <!-- Order Status -->
        <template v-slot:item.status="{ item }">
          <div class="d-flex flex-column align-start ga-1">
            <MpStatusChip :status="orderStatusOf(item)" type="order" size="sm" />
            <span v-if="partlyRefunded(item)" class="ord-dot-label">
              <span class="ord-dot" :style="{ background: paymentDots[item.paymentStatus] }" />
              {{ item.paymentStatus }}
            </span>
          </div>
        </template>

        <!-- Sales Channel -->
        <template v-slot:item.salesChannel="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ channelLabel(item) }}</span>
        </template>

        <!-- POS register context -->
        <template v-slot:item.pos.locationId="{ item }">
          <span class="text-body-2 text-no-wrap">{{ item.pos ? retail.locationName(item.pos.locationId) : '—' }}</span>
        </template>

        <template v-slot:item.pos.staffId="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ item.pos ? retail.staffName(item.pos.staffId) : '—' }}</span>
        </template>

        <template v-slot:item.paymentMethod="{ item }">
          <div class="d-flex align-center ga-2 text-no-wrap">
            <span class="text-body-2">{{ item.paymentMethod }}</span>
            <v-chip v-if="item.pos?.origin === 'boris'" size="x-small" variant="tonal" color="info">BORIS</v-chip>
          </div>
        </template>

        <!-- Row actions -->
        <template v-slot:item.actions="{ item }">
          <div @click.stop>
            <MpRowActionsMenu ariaLabel="Order actions" :itemLabel="item.orderNumber">
              <MpMenuItem icon="eye" title="View order" @click="goToOrder(item.id)"></MpMenuItem>
              <MpMenuItem icon="package-check" title="Mark fulfilled…" :disabled="!store.fulfillStateOf(item).allowed" @click="markFulfilled(item)"></MpMenuItem>
              <MpMenuItem icon="printer" title="Print invoice" @click="printInvoice(item)"></MpMenuItem>
              <v-divider class="my-1" />
              <MpMenuItem icon="ban" title="Cancel order" danger :disabled="!store.cancelStateOf(item).allowed" @click="askCancelRow(item)"></MpMenuItem>
            </MpRowActionsMenu>
          </div>
        </template>

        <!-- Expand toggle — stop propagation so it doesn't trigger row navigation -->
        <template v-slot:item.data-table-expand="{ internalItem, isExpanded, toggleExpand }">
          <v-btn
            :icon="isExpanded(internalItem) ? 'chevron-up' : 'chevron-down'"
            variant="text"
            size="small"
            density="comfortable"
            class="text-medium-emphasis"
            aria-label="Toggle order details"
            @click.stop="toggleExpand(internalItem)"
          ></v-btn>
        </template>

        <!-- Expanded detail row -->
        <template v-slot:expanded-row="{ columns, item }">
          <tr class="ord-exp-row" @click.stop>
            <td :colspan="columns.length" class="pa-0 ord-exp-cell">
              <div class="ord-exp">
                <!-- Header: customer + payment/fulfillment meta + actions -->
                <div class="ord-exp__bar">
                  <v-avatar color="primary" size="34" class="font-weight-bold ord-exp__avatar">{{ item.customer.avatar }}</v-avatar>
                  <div class="min-width-0">
                    <div class="ord-exp__name">{{ item.customer.name }}</div>
                    <div class="ord-exp__email">{{ item.customer.email }}</div>
                  </div>
                  <div class="ord-exp__meta">
                    <div class="ord-exp__meta-block">
                      <span class="mp-meta-label">Payment</span>
                      <span class="ord-exp__meta-val">
                        <span class="ord-dot" :style="{ background: paymentDots[item.paymentStatus ?? ''] ?? 'var(--text-disabled)' }" />
                        {{ item.paymentStatus }} · {{ item.paymentMethod }}
                      </span>
                    </div>
                    <div class="ord-exp__meta-block">
                      <span class="mp-meta-label">Fulfillment</span>
                      <span class="ord-exp__meta-val">
                        <span class="ord-dot" :style="{ background: fulfillmentDots[fulfillmentStatusOf(item)] ?? 'var(--text-disabled)' }" />
                        {{ fulfillmentStatusOf(item) }}
                      </span>
                    </div>
                  </div>
                  <v-spacer />
                  <div class="d-flex gap-2 flex-sm-shrink-0">
                    <v-btn variant="flat" color="primary" size="small" class="text-none" prepend-icon="package-check" :disabled="!store.fulfillStateOf(item).allowed" @click="markFulfilled(item)">Mark Fulfilled</v-btn>
                    <v-btn variant="flat" color="surface" size="small" class="text-none" prepend-icon="printer" @click="printInvoice(item)">Print Invoice</v-btn>
                    <v-btn variant="text" color="primary" size="small" class="text-none" append-icon="arrow-right" @click="goToOrder(item.id)">Open</v-btn>
                  </div>
                </div>

                <!-- Line items — silent table -->
                <div class="ord-exp__items">
                  <table class="ord-exp__table">
                    <thead>
                      <tr>
                        <th class="mp-meta-label">Product</th>
                        <th class="mp-meta-label ord-num">Qty</th>
                        <th class="mp-meta-label ord-num">Price</th>
                        <th class="mp-meta-label ord-num">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(li, i) in item.lineItems" :key="i">
                        <td>
                          <span class="ord-exp__product">{{ li.product }}</span>
                          <span class="ord-exp__sku">{{ li.sku }}</span>
                        </td>
                        <td class="ord-num text-medium-emphasis">{{ li.qty }}</td>
                        <td class="ord-num text-medium-emphasis">
                          <span class="mp-money">{{ money(li.price, item.currency).symbol }}{{ money(li.price, item.currency).integer }}<span class="mp-money__cents">.{{ money(li.price, item.currency).cents }}</span></span>
                        </td>
                        <td class="ord-num ord-exp__linetotal">
                          <span class="mp-money">{{ lineTotal(li.qty, li.price, item.currency).symbol }}{{ lineTotal(li.qty, li.price, item.currency).integer }}<span class="mp-money__cents">.{{ lineTotal(li.qty, li.price, item.currency).cents }}</span></span>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- Totals -->
                  <div class="ord-exp__totals">
                    <div v-for="(row, i) in totalRows(item)" :key="i" class="ord-exp__total-line"><span>{{ row.label }}</span><span class="mp-money">{{ money(String(row.amount), item.currency).formatted }}</span></div>
                    <div class="ord-exp__total-line ord-exp__total-line--grand">
                      <span>Order total</span>
                      <span class="mp-money" :class="{ 'mp-strike': isVoidedTotal(item) }">{{ money(String(orderTotal(item)), item.currency).symbol }}{{ money(String(orderTotal(item)), item.currency).integer }}<span class="mp-money__cents">.{{ money(String(orderTotal(item)), item.currency).cents }}</span></span>
                    </div>
                  </div>

                  <div v-if="item.notes" class="ord-exp__note">
                    <v-icon size="16">sticky-note</v-icon>
                    <span>{{ item.notes }}</span>
                  </div>
                </div>
              </div>
            </td>
          </tr>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="search || activeFilterEntries.length || activeTab !== 'all'"
            icon="search"
            title="No orders match"
            description="Try another status, search or filter to see more."
          />
          <MpEmptyState
            v-else
            emphasis="prominent"
            illustration="empty-orders"
            title="No orders yet"
            description="Orders appear here as your channels start selling."
            :action-label="posMode ? undefined : 'Create Draft Order'"
            action-icon="plus"
            @action="goCreateDraft"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpFloatingBulkBar
      :count="selected.length"
      :total="withAllShown.length"
      @clear="selected = []"
      @select-all="selected = withAllShown"
    >
      <v-btn size="small" variant="flat" color="surface" prepend-icon="package-check" class="text-none" rounded="lg" @click="askFulfillBulk">Mark Fulfilled</v-btn>
      <v-btn size="small" variant="flat" color="surface" prepend-icon="ban" class="text-none text-error" rounded="lg" @click="askCancelBulk">Cancel Orders</v-btn>
    </MpFloatingBulkBar>

    <!-- Cancel confirmation (row + bulk) -->
    <MpConfirmDialog
      v-model="cancelDialog"
      :title="cancelling.length === 1 ? 'Cancel this order?' : `Cancel ${cancelling.length} orders?`"
      :message="cancelMessage"
      :consequences="cancelNotes"
      :confirm-label="cancelling.length === 1 ? 'Cancel order' : 'Cancel orders'"
      :cancel-label="cancelling.length === 1 ? 'Keep order' : 'Keep orders'"
      danger
      @confirm="confirmCancel"
    />

    <!-- Bulk fulfill confirmation -->
    <MpConfirmDialog
      v-model="bulkFulfillDialog"
      :title="`Mark ${ordersText(fulfilling.length)} fulfilled?`"
      :message="fulfillMessage"
      :consequences="skippedNotes"
      confirm-label="Mark Fulfilled"
      @confirm="confirmBulkFulfill"
    />

    <!-- One order: which carrier took it, and its tracking number -->
    <MarkFulfilledDialog v-model="fulfillDialog" :order="fulfillOrder" />
  </div>
</template>

<style scoped lang="scss">
:deep(.v-data-table thead th) {
  white-space: nowrap;
}

/* The opened row wraps by the table's own width: Da Vinci docked beside it narrows it and not the window. */
.orders-table {
  container-type: inline-size;
}

/* Row click navigates to the order detail */
.orders-table :deep(tbody tr:not(.v-data-table__expanded__content)) {
  cursor: pointer;
}

/* Row grammar — customer name reads ink-strong */
.ord-customer {
  font-size: var(--mp-text-metaValue-fontSize);
  font-weight: var(--mp-text-metaValue-fontWeight);
  color: var(--on-surface);
}

.ord-tnum {
  font-variant-numeric: tabular-nums;
}

/* Quiet secondary statuses: colored dot + muted label */
.ord-dot-label {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
.ord-dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  flex-shrink: 0;
}

/* ─── Expanded Row — editorial inset panel ───────────────────────── */
.ord-exp-row :deep(td) {
  background: var(--surface-secondary);
}
/* The expanded cell hosts its own hairline; Vuetify's row border would double it
   (same !important the table cell rule needs — Vuetify's selector is 5 deep). */
.orders-table :deep(.ord-exp-cell) {
  border-bottom: none !important;
}
.ord-exp {
  border-top: 1px solid var(--border-subtle);
}

/* Header bar: customer + payment/fulfillment meta + actions */
.ord-exp__bar {
  display: flex;
  align-items: center;
  gap: var(--mp-space-20);
  padding: var(--mp-space-16) var(--mp-component-card-padding);
}
.ord-exp__avatar {
  font-size: var(--mp-fontSize-13);
  flex-shrink: 0;
}
.ord-exp__name {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
  line-height: var(--mp-lineHeight-snug);
}
.ord-exp__email {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}
.ord-exp__meta {
  display: flex;
  gap: var(--mp-space-32);
  padding-left: var(--mp-space-20);
  border-left: 1px solid var(--border-subtle);
}
.ord-exp__meta-block {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
}
.ord-exp__meta-val {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface);
}

/* Line-items silent table */
.ord-exp__items {
  padding: 0 var(--mp-component-card-padding) var(--mp-space-20);
}
.ord-exp__table {
  width: 100%;
  border-collapse: collapse;
}
.ord-exp__table th {
  text-align: left;
  padding: var(--mp-space-6) var(--mp-space-12);
  border-bottom: 1px solid var(--border-subtle);
}
.ord-exp__table td {
  padding: var(--mp-space-8) var(--mp-space-12);
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--mp-fontSize-13);
}
.ord-exp__table tbody tr:last-child td {
  border-bottom: none;
}
/* Numeric columns shrink to their content; the product column takes the rest. */
.ord-num {
  width: 1%;
  white-space: nowrap;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.ord-exp__product {
  font-weight: var(--mp-text-metaValue-fontWeight);
  color: var(--on-surface);
}
.ord-exp__sku {
  margin-left: var(--mp-space-8);
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}
.ord-exp__linetotal {
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}

/* Totals — right-aligned ledger with hairline above the grand total */
.ord-exp__totals {
  margin-left: auto;
  min-width: var(--mp-component-toolbar-searchMinWidth);
  width: max-content;
  padding: var(--mp-space-12) var(--mp-space-12) 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
}
.ord-exp__total-line {
  display: flex;
  justify-content: space-between;
  gap: var(--mp-space-24);
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}
.ord-exp__total-line--grand {
  margin-top: var(--mp-space-4);
  padding-top: var(--mp-space-10);
  border-top: 1px solid var(--border-default);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--on-surface);
}
.ord-exp__note {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-12);
  padding: var(--mp-space-8) var(--mp-space-12);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-primary);
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

/* In a narrow table the opened row stays inside it: what stood side by side wraps. */
@container (max-width: #{$mp-layout-tableColumnsLg}) {
  .ord-exp__bar,
  .ord-exp__bar > .d-flex,
  .ord-exp__meta {
    flex-wrap: wrap;
  }
  .ord-exp__bar {
    gap: var(--mp-space-12);
  }
  .ord-exp__meta {
    gap: var(--mp-space-12) var(--mp-space-20);
    padding-left: 0;
    border-left: 0;
  }
}

/* On a phone it is drawn tighter as well. */
@container (max-width: #{$mp-layout-breakpointCompact}) {
  .ord-exp__bar,
  .ord-exp__items {
    padding-inline: var(--mp-component-card-paddingCompact);
  }
  .ord-exp__table th,
  .ord-exp__table td {
    padding-inline: var(--mp-space-4);
  }
  .ord-exp__sku {
    display: block;
    margin-left: 0;
  }
}
</style>
