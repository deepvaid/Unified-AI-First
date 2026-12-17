<script setup lang="ts">
// Contact Fields — live /accounts/:accountId/custom_fields (docs/current-app/specs/contact-fields.md).
// Newer layout: eyebrow, one blue pill ("Add Field", "Edit Default Field" on the second tab), the
// Eastern Time note, two tabs. The custom fields table is empty on live; the defaults are two rows.
import { computed, ref } from 'vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import AddFieldDialog from './AddFieldDialog.vue'
import EditDefaultFieldDialog from './EditDefaultFieldDialog.vue'

const tab = ref('custom')
const tabs = [
  { key: 'custom', label: 'Custom fields' },
  { key: 'default', label: 'Default fields' },
]
const addOpen = ref(false)
const editOpen = ref(false)

const customRows: { id: number; name: string; type: string; defaultValue: string; displayName: string }[] = []
const customHeaders = [
  { title: 'Field Name', key: 'name', sortable: false },
  { title: 'Field Type', key: 'type', sortable: false },
  { title: 'Default Value', key: 'defaultValue', sortable: false },
  { title: 'Display Name', key: 'displayName', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const defaultRows = [
  { id: 1, name: 'First Name', type: 'string', defaultValue: '' },
  { id: 2, name: 'Last Name', type: 'string', defaultValue: '' },
]
const defaultHeaders = [
  { title: 'Field Name', key: 'name', sortable: false },
  { title: 'Field Type', key: 'type', sortable: false },
  { title: 'Default Value', key: 'defaultValue', sortable: false },
]
const recordsLabel = computed(() => `${customRows.length} ${customRows.length === 1 ? 'record' : 'records'}`)
</script>

<template>
  <CurPage title="Fields" eyebrow="My Fields">
    <template #actions>
      <div class="d-flex flex-column align-end ga-2">
        <v-btn v-if="tab === 'custom'" color="primary" variant="flat" @click="addOpen = true">Add Field</v-btn>
        <v-btn v-else color="primary" variant="flat" @click="editOpen = true">Edit Default Field</v-btn>
        <span class="text-body-2 text-medium-emphasis">Note: Datetime fields are processed using Eastern Time (ET)</span>
      </div>
    </template>

    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Field types" />
    </template>

    <CurTable v-if="tab === 'custom'" :headers="customHeaders" :items="customRows" title="Fields" :meta="recordsLabel" empty-text="No records found" />
    <CurTable v-else :headers="defaultHeaders" :items="defaultRows" hide-default-footer />

    <AddFieldDialog v-model="addOpen" />
    <EditDefaultFieldDialog v-model="editOpen" />
  </CurPage>
</template>
