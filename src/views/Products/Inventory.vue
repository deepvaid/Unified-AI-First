<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCommerceStore, type InventoryItem } from '@/stores/useCommerce'
import { useRetailStore } from '@/stores/useRetail'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { downloadCsv } from '@/utils/exportCsv'
import { useToast } from '@/composables/useToast'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'

import { useRbacStore } from '@/stores/useRbac'
import { filterStockRows, stockDate, stockQuantity } from '@/commerce/stockDisplay'
import { validUnits } from '@/commerce/stocktake'
import Stocktakes from './Stocktakes.vue'

const rbac = useRbacStore()
const actor = computed(() => rbac.currentUser?.name ?? 'Merchant')
const APPROVE = 'commerce.inventory.manage'
/** Whether this person's own count posts, and who can approve everyone else's. */
const mayApprove = computed(() => rbac.effectivePermissions(rbac.currentUserId).has(APPROVE))
const approvers = computed(() => rbac.users.filter(user => user.status === 'active' && rbac.effectivePermissions(user.id).has(APPROVE)).map(user => user.name))
const counts = ref<InstanceType<typeof Stocktakes>>()
const store = useCommerceStore()
const route = useRoute()
const router = useRouter()
const search = ref('')
const { loading } = useInitialLoad()
const toast = useToast()

type InventoryView = 'list' | 'locations' | 'stocktakes' | 'movements' | 'imports'
const VIEW_TABS: { label: string; key: InventoryView }[] = [
  { label: 'All stock', key: 'list' },
  { label: 'By location', key: 'locations' },
  { label: 'Stocktakes', key: 'stocktakes' },
  { label: 'Movements', key: 'movements' },
  { label: 'Imports', key: 'imports' },
]
const view = computed<InventoryView>(() => {
  const v = route.query.view
  return v === 'stocktakes' || v === 'movements' || v === 'locations' || v === 'imports' ? v : 'list'
})
const inCount = computed(() => view.value === 'stocktakes' && store.stocktakes.some(t => t.id === route.query.count))
function setView(next: string) {
  router.replace({ query: next === 'list' ? {} : { view: next } })
}

// Locations are shared with Retail: stores and warehouses in one keyspace.
const retail = useRetailStore()
const locationOptions = computed(() => {
  const list = retail.locationList.map(({ id, name }) => ({ id, name }))
  const ids = new Set(list.map(l => l.id))
  for (const item of store.inventory) {
    for (const id of [item.locationId, ...Object.keys(item.stockByLocation)]) {
      if (!ids.has(id)) {
        ids.add(id)
        list.push({ id, name: id })
      }
    }
  }
  return list
})
const locationName = (id: string) => retail.locationName(id)
// A register sale is recorded under its staff id; a movement shows the person's name
// (staffName gives back anything that is not a staff id as it is).
const movements = computed(() => store.stockHistory.map(m => ({ ...m, actor: retail.staffName(m.actor), location: locationName(m.location), change: m.after - m.before })))
const matchingMovements = computed(() => filterStockRows(movements.value, search.value,
  m => [m.sku, m.location, m.reason, m.reference, m.actor, m.before, m.after, m.change, stockDate(m.at)]))
const matchingImports = computed(() => filterStockRows(store.inventoryImports, search.value,
  i => [i.fileName, i.reason, i.user, i.status, i.rowsChanged, stockDate(i.at)]))
const movementHeaders = [
  { title: 'When', key: 'at' }, { title: 'SKU', key: 'sku' }, { title: 'Location', key: 'location' },
  { title: 'Before', key: 'before' }, { title: 'Change', key: 'change' }, { title: 'After', key: 'after' },
  { title: 'Reason', key: 'reason' }, { title: 'Reference', key: 'reference' }, { title: 'By', key: 'actor' },
]
watch(view, () => { search.value = ''; clearAllFilters() })

// KPI breakdown — computed from live inventory slice
const kpis = computed(() => [
  { label: 'Units on hand', value: store.inventory.reduce((sum, i) => sum + i.inventory, 0).toLocaleString(), icon: 'library', color: 'primary' },
  { label: 'In Stock', value: store.inventory.filter(i => i.status === 'In Stock').length, icon: 'circle-check', color: 'success' },
  { label: 'Low Stock', value: store.inventory.filter(i => i.status === 'Low Stock').length, icon: 'alert-triangle', color: 'warning' },
  { label: 'Out of Stock', value: store.inventory.filter(i => i.status === 'Out of Stock').length, icon: 'circle-x', color: 'error' },
])

