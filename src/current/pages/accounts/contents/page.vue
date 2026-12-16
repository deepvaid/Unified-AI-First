<script setup lang="ts">
// Email Content — live /accounts/:accountId/contents (docs/current-app/specs/email-content.md).
// The older layout: the folder button left of the title, "My Email Contents" above it, View Archives
// beside the title, the type select, My Templates and New Content, one table with a select column.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { TYPE_OPTIONS, contentRows, type ContentRow, type TypeOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const a = (path: string) => cur(`/accounts/${accountId}${path}`)

const type = ref<TypeOption>('All')
const rows = ref<ContentRow[]>([...contentRows])
const visible = computed(() => rows.value.filter((row) => type.value === 'All' || row.editorType === type.value))
const selected = ref<number[]>([])
const foldersOpen = ref(false)
const alwaysOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Editor type', key: 'editorType', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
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
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #title-append>
      <v-btn variant="outlined" :to="a('/archive?filter=contents')">View Archives</v-btn>
    </template>
    <template #actions>
      <!-- A filter in the title row: no label, no message line, as live. -->
      <v-select v-model="type" :items="TYPE_OPTIONS" aria-label="Editor type" hide-details class="cur-type-select" />
      <v-btn color="primary" variant="flat" :to="a('/contents/template?activeTab=mytemplate')">My Templates</v-btn>
      <v-btn color="primary" variant="flat" :to="a('/contents/template')">New Content</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="visible" show-select>
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="contentPath(item)">{{ item.name }}</router-link>
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Content actions" :itemLabel="item.name">
          <MpMenuItem title="Preview Content" icon="eye" :to="contentPath(item)" />
          <MpMenuItem title="Create a Campaign" icon="send" :to="a('/campaigns/new')" />
          <MpMenuItem title="Edit Content" value="edit" icon="pencil" :to="editPath(item)" />
          <MpMenuItem title="Archive Content" icon="archive" @click="remove(item)" />
          <MpMenuItem title="Delete Content Permanently" icon="trash-2" danger @click="remove(item)" />
          <MpMenuItem title="Create a Duplicate Content" icon="copy" @click="duplicate(item)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Email Contents" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.cur-type-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
