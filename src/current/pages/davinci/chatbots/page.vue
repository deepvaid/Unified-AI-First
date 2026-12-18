<script setup lang="ts">
// 18 Dec, 2000290: ID-less Chatbots list. Only the existing replica mounts handle row navigation.
import { computed, inject, ref } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { CURRENT_CHATBOT_LINKS as links } from '../../../kit/chatbotLinks'
import { ago, liveDateTime } from '../../../kit/seed'
import { WEB_STORES } from '../../../kit/stores'
import { CURRENT_ACCOUNT } from '../../../shell/currentAccount'

const accountId = inject(CURRENT_ACCOUNT)!
const headers = [
  { title: 'Store', key: 'store' },
  { title: 'Store URL', key: 'url' },
  { title: 'Status', key: 'status' },
  { title: 'Created On', key: 'createdOn' },
  { title: 'Last Modified', key: 'modified' },
  { title: 'Actions', key: 'actions', align: 'end' as const, sortable: false },
]
// Same fixture IDs as the approved Chatbot builder; don't load its persistent store for this list.
const ids = { vitaheal: 101, northfold: 102, torqline: 103, lumos: 104, aurora: 105, daybloom: 106, hallonvik: 107 }
const bots = WEB_STORES.map(store => ({
  id: ids[store.key], store: store.title, url: `https://${store.key}.example.com`, status: 'Active',
  createdOn: liveDateTime(ago(store.addedDaysAgo)), modified: liveDateTime(ago(store.number)),
}))
const filter = ref('All')
const rows = computed(() => bots.filter(bot => filter.value === 'All' || bot.status === filter.value))
</script>

<template>
  <CurPage title="Chatbots">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" disabled>Create New Chatbot</v-btn>
    </template>
    <CurTable :headers="headers" :items="rows">
      <template #actions>
        <v-select v-model="filter" label="Filter" :items="['All', 'Active', 'Inactive', 'Disabled']" class="cur-bot-filter" />
      </template>
      <template #item.status="{ item }">
        <MpStatusChip :status="item.status" type="general" size="sm" />
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Chatbot actions" :itemLabel="item.store">
          <MpMenuItem title="Edit" icon="pencil" :to="links.builder(accountId, item.id, 'knowledge')" />
          <MpMenuItem title="Conversations" icon="messages-square" :to="links.conversations(accountId, item.id)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-bot-filter {
  width: var(--mp-component-menu-minWidth);
}
</style>
