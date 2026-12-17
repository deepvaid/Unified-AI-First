<script setup lang="ts">
// Packages — live /commerce/:accountId/settings/packages (docs/current-app/specs/settings-packages.md).
// A table card, a kebab per row (Edit, Delete) and the Add New Package dialog. Live's grid order
// (Length, Height, Width, Max Weight) is kept.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

interface PackageRow { id: number; name: string; length: string; width: string; height: string; weight: string; isDefault: boolean }

const route = useRoute()
const settingsPath = cur(`/accounts/${String(route.params.accountId)}/settings`)
const rows = ref<PackageRow[]>([{ id: 1, name: 'Box', length: '20.00', width: '30.00', height: '5.00', weight: '1.00', isDefault: true }])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Dimension', key: 'dimension', sortable: false, align: 'end' as const },
  { title: 'Weight', key: 'weight', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const blank = () => ({ name: '', length: '', height: '', width: '', weight: '', isDefault: false })
const open = ref(false)
const editingId = ref<number | null>(null)
const form = ref(blank())

function openNew() {
  editingId.value = null
  form.value = blank()
  open.value = true
}
function edit(row: PackageRow) {
  editingId.value = row.id
  form.value = { name: row.name, length: row.length, height: row.height, width: row.width, weight: row.weight, isDefault: row.isDefault }
  open.value = true
}
function save() {
  const f = form.value
  const next = { name: f.name, length: f.length, width: f.width, height: f.height, weight: f.weight, isDefault: f.isDefault }
  const cleared = f.isDefault ? rows.value.map((r) => ({ ...r, isDefault: false })) : rows.value
  rows.value = editingId.value === null
    ? [...cleared, { id: Date.now(), ...next }]
    : cleared.map((r) => (r.id === editingId.value ? { ...r, ...next } : r))
  open.value = false
}
function remove(row: PackageRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Packages" eyebrow="Settings · Packages" :back-to="settingsPath">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openNew">New Package</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All packages" :meta="recordsLabel" empty-text="No records found">
      <template #item.name="{ item }">
        <div>{{ item.name }}</div>
        <MpStatusChip v-if="item.isDefault" status="Default" size="sm" variant="outlined" />
      </template>
      <template #item.dimension="{ item }">
        <span class="text-no-wrap">L - {{ item.length }} cm &nbsp; W - {{ item.width }} cm &nbsp; H - {{ item.height }} cm</span>
      </template>
      <template #item.weight="{ item }">{{ item.weight }} kg</template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Package actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" @click="edit(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDialog v-model="open" title="Add New Package" size="sm">
      <v-text-field v-model="form.name" label="Name *" />
      <MpFormSection title="Package Dimensions" />
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.length" label="Length *" />
        <v-text-field v-model="form.height" label="Height *" />
        <v-text-field v-model="form.width" label="Width *" />
        <v-text-field v-model="form.weight" label="Max Weight *" />
      </MpFormGrid>
      <div>
        <v-checkbox v-model="form.isDefault" label="Set as Default" hide-details />
        <div class="text-caption text-medium-emphasis">Only one package can be set as default. If a default already exists, it will be replaced.</div>
      </div>
      <template #footer>
        <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </template>
    </MpDialog>
  </CurPage>
</template>
