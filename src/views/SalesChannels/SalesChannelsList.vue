<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import ChannelMark from '@/components/saleschannels/ChannelMark.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import {
  CHANNEL_HEALTH_LABELS,
  CHANNEL_STATUS_LABELS,
  CHANNEL_TYPE_LABELS,
  CONNECTED_CLOUD_ICONS,
  CONNECTED_CLOUD_LABELS,
  useSalesChannelsStore,
  type ConnectedCloud,
  type SalesChannel,
} from '@/stores/useSalesChannels'
import { useMarketplacesStore } from '@/stores/useMarketplaces'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { CONNECTOR, marketplaceFor } from '@/marketplace/catalog'
import { salesAtLocations, salesByChannel } from '@/commerce/channelSales'
import { localDateKey } from '@/utils/localDate'
import { syncWords } from '@/utils/merchandisingChannels'

const route = useRoute()
const router = useRouter()
const store = useSalesChannelsStore()
// Keeps each marketplace channel's status in step with its listings.
useMarketplacesStore()

const search = ref('')
const VALID_TABS = ['all', 'web_store', 'offline_store', 'marketplace', 'attention'] as const
function tabFromRoute(): string {
  const raw = route.query.tab
  const value = Array.isArray(raw) ? raw[0] : raw
  return value && (VALID_TABS as readonly string[]).includes(value) ? value : 'all'
}
const activeTab = ref(tabFromRoute())
watch(() => route.query.tab, () => { activeTab.value = tabFromRoute() })

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})

// What each channel sold in the last 30 days, so the list says which ones carry the business.
// A web store with a report sold what its own page says, a demo store's stated revenue included; any other, its orders.
const commerce = useCommerceStore()
const merchandising = useMerchandisingStore()
/** Merchandising says when a store's products are missing from search; so does this list. */
const missingFromSearch = (channel: SalesChannel): boolean => channel.type === 'web_store' && merchandising.syncStateFor(channel.id) === 'missing'
const needsAttention = (channel: SalesChannel): boolean => channel.health !== 'healthy' || channel.status !== 'connected' || missingFromSearch(channel)
const soldBy = (channel: SalesChannel) => {
  if (channel.offlineStore) return salesAtLocations(commerce.posOrders, from, channel.offlineStore.locationIds)
  return (channel.type === 'web_store' ? merchandising.reportFor(channel.id)?.snapshot.revenue : undefined) ?? sales.value.get(channel.id) ?? 0
}
/** Made in the last week: it has sold nothing yet, and is what its maker comes back to look for. */
const isNew = (channel: SalesChannel) => Date.now() - Date.parse(channel.createdAt) < 7 * 86_400_000
const today = new Date()
const from = localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29))
const sales = computed(() => salesByChannel(commerce.orders, from))
const channels = computed(() => store.channelsForAccount(accountId.value).map((channel) => ({ ...channel, sold: soldBy(channel) })))
type ListedChannel = SalesChannel & { sold: number }
const money = (amount: number) => `$${Math.round(amount).toLocaleString('en-US')}`

const tabs = computed(() => [
  { label: 'All', key: 'all', count: channels.value.length },
  { label: 'Web Stores', key: 'web_store', count: channels.value.filter((channel) => channel.type === 'web_store').length },
  { label: 'Offline Stores', key: 'offline_store', count: channels.value.filter((channel) => channel.type === 'offline_store').length },
  { label: 'Marketplaces', key: 'marketplace', count: channels.value.filter((channel) => channel.type === 'marketplace').length },
  { label: 'Needs attention', key: 'attention', count: channels.value.filter(needsAttention).length },
])

/** The card is named for the tab it lists. */
const listTitle = computed(() => (activeTab.value === 'all' ? 'All sales channels' : tabs.value.find((tab) => tab.key === activeTab.value)!.label))

const tableHeaders = [
  { title: 'Sales Channel', key: 'name', sortable: true },
  { title: 'Sold, last 30 days', key: 'sold', align: 'end' as const, sortable: true, width: 170, hideBelow: 'md' as const },
  { title: 'Type', key: 'type', sortable: true, width: 130, hideBelow: 'lg' as const },
  { title: 'Clouds', key: 'connectedClouds', sortable: false, width: 150, hideBelow: 'lg' as const },
  { title: 'Status', key: 'health', sortable: true, width: 140, hideBelow: 'sm' as const },
  { title: 'Activity', key: 'lastActivityAt', sortable: true, width: 120, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const, width: 72 },
]
const hiddenColumns = ref<string[]>([])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(tableHeaders, hiddenColumns)
/** The table is too narrow for this column, which then reads under the name. One turned off in the column menu stays off. */
const folded = (key: string) => !isVisible(key) && !hiddenColumns.value.includes(key)

