<script setup lang="ts">
// Transactional Campaigns — live /accounts/:accountId/transactional_campaigns
// (docs/current-app/specs/transactional-email.md). The newer layout: eyebrow, the DNS notice under the
// title, a card table with its record count, and Change Content URL under it.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { transactionalRows, type TransactionalRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<TransactionalRow[]>([...transactionalRows])

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Sends', key: 'sends', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'center' as const },
]

function remove(row: TransactionalRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Transactional Campaigns" eyebrow="My Transactional Campaigns">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/transactional_campaigns/new`)">New Campaign</v-btn>
    </template>

    <MpAlert tone="warning" live="off">
      You will not be able to send campaigns until DNS setup is verified.
      <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
    </MpAlert>

    <CurTable :headers="headers" :items="rows" title="Transactional Campaigns" :meta="`${rows.length} records`">
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="cur(`/accounts/${accountId}/transactional_campaigns/${item.id}`)">{{ item.name }}</router-link>
      </template>
      <template #item.sends="{ item }">{{ item.sends ?? '' }}</template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Campaign actions" :itemLabel="item.name">
          <MpMenuItem title="Edit Campaign" icon="pencil" :to="cur(`/accounts/${accountId}/transactional_campaigns/${item.id}/edit`)" />
          <MpMenuItem title="Duplicate Campaign" icon="copy" />
          <MpMenuItem title="Delete Campaign Permanently" icon="trash-2" danger @click="remove(item)" />
          <MpMenuItem title="Reset Spam Count" icon="rotate-ccw" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <div>
      <v-btn variant="outlined">Change Content URL</v-btn>
    </div>
  </CurPage>
</template>
