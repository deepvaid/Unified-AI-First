<script setup lang="ts">
// Sales Channels — live /commerce/:accountId/sales-channel (docs/current-app/specs/sales-channels.md).
// The newer layout: eyebrow, title with a subtitle, one pill action, a table card with its record count.
import { useRoute } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import { channelRows } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const headers = [
  { title: 'Store', key: 'store', sortable: false },
  { title: 'Title', key: 'title', sortable: false },
  { title: 'Type', key: 'type', sortable: false },
  { title: 'Marketplace', key: 'marketplace', sortable: false },
  { title: 'Description', key: 'description', sortable: false },
  { title: 'Date Added', key: 'added' },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const sortBy = [{ key: 'added', order: 'desc' as const }]
</script>

<template>
  <CurPage title="Sales Channels" eyebrow="Sales Channels" subtitle="Control which products are available in which channels">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="c('/sales-channel/new')">New Sales Channel</v-btn>
    </template>

    <CurTable
      :sort-by="sortBy"
      :headers="headers"
      :items="channelRows"
      title="All sales channels"
      :meta="`${channelRows.length} ${channelRows.length === 1 ? 'record' : 'records'}`"
      empty-text="No records found"
    >
      <template #item.store="{ item }">
        <router-link class="mp-link" :to="c(`/sales-channel/${item.id}`)">#{{ item.store }}</router-link>
      </template>
      <template #item.title="{ item }">
        <router-link class="mp-link" :to="c(`/sales-channel/${item.id}`)">{{ item.title }}</router-link>
      </template>
      <template #item.type="{ item }"><MpStatusChip :status="item.type" type="general" size="sm" variant="outlined" /></template>
      <template #item.added="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.added)) }}</span></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Sales channel actions" :itemLabel="item.title">
            <MpMenuItem title="Edit" icon="pencil" :to="c(`/sales-channel/${item.id}`)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
