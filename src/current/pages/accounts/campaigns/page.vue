<script setup lang="ts">
// Email Campaigns — live /accounts/:accountId/campaigns (docs/current-app/specs/email-campaigns.md).
// The older layout: the folder button left of the title, the folder name above it, the DNS notice
// in the title row, the status select and New Campaign, one table, and Change Content URL under it.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import ChangeContentUrlDialog from './ChangeContentUrlDialog.vue'
import { STATUS_OPTIONS, campaignRows, matches, type CampaignRow, type StatusOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<StatusOption>('All')
const rows = ref<CampaignRow[]>([...campaignRows])
const visible = computed(() => rows.value.filter((row) => matches(row, status.value)))
const foldersOpen = ref(false)
const alwaysOpen = ref(false)
const changeUrlOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Sent At', key: 'sentAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
]

function remove(row: CampaignRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Email Campaigns" breadcrumb="My Campaigns">
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #actions>
      <MpAlert tone="warning" class="cur-dns-notice">
        You will not be able to send campaigns until DNS setup is verified.
        <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
      </MpAlert>
      <!-- A filter in the title row: no label, no message line, as live. -->
      <v-select v-model="status" :items="STATUS_OPTIONS" aria-label="Campaign status" hide-details class="cur-status-select" />
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/campaigns/new`)">New Campaign</v-btn>
    </template>

    <CurTable :headers="headers" :items="visible">
      <template #item.contacts="{ item }">{{ item.contacts.toLocaleString('en-US') }}</template>
      <template #item.status="{ item }">
        <MpStatusChip :status="item.status" type="campaign" size="sm" />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex align-center ga-1">
          <v-btn icon="copy" variant="text" size="small" :aria-label="`Duplicate ${item.name}`" />
          <MpRowActionsMenu v-if="item.status === 'Draft'" ariaLabel="Campaign actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Campaign" icon="pencil" :to="cur(`/accounts/${accountId}/campaigns/new`)" />
            <MpMenuItem title="Delete Campaign Permanently" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <div>
      <v-btn variant="outlined" @click="changeUrlOpen = true">Change Content URL</v-btn>
    </div>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Campaigns" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>

    <ChangeContentUrlDialog v-model="changeUrlOpen" />
  </CurPage>
</template>

<style scoped>
.cur-dns-notice {
  flex: 1 1 auto;
  max-width: var(--mp-component-dialog-width-sm);
}

.cur-status-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
