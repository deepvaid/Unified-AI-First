<script setup lang="ts">
// Lead Ads — live /accounts/:accountId/social_leads (docs/current-app/specs/lead-ads.md).
// The older layout: "My Lead Ads" above the title, New Meta Lead Ad beside it, one table with a row menu.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { leadAdRows, type LeadAdRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const newPath = computed(() => cur(`/accounts/${accountId}/social_leads/new`))

const rows = ref<LeadAdRow[]>([...leadAdRows])

const headers = [
  { title: 'Lead Ad Name', key: 'name', sortable: false },
  { title: 'Facebook Page', key: 'page', sortable: false },
  { title: 'Contact Lists', key: 'lists', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Action', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: LeadAdRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}

function toggle(row: LeadAdRow) {
  row.status = row.status === 'Active' ? 'Inactive' : 'Active'
}
</script>

<template>
  <CurPage title="Lead Ads" breadcrumb="My Lead Ads">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="newPath">New Meta Lead Ad</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" empty-text="No data found">
      <template #item.status="{ item }">
        <MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" />
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Lead ad actions" :itemLabel="item.name">
          <MpMenuItem title="Edit" icon="pencil" :to="newPath" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          <MpMenuItem :title="item.status === 'Active' ? 'Deactivate Lead Ad' : 'Activate Lead Ad'" icon="refresh-cw" @click="toggle(item)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>
  </CurPage>
</template>
