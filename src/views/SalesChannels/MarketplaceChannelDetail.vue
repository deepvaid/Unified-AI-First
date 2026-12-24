<script setup lang="ts">
// A marketplace sales channel (Amazon, Walmart…) connected through Cresco's Marketplace Maximizer.
// PRD "Viewing a Marketplace": a high-level view of everything being synced — the connection, the
// products published with their sync status, the orders, the tracking sent back, returns,
// cancellations and recent activity. Day-to-day work stays in Maropost's own modules: products in
// Products, orders in Orders (where the channel is named).
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MarketplaceConnectionCard from '@/components/marketplace/MarketplaceConnectionCard.vue'
import MarketplaceActivityFeed from '@/components/marketplace/MarketplaceActivityFeed.vue'
import { useToast } from '@/composables/useToast'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useMarketplacesStore, type MarketplaceChannel } from '@/stores/useMarketplaces'
import { useCommerceStore } from '@/stores/useCommerce'
import { orderStatusOf } from '@/commerce/orderRules'
import { CONNECTOR, formatMoney, marketplaceOrderIdFor } from '@/marketplace/catalog'
import { CONNECTION_STATE_LABELS, channelStatusFor } from '@/marketplace/connection'
import { LISTING_STATUS_LABELS, countListings, syncHealthLabel, type ListingStatus } from '@/marketplace/listings'
import { FULFILMENT_UPDATE_LABELS, RETURN_STATUS_LABELS } from '@/marketplace/afterSale'

const props = defineProps<{ channel: MarketplaceChannel }>()

const route = useRoute()
const router = useRouter()
const toast = useToast()
const salesChannels = useSalesChannelsStore()
const marketplaces = useMarketplacesStore()
const commerce = useCommerceStore()

const accountId = computed(() => String(route.params.accountId ?? props.channel.accountId))
const marketplace = computed(() => marketplaces.marketplaceOf(props.channel))

// Two clocks: listings and the connection move by the second while syncing; the rest by the half minute.
const now = ref(Date.now())
const slowNow = ref(Date.now())
const ticker = setInterval(() => { now.value = Date.now() }, 1000)
const slowTicker = setInterval(() => { slowNow.value = Date.now() }, 30_000)
onBeforeUnmount(() => {
  clearInterval(ticker)
  clearInterval(slowTicker)
})
const refresh = () => {
  now.value = Date.now()
  slowNow.value = now.value
}

// ── What is synced ────────────────────────────────────────────────────────────
const listings = computed(() => marketplaces.listings(props.channel, now.value))
const counts = computed(() => countListings(listings.value))
const state = computed(() => marketplaces.connectionState(props.channel, now.value))
const health = computed(() => syncHealthLabel(counts.value))
const orders = computed(() => marketplaces.orders(props.channel))
const fulfilments = computed(() => marketplaces.fulfilments(props.channel, slowNow.value))
const returns = computed(() => marketplaces.returns(props.channel, slowNow.value))
const cancellations = computed(() => marketplaces.cancellations(props.channel, slowNow.value))
const activity = computed(() => marketplaces.activity(props.channel, slowNow.value))

// The list's status follows: a sync issue clears once every rejected listing is fixed and sent again.
watch(state, () => salesChannels.setMarketplaceState(props.channel.id, channelStatusFor(state.value)))

// The feed moves by the half minute: a marketplace's answers are in it as they arrive.
watch(() => counts.value.pending, () => { slowNow.value = now.value })

