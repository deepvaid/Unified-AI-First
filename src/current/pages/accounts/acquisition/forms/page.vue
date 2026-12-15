<script setup lang="ts">
// Acquisition Forms — live /accounts/:accountId/acquisition/forms (docs/current-app/specs/acquisition-forms.md).
// The older layout: the folder button left of the title, "My Acquisition Forms" above it, New Form,
// one table with a select column and a row menu. No search or filters, as live.
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpStatusToggle from '@/components/MpStatusToggle.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import ScriptDialog from './ScriptDialog.vue'
import { formRows, type FormRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<FormRow[]>([...formRows])
const selected = ref<number[]>([])
const foldersOpen = ref(false)
const alwaysOpen = ref(false)
const scriptFor = ref<FormRow | null>(null)
const scriptOpen = ref(false)
const deleting = ref<FormRow | null>(null)
const deleteOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Form Type', key: 'formType', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const formPath = (row: FormRow) => cur(`/accounts/${accountId}/acquisition/forms/${row.id}/modify`)
function showScript(row: FormRow) {
  scriptFor.value = row
  scriptOpen.value = true
}
function askDelete(row: FormRow) {
  deleting.value = row
  deleteOpen.value = true
}
function remove() {
  if (deleting.value) rows.value = rows.value.filter((r) => r.id !== deleting.value!.id)
}
function toggle(row: FormRow) {
  row.status = row.status === 'Active' ? 'Paused' : 'Active'
}
</script>

<template>
  <CurPage title="Acquisition Forms" breadcrumb="My Acquisition Forms">
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="New Folder" @click="foldersOpen = true" />
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/acquisition/forms/select`)">New Form</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="rows" show-select>
      <template #item.status="{ item }">
        <MpStatusToggle :status="item.status" @toggle="toggle(item)" />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Form actions" :itemLabel="item.name">
            <MpMenuItem title="Show Script Link" icon="code" @click="showScript(item)" />
            <MpMenuItem title="Edit" icon="pencil" :to="formPath(item)" />
            <MpMenuItem title="Preview Form" icon="eye" />
            <MpMenuItem title="Delete Permanently" icon="trash-2" danger @click="askDelete(item)" />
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
        <v-list-item prepend-icon="folder" title="My Acquisition Forms" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>

    <ScriptDialog v-if="scriptFor" v-model="scriptOpen" :form-id="scriptFor.id" :account-id="accountId" />
    <MpConfirmDialog
      v-model="deleteOpen"
      title="Delete Permanently"
      :message="`Delete ${deleting?.name ?? 'this form'} permanently?`"
      confirm-label="Delete Permanently"
      danger
      @confirm="remove"
    />
  </CurPage>
</template>
