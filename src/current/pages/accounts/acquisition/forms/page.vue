<script setup lang="ts">
// Acquisition Forms — live /accounts/:accountId/acquisition/forms (docs/current-app/specs/acquisition-forms.md),
// in the target app's table card and folders (the product owner's ask, 16 Dec 2026): "My Acquisition
// Forms" as the eyebrow, New Form on the right, and one table card with a select column whose toolbar
// holds the folder menu (kit/CurFolders.vue); each row's menu can move it to another folder.
import { ref } from 'vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpStatusToggle from '@/components/MpStatusToggle.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useRoute } from 'vue-router'
import CurFolders from '../../../../kit/CurFolders.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { useCurFolders } from '../../../../kit/folders'
import { cur } from '../../../../paths'
import ScriptDialog from './ScriptDialog.vue'
import { formRows, type FormRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<FormRow[]>([...formRows])
const folders = useCurFolders('forms', () => rows.value)
const selected = ref<number[]>([])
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
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/accounts/${accountId}/acquisition/forms/select`)">New Form</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="[...folders.visible.value]" show-select title="All forms">
      <template #actions>
        <CurFolders :folders="folders" />
      </template>
      <template #item.name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.status="{ item }">
        <MpStatusToggle :status="item.status" @toggle="toggle(item)" />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Form actions" :itemLabel="item.name">
            <MpMenuItem title="Show Script Link" icon="code" @click="showScript(item)" />
            <MpMenuItem title="Edit" icon="pencil" :to="formPath(item)" />
            <MpMenuItem title="Preview Form" icon="eye" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <MpMenuItem title="Delete Permanently" icon="trash-2" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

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
