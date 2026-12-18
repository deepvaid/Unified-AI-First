<script setup lang="ts">
// Promotions — live /commerce/:accountId/promotions (docs/current-app/specs/promotions.md).
// The newer layout: eyebrow, New Promotion, All / Active / Inactive tabs, one list card with the table
// title and count.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpTagChip from '@/components/MpTagChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import { promotionRows, type PromotionRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const tabs = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
]
const view = ref('all')
const all = ref<PromotionRow[]>([...promotionRows])

const chip = computed(() => (view.value === 'active' ? 'Is disabled: No' : view.value === 'inactive' ? 'Is disabled: Yes' : ''))
const rows = computed(() =>
  all.value.filter((r) => view.value === 'all' || r.status.toLowerCase() === view.value),
)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Discount Code / Automatic', key: 'code', sortable: false },
  { title: 'Discount Method', key: 'method', sortable: false },
  { title: 'Discount Type', key: 'type', sortable: false },
  { title: 'Sales Channels', key: 'channels', sortable: false },
  { title: 'Start Date', key: 'start', sortable: false },
  { title: 'End Date', key: 'end', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const editPath = (row: PromotionRow) => c(`/promotions/${row.id}`)
function remove(row: PromotionRow) {
  all.value = all.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Promotions" eyebrow="Promotions">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="c('/promotions/new')">New Promotion</v-btn>
    </template>

    <template #tabs>
      <MpFilterTabs v-model="view" :tabs="tabs" aria-label="Promotion views" />
    </template>

    <CurTable :headers="headers" :items="rows" title="All Promotions" :meta="recordsLabel" empty-text="No records found">
      <template v-if="chip" #filters>
        <div class="d-flex align-center flex-wrap ga-2">
          <span class="text-body-2 text-medium-emphasis">Filter by:</span>
          <v-chip color="primary" variant="tonal" size="small" closable @click:close="view = 'all'">{{ chip }}</v-chip>
          <button type="button" class="mp-link text-body-2" @click="view = 'all'">Clear</button>
        </div>
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="editPath(item)">{{ item.name }}</router-link>
      </template>
      <template #item.code="{ item }">
        <span v-if="item.code">{{ item.code }}</span>
        <span v-else class="text-medium-emphasis">Automatic</span>
      </template>
      <template #item.channels="{ item }">
        <div class="d-flex flex-wrap ga-1">
          <MpTagChip v-for="channel in item.channels" :key="channel" :name="channel" color="slate" />
        </div>
      </template>
      <template #item.start="{ item }">{{ liveDateTime(item.start) }}</template>
      <template #item.end="{ item }">{{ liveDateTime(item.end) }}</template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end" @click.stop>
          <MpRowActionsMenu ariaLabel="Promotion actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" :to="editPath(item)" />
            <MpMenuItem title="Delete" icon="trash-2" @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
