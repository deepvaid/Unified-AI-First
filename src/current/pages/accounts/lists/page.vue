<script setup lang="ts">
// Contact Lists — live /accounts/:accountId/lists (docs/current-app/specs/contact-lists.md), in the
// target app's list look: "My Contact Lists" as the eyebrow, View Archives beside the title, New
// List on the right, and one table card whose toolbar holds the folder menu (kit/CurFolders.vue);
// each row's menu can move the list to another folder.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import { listRows, type ListRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<ListRow[]>([...listRows])
const folders = useCurFolders('lists', () => rows.value)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Email Subscribers', key: 'emailSubscribers', sortable: false },
  { title: 'SMS Subscribers', key: 'smsSubscribers', sortable: false },
  { title: 'Total Revenue', key: 'revenue', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: ListRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage :title="`Contact Lists (${rows.length})`" breadcrumb="My Contact Lists">
    <template #title-append>
      <v-btn variant="outlined" size="small" :to="cur(`/accounts/${accountId}/archive?filter=lists`)">View Archives</v-btn>
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/accounts/${accountId}/create_list?folder_id=${folders.selected.value ?? ''}`)">New List</v-btn>
    </template>

    <CurTable :headers="headers" :items="[...folders.visible.value]" title="All lists" search-placeholder="Search lists" show-select>
      <template #actions>
        <CurFolders :folders="folders" />
      </template>
      <template #item.name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.emailSubscribers="{ item }">
        <span class="d-inline-flex align-center ga-1"><v-icon icon="mail" size="small" />{{ item.emailSubscribers.toLocaleString('en-US') }}</span>
      </template>
      <template #item.smsSubscribers="{ item }">
        <span class="d-inline-flex align-center ga-1"><v-icon icon="smartphone" size="small" />{{ item.smsSubscribers.toLocaleString('en-US') }}</span>
      </template>
      <template #item.revenue="{ item }">{{ item.revenue.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) }}</template>
      <template #item.actions="{ item }">
        <div class="d-flex align-center justify-end ga-1">
          <v-btn icon="refresh-cw" variant="text" size="small" :aria-label="`Refresh ${item.name}`" />
          <MpRowActionsMenu ariaLabel="List actions" :itemLabel="item.name">
            <MpMenuItem title="View Contacts" icon="users" :to="cur(`/accounts/${accountId}/contacts`)" />
            <MpMenuItem title="Edit List" icon="pencil" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <MpMenuItem title="Duplicate List" icon="copy" />
            <MpMenuItem title="Import Contacts" icon="file-input" />
            <MpMenuItem title="Export Contacts" icon="file-output" />
            <MpMenuItem title="Archive List" icon="archive" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete List" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