// Multi-select filters
// Status is the promoted filter: a multi-select pill in the toolbar, so the
// cut people make most often doesn't cost a trip to the drawer.
const statusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: ['In Stock', 'Low Stock', 'Out of Stock'].map((v) => ({ label: v, value: v })),
}
const statusFilter = ref<string[]>([])

const filters = ref({
  location: [] as string[],
})

const filterOptions = computed(() => ({
  location: locationOptions.value.map((l) => l.name),
}))

const filterLabels: Record<string, string> = {
  location: 'Primary location',
}

const activeFilterEntries = computed(() => {
  const entries = Object.entries(filters.value)
    .filter(([, v]) => v.length > 0)
    .map(([key, value]) => ({
      key,
      label: `${filterLabels[key]}: ${(value as string[]).join(', ')}`,
    }))
  if (statusFilter.value.length) {
    entries.unshift({ key: 'status', label: `Status: ${statusFilter.value.join(', ')}` })
  }
  return entries
})

function removeFilter(key: string) {
  if (key === 'status') {
    statusFilter.value = []
    return
  }
  filters.value[key as keyof typeof filters.value] = []
}

function clearAllFilters() {
  statusFilter.value = []
  filters.value = { location: [] }
}

const filteredInventory = computed(() => {
  const term = search.value.trim().toLowerCase()
  let items = store.inventory.filter(row => !term || (row.name + ' ' + row.sku).toLowerCase().includes(term))
  if (filters.value.location.length) items = items.filter(p => filters.value.location.includes(locationName(p.locationId)))
  if (statusFilter.value.length) items = items.filter(p => statusFilter.value.includes(p.status))
  return items
})

