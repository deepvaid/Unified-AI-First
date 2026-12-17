<script setup lang="ts">
// Bulk Delete Contacts — live /accounts/:accountId/settings/bulk-delete-contacts
// (docs/current-app/specs/settings-bulk-delete-contacts.md). A heading, one line and Import; the work
// is in the dialog. Nothing is deleted.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import ImportEmailsDialog from './ImportEmailsDialog.vue'

const route = useRoute()
const crumbs = [{ title: 'Settings', to: cur(`/accounts/${String(route.params.accountId)}/settings`) }, { title: 'Bulk Delete Contacts' }]
const importOpen = ref(false)
</script>

<template>
  <CurPage title="Bulk Delete Contacts" subtitle="Import lists of emails to be deleted in bulk." :breadcrumb="crumbs">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="importOpen = true">Import</v-btn>
    </template>
    <ImportEmailsDialog v-model="importOpen" />
  </CurPage>
</template>
