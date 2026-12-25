<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useCommerceStore, FULFILLMENT_QUEUE_STATUSES, type FulfillmentQueueItem, type FulfillmentQueueStatus } from '@/stores/useCommerce'
import { canSend, fulfillmentNumber } from '@/commerce/fulfillment'
import { fulfillState, hasLeft, skippedText, splitByState } from '@/commerce/orderRules'
import { downloadCsv } from '@/utils/exportCsv'
import { calendarDay } from '@/utils/displayDate'
import { formatMoneyParts } from '@/utils/formatMoneyParts'
import { useChannelLabel } from '@/composables/useChannelLabel'
import { useToast } from '@/composables/useToast'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { matchingRows, selectedWith } from '@/utils/matchingCount'

const store = useCommerceStore()
const channelLabel = useChannelLabel()
const route = useRoute()
const router = useRouter()
const accountId = computed(() => route.params.accountId as string)
const { fulfillments } = useAccountRecords(accountId)
const search = ref('')
const selected = ref<number[]>([])
const { loading } = useInitialLoad()

const toast = useToast()
function notify(text: string) { toast.success(text) }

// Legacy-parity columns: ID | Order | Customer | Location | Fulfillment Status |
// Payment Status | Order Status | Total | Created At | Actions. The live page's Sales Channel and
// Product QTY sit under the order number and the total: as columns they pushed Actions out of view at 1280.
const headers = [
  // Searched and sorted as it is shown: FF-0001.
  { title: 'ID', key: 'id', value: (f: Record<string, unknown>) => fulfillmentNumber(Number(f.id)), sortable: true, width: 90 },
  { title: 'Order', key: 'orderNumber', sortable: true, hideBelow: 'sm' as const },
  { title: 'Customer', key: 'customer', hideBelow: 'sm' as const },
  { title: 'Location', key: 'location', hideBelow: 'lg' as const },
  { title: 'Fulfillment', key: 'status', hideBelow: 'sm' as const },
  { title: 'Payment', key: 'paymentStatus', hideBelow: 'lg' as const },
  { title: 'Order Status', key: 'orderStatus', hideBelow: 'md' as const },
  { title: 'Total', key: 'total', align: 'end' as const, sortable: true, hideBelow: 'sm' as const },
  { title: 'Created At', key: 'createdAt', hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: 48 },
]

const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

// ─── Filters ──────────────────────────────────────────────────────────────────
const filters = ref({
  status: null as FulfillmentQueueStatus | null,
})

const locationOptions = computed(() => [...new Set(fulfillments.value.map(f => f.location))])

// Location is the promoted filter: a multi-select pill in the toolbar. Its
// options come from live data, so the config is a computed, not a literal —
// the status cut already has its own stage chips above the table.
const locationQuickFilter = computed(() => ({
  key: 'location',
  label: 'Location',
  options: locationOptions.value.map((v) => ({ label: v, value: v })),
}))
const locationFilter = ref<string[]>([])

const filterLabels: Record<string, string> = {
  status: 'Fulfillment Status',
}

const activeFilterEntries = computed(() => {
  const entries =
    Object.entries(filters.value)
      .filter(([, v]) => v !== null)
      .map(([key, value]) => ({ key, label: `${filterLabels[key]}: ${value}` }))
  if (locationFilter.value.length) {
    entries.unshift({ key: 'location', label: `Location: ${locationFilter.value.join(', ')}` })
  }
  return entries
})

function removeFilter(key: string) {
  if (key === 'location') {
    locationFilter.value = []
    return
  }
  filters.value[key as keyof typeof filters.value] = null
}

function clearAllFilters() {
  locationFilter.value = []
  filters.value = { status: null }
}

// Status summary chips — colour per fulfillment stage (beats the legacy FILTERS dropdown)
const stageColor: Record<string, string> = {
  'Picked': 'warning',
  'Packed': 'info',
  'Label Created': 'primary',
  'Shipped': 'success',
  // Delivered is done: it takes the neutral chip.
}
const stageCount = (s: string) => fulfillments.value.filter(f => f.status === s).length
function toggleStage(s: FulfillmentQueueStatus) {
  filters.value.status = filters.value.status === s ? null : s
}

