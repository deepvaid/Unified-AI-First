<script setup lang="ts">
// Global Suppression Lists — live /accounts/:accountId/settings/global-suppression-lists
// (docs/current-app/specs/settings-global-suppression-lists.md). One card of three lists with a row
// menu: Import opens its dialog, Manage opens the list's page, Export and Encrypted Export do nothing.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import ImportListDialog from './ImportListDialog.vue'
import { suppressionLists, type SuppressionList } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const crumbs = [{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'Manage Global Suppression Lists' }]

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Number of Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const importOpen = ref(false)
const importing = ref('')
function openImport(row: SuppressionList) {
  importing.value = row.name
  importOpen.value = true
}
</script>

<template>
  <CurPage title="Manage Global Suppression Lists" :breadcrumb="crumbs">
    <CurTable
      :headers="headers"
      :items="suppressionLists"
      title="Manage Global Suppression Lists"
      :meta="`${suppressionLists.length} records`"
      hide-default-footer
    >
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="List actions" :itemLabel="item.name">
            <MpMenuItem title="Import" icon="file-input" @click="openImport(item)" />
            <MpMenuItem title="Export" icon="file-output" />
            <MpMenuItem title="Encrypted Export" icon="lock" />
            <MpMenuItem title="Manage" icon="list" :to="cur('/account-&-billing/global-unsubscribes')" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <ImportListDialog v-model="importOpen" :listName="importing" />
  </CurPage>
</template>
