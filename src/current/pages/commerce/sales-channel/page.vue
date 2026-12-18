<script setup lang="ts">
// Sales Channels — live /commerce/:accountId/sales-channel (docs/current-app/specs/sales-channels.md),
// in the target app's list look: eyebrow, title and subtitle, New Sales Channel and one table card
// with its title and record count (no tabs or search: live has none). The account's web stores
// (kit/stores.ts) open their own admin, as live's do; Open store shows the storefront. POS opens its settings.
import { useRoute } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur, storefrontUrl } from '../../../paths'
import { channelRows, type ChannelRow } from './data'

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

/** A web store's row opens its admin on General, as live's does (pages/commerce/stores/); POS opens its settings. */
const link = (row: ChannelRow) => c(row.channelId ? `/stores/${row.store}/settings/general` : `/pos/${row.id}/general`)
</script>

<template>
  <CurPage title="Sales Channels" eyebrow="Sales Channels" subtitle="Control which products are available in which channels">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="c('/sales-channel/new')">New Sales Channel</v-btn>
    </template>

    <CurTable
      :sort-by="sortBy"
      :headers="headers"
      :items="channelRows"
      title="All sales channels"
      empty-text="No records found"
    >
      <template #item.store="{ item }">
        <router-link class="mp-link" :to="link(item)">#{{ item.store }}</router-link>
      </template>
      <template #item.title="{ item }">
        <router-link class="mp-link" :to="link(item)">{{ item.title }}</router-link>
      </template>
      <template #item.type="{ item }"><MpStatusChip :status="item.type" type="general" size="sm" variant="outlined" /></template>
      <template #item.description="{ item }"><span class="cur-channel-description">{{ item.description }}</span></template>
      <template #item.added="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.added)) }}</span></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Sales channel actions" :itemLabel="item.title">
            <MpMenuItem title="Edit" icon="pencil" :to="link(item)" />
            <MpMenuItem v-if="item.channelId" title="Open store" icon="arrow-up-right" :href="storefrontUrl(item.channelId)" target="_blank" rel="noopener" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
/* A long description wraps within its column instead of widening the table. */
.cur-channel-description {
  display: inline-block;
  max-width: var(--mp-component-toolbar-searchWidth);
}
</style>
