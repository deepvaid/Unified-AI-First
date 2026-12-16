<script setup lang="ts">
// Content Feeds — live /accounts/:accountId/content_feeds (docs/current-app/specs/content-feeds.md).
// Older layout: folder button left of the title, New Feed, one table with a select column.
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import NewFeedDialog from './NewFeedDialog.vue'
import { feedRows, type FeedRow } from './data'

const rows = ref<FeedRow[]>([...feedRows])
const foldersOpen = ref(false)
const alwaysOpen = ref(false)
const newOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false, align: 'end' as const },
  { title: 'Action', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Content Feeds" breadcrumb="My Content Feeds">
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Feed</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" show-select empty-text="No data available">
      <template #item.name="{ item }">
        <a class="mp-link" href="#" @click.prevent>{{ item.name }}</a>
      </template>
      <template #item.actions="{ item }">
        <v-btn icon="pencil" variant="text" size="small" :aria-label="`Edit ${item.name}`" />
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Content Feeds" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>

    <NewFeedDialog v-model="newOpen" />
  </CurPage>
</template>
