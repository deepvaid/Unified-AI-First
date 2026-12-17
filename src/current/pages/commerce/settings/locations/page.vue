<script setup lang="ts">
// Locations — live /commerce/:accountId/settings/locations (docs/current-app/specs/settings-locations.md).
// A table card, a kebab per row (Edit, Add Sales Channels, Delete), the Create Location drawer and
// the Add Sales Channels drawer. Address 1's search does nothing here.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { liveDateTime } from '../../../../kit/seed'
import { COUNTRIES, PHONE_CODES, SALES_CHANNELS, locationRows, type LocationRow } from './data'

const route = useRoute()
const settingsPath = cur(`/accounts/${String(route.params.accountId)}/settings`)
const rows = ref<LocationRow[]>([...locationRows])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Locations', key: 'name', sortable: false },
  { title: 'Address', key: 'address', sortable: false },
  { title: 'Connected Sales Channels', key: 'channels', sortable: false, align: 'center' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const blank = () => ({ name: '', code: '+61', phone: '', country: null as string | null, address1: '', address2: '', state: '', city: '', postal: '', company: '' })
const drawerOpen = ref(false)
const editingId = ref<number | null>(null)
const form = ref(blank())

function openNew() {
  editingId.value = null
  form.value = blank()
  drawerOpen.value = true
}
function edit(row: LocationRow) {
  editingId.value = row.id
  form.value = { ...blank(), name: row.name, country: 'Australia', address1: row.address.split(',')[0] ?? '' }
  drawerOpen.value = true
}
function save() {
  const f = form.value
  const address = [f.address1, f.city, f.state, f.country].filter(Boolean).join(', ')
  if (editingId.value === null) {
    rows.value = [...rows.value, { id: Date.now(), name: f.name, address, channels: [], updatedAt: new Date() }]
  } else {
    rows.value = rows.value.map((r) => (r.id === editingId.value ? { ...r, name: f.name, updatedAt: new Date() } : r))
  }
  drawerOpen.value = false
}

const channelsOpen = ref(false)
const channelsId = ref<number | null>(null)
const channels = ref<string[]>([])
function openChannels(row: LocationRow) {
  channelsId.value = row.id
  channels.value = [...row.channels]
  channelsOpen.value = true
}
function saveChannels() {
  rows.value = rows.value.map((r) => (r.id === channelsId.value ? { ...r, channels: [...channels.value] } : r))
  channelsOpen.value = false
}
function remove(row: LocationRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Locations" eyebrow="Settings · Locations" :back-to="settingsPath">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openNew">New Location</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All locations" :meta="recordsLabel" empty-text="No records found">
      <template #item.channels="{ item }">{{ item.channels.join(', ') }}</template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Location actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" @click="edit(item)" />
            <MpMenuItem title="Add Sales Channels" icon="network" @click="openChannels(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="drawerOpen" :title="editingId === null ? 'Create Location' : 'Edit Location'" size="sm">
      <v-text-field v-model="form.name" label="Location Name *" />
      <MpFormSection title="Address" />
      <div class="d-flex ga-2">
        <v-select v-model="form.code" :items="PHONE_CODES" label="Code" aria-label="Phone country code" class="cur-locations__code" />
        <v-text-field v-model="form.phone" label="Phone *" class="flex-grow-1" />
      </div>
      <v-select v-model="form.country" :items="COUNTRIES" label="Country *" />
      <v-text-field v-model="form.address1" label="Address 1" append-inner-icon="search" hint="Search will be limited to the selected country" persistent-hint />
      <v-text-field v-model="form.address2" label="Address 2" />
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.state" label="State *" />
        <v-text-field v-model="form.city" label="City *" />
        <v-text-field v-model="form.postal" label="Postal Code *" />
        <v-text-field v-model="form.company" label="Company" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="outlined" @click="drawerOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDrawerWrapper v-model="channelsOpen" title="Add Sales Channels" size="sm">
      <v-select v-model="channels" :items="SALES_CHANNELS" label="Add Sales Channels" multiple chips closable-chips />
      <template #footer>
        <v-btn variant="outlined" @click="channelsOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="saveChannels">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.cur-locations__code {
  flex: 0 0 calc(var(--mp-space-80) + var(--mp-space-48));
}
</style>
