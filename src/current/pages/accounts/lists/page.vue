<script setup lang="ts">
// Contact Lists — live /accounts/:accountId/lists (docs/current-app/specs/contact-lists.md).
// The older layout: the folder button left of the title, "My Contact Lists" above it, View Archives
// beside the title, New List on the right, one table with a select column and a row menu.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { listRows, type ListRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<ListRow[]>([...listRows])
const foldersOpen = ref(false)
const alwaysOpen = ref(false)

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
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #title-append>
      <v-btn variant="outlined" :to="cur(`/accounts/${accountId}/archive?filter=lists`)">View Archives</v-btn>
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/create_list?folder_id=`)">New List</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" show-select>
      <template #item.emailSubscribers="{ item }">
        <span class="d-inline-flex align-center ga-1"><v-icon icon="mail" size="small" />{{ item.emailSubscribers }}</span>
      </template>
      <template #item.smsSubscribers="{ item }">
        <span class="d-inline-flex align-center ga-1"><v-icon icon="smartphone" size="small" />{{ item.smsSubscribers }}</span>
      </template>
      <template #item.revenue="{ item }">${{ item.revenue }}</template>
      <template #item.actions="{ item }">
        <div class="d-flex align-center justify-end ga-1">
          <MpRowActionsMenu ariaLabel="List actions" :itemLabel="item.name">
            <MpMenuItem title="Export Contacts" icon="file-output" />
            <MpMenuItem title="Import Contacts" icon="file-input" />
            <MpMenuItem title="Duplicate List" icon="copy" />
            <MpMenuItem title="View Contacts" icon="users" :to="cur(`/accounts/${accountId}/contacts`)" />
            <MpMenuItem title="Edit List" icon="pencil" />
            <MpMenuItem title="Archive List" icon="archive" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete List" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
          <v-btn icon="refresh-cw" variant="text" size="small" :aria-label="`Refresh ${item.name}`" />
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Lists" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>
  </CurPage>
</template>
