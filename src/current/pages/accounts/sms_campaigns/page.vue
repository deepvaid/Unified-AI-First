<script setup lang="ts">
// Text Campaigns — live /accounts/:accountId/sms_campaigns (docs/current-app/specs/text-campaigns.md).
// "My Text Campaigns" as the eyebrow, Compose Your Message in the title row, the status select in the table card's head.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { SMS_STATUS_OPTIONS, smsRows, type SmsRow, type SmsStatusOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<SmsStatusOption>('All')
const rows = ref<SmsRow[]>([...smsRows])
const visible = computed(() => rows.value.filter((row) => status.value === 'All' || row.status === status.value))

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Sends', key: 'sends', sortable: false, align: 'end' as const },
  { title: 'Replies', key: 'replies', sortable: false, align: 'end' as const },
  { title: 'Clicks', key: 'clicks', sortable: false, align: 'end' as const },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Sent At', key: 'sentAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: SmsRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Text Campaigns" breadcrumb="My Text Campaigns">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/sms_campaigns/new`)">Compose Your Message</v-btn>
    </template>

    <CurTable :headers="headers" :items="visible">
      <template #actions>
        <!-- The table's filter in its head: no label, no message line, as live. -->
        <v-select v-model="status" :items="SMS_STATUS_OPTIONS" aria-label="Campaign status" hide-details class="cur-status-select" />
      </template>
      <template #item.status="{ item }">
        <MpStatusChip :status="item.status" type="campaign" size="sm" variant="outlined" />
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Campaign actions" :itemLabel="item.name">
          <MpMenuItem title="Duplicate Campaign" icon="copy" />
          <template v-if="item.status === 'Draft'">
            <MpMenuItem title="Edit SMS Campaign" icon="pencil" :to="cur(`/accounts/${accountId}/sms_campaigns/new`)" />
            <MpMenuItem title="Delete SMS Campaign Permanently" icon="trash-2" danger @click="remove(item)" />
          </template>
        </MpRowActionsMenu>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-status-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
