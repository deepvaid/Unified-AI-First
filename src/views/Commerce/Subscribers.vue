<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCommerceStore } from '@/stores/useCommerce'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useProductStores } from '@/composables/useProductStores'
import { useRenewalCharge } from '@/composables/useRenewalCharge'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { localDateKey } from '@/maropay/model'
import { formatStorePrice } from '@/storefront/price'
import { downloadCsv } from '@/utils/exportCsv'
import { productPicture } from '@/utils/productPicture'
import { FAILURE_REASON_LABELS, STATUS_LABELS, allowedActions, chargeAmount, dayLabel, deliveryText, failedChargeText, statusCounts, statusLabel } from '@/subscriptions/contracts'
import type { StatusLabel, SubscriptionContract } from '@/subscriptions/contracts'
import { UPCOMING_DAYS, UPCOMING_ORDER_COLUMNS, upcomingOrders } from '@/subscriptions/orders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'

/**
 * Commerce › Subscriptions › Subscribers: every subscription shoppers hold, one
 * row each. A checkout line bought on a plan starts one; the shopper manages it
 * on the store's /account page and the merchant here and on its own page. The
 * On hold tab lists the ones whose renewal waits on its product (out of stock, no longer
 * sold) and Failed renewals the ones whose payment failed, both with why and when it is tried again; the upcoming-orders export is what the next 30 days
 * will ship, by product. The rules are in src/subscriptions/contracts.ts and orders.ts.
 */
const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const subscriptions = useSubscriptionsStore()
const toast = useToast()
const renewals = useRenewalCharge()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})

const { subscriptions: contracts } = useAccountRecords(accountId)

// Amounts read the way the subscriber's store writes them.
const stores = useProductStores(accountId).stores
function price(contract: SubscriptionContract): string {
  return formatStorePrice(chargeAmount(contract), stores.value.find((s) => s.id === contract.channelId)?.webStore?.locale)
}

/** The picture of what they get: the product renewals send now, as the subscription's page shows. */
const productsById = computed(() => new Map(commerce.products.map((p) => [p.id, p])))
function picture(contract: SubscriptionContract): string | undefined {
  const product = contract.productId === null ? undefined : productsById.value.get(contract.productId)
  return product && productPicture(product)
}

// ── Tabs + search ────────────────────────────────────────────────────
const TAB_LABELS: Partial<Record<StatusLabel, string>> = { 'Payment failed': 'Failed renewals' }
const activeTab = ref('all')
// A link can open the renewals on hold (?tab=on-hold), as Da Vinci's does, or the failed ones (?tab=failed).
// Switching tabs here says so in the address, so that the same link works again.
watch(() => route.query.tab, (tab) => {
  if (tab === 'failed') activeTab.value = 'Payment failed'
  if (tab === 'on-hold') activeTab.value = 'On hold'
  const status = STATUS_LABELS.find((label) => label.toLowerCase() === tab)
  if (status) activeTab.value = status
  if (tab === 'all') activeTab.value = 'all'
}, { immediate: true })
watch(activeTab, (status) => {
  const { tab: _tab, ...query } = route.query
  const tab = status === 'Payment failed' ? 'failed' : status === 'On hold' ? 'on-hold' : status.toLowerCase()
  if (route.query.tab !== tab) void router.replace({ query: tab === 'all' ? query : { ...query, tab } })
})
const counts = computed(() => statusCounts(contracts.value))
const tabs = computed(() => [
  { label: 'All', key: 'all', count: contracts.value.length },
  ...STATUS_LABELS.map((status) => ({ label: TAB_LABELS[status] ?? status, key: status, count: counts.value[status] })),
])
const failedTab = computed(() => activeTab.value === 'Payment failed' || activeTab.value === 'On hold')

const search = ref('')
const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return contracts.value.filter((c) =>
    (activeTab.value === 'all' || statusLabel(c) === activeTab.value)
    && (!q || [c.customer.name, c.customer.email, c.product, c.plan.name, c.number].some((text) => text.toLowerCase().includes(q))))
})
const filtering = computed(() => !!search.value.trim() || activeTab.value !== 'all')