const filteredChannels = computed(() => {
  const query = search.value.trim().toLowerCase()
  return channels.value
    .filter((channel) => {
      if (activeTab.value === 'web_store' && channel.type !== 'web_store') return false
      if (activeTab.value === 'offline_store' && channel.type !== 'offline_store') return false
      if (activeTab.value === 'marketplace' && channel.type !== 'marketplace') return false
      if (activeTab.value === 'attention' && !needsAttention(channel)) return false
      if (!query) return true
      return [
        channel.name,
        channel.description,
        marketplaceFor(channel.marketplace?.marketplaceId)?.label,
        CHANNEL_TYPE_LABELS[channel.type],
        CHANNEL_STATUS_LABELS[channel.status],
        CHANNEL_HEALTH_LABELS[channel.health],
      ].some((value) => value?.toLowerCase().includes(query))
    })
    .sort((a, b) => Number(isNew(b)) - Number(isNew(a)) || b.sold - a.sold || new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())
})

function channelRoute(channel: SalesChannel) {
  return { name: 'SalesChannelDetail', params: { accountId: accountId.value, channelId: channel.id } }
}

function openChannel(channel: SalesChannel) {
  router.push(channelRoute(channel))
}

function createChannel() {
  router.push({ name: 'CreateSalesChannel', params: { accountId: accountId.value } })
}

/** PRD: "Connect More Marketplaces" — straight to picking a marketplace, then on to Cresco. */
function connectMarketplace() {
  router.push({ name: 'CreateSalesChannel', params: { accountId: accountId.value }, query: { type: 'marketplace' } })
}

/** The line under a channel's name: a marketplace says where it sells and how it connects. */
function channelSubtitle(channel: SalesChannel): string | undefined {
  const marketplace = marketplaceFor(channel.marketplace?.marketplaceId)
  if (channel.webStore?.unopened) return 'Made with Da Vinci · not open yet'
  return marketplace ? `${marketplace.label} · via ${CONNECTOR.name}` : channel.description
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso))
}

function formatRelative(iso: string) {
  const then = new Date(iso).getTime()
  const now = Date.now()
  const diffMs = now - then
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diffMs < hour) return `${Math.max(1, Math.round(diffMs / minute))}m ago`
  if (diffMs < day) return `${Math.round(diffMs / hour)}h ago`
  if (diffMs < 7 * day) return `${Math.round(diffMs / day)}d ago`
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(iso))
}

function cloudTone(cloud: ConnectedCloud) {
  if (cloud === 'retail') return 'info'
  if (cloud === 'merchandise') return 'secondary'
  if (cloud === 'store_builder') return 'primary'
  return 'success'
}

type MergedStatus = { label: string; tone: 'success' | 'warning' | 'danger' | 'default' }

function mergedStatus(channel: SalesChannel): MergedStatus {
  if (channel.status === 'sync_issue') return { label: 'Sync issue', tone: 'danger' }
  if (channel.status === 'needs_setup') return { label: 'Needs setup', tone: 'warning' }
  if (channel.status === 'draft') return { label: 'Draft', tone: 'default' }
  if (missingFromSearch(channel)) return { label: syncWords('missing', merchandising.missingFor(channel.id)), tone: 'warning' }
  if (channel.health === 'attention') return { label: 'Needs attention', tone: 'warning' }
  if (channel.health === 'incomplete') return { label: 'Incomplete', tone: 'warning' }
  return { label: 'Healthy', tone: 'success' }
}

</script>

