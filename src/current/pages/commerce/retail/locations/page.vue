<script setup lang="ts">
// Retail › Locations — live /commerce/:accountId/retail/locations (docs/current-app/specs/retail-locations.md).
// Newer layout: eyebrow, count line, Add Location(s) dialog, a table card with its record count.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { locationRows, type LocationRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<LocationRow[]>([...locationRows])
const addOpen = ref(false)
const search = ref('')
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Location', key: 'name', sortable: false },
  { title: 'Roles', key: 'roles', sortable: false },
  { title: 'Registers', key: 'registers', sortable: false },
  { title: 'Associates', key: 'associates', sortable: false },
  { title: 'Today', key: 'today', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const registersPath = (row: LocationRow) => cur(`/commerce/${accountId}/retail/registers?page=1&salesChannelId=2&locationId=${row.id}`)
</script>

<template>
  <CurPage title="Locations" eyebrow="Retail · Locations" :subtitle="`${rows.length} linked locations · POS`">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="addOpen = true">Add Location(s)</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="Locations" :meta="recordsLabel" empty-text="No data available">
      <template #item.name="{ item }">
        <div class="d-flex flex-column">
          <router-link class="mp-link font-weight-bold" :to="registersPath(item)">{{ item.name }}</router-link>
          <span class="text-body-2 text-medium-emphasis">{{ item.address }}</span>
        </div>
      </template>
      <template #item.registers="{ item }">{{ item.online }} online / {{ item.total }} total</template>
      <template #item.today="{ item }"><span class="font-weight-bold">{{ item.today }}</span></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Location actions" :itemLabel="item.name">
            <MpMenuItem title="Delete" icon="trash-2" danger @click="rows = rows.filter((r) => r.id !== item.id)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDialog v-model="addOpen" title="Add Location(s)" subtitle="Select Locations to enable for Point of Sale access" size="md">
      <v-text-field v-model="search" label="Search locations" prepend-inner-icon="search" />
      <div class="text-body-2 text-medium-emphasis text-center">No available locations to add.</div>
      <template #footer>
        <v-btn variant="text" @click="addOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" disabled>Add Location(s)</v-btn>
      </template>
    </MpDialog>
  </CurPage>
</template>