// ── Table ────────────────────────────────────────────────────────────
const headers = [
  { title: 'Subscriber', key: 'customer', sortable: false },
  { title: 'Subscription', key: 'product', sortable: true, minWidth: 220, hideBelow: 'sm' as const },
  { title: 'Per delivery', key: 'price', sortable: false, align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Next charge', key: 'nextChargeOn', sortable: true, hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', value: statusLabel, sortable: true, hideBelow: 'md' as const },
  { title: 'Started', key: 'startedOn', sortable: true, hideBelow: 'lg' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
]
// On hold and Failed renewals: why, how many tries, and the next one, in place of the next charge, status and start.
const failedHeaders = [
  { title: 'Subscriber', key: 'customer', sortable: false },
  { title: 'Subscription', key: 'product', sortable: true, hideBelow: 'sm' as const },
  { title: 'Per delivery', key: 'price', sortable: false, align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Reason', key: 'reason', sortable: false, hideBelow: 'sm' as const },
  { title: 'Attempts', key: 'attempts', sortable: false, align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Next retry', key: 'nextRetry', sortable: false, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
]
const allColumns = useResponsiveTableHeaders(headers)
const failedColumns = useResponsiveTableHeaders(failedHeaders)
const visibleHeaders = computed(() => (failedTab.value ? failedColumns : allColumns).visibleHeaders.value)
const isVisible = (key: string) => (failedTab.value ? failedColumns : allColumns).isVisible(key)

function detailRoute(contract: SubscriptionContract) {
  return { name: 'SubscriptionDetail', params: { accountId: accountId.value, subscriptionId: contract.id } }
}

/** What the next-charge cell says: a date while it runs, the reason there is none otherwise. */
function nextCharge(contract: SubscriptionContract): string {
  if (contract.status === 'Active') return dayLabel(contract.nextChargeOn!)
  if (contract.status === 'Payment failed') return failedChargeText(contract, localDateKey(Date.now()))
  return '—'
}

/** Why a failed renewal was not charged, in a word or two: "Out of stock". */
function reasonOf(contract: SubscriptionContract): string {
  return FAILURE_REASON_LABELS[contract.failure?.reason ?? 'payment']
}

function nextRetry(contract: SubscriptionContract): string {
  if (!contract.failure) return '—'
  return contract.failure.nextRetryOn ? dayLabel(contract.failure.nextRetryOn) : 'No more retries'
}

// ── Row actions ──────────────────────────────────────────────────────
// The quick ones. Changing the date or plan, charging and cancelling ask a question first, on the subscription's page.
function can(contract: SubscriptionContract, action: 'skip' | 'pause' | 'resume' | 'retry'): boolean {
  return allowedActions(contract).includes(action)
}

// Retry takes money, so it asks first. After a stock or product failure it checks the product again before charging.
const retryDialog = ref(false)
const pendingRetry = ref<SubscriptionContract | null>(null)
/** The renewal was held because its product is out of stock or no longer sold, not for the card. */
const retryHeldForStock = computed(() => !!pendingRetry.value?.failure && pendingRetry.value.failure.reason !== 'payment')

function askRetry(contract: SubscriptionContract): void {
  pendingRetry.value = contract
  retryDialog.value = true
}

function retry(): void {
  const contract = pendingRetry.value
  if (!contract) return
  const order = renewals.charge(contract.id)
  if (!order) return
  toast.success(`Charged ${price(subscriptions.contractById(contract.id) ?? contract)} to ${contract.paymentMethod}. Renewal order ${order.number} is placed.`, {
    action: { label: 'View order', onClick: () => void router.push({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(order.id) } }) },
    durationMs: 10000,
  })
}

// ── Upcoming orders ──────────────────────────────────────────────────
// What the subscriptions will ship in the next 30 days, by product, held renewals' next tries included: the stock to plan.
function exportUpcoming(): void {
  const rows = upcomingOrders(contracts.value, localDateKey(Date.now()))
  if (!rows.length) return void toast.info(`No renewal orders are due in the next ${UPCOMING_DAYS} days.`)
  downloadCsv('upcoming-orders', rows, UPCOMING_ORDER_COLUMNS)
  const orders = rows.reduce((sum, row) => sum + row.orders, 0)
  toast.success(`Exported the next ${UPCOMING_DAYS} days: ${orders} ${orders === 1 ? 'order' : 'orders'} across ${rows.length} ${rows.length === 1 ? 'product' : 'products'}.`)
}

function skip(contract: SubscriptionContract): void {
  if (!subscriptions.skipNext(contract.id, 'merchant')) return
  toast.success(`Skipped ${contract.customer.name}’s next delivery. Next charge ${dayLabel(subscriptions.contractById(contract.id)!.nextChargeOn!)}.`)
}

function pause(contract: SubscriptionContract): void {
  if (subscriptions.pause(contract.id, 'merchant')) toast.success(`${contract.customer.name}’s subscription is paused.`)
}

function resume(contract: SubscriptionContract): void {
  if (!subscriptions.resume(contract.id, 'merchant')) return
  toast.success(`${contract.customer.name}’s subscription is running again. Next charge ${dayLabel(subscriptions.contractById(contract.id)!.nextChargeOn!)}.`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Commerce · Subscriptions"
      title="Subscribers"
      subtitle="Every subscription your shoppers hold: what they get, when they are charged next, and where it stands."
    >
      <template #actions>
        <v-btn v-if="contracts.length" variant="outlined" prepend-icon="download" class="text-none" @click="exportUpcoming">Export upcoming orders</v-btn>
        <v-btn variant="outlined" prepend-icon="repeat" class="text-none" :to="{ name: 'SubscriptionPlans', params: { accountId } }">Manage plans</v-btn>
      </template>
      <template v-if="contracts.length" #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Filter subscriptions by status" />
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="contracts.length"
        v-model:search="search"
        title="Subscriptions"
        search-placeholder="Search by name, email or product"
        :total-count="rows.length"
      />

      <v-data-table :headers="visibleHeaders" :items="rows" :hide-default-header="!contracts.length" :hide-default-footer="!contracts.length" :items-per-page="15" hover density="comfortable" fixed-header class="flex-grow-1" @click:row="(_: Event, row: { item: SubscriptionContract }) => router.push(detailRoute(row.item))">
        <template #item.customer="{ item }">
          <div class="d-flex align-center ga-3 py-2">
            <!-- The picture comes along when the Subscription column has no room. -->
            <v-avatar v-if="!isVisible('product')" :size="40" rounded="lg" class="border flex-shrink-0" color="surface-variant">
              <v-img v-if="picture(item)" :src="picture(item)" alt="" cover />
              <v-icon v-else size="18">package</v-icon>
            </v-avatar>
            <div class="min-width-0" :class="{ 'text-break': !isVisible('product') }">
              <RouterLink :to="detailRoute(item)" class="mp-link text-body-2 font-weight-medium" @click.stop>{{ item.customer.name }}</RouterLink>
              <div class="text-caption text-medium-emphasis">{{ item.customer.email }}</div>
              <!-- A dropped Subscription column folds in here rather than disappearing. -->
              <div v-if="!isVisible('product')" class="text-caption text-medium-emphasis">{{ item.product }} · {{ item.plan.name }}</div>
              <div v-if="failedTab && !isVisible('reason')" class="text-body-2">{{ reasonOf(item) }}</div>
              <div v-if="failedTab && !isVisible('nextRetry')" class="text-caption text-medium-emphasis">Next retry: {{ nextRetry(item) }}</div>
              <div v-if="!failedTab && !isVisible('nextChargeOn')" class="d-flex align-center flex-wrap gc-2">
                <template v-if="!isVisible('status')">
                  <MpStatusChip :status="statusLabel(item)" type="subscription" size="sm" />
                  <span v-if="item.status === 'Payment failed'" class="text-caption text-medium-emphasis">{{ reasonOf(item) }}</span>
                </template>
                <span v-if="nextCharge(item) !== '—'" class="text-caption text-medium-emphasis">{{ item.status === 'Active' ? `Next charge ${nextCharge(item)}` : nextCharge(item) }}</span>
              </div>
            </div>
          </div>
        </template>
        <template #item.product="{ item }">
          <div class="d-flex align-center ga-3">
            <v-avatar :size="40" rounded="lg" class="border flex-shrink-0" color="surface-variant">
              <v-img v-if="picture(item)" :src="picture(item)" alt="" cover />
              <v-icon v-else size="18">package</v-icon>
            </v-avatar>
            <div class="min-width-0">
              <div class="text-body-2">{{ item.product }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.plan.name }} · {{ deliveryText(item) }}</div>
            </div>
          </div>
        </template>
        <template #item.price="{ item }">
          <span class="text-body-2 text-no-wrap">{{ price(item) }}</span>
        </template>
        <template #item.nextChargeOn="{ item }">
          <span class="text-body-2 text-no-wrap" :class="{ 'text-medium-emphasis': item.status !== 'Active' }">{{ nextCharge(item) }}</span>
        </template>
        <template #item.status="{ item }">
          <!-- Why a renewal was not charged reads beside its status. -->
          <div class="d-flex align-center flex-wrap ga-2">
            <MpStatusChip :status="statusLabel(item)" type="subscription" size="sm" />
            <span v-if="item.status === 'Payment failed'" class="text-caption text-medium-emphasis text-no-wrap">{{ reasonOf(item) }}</span>
          </div>
        </template>
        <template #item.reason="{ item }">
          <span class="text-body-2 text-no-wrap">{{ reasonOf(item) }}</span>
        </template>
        <template #item.attempts="{ item }">
          <span class="text-body-2">{{ item.failure?.attempts ?? 1 }}</span>
        </template>
        <template #item.nextRetry="{ item }">
          <span class="text-body-2 text-no-wrap" :class="{ 'text-medium-emphasis': !item.failure?.nextRetryOn }">{{ nextRetry(item) }}</span>
        </template>
        <template #item.startedOn="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ dayLabel(item.startedOn) }}</span>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Subscription actions" :item-label="`${item.customer.name}, ${item.number}`">
            <MpMenuItem icon="eye" title="Open" :to="detailRoute(item)" />
            <MpMenuItem v-if="can(item, 'retry')" icon="rotate-cw" title="Retry" @click="askRetry(item)" />
            <MpMenuItem v-if="can(item, 'skip')" icon="skip-forward" title="Skip next delivery" @click="skip(item)" />
            <MpMenuItem v-if="can(item, 'pause')" icon="pause" title="Pause" @click="pause(item)" />
            <MpMenuItem v-if="can(item, 'resume')" icon="play" title="Resume" @click="resume(item)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="failedTab && !search.trim()"
            icon="circle-check"
            :title="activeTab === 'On hold' ? 'No renewals on hold' : 'No failed renewals'"
            :description="activeTab === 'On hold'
              ? 'A renewal waits here when its product is out of stock or no longer sold, with when it is tried again.'
              : 'A renewal shows here when its payment is declined, with when it is tried again.'"
          />
          <MpEmptyState
            v-else
            :emphasis="filtering ? 'default' : 'prominent'"
            illustration="empty-contacts"
            :icon="filtering ? 'search-x' : 'repeat'"
            :title="filtering ? 'No subscriptions match' : 'No subscribers yet'"
            :description="filtering
              ? 'Try a different search term or another status.'
              : 'When a shopper buys a product on a subscription plan, their subscription appears here.'"
            :action-label="filtering ? undefined : 'Manage plans'"
            :action-icon="filtering ? undefined : 'repeat'"
            @action="router.push({ name: 'SubscriptionPlans', params: { accountId } })"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpConfirmDialog
      v-model="retryDialog"
      :title="retryHeldForStock ? 'Retry the renewal?' : `Retry the payment of ${pendingRetry ? price(pendingRetry) : ''}?`"
      :message="pendingRetry
        ? `${retryHeldForStock ? 'The product and its stock are checked again first. If it can be sent, ' : ''}${pendingRetry.paymentMethod} is charged and a renewal order is placed for ${pendingRetry.customer.name}.`
        : ''"
      :confirm-label="retryHeldForStock ? 'Retry renewal' : 'Retry payment'"
      @confirm="retry"
    />
  </div>
</template>
