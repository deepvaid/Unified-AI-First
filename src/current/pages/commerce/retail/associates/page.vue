<script setup lang="ts">
// Retail › Staff — live /commerce/:accountId/retail/associates (docs/current-app/specs/retail-staff.md).
// Newer layout: eyebrow, sub line, All / Active / Inactive tabs with counts, a search field, a table
// card with an Active switch per row, and the Create POS Only Staff drawer.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { staffRows, type StaffRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<StaffRow[]>(staffRows.map((r) => ({ ...r })))
const tab = ref('all')
const search = ref('')
const tabs = computed(() => [
  { key: 'all', label: 'All', count: rows.value.length },
  { key: 'active', label: 'Active', count: rows.value.filter((r) => r.active).length },
  { key: 'inactive', label: 'Inactive', count: rows.value.filter((r) => !r.active).length },
])
const shown = computed(() => {
  const q = search.value.trim().toLowerCase()
  return rows.value.filter(
    (r) =>
      (tab.value === 'all' || (tab.value === 'active') === r.active) &&
      (!q || `${r.name} ${r.email} ${r.phone}`.toLowerCase().includes(q)),
  )
})
const recordsLabel = computed(() => `${shown.value.length} ${shown.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Type', key: 'type', sortable: false },
  { title: 'Last Login', key: 'lastLogin', sortable: false },
  { title: 'Active', key: 'active', sortable: false },
]

// Add Staff drawer
const drawerOpen = ref(false)
const first = ref('')
const last = ref('')
const email = ref('')
const phone = ref('')
const pin = ref('')
const showPin = ref(false)
const status = ref('Active')
const STATUS_ITEMS: string[] = ['Active', 'Inactive']
const valid = computed(() => !!first.value.trim() && !!last.value.trim() && (status.value !== 'Active' || !!pin.value))
function openDrawer() {
  first.value = last.value = email.value = phone.value = pin.value = ''
  showPin.value = false
  status.value = 'Active'
  drawerOpen.value = true
}
function generatePin() {
  pin.value = String(Math.floor(100000 + Math.random() * 900000))
}
</script>

<template>
  <CurPage title="Staff" eyebrow="Retail · Staff" subtitle="Manage store staff, roles, location assignments, and POS access for POS.">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openDrawer">Add Staff</v-btn>
    </template>

    <template #tabs>
      <div class="d-flex align-center justify-space-between flex-wrap ga-3">
        <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Staff views" />
        <!-- Chrome search: no label, no message line, as live. -->
        <v-text-field v-model="search" placeholder="Search staff" aria-label="Search staff" prepend-inner-icon="search" hide-details class="staff-search" />
      </div>
    </template>

    <CurTable :headers="headers" :items="shown" title="Staff" :meta="recordsLabel" empty-text="No data available">
      <template #item.name="{ item }">
        <div class="d-flex flex-column">
          <router-link v-if="item.name" class="mp-link font-weight-bold" :to="cur(`/commerce/${accountId}/retail/associates/${item.id}`)">{{ item.name }}</router-link>
          <span v-else>{{ item.email }}</span>
          <span v-if="item.name" class="text-body-2 text-medium-emphasis">{{ item.phone ? `${item.email} · ${item.phone}` : item.email }}</span>
        </div>
      </template>
      <template #item.type="{ item }"><MpStatusChip :status="item.type" type="general" size="sm" /></template>
      <template #item.active="{ item }">
        <v-switch v-model="item.active" :disabled="!item.name" :aria-label="`Active: ${item.name || item.email}`" hide-details />
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="drawerOpen" title="Create POS Only Staff" subtitle="Create a staff member with PIN access to the Point of Sale application." size="lg">
      <MpFormGrid :cols="2">
        <v-text-field v-model="first" label="First Name *" />
        <v-text-field v-model="last" label="Last Name *" />
        <v-text-field v-model="email" label="Email" />
        <v-text-field v-model="phone" label="Phone number" />
        <v-text-field
          v-model="pin"
          label="PIN *"
          :type="showPin ? 'text' : 'password'"
          :append-inner-icon="showPin ? 'eye-off' : 'eye'"
          hint="Required when status is Active."
          persistent-hint
          @click:append-inner="showPin = !showPin"
        />
        <div><v-btn variant="text" @click="generatePin">Generate PIN</v-btn></div>
        <v-select v-model="status" :items="STATUS_ITEMS" label="Active *" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" @click="drawerOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!valid" @click="drawerOpen = false">Create Staff</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.staff-search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  margin-inline-start: auto;
}
</style>
