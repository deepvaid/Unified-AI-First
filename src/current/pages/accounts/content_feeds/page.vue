<script setup lang="ts">
// Content Feeds — live /accounts/:accountId/content_feeds (docs/current-app/specs/content-feeds.md), in
// the target app's table card and folders (the product owner's ask, 16 Dec 2026): "My Content Feeds" as
// the eyebrow, New Feed on the right, and one table card whose toolbar holds the folder menu
// (kit/CurFolders.vue); a row's menu, beside its Edit button, can move it to another folder.
import { ref } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import NewFeedDialog from './NewFeedDialog.vue'
import { feedRows, type FeedRow } from './data'

const rows = ref<FeedRow[]>([...feedRows])
const folders = useCurFolders('content_feeds', () => rows.value)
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
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" @click="newOpen = true">New Feed</v-btn>
    </template>

    <CurTable :headers="headers" :items="[...folders.visible.value]" show-select title="All content feeds" empty-text="No data available">
      <template #actions>
        <CurFolders :folders="folders" />
      </template>
      <template #item.name="{ item }">
        <div>
          <a class="mp-link" href="#" @click.prevent>{{ item.name }}</a>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex align-center justify-end ga-1">
          <v-btn icon="pencil" variant="text" size="small" :aria-label="`Edit ${item.name}`" />
          <MpRowActionsMenu ariaLabel="Feed actions" :itemLabel="item.name">
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <NewFeedDialog v-model="newOpen" />
  </CurPage>
</template>
