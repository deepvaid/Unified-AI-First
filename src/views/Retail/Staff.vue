<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import { useRetailStore } from '@/stores/useRetail'
import { useCommerceStore } from '@/stores/useCommerce'
import type { StaffMember, StaffRole } from '@/stores/useRetail'
import { STAFF_ROLE_LABELS } from '@/stores/useRetail'
import { formatAgo } from '@/composables/useRelativeTime'
import { localDateKey } from '@/utils/localDate'
import { useToast } from '@/composables/useToast'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'
import { inControlCell } from '@/utils/rowClick'
import { downloadCsv } from '@/utils/exportCsv'

const store = useRetailStore()
const commerce = useCommerceStore()
/** Today's date as the orders hold it, for "Transactions today" (it counted every sale on record). */
const todayKey = localDateKey(new Date())
const toast = useToast()
function showToast(message: string) { toast.info(message) }

/* ── Filter tabs ───────────────────────────────────────────────── */
const activeTab = ref('all')

const tabCounts = computed(() => ({
  all: store.staffList.length,
  active: store.staffList.filter((a) => a.active).length,
  inactive: store.staffList.filter((a) => !a.active).length,
}))

const tabs = computed(() => [
  { label: 'All',      key: 'all',      count: tabCounts.value.all },
  { label: 'Active',   key: 'active',   count: tabCounts.value.active },
  { label: 'Inactive', key: 'inactive', count: tabCounts.value.inactive },
])

/* ── Table ─────────────────────────────────────────────────────── */
const search = ref('')
const filtering = computed(() => Boolean(search.value) || activeTab.value !== 'all')
function clearFilters() {
  search.value = ''
  activeTab.value = 'all'
}
const selectedRows = ref<string[]>([])

