<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductExtrasStore, type Reservation } from '@/stores/useProductExtras'
import { useCommerceStore, WAREHOUSE_LOCATIONS } from '@/stores/useCommerce'
import { useRetailStore } from '@/stores/useRetail'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { locations } from '@/commerce/stockLocations'
import { fulfillmentNumber } from '@/commerce/fulfillment'
import { availableToHold } from '@/commerce/reservations'
import { useToast } from '@/composables/useToast'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'

/**
 * Inventory reservations — units held back from available stock per location,
 * either automatically against an order or manually. Rebuilt from UAT
 * `/inventory/reservations`; see docs/rebuild/inventory-reservations/.
 */
const store = useProductExtrasStore()
const commerce = useCommerceStore()
const retail = useRetailStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const accountId = computed(() => String(route.params.accountId))
const { own, inventory, orderHolds } = useAccountRecords(accountId)
const orderPath = (orderId: number) => `/commerce/${accountId.value}/orders/${orderId}`

interface Row {
  id: string
  itemId: string
  item: string
  sku: string
  imageUrl?: string
  location: string
  description: string
  qty: number
  /** Units already off the stock count: a store order took them as it was placed. */
  offCount: boolean
  order?: { id: number; number: string; fulfillmentId: number }
  manual?: Reservation
}

/** A product's stock record goes by another id once its SKU changes or it gets sizes: its holds go with it. */
const productOf = (itemId: string) => /^product-\d+-/.exec(itemId)?.[0]
const itemOfProduct = computed(() => new Map(commerce.inventory.map((row) => [productOf(row.id), row] as const).reverse()))
function stockOf(itemId: string) {
  const product = productOf(itemId)
  return commerce.inventoryById.get(itemId) ?? (product ? itemOfProduct.value.get(product) : undefined)
}

/** Held by hand, then what each open order holds until it ships. */
const rows = computed<Row[]>(() => [
  ...store.reservations.flatMap((manual): Row[] => {
    const stock = stockOf(manual.itemId)
    return stock ? [{
      id: `manual-${manual.id}`, itemId: stock.id, item: stock.name, sku: stock.sku, imageUrl: stock.imageUrl,
      location: manual.location, description: manual.description, qty: manual.qty, offCount: false, manual,
    }] : []
  }),
  ...orderHolds.value.map(({ row: stock, location, qty, offCount, orderId, orderNumber, fulfillmentId }): Row => ({
    id: `${orderId}-${stock.id}-${location}`, itemId: stock.id, item: stock.name, sku: stock.sku, imageUrl: stock.imageUrl,
    location, description: `Until ${fulfillmentNumber(fulfillmentId)} ships`, qty, offCount,
    order: { id: orderId, number: orderNumber, fulfillmentId },
  })),
])
const orderLabel = (row: Row) => row.order?.number ?? 'Manual hold'

/** Items that keep a stock count of their own; a kit made to order is held as its parts. */
const items = computed(() => inventory.value.filter((row) => !row.fromParts))
/** An account someone signed up for with no stock yet has nothing to hold back: a product comes first. */
const nothingToHold = computed(() => own.value && !items.value.length)
/** Every place stock is kept at, the ones only a product's own form names too. */
const placeName = (id: string) => locations.find((l) => l.id === id)?.name ?? id
const places = computed(() => [...new Set([
  ...(own.value ? [] : WAREHOUSE_LOCATIONS), ...(own.value ? retail.locationList : locations).map((l) => l.name), ...items.value.flatMap((row) => Object.keys(row.stockByLocation).map(placeName)),
])])

// Location is the promoted filter: a multi-select pill in the toolbar rather
// than a single-value select, so several values can be compared at once.
const locationQuickFilter = computed(() => ({
  key: 'location',
  label: 'Location',
  options: places.value.map((v) => ({ label: v, value: v })),
}))
const locationFilter = ref<string[]>([])
const search = ref('')

