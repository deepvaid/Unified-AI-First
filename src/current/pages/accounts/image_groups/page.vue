<script setup lang="ts">
// Optimize On Open — live /accounts/:accountId/image_groups (docs/current-app/specs/optimise-on-open.md).
// Newer layout: eyebrow, New Group, a table card with its record count and the folder dropdown
// (My Image Groups, Manage folders), a select column and a kebab per row (Edit, Delete).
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
import { imageGroupRows, type ImageGroupRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<ImageGroupRow[]>([...imageGroupRows])
const selected = ref<number[]>([])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)
const foldersOpen = ref(false)
const folderName = ref('')

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: ImageGroupRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Optimize On Open" eyebrow="My Image Groups">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/image_groups/new`)">New Group</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="rows" show-select title="Optimize On Open" :meta="recordsLabel" empty-text="No records found">
      <template #actions>
        <v-menu>
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="outlined" prepend-icon="folder" append-icon="chevron-down" aria-label="Folder">My Image Groups</v-btn>
          </template>
          <v-list>
            <MpMenuItem title="My Image Groups" icon="folder" />
            <v-divider class="my-1" />
            <MpMenuItem title="Manage folders" icon="settings" @click="foldersOpen = true" />
          </v-list>
        </v-menu>
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="cur(`/accounts/${accountId}/image_groups/${item.id}/edit`)">{{ item.name }}</router-link>
      </template>
      <template #item.createdAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.createdAt) }}</span></template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Image group actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Image Group" icon="pencil" :to="cur(`/accounts/${accountId}/image_groups/${item.id}/edit`)" />
            <MpMenuItem title="Delete Image Group" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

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
