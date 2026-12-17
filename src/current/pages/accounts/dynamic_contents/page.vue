<script setup lang="ts">
// Dynamic Content — live /accounts/:accountId/dynamic_contents (docs/current-app/specs/dynamic-content.md).
// Older layout: breadcrumb, title with View Archives beside it, New Dynamic Content, a table with a select
// column and a kebab per row (Archive, Edit).
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { isoDate } from '../../../kit/seed'
import { cur } from '../../../paths'
import { dynamicContentRows, type DynamicContentRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<DynamicContentRow[]>([...dynamicContentRows])
const selected = ref<number[]>([])

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Number of Segments', key: 'segments', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function archive(row: DynamicContentRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Dynamic Content" breadcrumb="My Dynamic Content">
    <template #title-append>
      <v-btn variant="outlined" size="small" :to="cur(`/accounts/${accountId}/archive?filter=dynamic_content`)">View Archives</v-btn>
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/dynamic_contents/new`)">New Dynamic Content</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="rows" show-select empty-text="No data available">
      <template #item.name="{ item }">
        <router-link class="mp-link" :to="cur(`/accounts/${accountId}/dynamic_contents/${item.id}/edit`)">{{ item.name }}</router-link>
      </template>
      <template #item.createdAt="{ item }">{{ isoDate(item.createdAt) }}</template>
      <template #item.updatedAt="{ item }">{{ isoDate(item.updatedAt) }}</template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Dynamic content actions" :itemLabel="item.name">
            <MpMenuItem title="Archive Dynamic Content" icon="archive" @click="archive(item)" />
            <MpMenuItem title="Edit Dynamic Content" icon="pencil" :to="cur(`/accounts/${accountId}/dynamic_contents/${item.id}/edit`)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
