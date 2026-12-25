<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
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
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'

import { useStockApproval } from '@/composables/useStockApproval'
import { filterStockRows, stockDate, stockQuantity } from '@/commerce/stockDisplay'
import { validUnits } from '@/commerce/stocktake'
import AdjustStockDrawer from '@/components/products/AdjustStockDrawer.vue'
import Stocktakes, { COUNT_HEADERS } from './Stocktakes.vue'

const { actor, mayApprove, approvers } = useStockApproval()
const counts = ref<InstanceType<typeof Stocktakes>>()
const store = useCommerceStore()
const route = useRoute()
const { own, inventory, stocktakes, stockHistory, inventoryImports } = useAccountRecords(() => String(route.params.accountId ?? '2000290'))
const router = useRouter()
const search = ref('')
const { loading } = useInitialLoad()
const toast = useToast()

type InventoryView = 'list' | 'locations' | 'stocktakes' | 'movements' | 'imports'
const toApprove = computed(() => (mayApprove.value ? stocktakes.value.filter(t => t.status === 'Awaiting approval').length : 0))
const tabs = computed<{ label: string; key: InventoryView }[]>(() => [
  { label: 'All stock', key: 'list' },
  { label: 'By location', key: 'locations' },
  { label: toApprove.value ? `Stocktakes (${toApprove.value} to approve)` : 'Stocktakes', key: 'stocktakes' },
  { label: 'Movements', key: 'movements' },
  { label: 'Imports', key: 'imports' },
])
const view = computed<InventoryView>(() => {
  const v = route.query.view
  return v === 'stocktakes' || v === 'movements' || v === 'locations' || v === 'imports' ? v : 'list'
})
const inCount = computed(() => view.value === 'stocktakes' && stocktakes.value.some(t => t.id === route.query.count))
function setView(next: string) {
  router.replace({ query: next === 'list' ? {} : { view: next } })
}