const money = (amount: number) => formatMoney(amount, marketplace.value.currency)
const orderMoney = (total: string) => formatMoney(Number(total), 'USD')
const dateTime = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const formatAt = (iso: string) => dateTime.format(new Date(iso))
const formatDay = (key: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${key}T12:00:00`))

// ── Tabs ──────────────────────────────────────────────────────────────────────
type Tab = 'overview' | 'products' | 'orders' | 'fulfilment' | 'returns' | 'cancellations' | 'activity'
const TABS: Tab[] = ['overview', 'products', 'orders', 'fulfilment', 'returns', 'cancellations', 'activity']
const STATUSES: ListingStatus[] = ['live', 'pending', 'failed']
// The address says which tab is open, and which listings Products shows (?tab=products&status=failed), so a
// refresh, Back from an order and a link (the guided tour) all open the page as it was.
const activeTab = ref<Tab>('overview')
const statusFilter = ref<string[]>([])
watch(() => [route.query.tab, route.query.status], ([tab, status]) => {
  // On the way to another page the address is that page's already.
  if (route.params.channelId !== props.channel.id) return
  activeTab.value = TABS.includes(tab as Tab) ? (tab as Tab) : 'overview'
  statusFilter.value = STATUSES.filter((value) => String(status ?? '').split(',').includes(value))
}, { immediate: true })
function show(tab: Tab, statuses: string[] = []) {
  const { tab: _tab, status: _status, ...query } = route.query
  // Review listings, View all and Retry all go with the view they were on.
  void router.replace({ query: { ...query, ...(tab === 'overview' ? {} : { tab }), ...(statuses.length ? { status: statuses.join(',') } : {}) } }).then(keepFocusOnPage)
}
const tabs = computed(() => [
  { label: 'Overview', key: 'overview' },
  { label: 'Products', key: 'products', count: counts.value.total },
  { label: 'Orders', key: 'orders', count: orders.value.length },
  { label: 'Fulfilment', key: 'fulfilment', count: fulfilments.value.length },
  { label: 'Returns', key: 'returns', count: returns.value.length },
  { label: 'Cancellations', key: 'cancellations', count: cancellations.value.length },
  { label: 'Activity', key: 'activity' },
])

// ── Overview figures ──────────────────────────────────────────────────────────
const recent = computed(() => marketplaces.recentSales(props.channel, slowNow.value))
const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 })

// ── Products ──────────────────────────────────────────────────────────────────
const productSearch = ref('')
const statusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: STATUSES.map((value) => ({ label: LISTING_STATUS_LABELS[value], value })),
}
const productHeaders = [
  { title: 'Product', key: 'name', sortable: true },
  { title: 'Listing ID', key: 'listingId', sortable: false, width: 160, hideBelow: 'lg' as const },
  { title: 'Price', key: 'price', sortable: true, align: 'end' as const, width: 110, hideBelow: 'sm' as const },
  { title: 'Stock sent', key: 'stock', sortable: true, align: 'end' as const, width: 110, hideBelow: 'md' as const },
  { title: 'Status', key: 'status', sortable: true, width: 120 },
  { title: 'Last synced', key: 'lastSyncedAt', sortable: true, width: 150, hideBelow: 'lg' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const, width: 96 },
]
const { visibleHeaders: productColumns } = useResponsiveTableHeaders(productHeaders)
/** Stock comes from Maropost: what the product has there is what the marketplace is sent. */
const stockById = computed(() => new Map(commerce.products.map((product) => [product.id, product.inventory])))
const productRows = computed(() => {
  const query = productSearch.value.trim().toLowerCase()
  return listings.value
    .map((listing) => ({ ...listing, stock: stockById.value.get(listing.productId) ?? 0 }))
    .filter((listing) => !statusFilter.value.length || statusFilter.value.includes(listing.status))
    .filter((listing) => !query || [listing.name, listing.sku, listing.listingId].some((value) => value.toLowerCase().includes(query)))
})
const failedIndexes = computed(() => listings.value.filter((listing) => listing.status === 'failed').map((listing) => listing.productIndex))

function retry(indexes: number[]) {
  marketplaces.retry(props.channel, indexes)
  refresh()
  toast.success(`${marketplace.value.brandLabel} usually answers within a few minutes.`, {
    title: indexes.length === 1 ? 'Listing sent again' : `${indexes.length} listings sent again`,
  })
}

function retryAll() {
  const allFixed = listings.value.every((listing) => listing.status !== 'failed' || listing.fixed)
  retry(failedIndexes.value)
  // Retried listings are Pending now: a Failed-only view would show nothing. Those that come back rejected stay in view.
  show('products', allFixed ? [] : ['pending', 'failed'])
}

/** A row's own Retry goes with the press: a keyboard goes on to the next one, or to the heading after the last. */
async function retryRow(index: number) {
  retry([index])
  await nextTick()
  document.querySelector<HTMLElement>('.marketplace-detail__retry')?.focus()
  void keepFocusOnPage()
}

// ── Orders, fulfilment, returns, cancellations ────────────────────────────────
/** Each tab keeps its own search. */
const search = reactive({ orders: '', fulfilment: '', returns: '', cancellations: '' })
function found<T>(rows: T[], typed: string, texts: (row: T) => string[]): T[] {
  const query = typed.trim().toLowerCase()
  return query ? rows.filter((row) => texts(row).some((text) => text.toLowerCase().includes(query))) : rows
}
/** The customer of each order, for the tables that do not name them. */
const customerOf = computed(() => new Map(orders.value.map((order) => [order.id, order.customer.name])))
const fulfilmentRows = computed(() => found(fulfilments.value, search.fulfilment, (row) => [row.orderNumber, row.marketplaceOrderId, row.trackingNumber, customerOf.value.get(row.orderId) ?? '']))
const returnRows = computed(() => found(returns.value, search.returns, (row) => [row.orderNumber, row.marketplaceOrderId, row.customer, row.item]))
const cancellationRows = computed(() => found(cancellations.value, search.cancellations, (row) => [row.orderNumber, row.marketplaceOrderId, row.customer]))
/** What a table says when the search, not the marketplace, is why it is empty. */
const noMatch = { icon: 'search', title: 'No matches', description: 'Nothing here matches your search.', actionLabel: 'Clear search' }
const CANCELLED_BY = computed(() => ({ merchant: 'You', buyer: 'Buyer', marketplace: marketplace.value.brandLabel }))

const orderHeaders = [
  { title: 'Order', key: 'orderNumber', sortable: true, width: 110 },
  { title: `${marketplace.value.brandLabel} order`, key: 'marketplaceOrderId', sortable: false, hideBelow: 'lg' as const },
  { title: 'Date', key: 'date', sortable: true, width: 130, hideBelow: 'md' as const },
  { title: 'Customer', key: 'customer', sortable: true },
  { title: 'Total', key: 'total', sortable: true, align: 'end' as const, width: 110 },
  { title: 'Status', key: 'status', sortable: true, width: 130, hideBelow: 'sm' as const },
  { title: 'Fulfilment', key: 'fulfillmentStatus', sortable: true, width: 170, hideBelow: 'md' as const },
]
const { visibleHeaders: orderColumns, isVisible: orderColumnShows } = useResponsiveTableHeaders(orderHeaders)
const orderRows = computed(() => found(
  orders.value.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    marketplaceOrderId: marketplaceOrderIdFor(marketplace.value.brand, order.id),
    date: order.date,
    customer: order.customer.name,
    total: order.total,
    status: orderStatusOf(order),
    fulfillmentStatus: commerce.shownFulfillmentOf(order).status,
  })),
  search.orders,
  (order) => [order.orderNumber, order.marketplaceOrderId, order.customer],
))
const ordersInOrdersList = computed(() => ({ name: 'SalesOrders', params: { accountId: accountId.value }, query: { channel: props.channel.id } }))
const orderRoute = (id: number) => ({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(id) } })
const openOrder = (id: number) => router.push(orderRoute(id))

const fulfilmentHeaders = [
  { title: 'Order', key: 'orderNumber', sortable: true, width: 110 },
  { title: `${marketplace.value.brandLabel} order`, key: 'marketplaceOrderId', sortable: false, hideBelow: 'lg' as const },
  { title: 'Carrier', key: 'carrier', sortable: true, width: 100, hideBelow: 'sm' as const },
  { title: 'Tracking', key: 'trackingNumber', sortable: false, hideBelow: 'md' as const },
  { title: 'Sent', key: 'sentAt', sortable: true, width: 150 },
  { title: 'Status', key: 'status', sortable: true, width: 120 },
]
const returnHeaders = [
  { title: 'Order', key: 'orderNumber', sortable: true, width: 110 },
  { title: 'Item', key: 'item', sortable: true },
  { title: 'Customer', key: 'customer', sortable: true, hideBelow: 'md' as const },
  { title: 'Reason', key: 'reason', sortable: true, hideBelow: 'sm' as const },
  { title: 'Requested', key: 'requestedAt', sortable: true, width: 150, hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', sortable: true, width: 120 },
]
const cancellationHeaders = [
  { title: 'Order', key: 'orderNumber', sortable: true, width: 110 },
  { title: 'Customer', key: 'customer', sortable: true, hideBelow: 'md' as const },
  { title: 'Cancelled by', key: 'by', sortable: true, width: 140 },
  { title: 'Reason', key: 'reason', sortable: false, hideBelow: 'sm' as const },
  { title: 'Total', key: 'total', sortable: true, align: 'end' as const, width: 110, hideBelow: 'lg' as const },
  { title: 'Cancelled', key: 'cancelledAt', sortable: true, width: 150, hideBelow: 'lg' as const },
]
const { visibleHeaders: fulfilmentColumns } = useResponsiveTableHeaders(fulfilmentHeaders)
const { visibleHeaders: returnColumns } = useResponsiveTableHeaders(returnHeaders)
const { visibleHeaders: cancellationColumns } = useResponsiveTableHeaders(cancellationHeaders)

// ── Actions ───────────────────────────────────────────────────────────────────
function syncNow() {
  marketplaces.syncNow(props.channel)
  refresh()
  toast.success(`Stock, prices and listings went out to ${marketplace.value.label}. There were no new orders.`, { title: 'Synced' })
}

const canDisconnect = computed(() => salesChannels.isConnectedHere(props.channel.id))
const confirmDisconnect = ref(false)
function disconnect() {
  const name = props.channel.name
  marketplaces.forget(props.channel.id)
  salesChannels.disconnectMarketplace(props.channel.id)
  toast.success(`${name} is no longer a sales channel. Its listings stay on ${marketplace.value.brandLabel} until you remove them there.`, { title: 'Marketplace disconnected' })
  router.push({ name: 'SalesChannels', params: { accountId: accountId.value } })
}
</script>

<template>
  <div class="marketplace-detail d-flex flex-column ga-5">
    <MpPageHeader
      :title="channel.name"
      :subtitle="`${marketplace.label} · connected through ${CONNECTOR.name}`"
      :back-to="{ name: 'SalesChannels', params: { accountId } }"
    >
      <template #title-append>
        <MpStatusChip :status="CONNECTION_STATE_LABELS[state]" type="connection" show-icon />
      </template>
      <template #actions>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="refresh-cw" :disabled="state === 'syncing'" @click="syncNow">
          Sync now
        </v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs
          :model-value="activeTab"
          :tabs="tabs"
          aria-label="Marketplace sections"
          controls-id="marketplace-tab-panel"
          @update:model-value="show($event as Tab)"
        />
      </template>
    </MpPageHeader>

    <div id="marketplace-tab-panel" class="d-flex flex-column ga-5">
      <!-- Overview -->
      <template v-if="activeTab === 'overview'">
        <MpAlert v-if="state === 'syncing'" tone="info" title="First sync in progress">
          {{ CONNECTOR.name }} is sending your products to {{ marketplace.label }}. Listings show as Pending until {{ marketplace.brandLabel }} accepts them.
        </MpAlert>
        <MpAlert v-else-if="counts.failed" tone="warning" :title="health">
          {{ marketplace.brandLabel }} rejected {{ counts.failed === 1 ? 'a listing' : 'some listings' }}. Each one says what to fix in Maropost; then retry it.
          <template #actions>
            <v-btn variant="text" class="text-none" @click="show('products', ['failed'])">Review listings</v-btn>
          </template>
        </MpAlert>

        <v-row>
          <v-col cols="12" sm="6" lg="3">
            <MpKpiCard label="Orders" :value="recent.orders.toLocaleString('en-US')" icon="shopping-bag" period="Last 30 days" />
          </v-col>
          <v-col cols="12" sm="6" lg="3">
            <MpKpiCard label="Revenue" :value="compact.format(recent.revenue)" icon="circle-dollar-sign" period="Last 30 days" sub-stat="After cancellations and refunds" />
          </v-col>
          <v-col cols="12" sm="6" lg="3">
            <MpKpiCard label="Live listings" :value="`${counts.live} of ${counts.total}`" icon="package" />
          </v-col>
          <v-col cols="12" sm="6" lg="3">
            <MpKpiCard label="Needs attention" :value="counts.failed" icon="triangle-alert" :sub-stat="counts.failed ? 'Rejected listings' : 'Nothing to fix'" />
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="12" lg="5">
            <MarketplaceConnectionCard :marketplace="marketplace" :connection="channel.marketplace" :state="state" :health="health" :now="now" />
          </v-col>
          <v-col cols="12" lg="7">
            <v-card flat border rounded="lg" class="mp-card-inset h-100">
              <MpSectionHeader icon="history" title="Recent activity" :heading-level="2">
                <template #actions>
                  <v-btn variant="text" class="text-none" size="small" @click="show('activity')">View all</v-btn>
                </template>
              </MpSectionHeader>
              <MarketplaceActivityFeed :entries="activity" :limit="6" :now="slowNow" />
            </v-card>
          </v-col>
        </v-row>
      </template>

      <!-- Products -->
      <v-card v-else-if="activeTab === 'products'" flat border rounded="lg">
        <MpDataTableToolbar
          v-model:search="productSearch"
          :quick-filter-value="statusFilter"
          :title="`Products on ${marketplace.label}`"
          search-placeholder="Search products, SKUs or listing IDs..."
          :total-count="productRows.length"
          :quick-filter="statusQuickFilter"
          @update:quick-filter-value="show('products', $event)"
        >
          <template v-if="failedIndexes.length" #actions>
            <v-btn variant="outlined" class="text-none" prepend-icon="refresh-cw" @click="retryAll">
              Retry {{ failedIndexes.length }} failed
            </v-btn>
          </template>
        </MpDataTableToolbar>
        <v-data-table :headers="productColumns" :items="productRows" item-value="productIndex" :items-per-page="10">
          <template #item.name="{ item }">
            <div class="py-2">
              <RouterLink v-if="stockById.has(item.productId)" class="mp-link text-body-2 font-weight-medium" :to="{ name: 'ProductEdit', params: { accountId, productId: String(item.productId) }, query: { marketplace: channel.id, ...(statusFilter.length ? { status: statusFilter.join(',') } : {}) } }">{{ item.name }}</RouterLink>
              <div v-else class="text-body-2 font-weight-medium">{{ item.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.sku }}</div>
              <div v-if="item.fixed" class="marketplace-detail__note text-caption text-medium-emphasis">{{ item.fixed }}</div>
              <div v-else-if="item.reason" class="marketplace-detail__note marketplace-detail__reason text-caption">{{ item.reason }}</div>
            </div>
          </template>
          <template #item.price="{ item }">{{ money(item.price) }}</template>
          <template #item.stock="{ item }">{{ item.stock === 0 ? 'Out of stock' : item.stock }}</template>
          <template #item.status="{ item }">
            <MpStatusChip :status="LISTING_STATUS_LABELS[item.status]" type="general" size="sm" />
          </template>
          <template #item.lastSyncedAt="{ item }">{{ formatAt(item.lastSyncedAt) }}</template>
          <template #item.actions="{ item }">
            <v-btn v-if="item.status === 'failed'" variant="text" size="small" class="text-none marketplace-detail__retry" @click="retryRow(item.productIndex)">Retry</v-btn>
          </template>
          <template #no-data>
            <MpEmptyState icon="package" title="No products here" :description="statusFilter.length || productSearch ? 'Nothing matches these filters.' : `No products are listed on ${marketplace.label} yet.`" />
          </template>
        </v-data-table>
      </v-card>

      <!-- Orders -->
      <v-card v-else-if="activeTab === 'orders'" flat border rounded="lg">
        <MpDataTableToolbar
          v-model:search="search.orders"
          :title="`Orders from ${marketplace.label}`"
          search-placeholder="Search order numbers or customers..."
          :total-count="orderRows.length"
        >
          <template #actions>
            <v-btn variant="outlined" class="text-none" append-icon="arrow-right" :to="ordersInOrdersList">View in Orders</v-btn>
          </template>
        </MpDataTableToolbar>
        <v-data-table :headers="orderColumns" :items="orderRows" item-value="id" :items-per-page="10" hover @click:row="(_e: Event, { item }: { item: { id: number } }) => openOrder(item.id)">
          <template #item.orderNumber="{ item }">
            <RouterLink class="mp-link" :to="orderRoute(item.id)" @click.stop>{{ item.orderNumber }}</RouterLink>
            <!-- What has no room for its own column is said here. -->
            <div v-if="!orderColumnShows('status')" class="mt-1"><MpStatusChip :status="item.status" type="order" size="sm" /></div>
          </template>
          <template #item.date="{ item }">{{ formatDay(item.date) }}</template>
          <template #item.total="{ item }">{{ orderMoney(item.total) }}</template>
          <template #item.status="{ item }"><MpStatusChip :status="item.status" type="order" size="sm" /></template>
          <template #item.fulfillmentStatus="{ item }"><MpStatusChip :status="item.fulfillmentStatus" type="fulfillment" size="sm" /></template>
          <template #no-data>
            <MpEmptyState v-if="search.orders.trim()" v-bind="noMatch" @action="search.orders = ''" />
            <MpEmptyState
              v-else
              icon="shopping-bag"
              :title="`No orders from ${marketplace.label} yet`"
              :description="`They'll appear here and in Orders as ${marketplace.brandLabel} sends them.`"
            />
          </template>
        </v-data-table>
      </v-card>

      <!-- Fulfilment updates sent back -->
      <v-card v-else-if="activeTab === 'fulfilment'" flat border rounded="lg">
        <MpDataTableToolbar v-model:search="search.fulfilment" :title="`Tracking sent to ${marketplace.brandLabel}`" search-placeholder="Search orders, customers or tracking..." :total-count="fulfilmentRows.length" />
        <v-data-table :headers="fulfilmentColumns" :items="fulfilmentRows" item-value="orderId" :items-per-page="10">
          <template #item.orderNumber="{ item }"><RouterLink class="mp-link" :to="orderRoute(item.orderId)">{{ item.orderNumber }}</RouterLink></template>
          <template #item.sentAt="{ item }">{{ formatAt(item.sentAt) }}</template>
          <template #item.status="{ item }">
            <div class="py-2">
              <MpStatusChip :status="FULFILMENT_UPDATE_LABELS[item.status]" type="general" size="sm" />
              <div v-if="item.reason" class="text-caption text-medium-emphasis mt-1">{{ item.reason }}</div>
            </div>
          </template>
          <template #no-data>
            <MpEmptyState v-if="search.fulfilment.trim()" v-bind="noMatch" @action="search.fulfilment = ''" />
            <MpEmptyState v-else icon="truck" title="No tracking sent yet" :description="`When an order from ${marketplace.brandLabel} ships, its tracking goes back from here.`" />
          </template>
        </v-data-table>
      </v-card>

      <!-- Returns -->
      <v-card v-else-if="activeTab === 'returns'" flat border rounded="lg">
        <MpDataTableToolbar v-model:search="search.returns" :title="`Returns from ${marketplace.brandLabel}`" search-placeholder="Search orders, customers or items..." :total-count="returnRows.length" />
        <v-data-table :headers="returnColumns" :items="returnRows" item-value="orderId" :items-per-page="10">
          <template #item.orderNumber="{ item }"><RouterLink class="mp-link" :to="orderRoute(item.orderId)">{{ item.orderNumber }}</RouterLink></template>
          <template #item.requestedAt="{ item }">{{ formatAt(item.requestedAt) }}</template>
          <template #item.status="{ item }"><MpStatusChip :status="RETURN_STATUS_LABELS[item.status]" type="general" size="sm" /></template>
          <template #no-data>
            <MpEmptyState v-if="search.returns.trim()" v-bind="noMatch" @action="search.returns = ''" />
            <MpEmptyState v-else icon="undo-2" title="No returns" :description="`Returns buyers open on ${marketplace.brandLabel} show up here.`" />
          </template>
        </v-data-table>
      </v-card>

      <!-- Cancellations -->
      <v-card v-else-if="activeTab === 'cancellations'" flat border rounded="lg">
        <MpDataTableToolbar v-model:search="search.cancellations" :title="`Cancelled ${marketplace.brandLabel} orders`" search-placeholder="Search order numbers or customers..." :total-count="cancellationRows.length" />
        <v-data-table :headers="cancellationColumns" :items="cancellationRows" item-value="orderId" :items-per-page="10">
          <template #item.orderNumber="{ item }"><RouterLink class="mp-link" :to="orderRoute(item.orderId)">{{ item.orderNumber }}</RouterLink></template>
          <template #item.by="{ item }">{{ CANCELLED_BY[item.by] }}</template>
          <template #item.total="{ item }">{{ orderMoney(item.total) }}</template>
          <template #item.cancelledAt="{ item }">{{ formatAt(item.cancelledAt) }}</template>
          <template #no-data>
            <MpEmptyState v-if="search.cancellations.trim()" v-bind="noMatch" @action="search.cancellations = ''" />
            <MpEmptyState v-else icon="circle-x" title="No cancellations" :description="`Cancelled ${marketplace.brandLabel} orders show up here.`" />
          </template>
        </v-data-table>
      </v-card>

      <!-- Activity -->
      <v-card v-else flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader icon="history" title="Activity, last 3 days" :heading-level="2" />
        <MarketplaceActivityFeed :entries="activity" :limit="100" :now="slowNow" />
      </v-card>

      <div v-if="canDisconnect" class="d-flex justify-end">
        <v-btn variant="text" color="error" class="text-none" prepend-icon="unplug" @click="confirmDisconnect = true">
          Disconnect {{ marketplace.label }}
        </v-btn>
      </div>
    </div>

    <MpConfirmDialog
      v-model="confirmDisconnect"
      danger
      :title="`Disconnect ${channel.name}?`"
      :message="`${channel.name} stops being a sales channel in Maropost.`"
      :consequences="[
        `Stock and prices stop syncing to ${marketplace.label}.`,
        `New ${marketplace.brandLabel} orders stop coming into Orders.`,
        `Your listings stay on ${marketplace.brandLabel} until you remove them there.`,
      ]"
      confirm-label="Disconnect"
      @confirm="disconnect"
    />
  </div>
</template>

<style scoped>
.marketplace-detail__note {
  margin-top: var(--mp-space-2);
}
.marketplace-detail__reason {
  color: var(--neg-ink);
}
</style>
