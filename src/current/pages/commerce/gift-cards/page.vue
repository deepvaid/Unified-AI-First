<script setup lang="ts">
// Gift Cards — live /commerce/:accountId/gift-cards (docs/current-app/specs/gift-cards.md).
// The newer layout: eyebrow, three pill buttons (one primary), one list card of issued gift cards with
// its title and count. Create and the product form are pages in the live app, so the buttons link to them.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime, money } from '../../../kit/seed'
import { cur } from '../../../paths'
import { giftCardRows } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const headers = [
  { title: 'Code Ending', key: 'code', sortable: false },
  { title: 'Contact', key: 'contact', sortable: false },
  { title: 'Recipient', key: 'recipient', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Initial Balance', key: 'initial', sortable: false, align: 'end' as const },
  { title: 'Current Balance', key: 'current', sortable: false, align: 'end' as const },
  { title: 'Date Created', key: 'created' },
]
const sortBy = ref([{ key: 'created', order: 'desc' as const }])
</script>

<template>
  <CurPage title="Gift Cards" eyebrow="Gift Cards">
    <template #actions>
      <v-btn variant="outlined" :to="c('/products?is_giftcard=yes')">View gift card products</v-btn>
      <v-btn variant="outlined" :to="c('/gift-cards/products/new?from=gift_cards')">Add gift card product</v-btn>
      <v-btn color="primary" variant="flat" :to="c('/gift-cards/create')">Create gift card</v-btn>
    </template>

    <CurTable
      v-model:sort-by="sortBy"
      :headers="headers"
      :items="giftCardRows"
      title="Issued gift cards"
      :meta="`${giftCardRows.length} records`"
      empty-text="No records found"
    >
      <template #item.code="{ item }">
        <div class="d-flex align-center ga-3">
          <v-avatar rounded="lg" color="surface-variant" size="32"><v-icon size="small">image</v-icon></v-avatar>
          <router-link class="mp-link" :to="c(`/gift-cards/${item.id}`)">{{ item.code }}</router-link>
        </div>
      </template>
      <template #item.contact="{ item }">
        <router-link v-if="item.contact" class="mp-link" :to="cur(`/accounts/${accountId}/contacts/${item.contactId}`)">{{ item.contact }}</router-link>
        <span v-else>N/A</span>
      </template>
      <template #item.recipient="{ item }">{{ item.recipient ?? 'N/A' }}</template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.initial="{ item }"><span class="text-no-wrap">{{ money(item.initial) }}</span></template>
      <template #item.current="{ item }"><span class="text-no-wrap">{{ money(item.current) }}</span></template>
      <template #item.created="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.created)) }}</span></template>
    </CurTable>
  </CurPage>
</template>