const headers = [
  { title: 'Item', key: 'item', sortable: true, minWidth: '240px' },
  { title: 'SKU', key: 'sku', sortable: true, hideBelow: 'lg' as const },
  { title: 'Order', key: 'order', sortable: false, hideBelow: 'md' as const },
  { title: 'Location', key: 'location', sortable: true, hideBelow: 'sm' as const },
  { title: 'Description', key: 'description', hideBelow: 'lg' as const },
  { title: 'Qty', key: 'qty', align: 'end' as const, sortable: true },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 56 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return rows.value.filter((r) => {
    const byLocation = !locationFilter.value.length || locationFilter.value.includes(r.location)
    const byTerm = !term
      || r.item.toLowerCase().includes(term)
      || r.sku.toLowerCase().includes(term)
      || r.description.toLowerCase().includes(term)
      || orderLabel(r).toLowerCase().includes(term)
    return byLocation && byTerm
  })
})

const totalHeld = computed(() => filtered.value.reduce((sum, r) => sum + r.qty, 0))

const locationFilterEntries = computed(() =>
  !locationFilter.value.length ? [] : [{ key: 'location', label: `Location: ${locationFilter.value.join(', ')}` }],
)

// ── Create / edit dialog ────────────────────────────────────────────
const dialog = ref(false)
const editingId = ref<number | null>(null)
const saving = ref(false)
const form = ref<{ itemId: string; location: string | null; qty: string; description: string }>({
  itemId: '', location: null, qty: '1', description: '',
})
const snapshot = ref('')
const guard = ref(false)

const variantOptions = computed(() =>
  items.value.map((row) => ({ title: `${row.name} (${row.sku})`, value: row.id })),
)

const selectedItem = computed(() => commerce.inventoryById.get(form.value.itemId))

/** The item's count at a place, as Inventory shows it, and what is not held there yet. The hold being edited is left out. */
function stockAt(place: string) {
  const inStock = Object.entries(selectedItem.value?.stockByLocation ?? {}).reduce((sum, [id, units]) => sum + (placeName(id) === place ? units : 0), 0)
  const holds = rows.value.filter((r) => r.itemId === form.value.itemId && r.location === place && (!r.manual || r.manual.id !== editingId.value))
  return { inStock, available: availableToHold(inStock, holds) }
}
const stockHere = computed(() => stockAt(form.value.location ?? ''))

/** Where the item can be held, the place with the most of it first. */
const locationOptions = computed(() =>
  places.value
    .map((name) => ({ title: name, value: name, available: stockAt(name).available }))
    .sort((a, b) => b.available - a.available)
    .map(({ title, value, available }) => ({ title, value, props: { subtitle: `${available.toLocaleString()} available` } })),
)

const showSummary = computed(() => Boolean(selectedItem.value && form.value.location))

const qtyNumber = computed(() => Number(form.value.qty))
const qtyError = computed(() => {
  if (!form.value.qty.trim()) return ['Enter how many units to hold']
  if (!Number.isInteger(qtyNumber.value) || qtyNumber.value < 1) return ['Enter a whole number of 1 or more']
  const available = stockHere.value.available
  if (qtyNumber.value > available) {
    return [`Only ${available} unit${available === 1 ? '' : 's'} available at this location`]
  }
  return []
})

const dirty = computed(() => JSON.stringify(form.value) !== snapshot.value)
const valid = computed(() => Boolean(form.value.itemId) && Boolean(form.value.location) && qtyError.value.length === 0)

function openCreate() {
  editingId.value = null
  form.value = { itemId: '', location: null, qty: '1', description: '' }
  snapshot.value = JSON.stringify(form.value)
  dialog.value = true
}

function openEdit(reservation: Reservation) {
  editingId.value = reservation.id
  form.value = {
    itemId: stockOf(reservation.itemId)?.id ?? reservation.itemId,
    location: reservation.location,
    qty: String(reservation.qty),
    description: reservation.description,
  }
  snapshot.value = JSON.stringify(form.value)
  dialog.value = true
}

function requestClose() {
  if (saving.value) return
  if (dirty.value) guard.value = true
  else dialog.value = false
}

