<script setup lang="ts">
// The agency partners by their profile, the ones waiting for a decision first. A row opens the profile to read and decide on.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { changedParts } from '@/partners/maropost'
import type { AgencyProfile } from '@/partners/profile'
import { inDirectory, profileState } from '@/partners/profile'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { calendarDay } from '@/utils/displayDate'

const router = useRouter()
const admin = usePartnerAdmin()

const GROUPS: { key: string; label: string; holds: (profile: AgencyProfile) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  { key: 'waiting', label: 'Waiting for us', holds: (profile) => profile.status === 'Pending approval' },
  { key: 'agency', label: 'With the agency', holds: (profile) => profile.status !== 'Pending approval' && !inDirectory(profile) },
  { key: 'listed', label: 'In the directory', holds: inDirectory },
]
const tab = ref('all')
const tabs = computed(() => GROUPS.map(({ key, label, holds }) => ({ key, label, count: admin.profiles.filter(({ profile }) => holds(profile)).length })))
const rows = computed(() => admin.profiles.filter(({ profile }) => GROUPS.find((group) => group.key === tab.value)!.holds(profile)).map(({ company, profile }) => {
  const parts = changedParts(profile)
  return {
    id: company.id,
    company,
    status: profileState(profile, calendarDay).status,
    news: profile.status === 'Pending approval' ? (profile.listed ? `Changed: ${parts.join(', ').toLowerCase()}` : 'First version') : '',
    listed: inDirectory(profile) ? calendarDay(profile.listedOn) : '—',
    changed: profile.events[0]?.date ?? '',
  }
}))
type Row = (typeof rows.value)[number]

const HEADERS = [
  { title: 'Agency', key: 'company', sortable: false, minWidth: '220px' },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'To read', key: 'news', sortable: false, hideBelow: 'md' as const },
  { title: 'Last approved', key: 'listed', sortable: false, hideBelow: 'lg' as const },
  { title: 'Last change', key: 'changed', sortable: false, hideBelow: 'sm' as const },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)
const profileRoute = (id: string) => ({ name: 'PartnerAdminProfile', params: { companyId: id } })
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Agency partners" subtitle="Every profile is read before merchants see it in the agency directory">
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter agencies by who has their profile" /></template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <v-data-table
        :headers="visibleHeaders"
        :items="rows"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="-1"
        hide-default-footer
        @click:row="(_: Event, { item }: { item: Row }) => router.push(profileRoute(item.id))"
      >
        <template #item.company="{ item }">
          <div class="d-flex align-center gap-3">
            <PartnerMark :look="item.company.look" size="sm" />
            <div class="min-width-0">
              <RouterLink :to="profileRoute(item.id)" class="mp-link" @click.stop>{{ item.company.name }}</RouterLink>
              <div class="text-caption text-medium-emphasis">Tier: {{ item.company.tier }}</div>
            </div>
          </div>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="partner" size="sm" />
          <div v-if="admin.lateText('profiles', item.id)" class="is-late text-caption">{{ admin.lateText('profiles', item.id) }}</div>
        </template>
        <template #item.news="{ item }"><span class="text-medium-emphasis">{{ item.news || '—' }}</span></template>
        <template #item.listed="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ item.listed }}</span></template>
        <template #item.changed="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.changed) }}</span></template>
        <template #no-data><MpEmptyState icon="circle-check" title="Nothing here" description="No agency profile is at this stage." /></template>
      </v-data-table>
    </v-card>
  </div>
</template>