// Locations are shared with Retail: stores and warehouses in one keyspace.
const retail = useRetailStore()
const locationOptions = computed(() => {
  const list = retail.locationList.map(({ id, name }) => ({ id, name }))
  const ids = new Set(list.map(l => l.id))
  for (const item of inventory.value) {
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
const movements = computed(() => stockHistory.value.map(m => ({ ...m, actor: retail.staffName(m.actor), location: locationName(m.location), change: m.after - m.before })))
const matchingMovements = computed(() => filterStockRows(movements.value, search.value,
  m => [m.sku, m.location, m.reason, m.reference, m.actor, m.before, m.after, m.change, stockDate(m.at)]))
const matchingImports = computed(() => filterStockRows(inventoryImports.value, search.value,
  i => [i.fileName, i.reason, i.user, i.status, i.rowsChanged, stockDate(i.at)]))
const movementHeaders = [
  { title: 'When', key: 'at', hideBelow: 'sm' as const }, { title: 'SKU', key: 'sku' }, { title: 'Location', key: 'location', hideBelow: 'sm' as const },
  { title: 'Before', key: 'before', hideBelow: 'sm' as const }, { title: 'Change', key: 'change' }, { title: 'After', key: 'after' },
  { title: 'Reason', key: 'reason', hideBelow: 'sm' as const }, { title: 'Reference', key: 'reference', hideBelow: 'lg' as const }, { title: 'By', key: 'actor', hideBelow: 'lg' as const },
]
const { visibleHeaders: movementVisibleHeaders, isVisible: movementColumnShows } = useResponsiveTableHeaders(movementHeaders)
const { isVisible: countColumnShows } = useResponsiveTableHeaders(COUNT_HEADERS)
watch(view, () => { search.value = ''; clearAllFilters() })
/** An account someone signed up for starts with nothing in stock, counted or moved: no tiles, tabs or filters over nothing. */
const none = computed(() => own.value && !inventory.value.length)
const noRecords = computed(() => none.value && !stocktakes.value.length && !stockHistory.value.length && !inventoryImports.value.length)
const unmoved = computed(() => own.value && !stockHistory.value.length)
const unimported = computed(() => own.value && !inventoryImports.value.length)
/** There is something on this tab to export. */
const exportable = computed(() => !own.value || !!{ list: inventory.value, locations: inventory.value, stocktakes: stocktakes.value, movements: stockHistory.value, imports: inventoryImports.value }[view.value].length)

// KPI breakdown — computed from live inventory slice
const kpis = computed(() => [
  { label: 'Units on hand', value: inventory.value.reduce((sum, i) => sum + i.inventory, 0).toLocaleString(), icon: 'library', color: 'primary' },
  { label: 'SKUs in stock', value: inventory.value.filter(i => i.status === 'In Stock').length, icon: 'circle-check', color: 'success' },
  { label: 'SKUs low on stock', value: inventory.value.filter(i => i.status === 'Low Stock').length, icon: 'alert-triangle', color: 'warning' },
  { label: 'SKUs out of stock', value: inventory.value.filter(i => i.status === 'Out of Stock').length, icon: 'circle-x', color: 'error' },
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
  let items = inventory.value.filter(row => !term || (row.name + ' ' + row.sku).toLowerCase().includes(term))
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
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

// ── Adjust stock, transfer stock ────────────────────────────────────
const adjusting = ref(false)
const adjustItem = ref('')
const adjustAt = ref('')
function openAdjust(id: string, location: string) {
  adjustItem.value = id
  adjustAt.value = location
  adjusting.value = true
}

// A transfer takes stock off one location with nobody at the other to say it arrived, so only
// people who can approve taking stock off are offered it.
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
  imageUrl: string
  total: number
  /** One entry per location id. */
  [locationId: string]: string | number
}

const pivotRows = computed<PivotRow[]>(() =>
  filteredInventory.value.map((item) => ({
    id: item.id,
    name: item.name,
    sku: item.sku,
    imageUrl: item.imageUrl ?? '',
    total: item.inventory,
    ...Object.fromEntries(locationOptions.value.map((l) => [l.id, item.stockByLocation[l.id] ?? 0])),
  })),
)

// On a phone the product gives way, so the first locations are in view beside it.
const { xs } = useDisplay()
const pivotHeaders = computed(() => [
  { title: 'Product', key: 'name', sortable: true, minWidth: xs.value ? '160px' : '260px' },
  ...locationOptions.value.map((l) => ({ title: l.name, key: l.id, align: 'end' as const, sortable: true })),
  { title: 'Total', key: 'total', align: 'end' as const, sortable: true },
])

const importHeaders = [
  { title: 'File', key: 'fileName' },
  { title: 'Rows imported', key: 'rowsChanged', align: 'end' as const },
  { title: 'Reason', key: 'reason', hideBelow: 'sm' as const },
  { title: 'User', key: 'user', hideBelow: 'sm' as const },
  { title: 'When', key: 'at', hideBelow: 'sm' as const },
  { title: 'Status', key: 'status', hideBelow: 'sm' as const },
]
const { visibleHeaders: importVisibleHeaders, isVisible: importColumnShows } = useResponsiveTableHeaders(importHeaders)

const importStatus = (status: string) => (status === 'completed' ? 'Completed' : status === 'partial' ? 'Partial' : 'Failed')

/** Low/none stock emphasis for a pivot cell. */
function cellClass(qty: number): string {
  if (qty === 0) return 'text-medium-emphasis'
  if (qty < 20) return 'inventory-low font-weight-medium'
  return ''
}

// ── Export ──────────────────────────────────────────────────────────
function exportInventory() {
  if (view.value === 'imports') return downloadCsv('stock-imports', matchingImports.value, importHeaders.map(h => ({ title: h.title, value: h.key as keyof typeof inventoryImports.value[number] })))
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
      :subtitle="none ? undefined : `${stockQuantity(inventory.length, 'SKU')} across ${stockQuantity(locationOptions.length, 'location')}`"
    >
      <template #actions>
        <v-btn v-if="exportable" variant="outlined" prepend-icon="download" class="text-none" @click="exportInventory">Export</v-btn>
        <v-btn v-if="!none" color="primary" variant="flat" prepend-icon="clipboard-list" @click="counts?.create()">New stocktake</v-btn>
      </template>
      <template v-if="!noRecords" #tabs>
        <MpFilterTabs :model-value="view" :tabs="tabs" aria-label="Inventory views" @update:model-value="setView" />
      </template>
    </MpPageHeader>

    <Stocktakes ref="counts" :visible="view === 'stocktakes'" :locations="locationOptions" :actor="actor" :may-approve="mayApprove" :approvers="approvers" :shows="countColumnShows" />
    <v-row v-if="!none && (view === 'list' || view === 'locations')" dense>
      <v-col v-for="kpi in kpis" :key="kpi.label" cols="6" md="3">
        <MpKpiCard :label="kpi.label" :value="kpi.value" :icon="kpi.icon" :color="kpi.color" />
      </v-col>
    </v-row>

    <v-card v-if="view === 'list'" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!none"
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
        :hide-default-header="none"
        :hide-default-footer="none"
        :items-per-page="15"
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template v-slot:item.name="{ item }">
          <div class="d-flex align-center gap-3 py-2">
            <v-avatar :size="40" rounded="lg" class="border flex-shrink-0">
              <v-img v-if="item.imageUrl" :src="item.imageUrl" cover alt="" />
              <div v-else class="inventory-thumb-fallback"><v-icon size="16">image</v-icon></div>
            </v-avatar>
            <div>
              <div class="text-body-2 font-weight-medium">{{ item.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.sku }}</div>
              <!-- What has no room for its own column is said here. -->
              <MpStatusChip v-if="!isVisible('status')" :status="item.status" type="stock" size="sm" show-icon class="mt-1" />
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
            <MpMenuItem icon="pencil" title="Adjust stock" @click="openAdjust(item.id, item.locationId)" />
            <MpMenuItem v-if="mayApprove" icon="arrow-left-right" title="Transfer stock" @click="openTransfer(item)" />
          </MpRowActionsMenu>
        </template>

        <template v-slot:no-data>
          <MpEmptyState
            :emphasis="search || activeFilterEntries.length ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="package"
            :title="search || activeFilterEntries.length ? 'No matching products' : 'No inventory items'"
            :description="search || activeFilterEntries.length ? 'Try a different search term or clear your filters.' : 'Your product inventory will appear here once products are added to your store.'"
            :action-label="none ? 'New product' : undefined"
            action-icon="plus"
            @action="router.push({ name: 'ProductNew', params: { accountId: route.params.accountId } })"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Per-location pivot: what Retail called "Stock by location". -->
    <v-card v-else-if="view === 'locations'" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!none"
        title="Stock by location" search-placeholder="Search product or SKU"
        v-model:search="search"
        :total-count="pivotRows.length"
      />
      <MpTableSkeleton v-if="loading" :rows="8" :columns="locationOptions.length + 2" />
      <v-data-table
        v-else
        :headers="pivotHeaders"
        :items="pivotRows"
        :hide-default-header="none"
        :hide-default-footer="none"
        item-value="id"
        density="comfortable"
        class="mp-table inventory-pivot"
      >
        <template v-slot:item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <v-avatar v-if="!xs" :size="40" rounded="lg" class="border flex-shrink-0">
              <v-img v-if="item.imageUrl" :src="item.imageUrl" cover alt="" />
              <div v-else class="inventory-thumb-fallback"><v-icon size="16">image</v-icon></div>
            </v-avatar>
            <div>
              <div class="text-body-2 font-weight-medium">{{ item.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.sku }}</div>
            </div>
          </div>
        </template>

        <template v-for="loc in locationOptions" :key="loc.id" v-slot:[`item.${loc.id}`]="{ item }">
          <v-btn variant="text" size="small" class="num" :class="cellClass(Number(item[loc.id] ?? 0))"
            :aria-label="`Adjust ${item.sku} at ${loc.name}, ${item[loc.id]} on hand`"
            @click="openAdjust(item.id, loc.id)">{{ item[loc.id] }}</v-btn>
        </template>

        <template v-slot:item.total="{ item }">
          <span v-if="item.total" class="num font-weight-bold">{{ item.total }}</span>
          <span v-else class="text-body-2 text-medium-emphasis text-no-wrap">Out of stock</span>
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
      <MpDataTableToolbar v-if="!unmoved" v-model:search="search" title="Stock movements" search-placeholder="Search SKU, location or reason" :total-count="matchingMovements.length" />
      <v-data-table :headers="movementVisibleHeaders" :items="matchingMovements" :hide-default-header="unmoved" :hide-default-footer="unmoved" class="mp-table" density="comfortable">
        <template #item.at="{ item }">{{ stockDate(item.at) }}</template>
        <template #item.sku="{ item }">
          {{ item.sku }}
          <!-- What has no room for its own column is said here. -->
          <div v-if="!movementColumnShows('actor')" class="text-caption text-medium-emphasis">
            <div v-if="!movementColumnShows('location')">{{ item.location }}</div>
            <div v-if="item.reference || !movementColumnShows('reason')"><template v-if="!movementColumnShows('reason')">{{ item.reason }}<template v-if="item.reference"> · </template></template><template v-if="item.reference"><router-link v-if="item.reference.startsWith('ST-')" class="mp-link" :to="{ query: { view: 'stocktakes', count: item.reference } }">{{ item.reference }}</router-link><template v-else>{{ item.reference }}</template></template></div>
            <div><template v-if="!movementColumnShows('at')">{{ stockDate(item.at) }} · </template>{{ item.actor }}</div>
          </div>
        </template>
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
      <MpDataTableToolbar v-if="!unimported" title="Stock imports" v-model:search="search" search-placeholder="Search file, reason or user" :total-count="matchingImports.length">
        <template #actions>
          <v-btn color="primary" variant="outlined" prepend-icon="clipboard-list" @click="setView('stocktakes')">Go to stocktakes</v-btn>
        </template>
      </MpDataTableToolbar>
      <v-data-table
        :headers="importVisibleHeaders"
        :items="matchingImports"
        :hide-default-header="unimported"
        :hide-default-footer="unimported"
        item-value="id"
        density="comfortable"
        class="mp-table"
      >
        <template v-slot:item.fileName="{ item }">
          <span :class="{ 'text-break': !importColumnShows('status') }">{{ item.fileName }}</span>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!importColumnShows('at')" class="text-caption text-medium-emphasis">{{ item.reason }} · {{ item.user }} · {{ stockDate(item.at) }}</div>
          <div v-if="!importColumnShows('status')" class="mt-1"><MpStatusChip :status="importStatus(item.status)" type="general" size="sm" /></div>
        </template>
        <template v-slot:item.at="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ stockDate(item.at) }}</span>
        </template>
        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="importStatus(item.status)" type="general" size="sm" />
        </template>
        <template v-slot:no-data>
          <MpEmptyState icon="upload" :title="search ? 'No matching imports' : 'No imports yet'"
            :description="search ? 'Try another file name, reason or user.' : 'Imported count sheets and bulk stock updates appear here.'" />
        </template>
      </v-data-table>
    </v-card>

    <AdjustStockDrawer v-model="adjusting" :item-id="adjustItem" :location="adjustAt" :locations="locationOptions" :actor="actor" :may-approve="mayApprove" :approvers="approvers" />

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

/* A column for every location: the closer cell inset leaves the product its room. */
.inventory-pivot :deep(:is(th, td)) {
  padding-inline: var(--mp-component-table-cellPaddingInlineCompact) !important;
}

.inventory-pivot :deep(:is(th, td):first-child) {
  padding-inline-start: var(--mp-component-table-cellPaddingInline) !important;
}

.inventory-pivot :deep(:is(th, td):last-child) {
  padding-inline-end: var(--mp-component-table-cellPaddingInline) !important;
}

/* Warm soft-surface ink, not the raw warning hue — low-stock counts have to pass on white. */
.inventory-low {
  color: var(--warn-ink);
}
</style>
