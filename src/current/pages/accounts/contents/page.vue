<script setup lang="ts">
// Email Content — live /accounts/:accountId/contents (docs/current-app/specs/email-content.md), in
// the target app's table card and folders (the product owner's ask, 16 Dec 2026): "My Email Contents"
// as the eyebrow, View Archives beside the title, My Templates and New Content on the right, and one
// table card whose toolbar holds the folder menu (kit/CurFolders.vue) and the type select; each row's
// menu can move it to another folder.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import { TYPE_OPTIONS, contentRows, type ContentRow, type TypeOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const a = (path: string) => cur(`/accounts/${accountId}${path}`)

const type = ref<TypeOption>('All')
const rows = ref<ContentRow[]>([...contentRows])
const byType = computed(() => rows.value.filter((row) => type.value === 'All' || row.editorType === type.value))
const folders = useCurFolders('contents', () => byType.value)
const selected = ref<number[]>([])

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Editor type', key: 'editorType', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const contentPath = (row: ContentRow) => a(`/contents/${row.id}`)
// Edit Content opens a Drag & Drop content in its editor (live /contents/drag_and_drop_beta/:id).
const editPath = (row: ContentRow) => (row.editorType === 'Drag & Drop' ? a(`/contents/drag_and_drop_beta/${row.id}`) : contentPath(row))
function remove(row: ContentRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
function duplicate(row: ContentRow) {
  rows.value = [{ ...row, id: Math.max(...rows.value.map((r) => r.id)) + 1, name: `${row.name} (copy)` }, ...rows.value]
}
</script>

<template>
  <CurPage title="Email Content" breadcrumb="My Email Contents">
    <template #title-append>
      <v-btn variant="outlined" size="small" :to="a('/archive?filter=contents')">View Archives</v-btn>
    </template>
    <template #actions>
      <v-btn variant="outlined" :to="a('/contents/template?activeTab=mytemplate')">My Templates</v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="a('/contents/template')">New Content</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="[...folders.visible.value]" show-select title="All email content">
      <template #actions>
        <CurFolders :folders="folders" />
        <!-- Live's type filter: no label, no message line. -->
        <v-select v-model="type" :items="TYPE_OPTIONS" aria-label="Editor type" hide-details class="cur-type-select" />
      </template>
      <template #item.name="{ item }">
        <div>
          <router-link class="mp-link" :to="contentPath(item)">{{ item.name }}</router-link>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Content actions" :itemLabel="item.name">
            <MpMenuItem title="Preview Content" icon="eye" :to="contentPath(item)" />
            <MpMenuItem title="Create a Campaign" icon="send" :to="a('/campaigns/new')" />
            <MpMenuItem title="Edit Content" value="edit" icon="pencil" :to="editPath(item)" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <MpMenuItem title="Archive Content" icon="archive" @click="remove(item)" />
            <MpMenuItem title="Delete Content Permanently" icon="trash-2" danger @click="remove(item)" />
            <MpMenuItem title="Create a Duplicate Content" icon="copy" @click="duplicate(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-type-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
