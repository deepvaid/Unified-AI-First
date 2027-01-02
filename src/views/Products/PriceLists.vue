<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductExtrasStore, type PricingConfiguration } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useToast } from '@/composables/useToast'
import { useCommercePlan } from '@/composables/useCommercePlan'
import { waitingOnPlan, whoForText } from '@/b2b/whoFor'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'

/**
 * Price lists — scheduled, audience-scoped price adjustments per sales channel.
 * Rebuilt from UAT `/price-lists`; see docs/rebuild/price-lists/.
 *
 * NOTE: this route previously showed a per-SKU channel price matrix. That
 * surface was retired here so there is one page per task, per the "match UAT
 * surfaces, replace existing" decision — logged in docs/rebuild/IMPROVEMENTS.md.
 */
const store = useProductExtrasStore()
const salesChannels = useSalesChannelsStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const { loading } = useInitialLoad()

const accountId = computed(() => String(route.params.accountId))
const basePath = computed(() => `/commerce/${accountId.value}/price-lists`)

const { planName, customersByName } = useCommercePlan(accountId)
/** On a plan without customers by name, those on a list get nothing by it. */
function waitingText(list: PricingConfiguration): string {
  const waiting = waitingOnPlan(list, customersByName.value)
  return waiting === 'no' ? '' : `${waiting === 'all' ? 'Nobody gets it' : 'Customers by name don’t get it'} on ${planName.value}`
}

const search = ref('')
// Status is the promoted filter: a multi-select pill in the toolbar rather
// than a single-value select, so several values can be compared at once.
const statusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: (['Draft', 'Active']).map((v) => ({ label: v, value: v })),
}
const statusFilter = ref<string[]>([])
const channelFilter = ref<'All channels' | string>('All channels')

const headers = [
  { title: 'Title', key: 'title', sortable: true, minWidth: '256px' },
  { title: 'Sales channel', key: 'salesChannel', sortable: true, hideBelow: 'lg' as const },
  { title: 'Who gets it', key: 'audienceValue', hideBelow: 'lg' as const },
  { title: 'Schedule', key: 'startDate', sortable: true, hideBelow: 'md' as const },
  { title: 'Adjustment', key: 'percentage', align: 'end' as const, sortable: true, hideBelow: 'sm' as const },
  { title: 'Products', key: 'productCount', align: 'end' as const, sortable: true, hideBelow: 'md' as const },
  { title: 'Status', key: 'status', sortable: true, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 56 },
]

// Manual hides from the toolbar's column menu, merged with the responsive
// tiers above so the two cannot fight. Without this the menu was inert.
const hiddenColumns = ref<string[]>([])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers, hiddenColumns)
const folded = (key: string) => !isVisible(key) && !hiddenColumns.value.includes(key)

const channels = computed(() => {
  const fromStore = salesChannels.channelsForAccount(accountId.value).map((c) => c.name)
  return Array.from(new Set([...fromStore, ...store.pricingConfigurations.map((p) => p.salesChannel)]))
})

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return store.pricingConfigurations.filter((p) => {
    const byTerm = !term || [p.title, p.audienceValue, ...(p.customers ?? []).flatMap(({ name, email, company }) => [name, email, company])].some((text) => text?.toLowerCase().includes(term))
    const byStatus = !statusFilter.value.length || statusFilter.value.includes(p.status)
    const byChannel = channelFilter.value === 'All channels' || p.salesChannel === channelFilter.value
    return byTerm && byStatus && byChannel
  })
})

const hasFilters = computed(() =>
  Boolean(search.value) || statusFilter.value.length || channelFilter.value !== 'All channels',
)

function clearFilters() {
  search.value = ''
  statusFilter.value = []
  channelFilter.value = 'All channels'
}

const activeFilterEntries = computed(() => {
  const entries: Array<{ key: string; label: string }> = []
  if (statusFilter.value.length) entries.push({ key: 'status', label: `Status: ${statusFilter.value.join(', ')}` })
  if (channelFilter.value !== 'All channels') entries.push({ key: 'channel', label: `Channel: ${channelFilter.value}` })
  return entries
})

function removeFilter(key: string) {
  if (key === 'status') statusFilter.value = []
  if (key === 'channel') channelFilter.value = 'All channels'
}

