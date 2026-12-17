<script setup lang="ts">
// Ticket Types — live /service/:accountId/settings/ticket-types (docs/current-app/specs/settings-ticket-types.md).
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { typeRows, type TypeRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<TypeRow[]>([...typeRows])
const open = ref(false)
const name = ref('')
const description = ref('')

const headers = [
  { title: 'Ticket Types', key: 'name', sortable: false },
  { title: 'Description', key: 'description', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: TypeRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
function save() {
  open.value = false
  name.value = ''
  description.value = ''
}
</script>

<template>
  <CurPage
    title="Ticket Types"
    :breadcrumb="[{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'Ticket Types' }]"
  >
    <template #actions>
      <v-btn color="primary" variant="flat" @click="open = true">New Type</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All ticket types" empty-text="No records found">
      <template #item.description="{ item }">{{ item.description || '—' }}</template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Ticket type actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" @click="open = true" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="open" title="New Type" size="sm">
      <div class="text-body-2 text-medium-emphasis">Provide the following details to create a new type.</div>
      <v-text-field v-model="name" label="Type Name" />
      <v-textarea v-model="description" label="Description" rows="3" />
      <template #footer>
        <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!name.trim()" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>
