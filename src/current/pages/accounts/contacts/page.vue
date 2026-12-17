<script setup lang="ts">
// All Contacts — live /accounts/:accountId/contacts (docs/current-app/specs/all-contacts.md).
// In the target app's list look: "My Contacts" as the eyebrow, the title with its count, Import and
// New Contact, one table card (title and count) with a row menu. No search, filters or selection, as live.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import ImportContactsDialog from './ImportContactsDialog.vue'
import { contactRows, type ContactRow } from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)

const rows = ref<ContactRow[]>([...contactRows])
const importOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Email', key: 'email', sortable: false },
  { title: 'Phone Number', key: 'phone', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const contactPath = (row: ContactRow) => cur(`/accounts/${accountId}/contacts/${row.id}`)
function openContact(_: Event, { item }: { item: ContactRow }) {
  void router.push(contactPath(item))
}
// Live asks nothing first that was captured; the row goes from this sample list.
function remove(row: ContactRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage :title="`Contacts (${rows.length})`" breadcrumb="My Contacts">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="file-input" @click="importOpen = true">Import</v-btn>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/contact/new`)">New Contact</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All contacts" @click:row="openContact">
      <template #item.actions="{ item }">
        <div class="d-flex justify-end" @click.stop>
          <MpRowActionsMenu ariaLabel="Contact actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Contact" icon="pencil" :to="contactPath(item)" />
            <MpMenuItem title="Delete Contact" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <ImportContactsDialog v-model="importOpen" />
  </CurPage>
</template>
