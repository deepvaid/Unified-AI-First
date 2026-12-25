<script setup lang="ts">
import { useAccountsStore } from '@/stores/useAccounts'
import { useCampaignsStore, type Campaign } from '@/stores/useCampaigns'
import { useContentStore } from '@/stores/useContent'
import { useCopilotStore } from '@/stores/useCopilot'
import { useFoldersStore } from '@/stores/useFolders'
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EmailThumb from '@/components/marketing/EmailThumb.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFolderSelect from '@/components/MpFolderSelect.vue'
import MpManageFoldersDrawer from '@/components/MpManageFoldersDrawer.vue'
import MpMoveToFolderDialog from '@/components/MpMoveToFolderDialog.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { formatCurrency } from '@/utils/formatCurrency'
import { averageRate, clickRate, formatRate, openRate } from '@/marketing/campaignRates'
import { hasResults, isEditable, isWaiting } from '@/marketing/campaignRules'
import { useToast } from '@/composables/useToast'
import { matchingRows, selectedWith } from '@/utils/matchingCount'

const store = useCampaignsStore()
const accounts = useAccountsStore()
const copilot = useCopilotStore()
const contentStore = useContentStore()
const foldersStore = useFoldersStore()
const route = useRoute()
const router = useRouter()

const search = ref('')
const { loading } = useInitialLoad()

// Folder filtering
const selectedFolderId = ref<string | null>(null)
const manageFoldersOpen = ref(false)
const campaignFolders = computed(() => foldersStore.foldersByScope('campaigns'))

const folderCounts = computed(() => {
  const counts: Record<string, number> = {}
  for (const folder of campaignFolders.value) {
    const ids = [folder.id, ...foldersStore.childrenOf(folder.id).map(f => f.id)]
    counts[folder.id] = store.campaigns.filter(c => c.folderId && ids.includes(c.folderId)).length
  }
  return counts
})

const activeFilterEntries = computed(() => {
  const folder = foldersStore.getFolder(selectedFolderId.value)
  return folder ? [{ key: 'folder', label: `Folder: ${folder.name}` }] : []
})

function removeFilter(key: string) {
  if (key === 'folder') selectedFolderId.value = null
}

function clearAllFilters() {
  selectedFolderId.value = null
}

const filteredCampaigns = computed(() => {
  if (!selectedFolderId.value) return store.campaigns
  const ids = [selectedFolderId.value, ...foldersStore.childrenOf(selectedFolderId.value).map(f => f.id)]
  return store.campaigns.filter(c => c.folderId && ids.includes(c.folderId))
})

function folderName(folderId: string | null) {
  return foldersStore.getFolder(folderId)?.name ?? 'Unfiled'
}

// Move to folder
const moveTarget = ref<{ id: number; name: string; folderId: string | null } | null>(null)
const moveDialogOpen = computed({
  get: () => !!moveTarget.value,
  set: (open: boolean) => { if (!open) moveTarget.value = null },
})

function onMove(folderId: string | null) {
  if (moveTarget.value) store.moveToFolder(moveTarget.value.id, folderId)
}

function viewReport(id: number) {
  router.push({ name: 'CampaignReport', params: { accountId: route.params.accountId, id } })
}

const editorOf = (campaign: Campaign) => ({
  name: campaign.config?.kind === 'ab_email' ? 'CreateAbCampaign' : 'CreateEmailCampaign',
  params: { accountId: route.params.accountId as string },
  query: { id: campaign.id },
})

/** A campaign opens where it stands: its editor until it goes out, its report from then on. */
const pageOf = (campaign: Campaign) => isEditable(campaign.status)
  ? editorOf(campaign)
  : { name: 'CampaignReport', params: { accountId: route.params.accountId as string, id: campaign.id } }

const toast = useToast()
function pauseCampaign(id: number, name: string) {
  store.pauseCampaign(id)
  toast.success('It is a draft again and won’t send until you schedule it.', { title: `“${name}” is paused` })
}

// Delete (row + bulk) — always behind a confirm dialog
const deleteTarget = ref<{ id: number; name: string } | null>(null)
const bulkDeleteOpen = ref(false)

