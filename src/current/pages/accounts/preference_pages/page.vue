<script setup lang="ts">
// Preference Management — live /accounts/:accountId/preference_pages
// (docs/current-app/specs/preference-management.md). Newer layout: eyebrow, New Page, the two unlabeled selects in the table card's head.
import { computed, ref } from 'vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import NewPageDialog from './NewPageDialog.vue'
import { EDITOR_TYPES, PAGE_TYPES, pageRows, type PageRow } from './data'

const editorType = ref('All Editor Types')
const pageType = ref('All Page Types')
const rows = ref<PageRow[]>([...pageRows])
const newOpen = ref(false)
const visible = computed(() =>
  rows.value.filter(
    (r) =>
      (editorType.value === 'All Editor Types' || r.editorType === editorType.value) &&
      (pageType.value === 'All Page Types' || r.pageType === pageType.value),
  ),
)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Editor Type', key: 'editorType', sortable: false },
  { title: 'Page Type', key: 'pageType', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: PageRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Preference Management" eyebrow="My Preference Pages">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Page</v-btn>
    </template>

    <CurTable :headers="headers" :items="visible" empty-text="No records found">
      <template #actions>
        <!-- The table's filters in its head: no label, no message line, as live. -->
        <v-select v-model="editorType" :items="EDITOR_TYPES" aria-label="Editor type" hide-details class="cur-filter" />
        <v-select v-model="pageType" :items="PAGE_TYPES" aria-label="Page type" hide-details class="cur-filter" />
      </template>
      <template #item.name="{ item }">
        <a class="mp-link" href="#" @click.prevent>{{ item.name }}</a>
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Preference page actions" :itemLabel="item.name">
          <MpMenuItem title="Preview Preference Page" icon="eye" />
          <MpMenuItem title="Edit Preference Page" icon="pencil" />
          <MpMenuItem title="Delete Preference Page Permanently" icon="trash-2" danger @click="remove(item)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <NewPageDialog v-model="newOpen" />
  </CurPage>
</template>

<style scoped>
.cur-filter {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
