<script setup lang="ts">
// Optimize On Open — live /accounts/:accountId/image_groups (docs/current-app/specs/optimise-on-open.md),
// in the target app's table card and folders (the product owner's ask, 16 Dec 2026): eyebrow, New Group,
// a table card with a select column whose toolbar holds the folder menu (kit/CurFolders.vue, in place of
// live's own folder dropdown and Manage folders drawer), and a kebab per row (Edit, Move to folder, Delete).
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
import { imageGroupRows, type ImageGroupRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<ImageGroupRow[]>([...imageGroupRows])
const folders = useCurFolders('image_groups', () => rows.value)
const selected = ref<number[]>([])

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
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/accounts/${accountId}/image_groups/new`)">New Group</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="[...folders.visible.value]" show-select title="All image groups" empty-text="No records found">
      <template #actions>
        <CurFolders :folders="folders" />
      </template>
      <template #item.name="{ item }">
        <div>
          <router-link class="mp-link" :to="cur(`/accounts/${accountId}/image_groups/${item.id}/edit`)">{{ item.name }}</router-link>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.createdAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.createdAt) }}</span></template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Image group actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Image Group" icon="pencil" :to="cur(`/accounts/${accountId}/image_groups/${item.id}/edit`)" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete Image Group" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
