<script setup lang="ts">
// Footer Management — live /accounts/:accountId/footers (docs/current-app/specs/footer-management.md).
// Newer layout: eyebrow, New Footer, a card of footers with the editor-type select in its head and a kebab per row.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import { footerRows, type FooterRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const all = ref<FooterRow[]>([...footerRows])
const type = ref('All')
const TYPES: string[] = ['All', 'Drag & Drop', 'WYSIWYG']
const rows = computed(() => (type.value === 'All' ? all.value : all.value.filter((r) => r.editorType === type.value)))
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Editor Type', key: 'editorType', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function makeDefault(row: FooterRow) {
  all.value = all.value.map((r) => ({ ...r, isDefault: r.id === row.id }))
}
function remove(row: FooterRow) {
  all.value = all.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Footer Management" eyebrow="My Footers">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/footers/new`)">New Footer</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="Footers" :meta="recordsLabel" empty-text="No records found">
      <template #actions>
        <!-- No label and no message line on live's select: aria-label, hide-details. -->
        <v-select v-model="type" :items="TYPES" aria-label="Editor type" hide-details class="cur-type-select" />
      </template>
      <template #item.name="{ item }">
        <span class="d-inline-flex align-center ga-2">
          <router-link class="mp-link" :to="cur(`/accounts/${accountId}/footers/${item.id}`)">{{ item.name }}</router-link>
          <MpStatusChip v-if="item.isDefault" status="Default" size="sm" variant="flat" />
        </span>
      </template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
      <template #item.createdAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.createdAt) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Footer actions" :itemLabel="item.name">
            <MpMenuItem title="Set as Default" icon="check" @click="makeDefault(item)" />
            <MpMenuItem title="Preview Footer" icon="eye" />
            <MpMenuItem title="Edit Footer" icon="pencil" :to="cur(`/accounts/${accountId}/footers/${item.id}/edit`)" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete Footer" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-type-select {
  min-width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
