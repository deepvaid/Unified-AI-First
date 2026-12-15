<script setup lang="ts">
// Landing Pages — live /accounts/:accountId/landing_pages (docs/current-app/specs/landing-pages.md).
// The older layout: the folder button left of the title, "My Landing Pages" above it, the editor
// type select and New Page, one table with a row menu. No search, as live.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { EDITOR_TYPES, pageRows, type PageRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const editorType = ref<(typeof EDITOR_TYPES)[number]>('All')
const rows = ref<PageRow[]>([...pageRows])
const visible = computed(() => rows.value.filter((r) => editorType.value === 'All' || r.editorType === editorType.value))
const foldersOpen = ref(false)
const alwaysOpen = ref(false)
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
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="New Folder" @click="foldersOpen = true" />
    </template>
    <template #actions>
      <!-- A filter in the title row: no label, no message line, as live. -->
      <v-select v-model="editorType" :items="[...EDITOR_TYPES]" aria-label="Editor type" hide-details class="cur-type-select" />
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/landing_pages/template`)">New Page</v-btn>
    </template>

    <CurTable :headers="headers" :items="visible">
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="pagePath(item)">{{ item.name }}</router-link>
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
            <MpMenuItem title="Delete Landing Page Permanently" icon="trash-2" danger @click="askDelete(item)" />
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
        <v-list-item prepend-icon="folder" title="My Landing Pages" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>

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
