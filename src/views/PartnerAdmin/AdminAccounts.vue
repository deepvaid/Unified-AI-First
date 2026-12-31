<script setup lang="ts">
// Every sandbox account, whose it is and whether it is on its way to a merchant. The partners create them and hand
// them over themselves; this is to look.
import { computed, ref } from 'vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useFindInList } from '@/composables/useOpenRecord'
import { useQuickFilter } from '@/composables/useQuickFilter'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { transferring } from '@/partners/accounts'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { matchingRows } from '@/utils/matchingCount'

const network = usePartnerNetwork()
// Two partners can number their accounts alike.
const rows = computed(() => network.accounts.map(({ account, company }) => ({ ...account, id: `${company.id}-${account.id}`, partner: company.name, handOver: account.transfer.status }))
  .sort((a, b) => b.created.localeCompare(a.created)))
const onTheWay = computed(() => rows.value.filter(transferring).length)
const HEADERS = [
  { title: 'Account', key: 'name', minWidth: '200px' },
  { title: 'Partner', key: 'partner', hideBelow: 'sm' as const },
  { title: 'Status', key: 'status' },
  { title: 'Hand-over', key: 'handOver', hideBelow: 'md' as const },
  { title: 'Country', key: 'country', hideBelow: 'lg' as const },
  { title: 'Created', key: 'created', hideBelow: 'md' as const },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const { chosen: states, kept, toolbar, clear } = useQuickFilter('Hand-over', rows, (row) => [row.handOver])
useFindInList((name) => {
  clear()
  search.value = name
})
const shown = computed(() => matchingRows(kept.value, HEADERS, search.value))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Sandbox accounts" :subtitle="`${rows.length} accounts · ${onTheWay} on ${onTheWay === 1 ? 'its' : 'their'} way to a merchant`" />
    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-model:search="search" v-model:quick-filter-value="states" v-bind="toolbar" search-placeholder="Search accounts" :total-count="shown.length" @remove-filter="clear" @clear-filters="clear" />
      <v-data-table :headers="visibleHeaders" :items="shown" item-value="id" no-filter density="comfortable" :items-per-page="25" :hide-default-footer="shown.length <= 25">
        <template #item.name="{ item }"><span class="font-weight-medium">{{ item.name }}</span></template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="partner" size="sm" /></template>
        <template #item.handOver="{ item }">
          <MpStatusChip :status="item.handOver" type="partner" size="sm" />
          <div v-if="item.transfer.to" class="text-caption text-medium-emphasis">{{ item.transfer.to }}</div>
        </template>
        <template #item.created="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.created) }}</span></template>
        <template #no-data><MpEmptyState icon="flask-conical" title="No accounts match" description="Try another filter or search." /></template>
      </v-data-table>
    </v-card>
  </div>
</template>
