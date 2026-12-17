<script setup lang="ts">
// Returns — live /commerce/:accountId/orders/returns (docs/current-app/specs/returns.md).
// Newer layout: eyebrow, a Filter button, an "All" tab with "Add filter +", and the "All returns" card with
// its record count. Every row's kebab is disabled, as live.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../kit/seed'
import { money } from '../../../../kit/seed'
import { cur } from '../../../../paths'
import CustomViewsMenu from './CustomViewsMenu.vue'
import ReturnFiltersDrawer from './ReturnFiltersDrawer.vue'
import { returnRows } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<string | null>(null)
const drawerOpen = ref(false)
const rows = computed(() => returnRows.filter((row) => !status.value || row.status === status.value))

const headers = [
  { title: 'ID', key: 'id', sortable: false },
  { title: 'Order', key: 'order', sortable: false },
  { title: 'Contact', key: 'contact', sortable: false },
  { title: 'Return Status', key: 'status', sortable: false },
  { title: 'Refund Amount', key: 'refund', sortable: false, align: 'end' as const },
  { title: 'Last Updated', key: 'updated', sortable: false },
  { title: 'Next Action', key: 'next', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'center' as const },
]
const dollars = (n: number) => money(n).replace('$ ', '$')
</script>

<template>
  <CurPage title="Returns" eyebrow="Sales Orders · Returns">
    <template #actions>
      <MpFilterButton :count="status ? 1 : 0" @click="drawerOpen = true" />
    </template>

    <template #tabs>
      <div class="d-flex align-center ga-2">
        <MpFilterTabs model-value="all" :tabs="[{ key: 'all', label: 'All' }]" aria-label="Return views" />
        <CustomViewsMenu @new="drawerOpen = true" />
      </div>
    </template>

    <CurTable :headers="headers" :items="rows" title="All returns" empty-text="No records found">
      <template #item.order="{ item }">
        <router-link class="mp-link" :to="cur(`/commerce/${accountId}/orders/${item.orderId}`)">{{ item.orderNumber }}</router-link>
      </template>
      <template #item.contact="{ item }">
        <router-link class="mp-link" :to="cur(`/accounts/${accountId}/contacts/${item.contactId}`)">{{ item.contact }}</router-link>
      </template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.refund="{ item }"><span class="text-no-wrap">{{ dollars(item.refund) }}</span></template>
      <template #item.updated="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.updated)) }}</span></template>
      <template #item.next>-</template>
      <template #item.actions="{ item }">
        <v-btn icon="more-vertical" variant="text" size="small" disabled :aria-label="`Return actions for ${item.id}`" />
      </template>
    </CurTable>

    <ReturnFiltersDrawer v-model="drawerOpen" v-model:status="status" />
  </CurPage>
</template>
