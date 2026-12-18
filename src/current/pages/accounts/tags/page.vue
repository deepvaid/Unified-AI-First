<script setup lang="ts">
// Contact Tags — live /accounts/:accountId/tags (docs/current-app/specs/contact-tags.md), in the target
// app's table card and folders (the product owner's ask, 16 Dec 2026): eyebrow, New Tag and Import Tag,
// a table card whose toolbar holds the folder menu (kit/CurFolders.vue, in place of live's own folder
// dropdown and Manage folders drawer), and a kebab per row whose Move to folder now moves the tag.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import ImportTagsDialog from './ImportTagsDialog.vue'
import NewTagDialog from './NewTagDialog.vue'
import { tagRows, type TagRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<TagRow[]>([...tagRows])
const folders = useCurFolders('tags', () => rows.value)
const newOpen = ref(false)
const importOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: TagRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Contact Tags" eyebrow="My Contact Tags">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" @click="newOpen = true">New Tag</v-btn>
      <v-btn variant="outlined" @click="importOpen = true">Import Tag</v-btn>
    </template>

    <CurTable :headers="headers" :items="[...folders.visible.value]" title="All contact tags" empty-text="No records found">
      <template #actions>
        <CurFolders :folders="folders" />
      </template>
      <template #item.name="{ item }">
        <div>
          <router-link class="mp-link" :to="cur(`/accounts/${accountId}/contacts`)">{{ item.name }}</router-link>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.contacts="{ item }">{{ item.contacts.toLocaleString('en-US') }}</template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
      <template #item.createdAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.createdAt) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Tag actions" :itemLabel="item.name">
            <MpMenuItem title="View Contacts" icon="contact" :to="cur(`/accounts/${accountId}/contacts`)" />
            <MpMenuItem title="Delete Tag" icon="trash-2" danger @click="remove(item)" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <NewTagDialog v-model="newOpen" />
    <ImportTagsDialog v-model="importOpen" />
  </CurPage>
</template>
