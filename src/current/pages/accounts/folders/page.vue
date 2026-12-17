<script setup lang="ts">
// Image Library — live /accounts/:accountId/folders (docs/current-app/specs/image-library.md), in the
// target app's table card and folders (the product owner's ask, 16 Dec 2026): eyebrow, a grid / list
// toggle and Add New, and a table card whose toolbar holds the folder menu (kit/CurFolders.vue, in place
// of live's own folder dropdown and Manage folders drawer). The account has no images; the grid view is
// blank, as live.
import { ref } from 'vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import NewImagesDialog from './NewImagesDialog.vue'

const grid = ref(false)
const addOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const rows: { id: number; name: string; createdAt: string; updatedAt: string }[] = []
const folders = useCurFolders('images', () => rows)
</script>

<template>
  <CurPage title="Image Library" eyebrow="My Images">
    <template #actions>
      <v-btn
        :icon="grid ? 'list' : 'grid-3x3'"
        variant="text"
        :aria-label="grid ? 'List View' : 'Grid View'"
        @click="grid = !grid"
      />
      <v-btn color="primary" variant="flat" prepend-icon="plus" @click="addOpen = true">Add New</v-btn>
    </template>

    <CurTable v-if="!grid" :headers="headers" :items="[...folders.visible.value]" title="My Image Library" empty-text="No records found">
      <template #actions>
        <CurFolders :folders="folders" />
      </template>
    </CurTable>

    <NewImagesDialog v-model="addOpen" />
  </CurPage>
</template>
