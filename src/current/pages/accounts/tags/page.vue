<script setup lang="ts">
// Contact Tags — live /accounts/:accountId/tags (docs/current-app/specs/contact-tags.md).
// Newer layout: eyebrow, New Tag and Import Tag, a table card with its record count and the folder
// dropdown (My Contact Tags, Manage folders), a kebab per row.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import ImportTagsDialog from './ImportTagsDialog.vue'
import NewTagDialog from './NewTagDialog.vue'
import { tagRows, type TagRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<TagRow[]>([...tagRows])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)
const newOpen = ref(false)
const importOpen = ref(false)
const foldersOpen = ref(false)
const folderName = ref('')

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
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Tag</v-btn>
      <v-btn color="primary" variant="flat" @click="importOpen = true">Import Tag</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="Contact Tags" :meta="recordsLabel" empty-text="No records found">
      <template #actions>
        <v-menu>
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="outlined" prepend-icon="folder" append-icon="chevron-down" aria-label="Folder">My Contact Tags</v-btn>
          </template>
          <v-list>
            <MpMenuItem title="My Contact Tags" icon="layers" />
            <v-divider class="my-1" />
            <MpMenuItem title="Manage folders" icon="settings" @click="foldersOpen = true" />
          </v-list>
        </v-menu>
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="cur(`/accounts/${accountId}/contacts`)">{{ item.name }}</router-link>
      </template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
      <template #item.createdAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.createdAt) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Tag actions" :itemLabel="item.name">
            <MpMenuItem title="View Contacts" icon="contact" :to="cur(`/accounts/${accountId}/contacts`)" />
            <MpMenuItem title="Delete Tag" icon="trash-2" danger @click="remove(item)" />
            <MpMenuItem title="Move to folder" icon="folder" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <NewTagDialog v-model="newOpen" />
    <ImportTagsDialog v-model="importOpen" />

    <MpDrawerWrapper v-model="foldersOpen" title="Manage folders" subtitle="Organize items into folders your whole team can use." size="sm">
      <MpFormSection title="New folder" />
      <v-text-field v-model="folderName" label="Folder name" aria-label="Folder name" />
      <v-select :items="['No parent (top level)']" model-value="No parent (top level)" label="Nest under (optional)" clearable />
      <v-btn variant="flat" color="primary" prepend-icon="folder-plus" :disabled="!folderName" @click="folderName = ''">Add folder</v-btn>
      <MpFormSection title="Folders" />
      <div class="text-body-2 text-medium-emphasis">No folders yet. Create one above to start organizing.</div>
      <template #footer>
        <v-btn color="primary" variant="flat" @click="foldersOpen = false">Done</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>
