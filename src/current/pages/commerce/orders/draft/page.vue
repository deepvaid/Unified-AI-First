<script setup lang="ts">
// Draft Orders — live /commerce/:accountId/orders/draft (docs/current-app/specs/draft-orders.md).
// The newer layout: eyebrow, one pill action, a table card with its record count; no tabs or filters.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../kit/seed'
import { cur } from '../../../../paths'
import { draftRows, type DraftRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const rows = ref<DraftRow[]>([...draftRows])
function remove(row: DraftRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}

const headers = [
  { title: 'Draft', key: 'number', sortable: false },
  { title: 'Contact', key: 'contact', sortable: false },
  { title: 'Sales Channel', key: 'channel', sortable: false },
  { title: 'Total', key: 'total', sortable: false, align: 'end' as const },
  { title: 'Date Added', key: 'added' },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const sortBy = ref([{ key: 'added', order: 'desc' as const }])
</script>

<template>
  <CurPage title="Draft Orders" eyebrow="Draft Orders">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="c('/orders/draft/new')">New Draft Order</v-btn>
    </template>

    <CurTable
      v-model:sort-by="sortBy"
      :headers="headers"
      :items="rows"
      title="All Draft Orders"
      :meta="`${rows.length} ${rows.length === 1 ? 'record' : 'records'}`"
      empty-text="No records found"
    >
      <template #item.number="{ item }">
        <router-link class="mp-link" :to="c(`/orders/draft/${item.id}`)">#{{ item.number }}</router-link>
      </template>
      <template #item.contact="{ item }">
        <router-link class="mp-link" :to="cur(`/accounts/${accountId}/contacts/${item.contactId}`)">{{ item.contact }}</router-link>
      </template>
      <template #item.total="{ item }"><span class="text-no-wrap">{{ item.total }}</span></template>
      <template #item.added="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.added)) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Draft order actions" :itemLabel="`#${item.number}`">
            <MpMenuItem title="Edit" icon="pencil" :to="c(`/orders/draft/${item.id}`)" />
            <MpMenuItem title="Delete" icon="trash-2" @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
