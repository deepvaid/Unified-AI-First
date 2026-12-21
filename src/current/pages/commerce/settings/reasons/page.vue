<script setup lang="ts">
// Reasons — live /commerce/:accountId/settings/reasons (docs/current-app/specs/settings-manage-reasons.md).
// A table card with its record count, a kebab per row, and the Create Reason drawer.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { liveDateTime } from '../../../../kit/seed'
import { REASON_TYPES, reasonRows, type ReasonRow } from './data'

const route = useRoute()
const settingsPath = cur(`/accounts/${String(route.params.accountId)}/settings`)
const rows = ref<ReasonRow[]>([...reasonRows])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)
const sortBy = ref([{ key: 'addedAt', order: 'desc' as const }])

const headers = [
  { title: 'Reason Label', key: 'label', sortable: false },
  { title: 'Reason Value', key: 'value', sortable: false },
  { title: 'Reason Type', key: 'type', sortable: false },
  { title: 'Date Added', key: 'addedAt', sortable: true },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

/** The day, then the time: the one place the date may break. */
const dateParts = (at: Date) => liveDateTime(at).split(/ (?=at )/)

const drawerOpen = ref(false)
const editingId = ref<number | null>(null)
const form = ref({ label: '', value: '', type: null as string | null, description: '' })

function openNew() {
  editingId.value = null
  form.value = { label: '', value: '', type: null, description: '' }
  drawerOpen.value = true
}
function edit(row: ReasonRow) {
  editingId.value = row.id
  form.value = { label: row.label, value: row.value, type: row.type, description: row.description }
  drawerOpen.value = true
}
function duplicate(row: ReasonRow) {
  rows.value = [{ ...row, id: Date.now(), label: `${row.label} (copy)`, value: `${row.value}_copy` }, ...rows.value]
}
function remove(row: ReasonRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
function save() {
  const { label, value, type, description } = form.value
  if (editingId.value === null) {
    const now = new Date()
    rows.value = [{ id: Date.now(), label, value, type: type ?? '', description, addedAt: now, updatedAt: now }, ...rows.value]
  } else {
    rows.value = rows.value.map((r) => (r.id === editingId.value ? { ...r, label, value, type: type ?? r.type, description, updatedAt: new Date() } : r))
  }
  drawerOpen.value = false
}
</script>

<template>
  <CurPage title="Reasons" eyebrow="Settings · Reasons" :back-to="settingsPath">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openNew">New Reason</v-btn>
    </template>

    <CurTable v-model:sort-by="sortBy" :headers="headers" :items="rows" title="All reasons" :meta="recordsLabel" empty-text="No records found">
      <template #header.label="{ column }">
        <span class="d-inline-flex align-center ga-1"><v-icon icon="info" size="small" />{{ column.title }}</span>
      </template>
      <template #item.label="{ item }">
        <div class="reason-label">
          <div>{{ item.label }}</div>
          <div class="text-caption text-medium-emphasis">{{ item.description }}</div>
        </div>
      </template>
      <template #item.type="{ item }"><MpStatusChip :status="item.type" type="general" size="sm" variant="outlined" /></template>
      <template #item.addedAt="{ item }"><span v-for="part in dateParts(item.addedAt)" :key="part" class="reason-date">{{ part }}</span></template>
      <template #item.updatedAt="{ item }"><span v-for="part in dateParts(item.updatedAt)" :key="part" class="reason-date">{{ part }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Reason actions" :itemLabel="item.label">
            <MpMenuItem title="Edit" icon="pencil" @click="edit(item)" />
            <MpMenuItem title="Duplicate" icon="copy" @click="duplicate(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="drawerOpen" :title="editingId === null ? 'Create Reason' : 'Edit Reason'" size="sm">
      <v-text-field v-model="form.label" label="Label" hint="Merchant users and customers will see this label when choosing a reason." persistent-hint />
      <v-text-field v-model="form.value" label="Value" />
      <v-select v-model="form.type" :items="REASON_TYPES" label="Reason Type" :rules="[(v: string | null) => !!v || 'Reason Type is required.']" />
      <v-textarea v-model="form.description" label="Description" rows="3" />
      <template #footer>
        <v-btn variant="outlined" @click="drawerOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
/* Two lines, so both date columns fit beside the rail. */
.reason-date {
  display: block;
  white-space: nowrap;
}

/* Without a floor the other columns squeeze this one to a word a line. */
.reason-label {
  min-width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
