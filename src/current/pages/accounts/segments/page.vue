<script setup lang="ts">
// Segments — live /accounts/:accountId/segments (docs/current-app/specs/segments.md), in the target
// app's table card and folders (the product owner's ask, 16 Dec 2026): "My Segments" as the eyebrow,
// the title "Email Segments", View Archives beside it, New Segment on the right, and one table card
// whose toolbar holds the folder menu (kit/CurFolders.vue) and the builder select; each row's menu can
// move it to another folder.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import { BUILDER_OPTIONS, matches, segmentRows, type BuilderOption, type SegmentRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const builder = ref<BuilderOption>('All')
const rows = ref<SegmentRow[]>([...segmentRows])
const byBuilder = computed(() => rows.value.filter((row) => matches(row, builder.value)))
const folders = useCurFolders('segments', () => byBuilder.value)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Builder', key: 'builder', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Action', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: SegmentRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Email Segments" breadcrumb="My Segments">
    <template #title-append>
      <v-btn variant="outlined" size="small" :to="cur(`/accounts/${accountId}/archive?filter=segments`)">View Archives</v-btn>
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/accounts/${accountId}/segments/next-gen`)">New Segment</v-btn>
    </template>

    <CurTable :headers="headers" :items="[...folders.visible.value]" title="All segments">
      <template #actions>
        <CurFolders :folders="folders" />
        <!-- Live's builder filter: no label, no message line. -->
        <v-select v-model="builder" :items="[...BUILDER_OPTIONS]" aria-label="Builder" hide-details class="cur-builder-select" />
      </template>
      <template #item.name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.contacts="{ item }">{{ item.contacts.toLocaleString('en-US') }}</template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Segment actions" :itemLabel="item.name">
            <MpMenuItem title="Export Segment" icon="file-output" />
            <MpMenuItem title="Edit Segment" icon="pencil" :to="cur(`/accounts/${accountId}/segments/next-gen`)" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <MpMenuItem title="Archive Segment" icon="archive" />
            <MpMenuItem title="Delete Segment Permanently" icon="trash-2" danger @click="remove(item)" />
            <MpMenuItem title="Create a Duplicate Segment" icon="copy" />
            <MpMenuItem title="Refresh Count" icon="refresh-cw" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-builder-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
