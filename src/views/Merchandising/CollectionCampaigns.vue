<script setup lang="ts">
// Smart Collections › Collection campaigns: campaigns that run scheduled pinning rules, merchandising
// rules and promo cards between two dates. The rules (status, validation) are src/merchandising/campaigns.ts.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { campaignProblems, campaignStatus, isExpired, rangeLabel, sortCampaigns } from '@/merchandising/campaigns'
import { isoDay, useMerchandisingStore, type CollectionCampaign } from '@/stores/useMerchandising'

const route = useRoute()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()
const today = isoDay()

const rows = computed(() => sortCampaigns(store.campaignList, today).map((campaign) => ({ ...campaign, status: campaignStatus(campaign, today), expired: isExpired(campaign, today) })))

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
  { title: 'Status', key: 'status', sortable: false, width: 130 },
  { title: 'Scheduled', key: 'scheduled', sortable: false },
  { title: 'Rules', key: 'rules', sortable: false, align: 'end' as const, width: 96 },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: 64 },
]

function open(id: string) {
  router.push({ name: 'MerchandisingChannelCampaignEdit', params: { ...route.params, campaignId: id } })
}

function toggle(campaign: CollectionCampaign) {
  store.toggleCampaign(campaign.id)
  toast.success(`${campaign.name} is ${campaign.enabled ? 'on' : 'off'}`)
}

function duplicate(campaign: CollectionCampaign) {
  const copy = store.duplicateCampaign(campaign.id)
  if (copy) toast.success(`${copy.name} created, switched off until you turn it on`)
}

/* — New campaign — */
const dialog = ref(false)
const form = ref({ name: '', start: '', end: '' })
const tried = ref(false)
const problems = computed(() => campaignProblems(form.value, [], today))

function openCreate() {
  form.value = { name: '', start: '', end: '' }
  tried.value = false
  dialog.value = true
}

function create() {
  tried.value = true
  if (problems.value.name || problems.value.dates) return
  const campaign = store.createCampaign(form.value)
  dialog.value = false
  toast.success('Campaign created. Add its rules next.')
  open(campaign.id)
}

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
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plus" @click="openCreate">New campaign</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Campaigns by status" />
      </template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar v-model:search="search" title="Campaigns" search-placeholder="Search campaigns…" :total-count="shown.length" />
      <v-data-table :headers="headers" :items="shown" item-value="id" hover density="comfortable" :items-per-page="15" class="flex-grow-1">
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
          <router-link class="mp-link font-weight-medium" :to="{ name: 'MerchandisingChannelCampaignEdit', params: { ...route.params, campaignId: item.id } }">{{ item.name }}</router-link>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" size="sm" />
        </template>
        <template #item.scheduled="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ rangeLabel(item.start, item.end) }}</span>
        </template>
        <template #item.rules="{ item }">
          <span class="text-body-2">{{ item.rules.length }}</span>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Campaign actions" :item-label="item.name">
            <MpMenuItem icon="calendar-range" title="Campaign details" @click="open(item.id)" />
            <MpMenuItem icon="copy" title="Duplicate" @click="duplicate(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="pendingDelete = item" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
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

    <MpDialog v-model="dialog" title="New campaign" subtitle="Name it and set its dates. You add its rules next." size="sm">
      <v-text-field v-model="form.name" label="Campaign name *" placeholder="e.g. Summer sale" :error-messages="tried ? problems.name : undefined" autofocus />
      <v-text-field v-model="form.start" type="date" label="Start date *" />
      <v-text-field
        v-model="form.end"
        type="date"
        label="End date *"
        :min="form.start || undefined"
        :error-messages="tried ? problems.dates : undefined"
        hint="Runs from 00:00 on the start date to 23:59 on the end date."
        persistent-hint
      />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="dialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="create">Create campaign</v-btn>
      </template>
    </MpDialog>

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