function formatDate(date: string): string {
  if (!date) return ''
  const d = new Date(`${date}T00:00:00`)
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function scheduleLabel(config: PricingConfiguration): string {
  if (!config.startDate) return 'No schedule'
  const start = `${formatDate(config.startDate)}${config.startTime ? `, ${config.startTime}` : ''}`
  if (!config.endDate) return `From ${start}`
  return `${start} → ${formatDate(config.endDate)}${config.endTime ? `, ${config.endTime}` : ''}`
}

function createConfig() {
  router.push(`${basePath.value}/new`)
}

function openEdit(config: PricingConfiguration) {
  router.push(`${basePath.value}/${config.id}`)
}

const confirmDelete = ref(false)
const pendingDelete = ref<PricingConfiguration | null>(null)

function askDelete(config: PricingConfiguration) {
  pendingDelete.value = config
  confirmDelete.value = true
}

function doDelete() {
  if (!pendingDelete.value) return
  store.deletePricingConfiguration(pendingDelete.value.id)
  toast.success('Price list deleted')
  pendingDelete.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Commerce"
      title="Price lists"
      :subtitle="store.pricingConfigurations.length ? `${store.pricingConfigurations.filter(p => p.status === 'Active').length} active of ${store.pricingConfigurations.length}` : undefined"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="createConfig">
          New price list
        </v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="store.pricingConfigurations.length"
        v-model:quick-filter-value="statusFilter"
        :quick-filter="statusQuickFilter"
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        title="All price lists"
        search-placeholder="Search title or customer"
        :total-count="filtered.length"
        :active-filters="activeFilterEntries"
        :headers="headers"
        @remove-filter="removeFilter"
        @clear-filters="clearFilters"
      >
        <!-- Filter drawer: `hide-details` is deliberate — a table filter never
             carries a hint, and the drawer is a dense surface. -->
        <template #filter-content>
          <MpFormSection title="Filter by" />
          <MpFormGrid>
            <v-select v-model="channelFilter" :items="['All channels', ...channels]" label="Sales channel" hide-details />
          </MpFormGrid>
        </template>
      </MpDataTableToolbar>

      <MpTableSkeleton v-if="loading" :rows="8" :columns="8" />

      <v-data-table
        v-else
        :headers="visibleHeaders"
        :items="filtered"
        :hide-default-header="!store.pricingConfigurations.length"
        :hide-default-footer="!store.pricingConfigurations.length"
        :items-per-page="10"
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.title="{ item }">
          <div class="py-1">
            <router-link :to="`${basePath}/${item.id}`" class="mp-link text-body-2">{{ item.title }}</router-link>
            <div v-if="item.description" class="text-caption text-medium-emphasis text-truncate pl-desc">{{ item.description }}</div>
            <!-- Said here where there is no room for the column; one turned off in the column menu stays off. -->
            <div v-if="folded('audienceValue')" class="text-body-2">{{ whoForText(item) }}</div>
            <div v-if="folded('audienceValue') && waitingText(item)" class="text-caption pl-waiting">{{ waitingText(item) }}</div>
            <div v-if="folded('percentage')" class="text-body-2">{{ item.adjustment === 'Decrease' ? '−' : '+' }}{{ item.percentage }}%</div>
            <div v-if="folded('status')" class="mt-1"><MpStatusChip :status="item.status" type="general" size="sm" /></div>
          </div>
        </template>
        <template #item.audienceValue="{ item }">
          <span class="text-body-2">{{ whoForText(item) }}</span>
          <div v-if="waitingText(item)" class="text-caption pl-waiting">{{ waitingText(item) }}</div>
        </template>
        <template #item.startDate="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ scheduleLabel(item) }}</span>
        </template>
        <template #item.percentage="{ item }">
          <span class="text-body-2 font-weight-medium">
            {{ item.adjustment === 'Decrease' ? '−' : '+' }}{{ item.percentage }}%
          </span>
          <div v-if="item.items?.length" class="text-caption text-medium-emphasis">{{ item.items.length }} by quantity</div>
        </template>
        <template #item.productCount="{ item }">
          <span class="text-body-2">{{ item.productCount }}</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="general" size="sm" />
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Price list actions" :item-label="item.title">
            <MpMenuItem icon="pencil" title="Edit" @click="openEdit(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            :emphasis="hasFilters ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="tag"
            :title="hasFilters ? 'No price lists match your filters' : 'No price lists yet'"
            :description="hasFilters ? 'Try a different search term or clear your filters.' : 'A price list adjusts prices for a sales channel and audience over a scheduled window.'"
            :action-label="hasFilters ? 'Clear filters' : 'New price list'"
            :action-icon="hasFilters ? 'x' : 'plus'"
            @action="hasFilters ? clearFilters() : createConfig()"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpConfirmDialog
      v-model="confirmDelete"
      title="Delete this price list?"
      :message="`“${pendingDelete?.title}” stops applying immediately and its adjustment is removed from ${pendingDelete?.salesChannel}.`"
      confirm-label="Delete price list"
      danger
      @confirm="doDelete"
    />
  </div>
</template>

<style scoped>
/* Reading measure for the one-line description under a price-list title —
   a typographic axis, so it needs no layout token (same call as Coupons). */
.pl-desc {
  max-width: 28ch;
}

.pl-waiting {
  color: var(--warn-ink);
}
</style>