const filteredFulfillments = computed(() => {
  let rows = fulfillments.value
  if (filters.value.status) rows = rows.filter(f => f.status === filters.value.status)
  if (locationFilter.value.length) rows = rows.filter(f => locationFilter.value.includes(f.location))
  return rows
})

/** The rows the search leaves: what is counted, exported and added by Select all. */
const shownFulfillments = computed(() => matchingRows(filteredFulfillments.value, headers, search.value))

/** What Select all would leave ticked. The bar offers it while that is more than is ticked now. */
const withAllShown = computed(() => selectedWith(selected.value, shownFulfillments.value))

// ─── Actions ──────────────────────────────────────────────────────────────────
function goToOrder(item: FulfillmentQueueItem) {
  router.push({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(item.orderId) } })
}
const detailRoute = (item: FulfillmentQueueItem) => ({ name: 'FulfillmentDetail', params: { accountId: accountId.value, fulfillmentId: item.id } })
const total = (item: FulfillmentQueueItem) => formatMoneyParts(Number(item.total) || 0, item.currency).formatted

function packItem(item: FulfillmentQueueItem) {
  if (store.packFulfillment(item.id)) notify(`${item.orderNumber} packed`)
}
function deliverItem(item: FulfillmentQueueItem) {
  if (store.deliverFulfillment(item.id)) notify(`${item.orderNumber} marked delivered`)
}

/** Still to be sent: its order is not cancelled or refunded, and it has not left yet. */
const shipState = (item: FulfillmentQueueItem) => fulfillState({ status: item.orderStatus, paymentStatus: item.paymentStatus, fulfillmentStatus: item.status })
const canShip = (item: FulfillmentQueueItem) => shipState(item).allowed
const awaiting = computed(() => fulfillments.value.filter(canShip).length)
/** Never sent, and not going to be: the chips count these too, so the page says how many there are. */
const stopped = computed(() => fulfillments.value.filter((f) => !canShip(f) && !hasLeft(f.status)).length)
/** Nothing to pack or ship yet: no counts, filters or exports of nothing. */
const none = computed(() => !fulfillments.value.length)
const subtitle = computed(() => (none.value ? undefined : [
  `${awaiting.value} fulfillment${awaiting.value === 1 ? '' : 's'} still to ship`,
  ...(stopped.value ? [`${stopped.value} stopped because the order was cancelled or refunded`] : []),
].join(' · ')))

// Ship dialog (row + bulk) with optional tracking number
const shipDialog = ref(false)
const shipIds = ref<number[]>([])
const shipTracking = ref('')
/** A fulfillment with a label already has its tracking number: only the others can take one here. */
const shipNeedsTracking = computed(() => shipIds.value.some((id) => !store.fulfillmentById(id)?.parcel))
/** The selected fulfillments that stay as they are, each with why. */
const shipSkipped = ref('')
function askShip(ids: number[]) {
  const { allowed, skipped } = splitByState(fulfillments.value.filter((f) => ids.includes(f.id)), shipState, (f) => fulfillmentNumber(f.id))
  shipSkipped.value = skippedText(skipped)
  if (!allowed.length) {
    toast.warning(`Nothing to ship. ${shipSkipped.value}`)
    return
  }
  shipIds.value = allowed.map((f) => f.id)
  shipTracking.value = ''
  shipDialog.value = true
}
function confirmShip() {
  const done = store.markShipped([...shipIds.value], shipTracking.value.trim() || undefined)
  notify([`${done.length} fulfillment${done.length === 1 ? '' : 's'} marked shipped.`, shipSkipped.value].filter(Boolean).join(' '))
  selected.value = selected.value.filter(id => !done.includes(id))
  shipDialog.value = false
}

function printPackingSlips() {
  const count = selected.value.length || shownFulfillments.value.length
  notify(`${count} packing slip${count === 1 ? '' : 's'} sent to printer`)
}

