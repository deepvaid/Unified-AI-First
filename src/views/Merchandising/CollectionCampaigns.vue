<script setup lang="ts">
// Smart Collections › Collection campaigns: campaigns that run scheduled pinning rules, merchandising
// rules and promo cards between two dates. The rules (status, validation) are src/merchandising/campaigns.ts.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMerchLinks } from '@/composables/useMerchLinks'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MerchAddButton from '@/components/merchandising/MerchAddButton.vue'
import MerchLimitNote from '@/components/merchandising/MerchLimitNote.vue'
import { useCurrentMinute } from '@/composables/useCurrentMinute'
import { useToast } from '@/composables/useToast'
import { campaignStatus, isExpired, runsLabel, sortCampaigns } from '@/merchandising/campaigns'
import { useMerchandisingStore, type CollectionCampaign } from '@/stores/useMerchandising'
import MerchNotUsedNote from './MerchNotUsedNote.vue'

const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()
const now = useCurrentMinute()

const rows = computed(() => sortCampaigns(store.campaignList, now.value).map((campaign) => ({ ...campaign, status: campaignStatus(campaign, now.value), expired: isExpired(campaign, now.value) })))

/* — Tabs and search — */
const activeTab = ref('all')
const count = (status: string) => rows.value.filter((row) => row.status === status).length
const tabs = computed(() => [
  { label: 'All', key: 'all', count: rows.value.length },
  { label: 'Live', key: 'Live', count: count('Live') },
  { label: 'Scheduled', key: 'Scheduled', count: count('Scheduled') },
  // A switched-off campaign is not scheduled to run either: it is listed with the drafts.
  { label: 'Draft', key: 'Draft', count: count('Draft') + count('Disabled') },
  { label: 'Expired', key: 'Expired', count: count('Expired') },
])
const search = ref('')
const shown = computed(() => {
  const text = search.value.trim().toLowerCase()
  return rows.value.filter((row) =>
    (activeTab.value === 'all' || row.status === activeTab.value || (activeTab.value === 'Draft' && row.status === 'Disabled'))
    && (!text || row.name.toLowerCase().includes(text)))
})

const headers = [
  { title: 'Active', key: 'enabled', sortable: false, width: 88 },
  { title: 'Campaign', key: 'name', sortable: false },
  { title: 'Status', key: 'status', sortable: false, width: 130, hideBelow: 'md' as const },
  { title: 'Scheduled', key: 'scheduled', sortable: false, hideBelow: 'md' as const },
  { title: 'Rules', key: 'rules', sortable: false, align: 'end' as const, width: 96, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

function open(id: string) {
  router.push(links.to('MerchandisingChannelCampaignEdit', { campaignId: id }))
}

function toggle(campaign: CollectionCampaign) {
  // The row is a copy made before the switch, so it still holds what the campaign was.
  store.toggleCampaign(campaign.id)
  toast.success(`${campaign.name} is ${campaign.enabled ? 'off' : 'on'}`)
}

function duplicate(campaign: CollectionCampaign) {
  const copy = store.duplicateCampaign(campaign.id)
  if (copy) toast.success(`${copy.name} created, switched off until you turn it on`)
}

/** A new campaign is named and dated on its own page, then opens for its rules. */
const openCreate = () => open('new')

/* — Delete — */
const pendingDelete = ref<CollectionCampaign | null>(null)
function confirmDelete() {
  if (!pendingDelete.value) return
  store.deleteCampaign(pendingDelete.value.id)
  toast.success('Campaign deleted')
  pendingDelete.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Collection campaigns"
      :subtitle="`Schedule pinning, merchandising rules and promo cards on the collections of ${store.activeStore.domain}`"
    >
      <template #actions>
        <MerchAddButton limit="campaigns" label="New campaign" @click="openCreate" />
      </template>
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Campaigns by status" />
      </template>
    </MpPageHeader>

    <MerchNotUsedNote what="collection campaigns" />
    <MerchLimitNote limit="campaigns" />

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar v-model:search="search" title="Campaigns" search-placeholder="Search campaigns…" :total-count="shown.length" />
      <v-data-table :headers="visibleHeaders" :items="shown" item-value="id" hover density="comfortable" :items-per-page="15" class="flex-grow-1">
        <template #item.enabled="{ item }">
          <!-- Table-cell switch: `hide-details` keeps the row one control tall. -->
          <v-switch
            :model-value="item.enabled && !item.expired"
            :disabled="item.expired"
            color="success"
            density="compact"
            hide-details
            :aria-label="item.expired ? `${item.name} has expired: change its dates to turn it on` : `Run ${item.name}`"
            @update:model-value="toggle(item)"
          />
        </template>
        <template #item.name="{ item }">
          <router-link class="mp-link font-weight-medium" :class="{ 'text-break': !isVisible('rules') }" :to="links.to('MerchandisingChannelCampaignEdit', { campaignId: item.id })">{{ item.name }}</router-link>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('scheduled')" class="text-caption text-medium-emphasis">{{ runsLabel(item) }}</div>
          <div v-if="!isVisible('rules')" class="text-caption text-medium-emphasis">{{ item.rules.length }} {{ item.rules.length === 1 ? 'rule' : 'rules' }}</div>
          <div v-if="!isVisible('status')" class="mt-1"><MpStatusChip :status="item.status" type="campaign" size="sm" /></div>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" size="sm" />
        </template>
        <template #item.scheduled="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ runsLabel(item) }}</span>
        </template>
        <template #item.rules="{ item }">
          <span class="text-body-2">{{ item.rules.length }}</span>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Campaign actions" :item-label="item.name">
            <MpMenuItem icon="calendar-range" title="Campaign details" @click="open(item.id)" />
            <MpMenuItem icon="copy" title="Duplicate" :disabled="!store.roomFor('campaigns')" @click="duplicate(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="pendingDelete = item" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            :emphasis="search || activeTab !== 'all' ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="calendar-range"
            :title="search || activeTab !== 'all' ? 'No campaigns match' : 'No campaigns created yet'"
            :description="search || activeTab !== 'all' ? 'Try another status or name.' : 'A campaign schedules pinning, merchandising rules and promo cards for a sale or a season, and ends on its own.'"
            :action-label="search || activeTab !== 'all' ? undefined : 'New campaign'"
            action-icon="plus"
            @action="openCreate"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpConfirmDialog
      :model-value="!!pendingDelete"
      :title="`Delete “${pendingDelete?.name ?? ''}”?`"
      message="Its scheduled rules are deleted with it. Collections go back to their default merchandising."
      confirm-label="Delete"
      danger
      @update:model-value="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