async function save() {
  if (!valid.value || !form.value.location) return
  saving.value = true
  await new Promise((resolve) => setTimeout(resolve, 400))
  const payload = {
    itemId: form.value.itemId,
    location: form.value.location,
    description: form.value.description.trim(),
    qty: qtyNumber.value,
  }
  if (editingId.value !== null) {
    store.updateReservation(editingId.value, payload)
    toast.success('Reservation updated')
  } else {
    store.addReservation(payload)
    toast.success('Reservation created')
  }
  saving.value = false
  dialog.value = false
}

// Reset quantity when the item changes so a stale value can't outrun stock.
watch(() => form.value.itemId, () => {
  if (editingId.value === null) form.value.qty = '1'
})

// ── Delete ──────────────────────────────────────────────────────────
const confirmDelete = ref(false)
const pendingDelete = ref<Row | null>(null)

function askDelete(row: Row) {
  pendingDelete.value = row
  confirmDelete.value = true
}

function doDelete() {
  if (!pendingDelete.value?.manual) return
  store.deleteReservation(pendingDelete.value.manual.id)
  toast.success('Reservation released')
  pendingDelete.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Multi-location inventory"
      title="Reservations"
      :subtitle="!rows.length ? undefined : `${filtered.length} reservation${filtered.length === 1 ? '' : 's'} holding ${totalHeld} unit${totalHeld === 1 ? '' : 's'}`"
    >
      <template #actions>
        <v-btn v-if="!nothingToHold" color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="openCreate">
          New reservation
        </v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="rows.length"
        v-model:quick-filter-value="locationFilter"
        :quick-filter="locationQuickFilter"
        v-model:search="search"
        title="All reservations"
        search-placeholder="Search item, SKU or order"
        :total-count="filtered.length"
        :active-filters="locationFilterEntries"
        @remove-filter="locationFilter = []"
        @clear-filters="locationFilter = []"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="filtered"
        :hide-default-header="!rows.length"
        :hide-default-footer="!rows.length"
        :items-per-page="10"
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.item="{ item }">
          <div class="d-flex align-center ga-3 py-2">
            <v-avatar :size="40" rounded="lg" class="border flex-shrink-0" color="surface-variant">
              <v-img v-if="item.imageUrl" :src="item.imageUrl" alt="" cover />
              <v-icon v-else size="18">package</v-icon>
            </v-avatar>
            <div>
              <span class="text-body-2 font-weight-medium">{{ item.item }}</span>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!isVisible('location')" class="text-caption text-medium-emphasis">{{ item.location }}</div>
              <div v-if="!isVisible('order')" class="text-caption text-medium-emphasis">
                <RouterLink v-if="item.order" :to="orderPath(item.order.id)" class="mp-link">{{ orderLabel(item) }}</RouterLink>
                <template v-else>{{ orderLabel(item) }}</template>
              </div>
            </div>
          </div>
        </template>
        <template #item.sku="{ item }">
          <span class="res-mono text-body-2">{{ item.sku }}</span>
        </template>
        <template #item.order="{ item }">
          <RouterLink v-if="item.order" :to="orderPath(item.order.id)" class="mp-link">{{ orderLabel(item) }}</RouterLink>
          <span v-else class="text-body-2 text-medium-emphasis">{{ orderLabel(item) }}</span>
        </template>
        <template #item.location="{ item }">
          <div class="d-flex align-center ga-2">
            <v-icon size="16" class="text-medium-emphasis">map-pin</v-icon>
            <span class="text-body-2">{{ item.location }}</span>
          </div>
        </template>
        <template #item.description="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.description || '—' }}</span>
        </template>
        <template #item.qty="{ item }">
          <span class="text-body-2 font-weight-medium num">{{ item.qty }}</span>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Reservation actions" :item-label="item.item">
            <!-- An order's hold ends when the order ships or is cancelled, so it is changed there. -->
            <template v-if="item.order">
              <MpMenuItem icon="shopping-cart" title="View order" :to="orderPath(item.order.id)" />
              <MpMenuItem icon="package" title="View fulfillment" :to="`/commerce/${accountId}/fulfillments/${item.order.fulfillmentId}`" />
            </template>
            <template v-else>
              <MpMenuItem icon="pencil" title="Edit" @click="openEdit(item.manual!)" />
              <v-divider class="my-1" />
              <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
            </template>
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            :emphasis="search || locationFilter.length ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="bookmark"
            :title="search || locationFilter.length ? 'No reservations match your filters' : 'No reservations'"
            :description="search || locationFilter.length ? 'Try a different search term, or clear the location filter.' : nothingToHold ? 'An order holds its units until it ships. Once a product has stock, you can hold units by hand too.' : 'An order holds its units until it ships, and you can hold units by hand.'"
            :action-label="search || locationFilter.length ? undefined : nothingToHold ? 'New product' : 'New reservation'"
            :action-icon="search || locationFilter.length ? undefined : 'plus'"
            @action="nothingToHold ? router.push({ name: 'ProductNew', params: { accountId } }) : openCreate()"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- ── New / edit reservation ───────────────────────────────────── -->
    <MpDialog
      v-model="dialog"
      :title="editingId !== null ? 'Edit reservation' : 'New reservation'"
      subtitle="Hold units back from available stock at one location"
      size="md"
      guarded
      @close="requestClose"
    >
      <MpFormSection title="What to hold" required>
        <MpFormGrid>
          <v-autocomplete
            v-model="form.itemId"
            :items="variantOptions"
            label="Item to reserve *"
            placeholder="Search by product or SKU"
            hint="Only products with inventory tracking turned on can be reserved."
            persistent-hint
            no-data-text="No inventory-tracked product matches that search."
          />
          <v-select
            v-model="form.location"
            :items="locationOptions"
            label="Location *"
            :disabled="!form.itemId"
          />
        </MpFormGrid>
      </MpFormSection>

      <template v-if="showSummary">
        <MpFormSection title="Stock at this location">
          <dl class="mp-label-value">
            <div>
              <dt>Item</dt>
              <dd class="text-body-2">{{ selectedItem?.name }}</dd>
            </div>
            <div>
              <dt>SKU</dt>
              <dd class="res-mono text-body-2">{{ selectedItem?.sku }}</dd>
            </div>
            <div>
              <dt>In stock</dt>
              <dd class="text-body-2 num">{{ stockHere.inStock }}</dd>
            </div>
            <div>
              <dt>Available</dt>
              <dd class="text-body-2 num">{{ stockHere.available }}</dd>
            </div>
          </dl>

          <MpFormGrid>
            <v-text-field
              v-model="form.qty"
              label="Reserve quantity *"
              type="number"
              min="1"
              :error-messages="qtyError"
            />
            <v-textarea v-model="form.description" label="Description" rows="3" placeholder="Why this stock is held" />
          </MpFormGrid>
        </MpFormSection>
      </template>
      <MpFormField v-else label="Quantity and description">
        <template #default="{ labelId }">
          <p class="text-body-2 text-medium-emphasis mb-0" :aria-labelledby="labelId">
            Choose an item and a location to see stock levels and set the quantity.
          </p>
        </template>
      </MpFormField>

      <template #footer>
        <v-btn variant="text" class="text-none" :disabled="saving" @click="requestClose">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :loading="saving" :disabled="!valid" @click="save">
          {{ editingId !== null ? 'Save reservation' : 'Create reservation' }}
        </v-btn>
      </template>
    </MpDialog>

    <MpConfirmDialog
      v-model="guard"
      title="Discard your changes?"
      message="This reservation has unsaved changes. Closing now discards them."
      confirm-label="Discard changes"
      danger
      @confirm="dialog = false"
    />

    <MpConfirmDialog
      v-model="confirmDelete"
      title="Delete this reservation?"
      :message="`${pendingDelete?.qty} unit${pendingDelete?.qty === 1 ? '' : 's'} of ${pendingDelete?.item} return to available stock at ${pendingDelete?.location}.`"
      confirm-label="Delete reservation"
      danger
      @confirm="doDelete"
    />
  </div>
</template>

<style scoped>
.res-mono {
  font-family: var(--mp-fontFamily-mono);
}
</style>
