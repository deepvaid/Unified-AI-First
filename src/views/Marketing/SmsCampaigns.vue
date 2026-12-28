<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSmsStore, type SmsCampaign } from '@/stores/useSms'
import { usePlgStore } from '@/stores/usePlg'
import { storeToRefs } from 'pinia'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { formatRate, smsRates } from '@/marketing/campaignRates'
import { isWaiting } from '@/marketing/campaignRules'
import { smsBody } from '@/marketing/smsLength'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const store = useSmsStore()
const plg = usePlgStore()
const accountId = computed(() => route.params.accountId as string)
const hasSmsAccess = computed(() => plg.entitlements.sms)
function viewPlans() { router.push({ name: 'Billing', params: { accountId: accountId.value } }) }
const { smsCampaigns } = storeToRefs(store)
const search = ref('')

/** All of the message, its link as the contact sees it. */
const messageOf = (c: SmsCampaign) => smsBody(c.message ?? c.messagePreview)

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return smsCampaigns.value
  return smsCampaigns.value.filter(
    c => c.name.toLowerCase().includes(q) || messageOf(c).toLowerCase().includes(q),
  )
})

const headers = [
  { title: 'Campaign', key: 'name', sortable: true },
  { title: 'Message', key: 'messagePreview', sortable: false, minWidth: '300px', hideBelow: 'lg' as const },
  { title: 'Audience', key: 'audience', hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', hideBelow: 'sm' as const },
  { title: 'Sent', key: 'sent', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Delivery rate', key: 'delivered', align: 'end' as const, nowrap: true, value: (c: SmsCampaign) => smsRates(c).delivery, hideBelow: 'sm' as const },
  { title: 'Click rate', key: 'clicks', align: 'end' as const, nowrap: true, value: (c: SmsCampaign) => smsRates(c).click, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

function openCompose() {
  router.push({ name: 'CreateSmsCampaign', params: { accountId: route.params.accountId } })
}

function editCampaign(id: number) {
  router.push({ name: 'CreateSmsCampaign', params: { accountId: route.params.accountId }, query: { id } })
}

const toast = useToast()
function pauseCampaign(id: number, name: string) {
  store.pauseSmsCampaign(id)
  toast.success('It is a draft again and won’t send until you schedule it.', { title: `“${name}” is paused` })
}

// Delete (row + bulk not needed here — legacy list has no multi-select)
const deleteTarget = ref<{ id: number; name: string } | null>(null)
function confirmDelete() {
  if (!deleteTarget.value) return
  store.deleteSmsCampaigns([deleteTarget.value.id])
  deleteTarget.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="SMS Campaigns"
      :subtitle="hasSmsAccess && smsCampaigns.length ? `${smsCampaigns.length} SMS marketing ${smsCampaigns.length === 1 ? 'campaign' : 'campaigns'}` : undefined"
    >
      <template v-if="hasSmsAccess" #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="openCompose">
          New SMS Campaign
        </v-btn>
      </template>
    </MpPageHeader>

    <v-card v-if="!hasSmsAccess" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column justify-center">
      <MpEmptyState
        emphasis="prominent"
        illustration="no-access"
        title="Not included in your plan"
        description="SMS campaigns aren't part of your current plan. Upgrade to reach customers by text."
        action-label="View plans"
        action-icon="arrow-right"
        @action="viewPlans"
      />
      <div class="d-flex justify-center pb-8">
        <v-btn variant="text" class="text-none" href="mailto:sales@maropost.com?subject=SMS%20Campaigns%20%E2%80%94%20plan%20upgrade">Talk to sales</v-btn>
      </div>
    </v-card>

    <v-card v-else variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="smsCampaigns.length"
        v-model:search="search"
        title="Campaigns"
        search-placeholder="Search SMS campaigns..."
        :total-count="filtered.length"
      />

      <v-data-table
        v-if="smsCampaigns.length"
        :headers="visibleHeaders"
        :items="filtered"
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.name="{ item }">
          <div>
            <div class="font-weight-medium text-break">{{ item.name }}</div>
            <!-- What has no room for its own column is said here. -->
            <div v-if="!isVisible('messagePreview')" class="text-body-2 text-medium-emphasis text-break mt-1">{{ messageOf(item) }}</div>
            <div v-if="!isVisible('delivered') && item.sent" class="text-caption num mt-1">{{ item.sent.toLocaleString() }} sent · {{ formatRate(smsRates(item).delivery) }} delivered · {{ formatRate(smsRates(item).click) }} clicked</div>
            <MpStatusChip v-if="!isVisible('status')" :status="item.status" type="campaign" size="sm" class="mt-2" />
          </div>
        </template>
        <template #item.messagePreview="{ item }">
          <div class="text-body-2 sms-msg">{{ messageOf(item) }}</div>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" />
        </template>
        <template #item.sent="{ item }">
          <span class="num">{{ item.sent ? item.sent.toLocaleString() : '—' }}</span>
        </template>
        <template #item.delivered="{ item }">
          <template v-if="item.sent">
            <div class="num font-weight-medium">{{ formatRate(smsRates(item).delivery) }}</div>
            <div class="text-caption text-medium-emphasis num">{{ item.delivered.toLocaleString() }} delivered</div>
          </template>
          <span v-else>—</span>
        </template>
        <template #item.clicks="{ item }">
          <template v-if="item.sent">
            <div class="num font-weight-medium">{{ formatRate(smsRates(item).click) }}</div>
            <div class="text-caption text-medium-emphasis num">{{ item.clicks.toLocaleString() }} clicks</div>
          </template>
          <span v-else>—</span>
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end pr-2 gap-1">
            <MpRowActionsMenu :ariaLabel="`Actions for ${item.name}`">
              <MpMenuItem v-if="item.status === 'Draft'" title="Edit" icon="pencil" @click="editCampaign(item.id)" />
              <MpMenuItem v-if="isWaiting(item.status)" title="Pause" icon="circle-pause" @click="pauseCampaign(item.id, item.name)" />
              <MpMenuItem title="Duplicate" icon="copy" @click="store.duplicateSmsCampaign(item.id)" />
              <v-divider class="my-1" />
              <MpMenuItem title="Delete" icon="trash-2" danger @click="deleteTarget = { id: item.id, name: item.name }" />
            </MpRowActionsMenu>
          </div>
        </template>
        <template #no-data>
          <MpEmptyState
            icon="message-circle"
            title="No SMS campaigns match your search"
            description="Try a different search term."
            action-label="Clear search"
            action-icon="x"
            @action="search = ''"
          />
        </template>
      </v-data-table>

      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-campaigns"
        title="No SMS campaigns yet"
        description="Reach opted-in contacts with a promotional or announcement text message."
        action-label="New SMS Campaign"
        action-icon="plus"
        @action="openCompose"
      />
    </v-card>

    <MpConfirmDialog
      :model-value="!!deleteTarget"
      title="Delete this SMS campaign?"
      :message="`“${deleteTarget?.name}” will be permanently deleted. This can't be undone.`"
      confirm-label="Delete"
      danger
      @update:model-value="(v) => { if (!v) deleteTarget = null }"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
/* The whole message, at about the width a phone shows it. */
.sms-msg {
  max-width: var(--mp-component-state-measure);
  overflow-wrap: anywhere;
}
.num {
  font-variant-numeric: tabular-nums;
}
</style>
