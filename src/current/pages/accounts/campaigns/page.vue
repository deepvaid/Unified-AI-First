<script setup lang="ts">
// Email Campaigns — live /accounts/:accountId/campaigns (docs/current-app/specs/email-campaigns.md),
// in the target app's table card and folders (the product owner's ask, 16 Dec 2026): "My Campaigns"
// as the eyebrow, New Campaign on the right, the DNS notice above one table card whose toolbar holds
// the folder menu (kit/CurFolders.vue) and the status select; each row's menu can move it to another
// folder. Change Content URL stays under the table.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import ChangeContentUrlDialog from './ChangeContentUrlDialog.vue'
import { STATUS_OPTIONS, campaignRows, matches, type CampaignRow, type StatusOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<StatusOption>('All')
const rows = ref<CampaignRow[]>([...campaignRows])
const byStatus = computed(() => rows.value.filter((row) => matches(row, status.value)))
const folders = useCurFolders('campaigns', () => byStatus.value)
const changeUrlOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Sent At', key: 'sentAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: CampaignRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Email Campaigns" breadcrumb="My Campaigns">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/accounts/${accountId}/campaigns/new`)">New Campaign</v-btn>
    </template>

    <MpAlert tone="warning">
      You will not be able to send campaigns until DNS setup is verified.
      <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
    </MpAlert>

    <CurTable :headers="headers" :items="[...folders.visible.value]" title="All campaigns">
      <template #actions>
        <CurFolders :folders="folders" />
        <!-- Live's status filter: no label, no message line. -->
        <v-select v-model="status" :items="STATUS_OPTIONS" aria-label="Campaign status" hide-details class="cur-status-select" />
      </template>
      <template #item.name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.contacts="{ item }">{{ item.contacts.toLocaleString('en-US') }}</template>
      <template #item.status="{ item }">
        <MpStatusChip :status="item.status" type="campaign" size="sm" />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex align-center justify-end ga-1">
          <v-btn icon="copy" variant="text" size="small" :aria-label="`Duplicate ${item.name}`" />
          <MpRowActionsMenu ariaLabel="Campaign actions" :itemLabel="item.name">
            <MpMenuItem v-if="item.status === 'Draft'" title="Edit Campaign" icon="pencil" :to="cur(`/accounts/${accountId}/campaigns/new`)" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <template v-if="item.status === 'Draft'">
              <v-divider class="my-1" />
              <MpMenuItem title="Delete Campaign Permanently" icon="trash-2" danger @click="remove(item)" />
            </template>
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <div>
      <v-btn variant="outlined" @click="changeUrlOpen = true">Change Content URL</v-btn>
    </div>

    <ChangeContentUrlDialog v-model="changeUrlOpen" />
  </CurPage>
</template>

<style scoped>
.cur-status-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
