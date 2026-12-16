<script setup lang="ts">
// Transactional SMS Campaigns — live /accounts/:accountId/transactional_sms_campaigns
// (docs/current-app/specs/transactional-sms.md). Newer layout: eyebrow, New Campaign, one table card
// with its record count and a kebab per row.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { transactionalSmsRows } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const newPath = cur(`/accounts/${accountId}/transactional_sms_campaigns/new`)
const rows = transactionalSmsRows
const recordsLabel = computed(() => `${rows.length} ${rows.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Sends', key: 'sends', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Transactional SMS Campaigns" eyebrow="My Transactional SMS Campaigns">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="newPath">New Campaign</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="Transactional SMS Campaigns" :meta="recordsLabel">
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="newPath">{{ item.name }}</router-link>
      </template>
      <template #item.sends="{ item }">{{ item.sends.toLocaleString('en-US') }}</template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ item.updatedAt }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Campaign actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Campaign" icon="pencil" :to="newPath" />
            <MpMenuItem title="Duplicate Campaign" icon="copy" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