<template>
  <div class="sales-channels-page h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Sales Channels"
      subtitle="Manage where your products are sold online and in person."
    >
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="createChannel">
          Create sales channel
        </v-btn>
      </template>
    </MpPageHeader>

    <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Filter sales channels" />

    <v-card flat border rounded="lg" class="d-flex flex-column">
      <MpDataTableToolbar
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        :title="listTitle"
        search-placeholder="Search sales channels..."
        :total-count="filteredChannels.length"
        :headers="tableHeaders"
      />

      <v-data-table
        class="sales-channels-table"
        :headers="visibleHeaders"
        :items="filteredChannels"
        item-value="id"
        hover
        density="default"
        :items-per-page="10"
        @click:row="(_event: Event, { item }: { item: ListedChannel }) => openChannel(item)"
      >
        <template #item.name="{ item }">
          <div class="sales-channel-cell d-flex align-center ga-4 min-width-0">
            <ChannelMark :channel="item" />
            <div class="min-width-0">
              <RouterLink
                :to="channelRoute(item)"
                class="sales-channel-link text-body-2 font-weight-bold"
                @click.stop
              >
                {{ item.name }}
              </RouterLink>
              <div class="sales-channel-description text-caption text-medium-emphasis text-truncate">{{ channelSubtitle(item) }}</div>
              <!-- A dropped Status column folds in here rather than disappearing. -->
              <div v-if="folded('sold') && item.sold" class="text-body-2">{{ money(item.sold) }} in 30 days</div>
              <MpStatusChip v-if="folded('health')" :status="mergedStatus(item).label" type="general" size="sm" class="mt-1" />
            </div>
          </div>
        </template>

        <template #item.sold="{ item }">
          <span v-if="item.sold" class="font-weight-bold">{{ money(item.sold) }}</span>
          <span v-else class="text-medium-emphasis">No sales yet</span>
        </template>

        <template #item.type="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ CHANNEL_TYPE_LABELS[item.type] }}</span>
        </template>

        <template #item.connectedClouds="{ item }">
          <div class="d-flex align-center ga-1">
            <v-tooltip
              v-for="cloud in item.connectedClouds"
              :key="cloud"
              :text="CONNECTED_CLOUD_LABELS[cloud]"
              location="top"
            >
              <template #activator="{ props: tipProps }">
                <span
                  v-bind="tipProps"
                  class="cloud-pill"
                  :class="`cloud-pill--${cloudTone(cloud)}`"
                >
                  <v-icon size="16">{{ CONNECTED_CLOUD_ICONS[cloud] }}</v-icon>
                </span>
              </template>
            </v-tooltip>
          </div>
        </template>

        <template #item.health="{ item }">
          <MpStatusChip :status="mergedStatus(item).label" type="general" />
        </template>

        <template #item.lastActivityAt="{ item }">
          <v-tooltip :text="formatDate(item.lastActivityAt)" location="top">
            <template #activator="{ props: tipProps }">
              <span v-bind="tipProps" class="text-body-2 text-medium-emphasis">{{ formatRelative(item.lastActivityAt) }}</span>
            </template>
          </v-tooltip>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Sales channel actions" :itemLabel="item.name">
            <MpMenuItem icon="eye" title="View details" @click="openChannel(item)" />
            <MpMenuItem icon="activity" title="View health" @click="openChannel(item)" />
            <MpMenuItem icon="settings" title="Channel settings" @click="openChannel(item)" />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="channels.length ? 'default' : 'prominent'"
            illustration="start-here"
            icon="store"
            :title="channels.length ? 'No sales channels found' : 'No sales channels yet'"
            description="Create a Web Store or Offline Store, or connect a marketplace such as Amazon or Walmart, to start selling through Maropost."
            action-label="Create sales channel"
            action-icon="plus"
            @action="createChannel"
          />
          <!-- With nothing to sell from yet, the shortest way in: say what you sell. -->
          <div v-if="!channels.length" class="d-flex justify-center pb-8">
            <v-btn variant="outlined" prepend-icon="sparkles" :to="{ name: 'DaVinciStore', params: { accountId, briefId: '' } }">Make a store with Da Vinci</v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <div class="d-flex flex-column align-center ga-2 pb-2">
      <p class="text-body-2 text-medium-emphasis mb-0">Sell on Amazon, Walmart, eBay, TikTok Shop and Temu through {{ CONNECTOR.name }}.</p>
      <v-btn variant="outlined" prepend-icon="shopping-bag" class="text-none" @click="connectMarketplace">
        Connect more marketplaces
      </v-btn>
    </div>
  </div>
</template>

<style scoped>
/* The columns keep their widths and the name takes the rest: a long description is cut to its line
   instead of pushing the status and the menu out of the card. */
.sales-channels-table :deep(table) {
  table-layout: fixed;
}

.sales-channel-link {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

.sales-channel-description {
  margin-top: var(--mp-space-2);
}

.sales-channel-link:hover {
  text-decoration: underline;
}

.cloud-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

.cloud-pill--success {
  background: var(--pos-soft);
  color: var(--pos-ink);
}

.cloud-pill--info {
  background: var(--surface-secondary);
  color: var(--cloud-retail-text);
}

.cloud-pill--secondary {
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.cloud-pill--primary {
  background: var(--accent-soft);
  color: var(--accent-on-container);
}
</style>
