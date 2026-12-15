<script setup lang="ts">
// Campaign Tags — live /accounts/:accountId/ctags (docs/current-app/specs/campaign-tags.md).
// The older layout: the folder button left of the title, View Archives beside it, Import Tags and New
// Tag, one table with no tags in it. The account has none, so the table shows live's empty line.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import ImportHierarchyDialog from './ImportHierarchyDialog.vue'
import NewCampaignTagDialog from './NewCampaignTagDialog.vue'

const route = useRoute()
const accountId = String(route.params.accountId)

const newOpen = ref(false)
const importOpen = ref(false)
const foldersOpen = ref(false)
const alwaysOpen = ref(false)

const headers = [
  { title: '', key: 'gutter', sortable: false },
  { title: 'Campaign Tag Name', key: 'name', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Action', key: 'actions', sortable: false, align: 'end' as const },
]
const items: Record<string, string>[] = []
</script>

<template>
  <CurPage title="Campaign Tags" breadcrumb="My Campaign Tags">
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #title-append>
      <v-btn variant="outlined" :to="cur(`/accounts/${accountId}/archive?filter=ctags`)">View Archives</v-btn>
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" @click="importOpen = true">Import Tags</v-btn>
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Tag</v-btn>
    </template>

    <CurTable :headers="headers" :items="items" empty-text="No data available" />

    <NewCampaignTagDialog v-model="newOpen" />
    <ImportHierarchyDialog v-model="importOpen" />

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Campaign Tags" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>
  </CurPage>
</template>
