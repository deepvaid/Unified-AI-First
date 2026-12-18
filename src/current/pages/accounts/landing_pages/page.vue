<script setup lang="ts">
// Landing Pages — live /accounts/:accountId/landing_pages (docs/current-app/specs/landing-pages.md), in
// the target app's table card and folders (the product owner's ask, 16 Dec 2026): "My Landing Pages" as
// the eyebrow, New Page on the right, and one table card whose toolbar holds the folder menu
// (kit/CurFolders.vue) and the editor type select; each row's menu can move it to another folder.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import { EDITOR_TYPES, pageRows, type PageRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const editorType = ref<(typeof EDITOR_TYPES)[number]>('All')
const rows = ref<PageRow[]>([...pageRows])
const byType = computed(() => rows.value.filter((r) => editorType.value === 'All' || r.editorType === editorType.value))
const folders = useCurFolders('landing_pages', () => byType.value)
const deleting = ref<PageRow | null>(null)
const deleteOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Editor Type', key: 'editorType', sortable: false },
  { title: 'Domain Status', key: 'domainStatus', sortable: false },
  { title: 'Publish At', key: 'publishAt', sortable: false },
  { title: 'Expire At', key: 'expireAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const pagePath = (row: PageRow) => cur(`/accounts/${accountId}/landing_pages/${row.id}`)
function verify(row: PageRow) {
  row.domainStatus = 'Verified'
}
function duplicate(row: PageRow) {
  const nextId = Math.max(...rows.value.map((r) => r.id)) + 1
  rows.value = [...rows.value, { ...row, id: nextId, name: `${row.name} (copy)` }]
}
function askDelete(row: PageRow) {
  deleting.value = row
  deleteOpen.value = true
}
function remove() {
  if (deleting.value) rows.value = rows.value.filter((r) => r.id !== deleting.value!.id)
}
</script>

<template>
  <CurPage title="Landing Pages" breadcrumb="My Landing Pages">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/accounts/${accountId}/landing_pages/template`)">New Page</v-btn>
    </template>

    <CurTable :headers="headers" :items="[...folders.visible.value]" title="All landing pages">
      <template #actions>
        <CurFolders :folders="folders" />
        <!-- Live's editor type filter: no label, no message line. -->
        <v-select v-model="editorType" :items="[...EDITOR_TYPES]" aria-label="Editor type" hide-details class="cur-type-select" />
      </template>
      <template #item.name="{ item }">
        <div>
          <router-link class="mp-link" :to="pagePath(item)">{{ item.name }}</router-link>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.domainStatus="{ item }">
        <MpStatusChip :status="item.domainStatus" size="sm" variant="outlined" />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Landing page actions" :itemLabel="item.name">
            <MpMenuItem title="Verify Domain" icon="refresh-cw" :disabled="item.domainStatus === 'Verified'" @click="verify(item)" />
            <MpMenuItem title="Preview Landing Page" icon="eye" />
            <MpMenuItem title="Duplicate Landing Page" icon="copy" @click="duplicate(item)" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <MpMenuItem title="Delete Landing Page Permanently" icon="trash-2" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpConfirmDialog
      v-model="deleteOpen"
      title="Delete Landing Page Permanently"
      :message="`Delete ${deleting?.name ?? 'this page'} permanently?`"
      confirm-label="Delete Landing Page Permanently"
      danger
      @confirm="remove"
    />
  </CurPage>
</template>

<style scoped>
.cur-type-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