function confirmDeleteOne() {
  if (!deleteTarget.value) return
  store.deleteCampaigns([deleteTarget.value.id])
  deleteTarget.value = null
}

// Bulk selection
const selected = ref<number[]>([])
const bulkMoveOpen = ref(false)

function bulkDelete() {
  store.deleteCampaigns(selected.value)
  selected.value = []
  bulkDeleteOpen.value = false
}

function onBulkMove(folderId: string | null) {
  for (const id of selected.value) store.moveToFolder(id, folderId)
  selected.value = []
}

const headers = [
  { title: 'Campaign Name', key: 'name', sortable: true },
  { title: 'List', key: 'listName', hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', hideBelow: 'md' as const },
  { title: 'Sent Date', key: 'sentDate', nowrap: true, hideBelow: 'md' as const },
  { title: 'Open Rate', key: 'openRate', align: 'end' as const, nowrap: true, hideBelow: 'md' as const },
  { title: 'Click Rate', key: 'clickRate', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Revenue', key: 'revenue', align: 'end' as const, sortable: true, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', align: 'end' as const, sortable: false }
]

const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const shownCampaigns = computed(() => matchingRows(filteredCampaigns.value, headers, search.value))
const withAllShown = computed(() => selectedWith(selected.value, shownCampaigns.value))

const totalRevenue = computed(() => store.campaigns.reduce((a, c) => a + c.metrics.revenue, 0))
const totalSent = computed(() => store.campaigns.reduce((a, c) => a + c.metrics.sent, 0))
const withResults = computed(() => store.campaigns.filter(hasResults))
const sentCount = computed(() => store.campaigns.filter(c => c.status === 'Sent').length)
// The average of the sent campaigns' own open rates, as the dashboards and Da Vinci state it
// (src/marketing/campaignRates.ts). One still sending shows its rates in the table, as in the campaign
// reports, but stays out of the average until it is sent: the card says it counts sent ones. It used to be squeezed into a
// 24–32% band, which put the card below every row of the table.
const avgOpenRate = computed(() => averageRate(withResults.value.map(c => c.metrics), openRate))
// The line under each figure. Averages are over the campaigns that have gone out, a sending one included:
// its sends and revenue are in the totals too, and the Sent card says how many are sending.
const goneOut = computed(() => store.campaigns.filter(c => c.metrics.sent > 0).length)
const averageOf = (total: number) => Math.round(total / (goneOut.value || 1))
const countOf = (status: string) => store.campaigns.filter(c => c.status === status).length
const sentSubStat = computed(() => [
  `Of ${store.campaigns.length} campaigns`,
  countOf('Sending') ? `${countOf('Sending')} sending` : '',
  countOf('Scheduled') ? `${countOf('Scheduled')} scheduled` : '',
].filter(Boolean).join(' · '))

/** "42 campaigns · $1,359,733 total attributed revenue"; the money once there is some. */
const subtitle = computed(() => store.campaigns.length
  ? [`${store.campaigns.length} campaign${store.campaigns.length === 1 ? '' : 's'}`, totalRevenue.value && `${formatCurrency(totalRevenue.value)} total attributed revenue`].filter(Boolean).join(' · ')
  : undefined)

const openCreator = () => {
  router.push({ name: 'CreateCampaign', params: { accountId: route.params.accountId } })
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <!-- Page Header -->
    <MpPageHeader
      eyebrow="Marketing · Campaigns"
      title="Email Campaigns"
      :subtitle="subtitle"
    >
      <template #actions>
        <v-btn variant="outlined" prepend-icon="folder" class="text-none" @click="manageFoldersOpen = true">Manage Folders</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="openCreator">New Campaign</v-btn>
      </template>
    </MpPageHeader>

    <!-- Summary Stats, once a campaign has results -->
    <v-row v-if="goneOut" class="mp-enter-stagger" dense>
      <!-- Four equal cards, every figure the same size. Revenue was a 48px figure with small grey cents beside
           three 32px ones, and read as a font fault. Whole dollars: the total always ended ".00". -->
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Total Revenue" :value="formatCurrency(totalRevenue)" :sub-stat="`Avg. ${formatCurrency(averageOf(totalRevenue))} across ${goneOut} campaigns`" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Sent" :value="sentCount" :sub-stat="sentSubStat" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Avg. Open Rate" :value="formatRate(avgOpenRate)" :sub-stat="`Across ${withResults.length} sent campaigns`" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Total Sends" :value="totalSent.toLocaleString()" :sub-stat="`Avg. ${averageOf(totalSent).toLocaleString()} across ${goneOut} campaigns`" />
      </v-col>
    </v-row>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 bg-surface d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="store.campaigns.length"
        v-model:search="search"
        title="Campaigns"
        search-placeholder="Search campaigns..."
        :active-filters="activeFilterEntries"
        :total-count="shownCampaigns.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      >
        <template #actions>
          <MpFolderSelect
            v-model="selectedFolderId"
            :folders="campaignFolders"
            :counts="folderCounts"
            :total-count="store.campaigns.length"
            @manage="manageFoldersOpen = true"
          />
        </template>
      </MpDataTableToolbar>

      <MpTableSkeleton v-if="loading" :rows="8" :columns="6" />

      <v-data-table
        v-else-if="store.campaigns.length"
        v-model="selected"
        :headers="visibleHeaders"
        :items="shownCampaigns"
        :search="search"
        no-filter
        item-value="id"
        show-select
        hover
        density="comfortable"
        class="flex-grow-1"
        :items-per-page="15"
        fixed-header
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
            :aria-label="`Select ${internalItem.raw.name}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <template v-slot:item.name="{ item }">
          <!-- A phone has no room for the picture beside the name: it goes on top. -->
          <div class="d-flex flex-column flex-sm-row align-start align-sm-center ga-2 ga-sm-3">
            <EmailThumb size="sm" :blocks="contentStore.emailsOf(item)[0]?.blocks" />
            <div class="min-width-0">
              <div><RouterLink :to="pageOf(item)" class="mp-link font-weight-medium text-body-2 text-break">{{ item.name }}</RouterLink></div>
              <div v-if="item.folderId" class="text-caption text-medium-emphasis">{{ folderName(item.folderId) }}</div>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!isVisible('revenue') && item.metrics.revenue > 0" class="text-caption text-medium-emphasis">{{ formatCurrency(item.metrics.revenue) }} revenue</div>
              <MpStatusChip v-if="!isVisible('status')" :status="item.status" type="campaign" size="sm" showIcon class="mt-1" />
            </div>
          </div>
        </template>

        <template v-slot:item.listName="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.listName }}</span>
        </template>

        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" showIcon />
        </template>

        <template v-slot:item.sentDate="{ item }">
          <span class="text-caption text-medium-emphasis mp-money">{{ item.sentDate || '--' }}</span>
        </template>

        <template v-slot:item.openRate="{ item }">
          <div v-if="item.metrics.sent > 0" class="text-right">
            <div class="mp-cell-figure text-body-2">{{ formatRate(openRate(item.metrics)) }}</div>
            <div class="text-caption text-medium-emphasis mp-money">{{ item.metrics.opens.toLocaleString() }} opens</div>
          </div>
          <span v-else class="text-medium-emphasis text-caption">--</span>
        </template>

        <template v-slot:item.clickRate="{ item }">
          <div v-if="item.metrics.sent > 0" class="text-right">
            <div class="mp-cell-figure text-body-2">{{ formatRate(clickRate(item.metrics)) }}</div>
            <div class="text-caption text-medium-emphasis mp-money">{{ item.metrics.clicks.toLocaleString() }} clicks</div>
          </div>
          <span v-else class="text-medium-emphasis text-caption">--</span>
        </template>

        <template v-slot:item.revenue="{ item }">
          <div class="text-right">
            <span v-if="item.metrics.revenue > 0" class="mp-cell-figure mp-money text-body-2">{{ formatCurrency(item.metrics.revenue) }}</span>
            <span v-else class="text-medium-emphasis text-caption">--</span>
          </div>
        </template>

        <template v-slot:item.actions="{ item }">
          <div class="action-btns d-flex justify-end pr-2 gap-1">
            <v-btn v-if="item.status === 'Sent' || item.status === 'Sending'" icon="bar-chart-2" variant="text" size="small" color="primary" aria-label="View report" @click="viewReport(item.id)"></v-btn>
            <MpRowActionsMenu :ariaLabel="`Actions for ${item.name}`">
              <MpMenuItem v-if="isEditable(item.status)" title="Edit" icon="pencil" @click="router.push(editorOf(item))" />
              <MpMenuItem v-if="isWaiting(item.status)" title="Pause" icon="circle-pause" @click="pauseCampaign(item.id, item.name)" />
              <MpMenuItem title="Duplicate" icon="copy" @click="store.duplicateCampaign(item.id)" />
              <MpMenuItem title="Move to folder…" icon="folder-input" @click="moveTarget = { id: item.id, name: item.name, folderId: item.folderId }" />
              <v-divider class="my-1" />
              <MpMenuItem title="Delete" icon="trash-2" danger @click="deleteTarget = { id: item.id, name: item.name }" />
            </MpRowActionsMenu>
          </div>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="search"
            icon="search"
            title="No campaigns match your search"
            description="Try a different term or clear the search."
          />
          <MpEmptyState
            v-else
            icon="folder"
            title="This folder is empty"
            :description="`No campaigns filed under ${folderName(selectedFolderId)} yet.`"
            action-label="New Campaign"
            action-icon="plus"
            @action="openCreator"
          />
        </template>
      </v-data-table>
      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-campaigns"
        variant="launcher"
        title="Create your first campaign"
        description="Start from scratch, adapt a template, or let Da Vinci draft it."
      >
        <v-btn variant="outlined" class="text-none" prepend-icon="pencil" @click="openCreator">Start from scratch</v-btn>
        <v-btn variant="tonal" class="text-none" prepend-icon="layout-template" :to="{ name: 'ContentTemplates', params: { accountId: route.params.accountId } }">Use a template</v-btn>
        <v-btn v-if="accounts.hasSubscription('davinci')" variant="tonal" color="primary" class="text-none" prepend-icon="sparkles" @click="copilot.openWithPrompt('Draft my first campaign')">Draft with Da Vinci</v-btn>
      </MpEmptyState>
    </v-card>

    <MpManageFoldersDrawer
      v-model="manageFoldersOpen"
      scope="campaigns"
      :counts="folderCounts"
      @deleted="store.reassignFolder"
    />

    <MpMoveToFolderDialog
      v-model="moveDialogOpen"
      scope="campaigns"
      :current-folder-id="moveTarget?.folderId ?? null"
      :item-label="moveTarget?.name"
      @move="onMove"
    />

    <MpMoveToFolderDialog
      v-model="bulkMoveOpen"
      scope="campaigns"
      :current-folder-id="null"
      :item-label="`${selected.length} campaign${selected.length === 1 ? '' : 's'}`"
      @move="onBulkMove"
    />

    <MpFloatingBulkBar
      :count="selected.length"
      :total="withAllShown.length"
      @clear="selected = []"
      @select-all="selected = withAllShown"
    >
      <v-btn size="small" variant="text" class="text-none" prepend-icon="folder-input" @click="bulkMoveOpen = true">Move to folder</v-btn>
      <v-btn size="small" variant="text" class="text-none text-error" prepend-icon="trash-2" @click="bulkDeleteOpen = true">Delete</v-btn>
    </MpFloatingBulkBar>

    <MpConfirmDialog
      :model-value="!!deleteTarget"
      title="Delete this campaign?"
      :message="`“${deleteTarget?.name}” will be permanently deleted. This can't be undone.`"
      confirm-label="Delete"
      danger
      @update:model-value="(v) => { if (!v) deleteTarget = null }"
      @confirm="confirmDeleteOne"
    />

    <MpConfirmDialog
      v-model="bulkDeleteOpen"
      title="Delete selected campaigns?"
      :message="`${selected.length} campaign${selected.length === 1 ? '' : 's'} will be permanently deleted. This can't be undone.`"
      confirm-label="Delete"
      danger
      @confirm="bulkDelete"
    />
  </div>
</template>

<style scoped>
/* One-accent table: open/click rate + revenue read through weight, not color.
   Ink figures with tabular alignment; sub-counts stay muted below. */
.mp-cell-figure {
  font-weight: var(--mp-fontWeight-semibold);
  color: rgb(var(--v-theme-on-surface));
  font-variant-numeric: tabular-nums;
}
</style>
