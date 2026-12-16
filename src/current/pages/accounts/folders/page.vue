<script setup lang="ts">
// Image Library — live /accounts/:accountId/folders (docs/current-app/specs/image-library.md).
// The newer layout: eyebrow, a grid / list toggle and Add New, a table card with its record count and
// the folder menu. The account has no images; the grid view is blank, as live.
import { ref } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import ManageFoldersDrawer from './ManageFoldersDrawer.vue'
import NewImagesDialog from './NewImagesDialog.vue'

const grid = ref(false)
const addOpen = ref(false)
const foldersOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
]
const rows: { id: number; name: string; createdAt: string; updatedAt: string }[] = []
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
      <v-btn color="primary" variant="flat" @click="addOpen = true">Add New</v-btn>
    </template>

    <CurTable v-if="!grid" :headers="headers" :items="rows" title="My Image Library" :meta="`${rows.length} records`" empty-text="No records found">
      <template #actions>
        <v-menu location="bottom end">
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="outlined" prepend-icon="folder" append-icon="chevron-down">My Images</v-btn>
          </template>
          <v-list aria-label="Folders">
            <MpMenuItem title="My Images" icon="folders" active />
            <v-divider class="my-1" />
            <MpMenuItem title="Manage folders" icon="settings" @click="foldersOpen = true" />
          </v-list>
        </v-menu>
      </template>
    </CurTable>

    <NewImagesDialog v-model="addOpen" />
    <ManageFoldersDrawer v-model="foldersOpen" />
  </CurPage>
</template>