const headers = [
  { title: 'Product', key: 'name', sortable: true, minWidth: '260px' },
  { title: 'On hand', key: 'inventory', align: 'end' as const, sortable: true },
  { title: 'Incoming', key: 'incoming', align: 'end' as const, sortable: true, hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', hideBelow: 'sm' as const },
  { title: 'Primary location', key: 'locationId', hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
]
const { visibleHeaders } = useResponsiveTableHeaders(headers)

// ── Adjust Stock drawer ─────────────────────────────────────────────
const adjustDrawer = ref(false)
const adjustItem = ref<InventoryItem | null>(null)
const adjustMode = ref<'set' | 'delta'>('set')
const ADJUST_MODES = [
  { value: 'set', label: 'Set new count' },
  { value: 'delta', label: 'Adjust by +/−' },
]
const adjustValue = ref(0)
const adjustReason = ref('Recount')
const REASONS = ['Recount', 'Received shipment', 'Damaged / shrinkage', 'Customer return', 'Correction']

const adjustAt = ref('')
const current = computed(() => adjustItem.value ? (store.inventoryById.get(adjustItem.value.id)?.stockByLocation[adjustAt.value] ?? 0) : 0)
function openAt(id: string, location: string) {
  const item = store.inventoryById.get(id)
  if (item) openAdjust(item, location)
}
function openAdjust(item: InventoryItem, location = item.locationId) {
  adjustItem.value = item
  adjustAt.value = location
  adjustMode.value = 'set'
  adjustValue.value = current.value
  adjustReason.value = 'Recount'
  adjustDrawer.value = true
}
watch([adjustAt, adjustMode], () => { adjustValue.value = adjustMode.value === 'set' ? current.value : 0 })
const adjustPreview = computed(() => Number.isSafeInteger(adjustValue.value)
  ? adjustValue.value + (adjustMode.value === 'delta' ? current.value : 0) : NaN)
function saveAdjust() {
  if (!adjustItem.value || !store.adjustStock(adjustItem.value.id, adjustPreview.value, adjustAt.value, actor.value, adjustReason.value, undefined, adjustMode.value === 'set')) return
  toast.success('Stock adjusted')
  adjustDrawer.value = false
}

const transferDrawer = ref(false)
const transferItem = ref<InventoryItem | null>(null)
const transferFrom = ref('')
const transferTo = ref('')
const transferQty = ref(1)
const available = computed(() => transferItem.value ? store.inventoryById.get(transferItem.value.id)?.stockByLocation[transferFrom.value] ?? 0 : 0)
const transferOptions = computed(() => locationOptions.value.filter(l => l.id !== transferFrom.value))
watch(transferFrom, from => { if (transferTo.value === from) transferTo.value = '' })
function openTransfer(item: InventoryItem) {
  transferItem.value = item
  transferFrom.value = item.locationId
  transferTo.value = ''
  transferQty.value = 1
  transferDrawer.value = true
}
function saveTransfer() {
  if (!transferItem.value || !store.transferStock(transferItem.value.id, transferTo.value, transferQty.value, transferFrom.value, actor.value)) return
  toast.success(`Moved ${stockQuantity(transferQty.value, 'unit')} to ${locationName(transferTo.value)}`)
  transferDrawer.value = false
}

/** Rows for the per-location pivot: one row per SKU, one column per location. */
interface PivotRow {
  id: string
  name: string
  sku: string
  total: number
  /** One entry per location id. */
  [locationId: string]: string | number
}

const pivotRows = computed<PivotRow[]>(() =>
  filteredInventory.value.map((item) => ({
    id: item.id,
    name: item.name,
    sku: item.sku,
    total: item.inventory,
    ...Object.fromEntries(locationOptions.value.map((l) => [l.id, item.stockByLocation[l.id] ?? 0])),
  })),
)

const pivotHeaders = computed(() => [
  { title: 'Product', key: 'name', sortable: true },
  ...locationOptions.value.map((l) => ({ title: l.name, key: l.id, align: 'end' as const, sortable: true })),
  { title: 'Total', key: 'total', align: 'end' as const, sortable: true },
])

const importHeaders = [
  { title: 'File', key: 'fileName' },
  { title: 'Rows imported', key: 'rowsChanged', align: 'end' as const },
  { title: 'Reason', key: 'reason' },
  { title: 'User', key: 'user' },
  { title: 'When', key: 'at' },
  { title: 'Status', key: 'status' },
]

/** Low/none stock emphasis for a pivot cell. */
function cellClass(qty: number): string {
  if (qty === 0) return 'text-error font-weight-bold'
  if (qty < 20) return 'inventory-low font-weight-medium'
  return ''
}

// ── Export ──────────────────────────────────────────────────────────
function exportInventory() {
  if (view.value === 'imports') return downloadCsv('stock-imports', matchingImports.value, importHeaders.map(h => ({ title: h.title, value: h.key as keyof typeof store.inventoryImports[number] })))
  if (view.value === 'stocktakes') return counts.value?.exportReport()
  if (view.value === 'movements') return downloadCsv('stock-movements', matchingMovements.value, movementHeaders.map(h => ({ title: h.title, value: h.key as keyof typeof movements.value[number] })))
  downloadCsv('inventory', filteredInventory.value, [
    ...locationOptions.value.map(l => ({ title: l.name, value: (row: InventoryItem) => row.stockByLocation[l.id] ?? 0 })),
    { title: 'Product', value: 'name' },
    { title: 'SKU', value: 'sku' },
    { title: 'Total on hand', value: 'inventory' },
    { title: 'Incoming', value: 'incoming' },
    { title: 'Status', value: 'status' },
    { title: 'Primary location', value: (row: InventoryItem) => locationName(row.locationId) },
  ])
}

</script>

<template>
  <div class="d-flex flex-column gap-4">
    <MpPageHeader v-if="!inCount"
      title="Inventory"
      :subtitle="`${stockQuantity(store.inventory.length, 'SKU')} across ${stockQuantity(locationOptions.length, 'location')}`"
    >
      <template #actions>
        <v-btn variant="outlined" prepend-icon="download" class="text-none" @click="exportInventory">Export</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="clipboard-list" @click="counts?.create()">New stocktake</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs :model-value="view" :tabs="VIEW_TABS" aria-label="Inventory views" @update:model-value="setView" />
      </template>
    </MpPageHeader>

    <Stocktakes ref="counts" :visible="view === 'stocktakes'" :locations="locationOptions" :actor="actor" :may-approve="mayApprove" :approvers="approvers" />
    <v-row v-if="view === 'list' || view === 'locations'" dense>
      <v-col v-for="kpi in kpis" :key="kpi.label" cols="6" md="3">
        <MpKpiCard :label="kpi.label" :value="kpi.value" :icon="kpi.icon" :color="kpi.color" />
      </v-col>
    </v-row>

    <v-card v-if="view === 'list'" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:quick-filter-value="statusFilter"
        :quick-filter="statusQuickFilter"
        title="Inventory items" search-placeholder="Search product or SKU"
        v-model:search="search"
        :active-filters="activeFilterEntries"
        :total-count="filteredInventory.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      >
        <!-- Filter popover: `hide-details` is deliberate — these selects can never
             carry a hint or an error, and the popover is a dense surface. -->
        <template #filter-content>
          <MpFormGrid>
            <v-select
              v-model="filters.location"
              :items="filterOptions.location"
              label="Primary location"
              multiple
              chips
              closable-chips
              hide-details
              placeholder="All"
            />
          </MpFormGrid>
        </template>
      </MpDataTableToolbar>

      <MpTableSkeleton v-if="loading" :rows="8" :columns="6" />

      <v-data-table
        v-else
        :headers="visibleHeaders"
        :items="filteredInventory"
        :items-per-page="15"
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template v-slot:item.name="{ item }">
          <div class="d-flex align-center gap-3 py-2">
            <v-avatar :size="32" rounded="lg" class="border flex-shrink-0">
              <v-img v-if="item.imageUrl" :src="item.imageUrl" cover alt="" />
              <div v-else class="inventory-thumb-fallback"><v-icon size="16">image</v-icon></div>
            </v-avatar>
            <div>
              <div class="text-body-2 font-weight-medium">{{ item.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.sku }}</div>
            </div>
          </div>
        </template>

        <template v-slot:item.inventory="{ item }">
          <span class="num" :class="item.inventory === 0 ? 'text-error font-weight-bold' : item.inventory < 20 ? 'inventory-low font-weight-bold' : 'font-weight-medium'">{{ item.inventory }}</span>
        </template>

        <template v-slot:item.incoming="{ item }">
          <span v-if="item.incoming > 0" class="num text-medium-emphasis d-inline-flex align-center ga-1">
            <v-icon size="16" color="info">truck</v-icon>{{ item.incoming }}
          </span>
          <span v-else class="text-disabled">—</span>
        </template>

        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="item.status" type="stock" show-icon />
        </template>

        <template v-slot:item.locationId="{ item }">
          <div class="d-flex align-center gap-2">
            <v-icon size="16" class="text-medium-emphasis">map-pin</v-icon>
            <span class="text-body-2">{{ locationName(item.locationId) }}</span>
          </div>
        </template>

        <template v-slot:item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Inventory item actions" :itemLabel="item.name">
            <MpMenuItem icon="pencil" title="Adjust stock" @click="openAdjust(item)" />
            <MpMenuItem icon="arrow-left-right" title="Transfer stock" @click="openTransfer(item)" />
          </MpRowActionsMenu>
        </template>

        <template v-slot:no-data>
          <MpEmptyState
            :emphasis="search || activeFilterEntries.length ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="package"
            :title="search || activeFilterEntries.length ? 'No matching products' : 'No inventory items'"
            :description="search || activeFilterEntries.length ? 'Try a different search term or clear your filters.' : 'Your product inventory will appear here once products are added to your store.'"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Per-location pivot: what Retail called "Stock by location". -->
    <v-card v-else-if="view === 'locations'" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        title="Stock by location" search-placeholder="Search product or SKU"
        v-model:search="search"
        :total-count="pivotRows.length"
      />
      <MpTableSkeleton v-if="loading" :rows="8" :columns="locationOptions.length + 2" />
      <v-data-table
        v-else
        :headers="pivotHeaders"
        :items="pivotRows"
        item-value="id"
        density="comfortable"
        class="mp-table"
      >
        <template v-slot:item.name="{ item }">
          <div>
            <div class="text-body-2 font-weight-medium">{{ item.name }}</div>
            <div class="text-caption text-medium-emphasis">{{ item.sku }}</div>
          </div>
        </template>

        <template v-for="loc in locationOptions" :key="loc.id" v-slot:[`item.${loc.id}`]="{ item }">
          <v-btn variant="text" size="small" class="num" :class="cellClass(Number(item[loc.id] ?? 0))"
            :aria-label="`Adjust ${item.sku} at ${loc.name}, ${item[loc.id]} on hand`"
            @click="openAt(item.id, loc.id)">{{ item[loc.id] }}</v-btn>
        </template>

        <template v-slot:item.total="{ item }">
          <span class="num font-weight-bold">{{ item.total }}</span>
        </template>

        <template v-slot:no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="empty-products" icon="boxes" :title="search ? 'No matching products' : 'No stock to show'"
            :description="search ? 'Try another product name or SKU.' : 'Stock levels appear here once products are stocked at a location.'" />
        </template>
      </v-data-table>
    </v-card>

    <!-- Inventory history and count sheet imports. -->
    <v-card v-else-if="view === 'movements'" flat border rounded="lg">
      <MpDataTableToolbar v-model:search="search" title="Stock movements" search-placeholder="Search SKU, location or reason" :total-count="matchingMovements.length" />
      <v-data-table :headers="movementHeaders" :items="matchingMovements" class="mp-table" density="comfortable">
        <template #item.at="{ item }">{{ stockDate(item.at) }}</template>
        <template #item.change="{ item }"><strong>{{ item.change > 0 ? '+' : '' }}{{ item.change }}</strong></template>
        <template #item.reference="{ item }">
          <router-link v-if="item.reference?.startsWith('ST-')" class="mp-link" :to="{ query: { view: 'stocktakes', count: item.reference } }">{{ item.reference }}</router-link>
          <span v-else>{{ item.reference || '—' }}</span>
        </template>
        <template #no-data><MpEmptyState icon="history" :title="search ? 'No matching movements' : 'No movements yet'"
          :description="search ? 'Try another SKU, location or reason.' : 'Web orders, register sales, adjustments, transfers and posted differences appear here.'" /></template>
      </v-data-table>
    </v-card>
    <v-card v-else-if="view === 'imports'" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar title="Stock imports" v-model:search="search" search-placeholder="Search file, reason or user" :total-count="matchingImports.length">
        <template #actions>
          <v-btn color="primary" variant="outlined" prepend-icon="clipboard-list" @click="setView('stocktakes')">Go to stocktakes</v-btn>
        </template>
      </MpDataTableToolbar>
      <v-data-table
        :headers="importHeaders"
        :items="matchingImports"
        item-value="id"
        density="comfortable"
        class="mp-table"
      >
        <template v-slot:item.at="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ stockDate(item.at) }}</span>
        </template>
        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="item.status === 'completed' ? 'Completed' : item.status === 'partial' ? 'Partial' : 'Failed'" type="general" size="sm" />
        </template>
        <template v-slot:no-data>
          <MpEmptyState icon="upload" :title="search ? 'No matching imports' : 'No imports yet'"
            :description="search ? 'Try another file name, reason or user.' : 'Imported count sheets and bulk stock updates appear here.'" />
        </template>
      </v-data-table>
    </v-card>

    <!-- Adjust Stock drawer -->
    <MpDrawerWrapper
      v-model="adjustDrawer"
      title="Adjust stock"
      :subtitle="adjustItem?.name"
    >
      <MpFormGrid>
        <v-select v-model="adjustAt" label="Location" :items="locationOptions" item-title="name" item-value="id" />
        <MpFormField label="Adjustment mode">
          <MpSegmentedControl v-model="adjustMode" :items="ADJUST_MODES" ariaLabel="Adjustment mode" />
        </MpFormField>
        <v-text-field
          v-model.number="adjustValue"
          :label="adjustMode === 'set' ? 'New count' : 'Change (e.g. -5 or 20)'"
          type="number"
        />
        <v-select v-model="adjustReason" :items="REASONS" label="Reason" />
      </MpFormGrid>
      <!-- Genuine status preview tile — stays tonal; inset from the card token, not a pa-* utility. -->
      <v-card variant="tonal" color="primary" rounded="lg" class="inventory-adjust-preview d-flex align-center justify-space-between">
        <div>
          <div class="text-caption text-medium-emphasis">New on hand</div>
          <div class="text-h5 font-weight-bold">{{ validUnits(adjustPreview) ? adjustPreview : '—' }}</div>
        </div>
        <div class="text-caption text-medium-emphasis">was {{ current }}</div>
      </v-card>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="adjustDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" :disabled="!validUnits(adjustPreview) || adjustPreview === current" @click="saveAdjust">Save adjustment</v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- Transfer drawer -->
    <MpDrawerWrapper
      v-model="transferDrawer"
      title="Transfer stock"
      :subtitle="transferItem?.name"
    >
      <MpFormGrid>
        <v-select v-model="transferFrom" label="From location" :items="locationOptions" item-title="name" item-value="id" />
        <v-select v-model="transferTo" :items="transferOptions" item-title="name" item-value="id" label="To location *" prepend-inner-icon="map-pin" />
        <v-text-field v-model.number="transferQty" label="Quantity" type="number" min="1" :max="available" :hint="`${stockQuantity(available, 'unit')} on hand at ${locationName(transferFrom)}`" persistent-hint />
      </MpFormGrid>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="transferDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="arrow-left-right" :disabled="!transferTo || !validUnits(transferQty) || !transferQty || transferQty > available" @click="saveTransfer">Transfer</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>
</template>

<style scoped>
.inventory-thumb-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

/* Warm soft-surface ink, not the raw warning hue — low-stock counts have to pass on white. */
.inventory-low {
  color: var(--warn-ink);
}

.inventory-adjust-preview {
  padding: var(--mp-component-card-padding);
}
</style>
