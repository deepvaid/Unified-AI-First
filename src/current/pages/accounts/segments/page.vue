<script setup lang="ts">
// Segments — live /accounts/:accountId/segments (docs/current-app/specs/segments.md).
// The older layout: folder button, "My Segments", the title "Email Segments", View Archives beside
// it, a builder select and New Segment on the right, one table with a row menu.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { BUILDER_OPTIONS, matches, segmentRows, type BuilderOption, type SegmentRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const builder = ref<BuilderOption>('All')
const rows = ref<SegmentRow[]>([...segmentRows])
const visible = computed(() => rows.value.filter((row) => matches(row, builder.value)))
const foldersOpen = ref(false)
const alwaysOpen = ref(false)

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
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #title-append>
      <v-btn variant="outlined" :to="cur(`/accounts/${accountId}/archive?filter=segments`)">View Archives</v-btn>
    </template>
    <template #actions>
      <!-- A filter in the title row: no label, no message line, as live. -->
      <v-select v-model="builder" :items="[...BUILDER_OPTIONS]" aria-label="Builder" hide-details class="cur-builder-select" />
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/segments/next-gen`)">New Segment</v-btn>
    </template>

    <CurTable :headers="headers" :items="visible">
      <template #item.contacts="{ item }">{{ item.contacts.toLocaleString('en-US') }}</template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Segment actions" :itemLabel="item.name">
            <MpMenuItem title="Export Segment" icon="file-output" />
            <MpMenuItem title="Edit Segment" icon="pencil" :to="cur(`/accounts/${accountId}/segments/next-gen`)" />
            <MpMenuItem title="Archive Segment" icon="archive" />
            <MpMenuItem title="Delete Segment Permanently" icon="trash-2" danger @click="remove(item)" />
            <MpMenuItem title="Create a Duplicate Segment" icon="copy" />
            <MpMenuItem title="Refresh Count" icon="refresh-cw" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Segments" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.cur-builder-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