const tableHeaders = [
  { title: 'Name',       key: 'name',       sortable: true },
  { title: 'Role',       key: 'role',       sortable: true, width: 180, hideBelow: 'sm' as const },
  { title: 'Locations',  key: 'locationIds', sortable: false, width: 260, hideBelow: 'sm' as const },
  { title: 'PIN',        key: 'pinSet',     sortable: false, width: 80, hideBelow: 'sm' as const },
  { title: 'Last login', key: 'lastLoginAt', sortable: true, width: 140, nowrap: true, hideBelow: 'md' as const },
  { title: 'Active',     key: 'active',     sortable: false, width: 90 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(tableHeaders)

const rows = computed(() => {
  let list = store.staffList
  if (activeTab.value === 'active') list = list.filter((a) => a.active)
  if (activeTab.value === 'inactive') list = list.filter((a) => !a.active)
  return list
})
// Searched by every column, also the ones a narrow table leaves out.
const shownRows = computed(() => matchingRows(rows.value, tableHeaders, search.value))

const lastLogin = (a: StaffMember) => (a.lastLoginAt ? formatAgo(a.lastLoginAt) : 'Never')

function exportStaff() {
  downloadCsv('staff', shownRows.value, [
    { title: 'Name', value: 'name' },
    { title: 'Role', value: (a) => STAFF_ROLE_LABELS[a.role] },
    { title: 'Locations', value: (a) => a.locationIds.map(store.locationName).join('; ') },
    { title: 'PIN set', value: (a) => (a.pinSet ? 'Yes' : 'No') },
    { title: 'Last login', value: 'lastLoginAt' },
    { title: 'Active', value: (a) => (a.active ? 'Yes' : 'No') },
  ])
}

const ROLE_COLOR: Record<StaffRole, string> = {
  staff: 'default',
  senior_staff: 'primary',
  manager: 'info',
  admin: 'warning',
}

/* ── Detail / edit drawer ──────────────────────────────────────── */
const editDrawer = ref(false)
const selectedStaff = ref<StaffMember | null>(null)
const editForm = ref({ name: '', role: 'staff' as StaffRole, locationIds: [] as string[] })

function openEdit(item: StaffMember) {
  selectedStaff.value = item
  editForm.value = { name: item.name, role: item.role, locationIds: [...item.locationIds] }
  editSubmitted.value = false
  editDrawer.value = true
}

const editSubmitted = ref(false)
const editNameValid = computed(() => editForm.value.name.trim().length > 0)

function saveStaffMember() {
  editSubmitted.value = true
  if (!editNameValid.value) return
  const { name, role, locationIds } = editForm.value
  store.updateStaff(selectedStaff.value!.id, { name: name.trim(), role, locationIds })
  showToast(`${name.trim()} saved`)
  editDrawer.value = false
}

/* ── Add drawer ────────────────────────────────────────────────── */
const addDrawer = ref(false)
const addForm = ref({ name: '', role: 'staff' as StaffRole, locationIds: [] as string[] })

const addSubmitted = ref(false)
const addNameValid = computed(() => addForm.value.name.trim().length > 0)
watch(addDrawer, (open) => { if (open) addSubmitted.value = false })

function saveNewStaffMember() {
  addSubmitted.value = true
  if (!addNameValid.value) return
  store.addStaff({ ...addForm.value, name: addForm.value.name.trim() })
  showToast(`${addForm.value.name.trim()} added`)
  addDrawer.value = false
  addForm.value = { name: '', role: 'staff', locationIds: [] }
}

/* ── Access ────────────────────────────────────────────────────── */
function toggleActive(item: StaffMember) {
  store.toggleStaffActive(item.id)
  showToast(`${item.name} ${item.active ? 'activated' : 'deactivated'}`)
}

function resetPin(item: StaffMember) {
  store.resetPin(item.id)
  showToast(`${item.name} chooses a new PIN at the next sign-in`)
}

function people(count: number) {
  return `${count} staff member${count === 1 ? '' : 's'}`
}
function bulkDeactivate() {
  const chosen = store.staffList.filter((a) => a.active && selectedRows.value.includes(a.id))
  for (const a of chosen) store.toggleStaffActive(a.id)
  showToast(`${people(chosen.length)} deactivated`)
  selectedRows.value = []
}
function bulkResetPins() {
  for (const id of selectedRows.value) store.resetPin(id)
  showToast(`PIN reset for ${people(selectedRows.value.length)}`)
  selectedRows.value = []
}

const ROLE_ITEMS = Object.entries(STAFF_ROLE_LABELS).map(([v, t]) => ({ value: v, title: t }))
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Staff"
      subtitle="Manage store staff — their roles, location assignments, and POS access."
    >
      <template #actions>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="user-plus" @click="addDrawer = true">
          Add staff member
        </v-btn>
      </template>
    </MpPageHeader>

    <MpFilterTabs v-model="activeTab" :tabs="tabs" />

    <v-card flat border rounded="lg" class="retail-widget-card d-flex flex-column">
      <MpDataTableToolbar v-model:search="search" search-placeholder="Search staff…">
        <template #actions>
          <v-btn variant="outlined" class="text-none" prepend-icon="download" @click="exportStaff">
            Export
          </v-btn>
        </template>
      </MpDataTableToolbar>

      <v-data-table
        v-model="selectedRows"
        :headers="visibleHeaders"
        :items="shownRows"
        :search="search"
        no-filter
        item-value="id"
        hover
        show-select
        density="comfortable"
        :items-per-page="25"
        class="retail-clickable-rows"
        @click:row="(e: Event, { item }: { item: StaffMember }) => { if (!inControlCell(e)) openEdit(item) }"
      >
        <!-- Labelled select boxes (WCAG W-04). aria-checked is dropped: Vuetify's "mixed" is invalid on a native checkbox. -->
        <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
          <v-checkbox-btn
            :model-value="allSelected"
            :indeterminate="someSelected && !allSelected"
            :aria-checked="undefined"
            aria-label="Select all rows"
            @update:model-value="selectAll(!allSelected)"
          />
        </template>
        <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
          <v-checkbox-btn
            :model-value="isSelected(internalItem)"
            :aria-label="`Select ${internalItem.raw.name}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <template #item.name="{ item }">
          <div class="d-flex align-center ga-3">
            <v-avatar size="30" color="primary">
              <span class="text-caption font-weight-bold">
                {{ item.name.split(' ').map((n) => n[0]).join('') }}
              </span>
            </v-avatar>
            <div>
              <span class="font-weight-medium text-no-wrap">{{ item.name }}</span>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!isVisible('role')" class="text-caption text-medium-emphasis">{{ STAFF_ROLE_LABELS[item.role] }}</div>
              <div v-if="!isVisible('locationIds')" class="text-caption text-medium-emphasis">{{ item.locationIds.map(store.locationName).join(', ') }}</div>
              <div v-if="!isVisible('lastLoginAt')" class="text-caption text-medium-emphasis text-no-wrap">{{ lastLogin(item) === 'Never' ? 'Never logged in' : `Last login ${lastLogin(item)}` }}</div>
            </div>
          </div>
        </template>

        <template #item.role="{ item }">
          <v-chip size="x-small" variant="tonal" :color="ROLE_COLOR[item.role]" class="font-weight-medium text-capitalize">
            {{ STAFF_ROLE_LABELS[item.role] }}
          </v-chip>
        </template>

        <template #item.locationIds="{ item }">
          <div class="d-flex flex-wrap ga-1">
            <v-chip
              v-for="locId in item.locationIds"
              :key="locId"
              size="x-small"
              variant="tonal"
              color="default"
            >{{ store.locationName(locId) }}</v-chip>
          </div>
        </template>

        <template #item.pinSet="{ item }">
          <v-icon
            :color="item.pinSet ? 'success' : 'error'"
            :title="item.pinSet ? 'PIN set' : 'No PIN'"
            size="18"
          >
            {{ item.pinSet ? 'shield-check' : 'shield-alert' }}
          </v-icon>
        </template>

        <template #item.lastLoginAt="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ lastLogin(item) }}</span>
        </template>

        <template #item.active="{ item }">
          <!-- Table-cell control: density and detail suppression are deliberate here. -->
          <v-switch
            :model-value="item.active"
            :aria-label="`${item.name} active`"
            hide-details
            density="compact"
            @click.stop
            @update:model-value="toggleActive(item)"
          />
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="filtering ? 'default' : 'prominent'"
            illustration="empty-contacts"
            icon="users"
            :title="filtering ? 'No staff match' : 'No staff'"
            :description="filtering ? 'Try another status or search.' : 'Add your first staff member to enable POS access.'"
            :action-label="filtering ? 'Clear filters' : undefined"
            action-icon="x"
            @action="clearFilters"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Floating bulk bar -->
    <MpFloatingBulkBar :count="selectedRows.length" @clear="selectedRows = []">
      <v-btn variant="tonal" class="text-none" prepend-icon="power" color="warning" @click="bulkDeactivate">
        Deactivate
      </v-btn>
      <v-btn variant="tonal" class="text-none" prepend-icon="key-round" @click="bulkResetPins">
        Reset PINs
      </v-btn>
    </MpFloatingBulkBar>

    <!-- Edit staff drawer -->
    <MpDrawerWrapper
      v-model="editDrawer"
      :title="selectedStaff?.name ?? 'Staff member'"
      subtitle="Edit role, locations, and access"
    >
      <MpFormGrid>
        <v-text-field
          v-model="editForm.name"
          label="Full name *"
          :error="editSubmitted && !editNameValid"
          :error-messages="editSubmitted && !editNameValid ? ['Full name is required'] : []"
        />
        <v-select
          v-model="editForm.role"
          label="Role"
          :items="ROLE_ITEMS"
        />
        <v-select
          v-model="editForm.locationIds"
          label="Locations"
          :items="store.locationList.map((l) => ({ title: l.name, value: l.id }))"
          multiple
          chips
          closable-chips
        />

        <!-- Security section -->
        <MpFormSection title="Security" />
        <div class="d-flex align-center ga-3">
          <v-icon size="18" class="text-medium-emphasis">key-round</v-icon>
          <div class="flex-grow-1">
            <div class="text-body-2 font-weight-medium">POS PIN</div>
            <div class="text-caption text-medium-emphasis">
              {{ selectedStaff?.pinSet ? 'PIN is set. After a reset they choose a new one at the next sign-in.' : 'No PIN set. They choose one at the next sign-in.' }}
            </div>
          </div>
          <v-btn v-if="selectedStaff?.pinSet" size="small" variant="tonal" class="text-none" @click="resetPin(selectedStaff)">Reset PIN</v-btn>
        </div>

        <!-- Activity preview -->
        <MpFormSection title="Recent activity" />
        <div class="d-flex flex-column ga-1">
          <div class="text-body-2 text-medium-emphasis">
            Last login: {{ selectedStaff ? lastLogin(selectedStaff) : '—' }}
          </div>
          <div class="text-body-2 text-medium-emphasis">
            Transactions today: {{ commerce.posOrders.filter((o) => o.pos?.staffId === selectedStaff?.id && o.date === todayKey).length }}
          </div>
        </div>
      </MpFormGrid>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="editDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveStaffMember">Save</v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- Add staff member drawer -->
    <MpDrawerWrapper v-model="addDrawer" title="Add staff member" subtitle="Grant POS access to a new team member">
      <MpFormGrid>
        <v-text-field
          v-model="addForm.name"
          label="Full name *"
          placeholder="e.g. Sam Reid"
          :error="addSubmitted && !addNameValid"
          :error-messages="addSubmitted && !addNameValid ? ['Full name is required'] : []"
        />
        <v-select
          v-model="addForm.role"
          label="Role"
          :items="ROLE_ITEMS"
        />
        <v-select
          v-model="addForm.locationIds"
          label="Assign to locations"
          :items="store.locationList.map((l) => ({ title: l.name, value: l.id }))"
          multiple
          chips
          closable-chips
        />
        <div class="d-flex align-center ga-2">
          <v-icon size="16" color="info">info</v-icon>
          <span class="text-body-2 text-medium-emphasis">They choose a PIN the first time they sign in at a register.</span>
        </div>
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="addDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveNewStaffMember">Add staff member</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>
</template>

<style scoped lang="scss">
.retail-clickable-rows {
  cursor: pointer;
}
</style>
