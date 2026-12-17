<script setup lang="ts">
// Campaign Tags — live /accounts/:accountId/ctags (docs/current-app/specs/campaign-tags.md), in the
// target app's table card and folders (the product owner's ask, 16 Dec 2026): "My Campaign Tags" as
// the eyebrow, View Archives beside the title, Import Tags and New Tag on the right, and one table card
// whose toolbar holds the folder menu (kit/CurFolders.vue); each row's menu can move it to another
// folder. Live's account has no tags; the rows are fictional (data.ts).
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import ImportHierarchyDialog from './ImportHierarchyDialog.vue'
import NewCampaignTagDialog from './NewCampaignTagDialog.vue'
import { campaignTagRows, type CampaignTagRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const newOpen = ref(false)
const importOpen = ref(false)
const rows = ref<CampaignTagRow[]>([...campaignTagRows])
const folders = useCurFolders('campaign_tags', () => rows.value)

const headers = [
  { title: '', key: 'gutter', sortable: false },
  { title: 'Campaign Tag Name', key: 'name', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Action', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Campaign Tags" breadcrumb="My Campaign Tags">
    <template #title-append>
      <v-btn variant="outlined" size="small" :to="cur(`/accounts/${accountId}/archive?filter=ctags`)">View Archives</v-btn>
    </template>
    <template #actions>
      <v-btn variant="outlined" @click="importOpen = true">Import Tags</v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="plus" @click="newOpen = true">New Tag</v-btn>
    </template>

    <CurTable :headers="headers" :items="[...folders.visible.value]" title="All campaign tags" empty-text="No data available">
      <template #actions>
        <CurFolders :folders="folders" />
      </template>
      <template #item.name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Campaign tag actions" :itemLabel="item.name">
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <NewCampaignTagDialog v-model="newOpen" />
    <ImportHierarchyDialog v-model="importOpen" />
  </CurPage>
</template>