function exportFulfillments() {
  downloadCsv('fulfillments', shownFulfillments.value, [
    { title: 'ID', value: (f) => fulfillmentNumber(f.id) },
    { title: 'Order', value: 'orderNumber' },
    { title: 'Customer', value: 'customer' },
    { title: 'Location', value: 'location' },
    { title: 'Fulfillment Status', value: 'status' },
    { title: 'Payment Status', value: 'paymentStatus' },
    { title: 'Product QTY', value: 'productQty' },
    { title: 'Order Status', value: 'orderStatus' },
    { title: 'Sales Channel', value: channelLabel },
    { title: 'Total', value: 'total' },
    { title: 'Created At', value: 'createdAt' },
  ])
  notify(`Exported ${shownFulfillments.value.length} fulfillment${shownFulfillments.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Fulfillment"
      :subtitle="subtitle"
    >
      <template v-if="!none" #actions>
        <v-btn variant="outlined" prepend-icon="download" class="text-none" @click="exportFulfillments">Export</v-btn>
        <v-btn variant="outlined" prepend-icon="printer" class="text-none" @click="printPackingSlips">Print Packing Slips</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="truck" class="text-none" :disabled="selected.length === 0" @click="askShip([...selected])">Mark Shipped{{ selected.length > 0 ? ` (${selected.length})` : '' }}</v-btn>
      </template>
    </MpPageHeader>

    <!-- Status Summary Chips — colour-coded + click to filter -->
    <div v-if="!none" class="d-flex gap-2 flex-wrap">
      <v-chip
        v-for="s in FULFILLMENT_QUEUE_STATUSES"
        :key="s"
        :variant="filters.status === s ? 'flat' : 'tonal'"
        size="small"
        :color="stageColor[s]"
        role="button"
        :aria-pressed="filters.status === s"
        @click="toggleStage(s)"
      >
        {{ s }}
        <span class="fq-count">{{ stageCount(s) }}</span>
      </v-chip>
    </div>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!none"
        v-model:quick-filter-value="locationFilter"
        :quick-filter="locationQuickFilter"
        v-model:search="search"
        title="Fulfillment Queue"
        :active-filters="activeFilterEntries"
        :total-count="shownFulfillments.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      >
        <template #filter-content>
          <!-- The drawer body already carries the dialog inset and field rhythm. -->
          <MpFormGrid>
            <!-- hide-details: dense toolbar filter, no validation to reserve room for. -->
            <v-select
              v-model="filters.status"
              label="Fulfillment Status"
              :items="[...FULFILLMENT_QUEUE_STATUSES]"
              hide-details
              clearable
            />
          </MpFormGrid>
        </template>
      </MpDataTableToolbar>

      <MpTableSkeleton v-if="loading" :rows="8" :columns="6" />

      <v-data-table
        v-else
        v-model="selected"
        :headers="visibleHeaders"
        :items="shownFulfillments"
        :hide-default-header="none"
        :hide-default-footer="none"
        :search="search"
        no-filter
        item-value="id"
        show-select
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1"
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
            :aria-label="`Select fulfillment ${internalItem.raw.id}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <template v-slot:item.id="{ item }">
          <router-link :to="detailRoute(item)" class="mp-link text-body-2 text-no-wrap">{{ fulfillmentNumber(item.id) }}</router-link>
          <!-- What has no room for its own column is said here. -->
          <template v-if="!isVisible('status')">
            <div class="text-body-2">Order <router-link :to="{ name: 'OrderDetail', params: { accountId, orderId: String(item.orderId) } }" class="mp-link">{{ item.orderNumber }}</router-link></div>
            <div class="text-body-2">{{ item.customer }}</div>
            <div class="text-body-2 fq-num">{{ total(item) }}</div>
            <MpStatusChip :status="item.status" type="fulfillment" size="sm" class="mt-1" />
          </template>
        </template>

        <template v-slot:item.orderNumber="{ item }">
          <router-link
            :to="{ name: 'OrderDetail', params: { accountId, orderId: String(item.orderId) } }"
            class="text-primary font-weight-bold text-decoration-none"
          >{{ item.orderNumber }}</router-link>
          <div v-if="isVisible('location')" class="text-caption text-medium-emphasis">{{ channelLabel(item) }}</div>
        </template>

        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="item.status" type="fulfillment" size="sm" />
        </template>

        <template v-slot:item.paymentStatus="{ item }">
          <MpStatusChip :status="item.paymentStatus" type="payment" size="sm" />
        </template>

        <template v-slot:item.orderStatus="{ item }">
          <MpStatusChip :status="item.orderStatus" type="order" size="sm" />
        </template>

        <template v-slot:item.total="{ item }">
          <span class="font-weight-bold text-no-wrap fq-num">{{ total(item) }}</span>
          <div class="text-caption text-medium-emphasis text-no-wrap fq-num">{{ item.productQty }} item{{ item.productQty === 1 ? '' : 's' }}</div>
        </template>

        <template v-slot:item.createdAt="{ item }">
          <span class="text-medium-emphasis text-caption text-no-wrap fq-num">{{ calendarDay(item.createdAt) }}</span>
        </template>

        <template v-slot:item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Fulfillment actions" :itemLabel="item.orderNumber">
            <MpMenuItem icon="package-check" title="View fulfillment" :to="detailRoute(item)"></MpMenuItem>
            <MpMenuItem icon="eye" title="View order" @click="goToOrder(item)"></MpMenuItem>
            <MpMenuItem v-if="item.status === 'Picked' && canShip(item)" icon="package" title="Pack" @click="packItem(item)"></MpMenuItem>
            <MpMenuItem v-if="item.status === 'Packed' && canShip(item)" icon="tag" title="Pick carrier" :to="detailRoute(item)"></MpMenuItem>
            <MpMenuItem v-if="canShip(item)" icon="truck" title="Mark shipped" @click="askShip([item.id])"></MpMenuItem>
            <MpMenuItem v-if="item.status === 'Shipped' && canSend({ status: item.orderStatus, paymentStatus: item.paymentStatus })" icon="package-check" title="Mark delivered" @click="deliverItem(item)"></MpMenuItem>
          </MpRowActionsMenu>
        </template>

        <template v-slot:no-data>
          <MpEmptyState
            :emphasis="search || activeFilterEntries.length ? 'default' : 'prominent'"
            illustration="empty-orders"
            icon="truck"
            :title="search || activeFilterEntries.length ? 'No fulfillments match' : 'Nothing to ship yet'"
            :description="search || activeFilterEntries.length ? 'Try a different search term or clear the filters.' : 'Each order your customers place appears here, ready to pack and ship.'"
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
      <v-btn size="small" variant="flat" color="success" class="text-none" prepend-icon="truck" rounded="lg" @click="askShip([...selected])">Mark Shipped</v-btn>
      <v-btn size="small" variant="flat" color="secondary" class="text-none" prepend-icon="printer" rounded="lg" @click="printPackingSlips">Print Packing Slips</v-btn>
    </MpFloatingBulkBar>

    <!-- ── Mark Shipped dialog (tracking number) ───────────────────── -->
    <MpDialog
      v-model="shipDialog"
      size="sm"
      :title="`Mark ${shipIds.length === 1 ? 'fulfillment' : `${shipIds.length} fulfillments`} shipped?`"
    >
      <div class="text-body-2 text-medium-emphasis">
        The linked order{{ shipIds.length === 1 ? ' is updated to Shipped, and the customer sees' : 's are updated to Shipped, and their customers see' }} it on the order.
        <template v-if="shipSkipped">{{ ` ${shipSkipped}` }}</template>
      </div>
      <v-text-field
        v-if="shipNeedsTracking"
        v-model="shipTracking"
        label="Tracking number (optional)"
        placeholder="e.g. 1Z999AA10123456784"
        hint="Left empty, a parcel without a label gets a sample number."
        persistent-hint
      />

      <template #footer>
        <v-btn variant="text" class="text-none" @click="shipDialog = false">Cancel</v-btn>
        <v-btn color="success" variant="flat" class="text-none" prepend-icon="truck" @click="confirmShip">Mark Shipped</v-btn>
      </template>
    </MpDialog>
  </div>
</template>

<style scoped>
/* Stage count sits beside its label as a quiet tabular figure — no second pill
   inside the chip. */
.fq-count {
  margin-left: var(--mp-space-6);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}
.fq-num {
  font-variant-numeric: tabular-nums;
}
</style>
