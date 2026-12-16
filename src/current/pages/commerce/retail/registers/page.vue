<script setup lang="ts">
// Retail › Registers — live /commerce/:accountId/retail/registers (docs/current-app/specs/retail-registers.md).
// Newer layout: eyebrow, sub line, Add Register drawer, a table card sorted by Locations.
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../kit/seed'
import { LOCATION_NAMES, registerRows, type RegisterRow } from './data'

const rows = ref<RegisterRow[]>([...registerRows])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)
const drawerOpen = ref(false)
const name = ref('')
const location = ref<string | null>(null)
const enabled = ref(true)
const LOCATIONS: string[] = [...LOCATION_NAMES]

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Locations', key: 'location' },
  { title: 'Date Added', key: 'added', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const sortBy = ref([{ key: 'location', order: 'asc' as const }])

function openDrawer() {
  name.value = ''
  location.value = null
  enabled.value = true
  drawerOpen.value = true
}
</script>

<template>
  <CurPage title="Registers" eyebrow="Retail · Registers" subtitle="Configure Registers and assign to Locations to enable login in the Point of Sale app.">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openDrawer">Add Register</v-btn>
    </template>

    <CurTable v-model:sort-by="sortBy" :headers="headers" :items="rows" title="Registers" :meta="recordsLabel" empty-text="No data available">
      <template #item.name="{ item }"><span class="mp-link font-weight-bold">{{ item.name }}</span></template>
      <template #item.added="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.added)) }}</span></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Register actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="rows = rows.filter((r) => r.id !== item.id)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="drawerOpen" title="Add Register" subtitle="Configure a register for Point of Sale login." size="sm">
      <MpAlert tone="info" live="off"><strong>9 of 10</strong> Registers used</MpAlert>
      <MpFormGrid :cols="1">
        <v-text-field v-model="name" label="Register Name" autofocus />
        <v-select v-model="location" :items="LOCATIONS" label="Location" hint="A register can be left unassigned." persistent-hint />
        <v-switch v-model="enabled" :label="`Status: ${enabled ? 'Enabled' : 'Disabled'}`" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" @click="drawerOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="drawerOpen = false">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>
