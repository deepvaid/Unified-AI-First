<script setup lang="ts">
// What is scheduled or running in the account and not done yet: the email and text campaigns that
// wait for their time or are being sent. A job leaves the list when it is done.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useSmsStore } from '@/stores/useSms'
import { shortDate } from '@/utils/displayDate'

const accounts = useAccountsStore()
const router = useRouter()
const campaigns = useCampaignsStore()
const sms = useSmsStore()

const waiting = (status: string) => status === 'Scheduled' || status === 'Sending'
const jobs = computed(() => {
  if (!accounts.hasSubscription('marketing')) return []
  return [
    ...campaigns.campaigns.filter((c) => waiting(c.status)).map((c) => ({ id: `email-${c.id}`, name: c.name, type: 'Email', to: c.listName, date: c.sentDate, status: c.status, page: 'EmailCampaigns' })),
    ...sms.smsCampaigns.filter((c) => waiting(c.status)).map((c) => ({ id: `text-${c.id}`, name: c.name, type: 'Text message', to: c.audience, date: c.sentDate, status: c.status, page: 'SmsCampaigns' })),
  ].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
})

const search = ref('')
const shown = computed(() => {
  const query = search.value.trim().toLowerCase()
  return jobs.value.filter((job) => `${job.name} ${job.type} ${job.to}`.toLowerCase().includes(query))
})

const headers = [
  { title: 'Job', key: 'name' },
  { title: 'Type', key: 'type', hideBelow: 'sm' as const },
  { title: 'Goes to', key: 'to', hideBelow: 'md' as const },
  { title: 'Starts', key: 'date' },
  { title: 'Status', key: 'status' },
]
const hiddenColumns = ref<string[]>([])
const { visibleHeaders } = useResponsiveTableHeaders(headers, hiddenColumns)
</script>

<template>
  <div class="settings-page d-flex flex-column gap-4">
    <MpPageHeader
      :level="2"
      density="compact"
      title="Background jobs"
      subtitle="What is scheduled or running in this account. A job leaves the list when it is done."
    />

    <v-card variant="flat" border rounded="lg" class="d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="jobs.length"
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        search-placeholder="Search jobs"
        :headers="headers"
        :total-count="shown.length"
      />
      <v-data-table v-if="jobs.length" :headers="visibleHeaders" :items="shown" item-value="id" density="comfortable" :items-per-page="10" hover aria-label="Background jobs">
        <template #item.name="{ item }">
          <RouterLink class="mp-link" :to="{ name: item.page, params: { accountId: accounts.activeId } }">{{ item.name }}</RouterLink>
        </template>
        <template #item.date="{ item }">
          <span class="text-no-wrap">{{ item.status === 'Sending' || !item.date ? 'Now' : shortDate(item.date) }}</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" size="sm" />
        </template>
        <template #no-data>
          <MpEmptyState icon="list-checks" :heading-level="3" title="No jobs match" description="Try another name." />
        </template>
      </v-data-table>

      <MpEmptyState
        v-else
        icon="list-checks"
        :heading-level="3"
        title="Nothing is running"
        description="Scheduled campaigns show here until they are sent."
        :action-label="accounts.hasSubscription('marketing') ? 'Go to campaigns' : undefined"
        @action="router.push({ name: 'EmailCampaigns', params: { accountId: accounts.activeId } })"
      />
    </v-card>
  </div>
</template>
