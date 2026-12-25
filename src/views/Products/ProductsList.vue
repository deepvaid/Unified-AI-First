<script setup lang="ts">
import { productPicture } from '@/utils/productPicture'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useCommerceStore, PRODUCT_TYPES, type Product, type ProductView } from '@/stores/useCommerce'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useMarketplacesStore } from '@/stores/useMarketplaces'
import { downloadCsv } from '@/utils/exportCsv'
import { parseDecimal } from '@/maropay/money'
import { formatStorePrice } from '@/storefront/price'
import { notBuyable } from '@/storefront/catalog'
import { useToast } from '@/composables/useToast'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useProductStores } from '@/composables/useProductStores'
import { useStockApproval } from '@/composables/useStockApproval'
import { madeFromParts } from '@/commerce/webOrderStock'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpSplitButton, { type SplitButtonItem } from '@/components/MpSplitButton.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import { useDisplay } from 'vuetify'
import DvCatalogCta from '@/components/copilot/DvCatalogCta.vue'
import { useCopilotStore } from '@/stores/useCopilot'
import { useCatalogCopilotStore } from '@/stores/useCatalogCopilot'

/**
 * Products — the commerce catalog list. Rebuilt from UAT `/commerce/:id/products`;
 * see docs/rebuild/products-list/.
 */
const store = useCommerceStore()
const extras = useProductExtrasStore()
const salesChannels = useSalesChannelsStore()
const marketplaces = useMarketplacesStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const catalog = useCatalogCopilotStore()
// The Da Vinci CTA collapses to its mark on phones, and while the drawer it opens
// is already open — the docked drawer narrows the page, and the full label would
// push New product onto a row of its own.
const { xs } = useDisplay()
const copilot = useCopilotStore()
const ctaIconOnly = computed(() => xs.value || copilot.isOpen)
const { loading } = useInitialLoad()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})

const search = ref('')
const selected = ref<number[]>([])
const page = ref(1)
const ITEMS_PER_PAGE = 10

// ── Filters ─────────────────────────────────────────────────────────
type Filters = ProductView['filters']

const emptyFilters = (): Filters => ({
  publishStatus: [], collections: [], productTypes: [], vendors: [], salesChannels: [],
  minPrice: '', maxPrice: '', kitted: 'any',
})

const filters = ref<Filters>(emptyFilters())

// Product status is the promoted filter. It stays inside `filters` because saved
// views persist and restore that whole object; the pill reads and writes it
// through this computed rather than owning a second copy of the state.
const publishStatusQuickFilter = {
  key: 'publishStatus',
  label: 'Product status',
  options: ['Draft', 'Published'].map((v) => ({ label: v, value: v })),
}
const publishStatusFilter = computed({
  get: () => filters.value.publishStatus,
  set: (v: string[]) => { filters.value.publishStatus = v; page.value = 1 },
})

const collectionOptions = computed(() => extras.collections.map((c) => c.title))
const { products } = useAccountRecords(accountId)
const vendorOptions = computed(() => Array.from(new Set(products.value.map((p) => p.vendor))).sort())
const channelOptions = computed(() => {
  const names = salesChannels.channelsForAccount(accountId.value).map((c) => c.name)
  return names.length ? names : ['Online Store', 'POS', 'Amazon', 'eBay', 'Instagram Shop']
})

/** The channels a product is sold on: the ones set on it, and the marketplaces that list it. */
const channelNamesOf = (p: Product): string[] => [...p.salesChannelNames, ...marketplaces.channelsListing(accountId.value, p.id).map((c) => c.name)]

function clearAllFilters() {
  filters.value = emptyFilters()
  search.value = ''
  activeView.value = 'all'
  page.value = 1
}

const priceRangeError = computed(() => {
  const min = Number(filters.value.minPrice)
  const max = Number(filters.value.maxPrice)
  if (!filters.value.minPrice || !filters.value.maxPrice) return ''
  return max < min ? 'The maximum must be greater than the minimum' : ''
})

/** Human-readable chips for whatever is currently narrowing the table. */
const activeFilterEntries = computed(() => {
  const f = filters.value
  const entries: Array<{ key: string; label: string }> = []
  if (f.publishStatus.length) entries.push({ key: 'publishStatus', label: `Status: ${f.publishStatus.join(', ')}` })
  if (f.collections.length) entries.push({ key: 'collections', label: `Collection: ${f.collections.join(', ')}` })
  if (f.productTypes.length) entries.push({ key: 'productTypes', label: `Type: ${f.productTypes.join(', ')}` })
  if (f.vendors.length) entries.push({ key: 'vendors', label: `Brand: ${f.vendors.join(', ')}` })
  if (f.salesChannels.length) entries.push({ key: 'salesChannels', label: `Channel: ${f.salesChannels.join(', ')}` })
  if (f.minPrice || f.maxPrice) entries.push({ key: 'price', label: `Price: ${f.minPrice || '0'}–${f.maxPrice || '∞'}` })
  if (f.kitted !== 'any') entries.push({ key: 'kitted', label: f.kitted === 'yes' ? 'Kits only' : 'Excludes kits' })
  return entries
})

function removeFilter(key: string) {
  const f = filters.value
  if (key === 'price') { f.minPrice = ''; f.maxPrice = '' } else if (key === 'kitted') { f.kitted = 'any' } else {
    ;(f as unknown as Record<string, string[]>)[key] = []
  }
  page.value = 1
}

// ── Saved views ─────────────────────────────────────────────────────
const activeView = ref<string>('all')

const viewTabs = computed(() => [
  { label: 'All', key: 'all', count: products.value.length },
  ...store.productViews.map((v) => ({ label: v.name, key: String(v.id) })),
])

function onViewChange(key: string) {
  activeView.value = key
  page.value = 1
  if (key === 'all') {
    filters.value = emptyFilters()
    return
  }
  const view = store.productViews.find((v) => String(v.id) === key)
  if (view) filters.value = JSON.parse(JSON.stringify(view.filters))
}

const saveViewDialog = ref(false)
const newViewName = ref('')

function openSaveView() {
  newViewName.value = ''
  saveViewDialog.value = true
}

function saveView() {
  const name = newViewName.value.trim()
  if (!name) return
  const view = store.addProductView(name, filters.value)
  activeView.value = String(view.id)
  saveViewDialog.value = false
  toast.success(`View “${name}” saved`)
}

function deleteView(view: ProductView) {
  store.removeProductView(view.id)
  if (activeView.value === String(view.id)) onViewChange('all')
  toast.success(`View “${view.name}” removed`)
}

// ── Filtering ───────────────────────────────────────────────────────
const filteredProducts = computed(() => {
  const f = filters.value
  const term = search.value.trim().toLowerCase()
  return products.value.filter((p) => {
    if (term && !p.name.toLowerCase().includes(term) && !p.sku.toLowerCase().includes(term)) return false
    if (f.publishStatus.length && !f.publishStatus.includes(p.publishStatus)) return false
    if (f.collections.length && !p.collections.some((c) => f.collections.includes(c))) return false
    if (f.productTypes.length && !f.productTypes.includes(p.productType)) return false
    if (f.vendors.length && !f.vendors.includes(p.vendor)) return false
    if (f.salesChannels.length && !channelNamesOf(p).some((c) => f.salesChannels.includes(c))) return false
    const price = parseFloat(p.price) || 0
    if (f.minPrice && price < Number(f.minPrice)) return false
    if (f.maxPrice && price > Number(f.maxPrice)) return false
    if (f.kitted === 'yes' && p.type !== 'kit') return false
    if (f.kitted === 'no' && p.type === 'kit') return false
    return true
  })
})

const isFiltering = computed(() => Boolean(search.value.trim()) || activeFilterEntries.value.length > 0)

const headers = [
  { title: 'Name', key: 'name', sortable: true, minWidth: '280px' },
  { title: 'SKU', key: 'sku', sortable: true, hideBelow: 'md' as const },
  { title: 'Stock', key: 'status', sortable: true, hideBelow: 'lg' as const },
  { title: 'Price', key: 'price', align: 'end' as const, sortable: true, hideBelow: 'sm' as const },
  { title: 'Collections', key: 'collections', sortable: false, hideBelow: 'lg' as const },
  { title: 'Status', key: 'publishStatus', sortable: true, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 56 },
]
const hiddenColumns = ref<string[]>([])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers, hiddenColumns)
/** The table is too narrow for this column, which then reads under the name. One turned off in the column menu stays off. */
const folded = (key: string) => !isVisible(key) && !hiddenColumns.value.includes(key)

/** A product of a store with its own currency reads in that currency ("399 kr"); the shared catalogue stays in dollars. */
function money(item: Product): string {
  const store = item.channelIds?.length ? salesChannels.getChannel(accountId.value, item.channelIds[0]!)?.webStore : undefined
  const amount = store?.currency ? parseDecimal(item.price, store.currency) : null
  return amount ? formatStorePrice(amount, store?.locale) : `$${(parseFloat(item.price) || 0).toFixed(2)}`
}

// ── Navigation ──────────────────────────────────────────────────────
function openNewProduct() { router.push({ name: 'ProductNew', params: { accountId: accountId.value } }) }
function openNewKit() { router.push({ name: 'ProductKitNew', params: { accountId: accountId.value } }) }
function openImport() { router.push({ name: 'ProductImportCsv', params: { accountId: accountId.value } }) }
function openImportLogs() { router.push({ name: 'ProductImportLogs', params: { accountId: accountId.value } }) }

const importActions: SplitButtonItem[] = [
  { key: 'csv', icon: 'file-text', title: 'Upload file', subtitle: 'CSV up to 5 MB' },
  { key: 'logs', icon: 'history', title: 'Import logs', divider: true },
]
function onImportAction(key: string) {
  if (key === 'logs') openImportLogs()
  else openImport()
}
const newProductActions: SplitButtonItem[] = [
  { key: 'product', icon: 'package', title: 'New product' },
  { key: 'kit', icon: 'boxes', title: 'New kit', subtitle: 'A product built from other products' },
]
function openEdit(product: Product) {
  router.push({ name: 'ProductEdit', params: { accountId: accountId.value, productId: product.id } })
}

// ── Delete (row + bulk) ─────────────────────────────────────────────
const confirmDelete = ref(false)
const pendingDelete = ref<Product | null>(null)
const bulkDelete = ref(false)

// Deleting a product takes its stock off with it, so it needs the same yes as taking it off by hand.
// A kit made from its parts has none of its own.
const { mayApprove, whoApproves } = useStockApproval()
function deletable(products: Product[]) {
  const stocked = mayApprove.value ? undefined : products.find(p => p.inventory > 0 && !madeFromParts(p))
  if (stocked) toast.warning(`${stocked.name} still has ${stocked.inventory.toLocaleString()} in stock. Ask ${whoApproves.value} to delete it.`)
  return !stocked
}

function askDelete(product: Product) {
  if (!deletable([product])) return
  pendingDelete.value = product
  bulkDelete.value = false
  confirmDelete.value = true
}

function askBulkDelete() {
  if (!deletable(store.products.filter(p => selected.value.includes(p.id)))) return
  pendingDelete.value = null
  bulkDelete.value = true
  confirmDelete.value = true
}

function doDelete() {
  if (bulkDelete.value) {
    const count = selected.value.length
    store.deleteProducts(selected.value)
    selected.value = []
    toast.success(`${count} product${count === 1 ? '' : 's'} deleted`)
  } else if (pendingDelete.value) {
    store.deleteProduct(pendingDelete.value.id)
    toast.success('Product deleted')
  }
  pendingDelete.value = null
  bulkDelete.value = false
}

const deleteMessage = computed(() =>
  bulkDelete.value
    ? `${selected.value.length} product${selected.value.length === 1 ? '' : 's'} will be permanently deleted, including their variants. This cannot be undone.`
    : `“${pendingDelete.value?.name}” will be permanently deleted, including its variants. This cannot be undone.`,
)

// ── Bulk edits ──────────────────────────────────────────────────────
type BulkKind = 'category' | 'collection' | 'channel'
const bulkDialog = ref(false)
const bulkKind = ref<BulkKind>('category')
const bulkValue = ref('')

const bulkCopy: Record<BulkKind, { title: string; label: string; options: () => string[] }> = {
  category: { title: 'Edit category', label: 'Category', options: () => Array.from(new Set(products.value.map((p) => p.category))).sort() },
  collection: { title: 'Edit collection', label: 'Collection', options: () => collectionOptions.value },
  // What a marketplace lists is chosen in Marketplace Maximizer, not on the product.
  channel: {
    title: 'Add sales channel',
    label: 'Sales channel',
    options: () => channelOptions.value.filter((name) => !salesChannels.marketplaceChannels(accountId.value).some((c) => c.name === name)),
  },
}

function openBulk(kind: BulkKind) {
  bulkKind.value = kind
  bulkValue.value = ''
  bulkDialog.value = true
}

function applyBulk() {
  if (!bulkValue.value) return
  const count = selected.value.length
  if (bulkKind.value === 'category') store.setProductsCategory(selected.value, bulkValue.value)
  if (bulkKind.value === 'collection') store.setProductsCollection(selected.value, bulkValue.value)
  if (bulkKind.value === 'channel') store.addProductsSalesChannel(selected.value, bulkValue.value)
  bulkDialog.value = false
  selected.value = []
  toast.success(`${count} product${count === 1 ? '' : 's'} updated`)
}

function bulkPublish(status: 'Draft' | 'Published') {
  const count = selected.value.length
  const stuck = selectedProducts.value.flatMap((p) => { const why = notBuyable(p); return why ? [`${p.name} (${why})`] : [] })
  store.setProductsPublishStatus(selected.value, status)
  selected.value = []
  toast.success(`${count} product${count === 1 ? '' : 's'} set to ${status.toLowerCase()}`)
  if (status === 'Published' && stuck.length) {
    const more = stuck.length > 5 ? ` and ${stuck.length - 5} more` : ''
    toast.warning(`${stuck.slice(0, 5).join(', ')}${more}.`, { title: `Shoppers can’t buy ${stuck.length === 1 ? 'one of these' : `${stuck.length} of these`} yet` })
  }
}

// ── Export ──────────────────────────────────────────────────────────
const exportDialog = ref(false)
const exportScope = ref<'current' | 'all' | 'selected' | 'search'>('all')
const exportFileName = ref('')

const currentPageProducts = computed(() =>
  filteredProducts.value.slice((page.value - 1) * ITEMS_PER_PAGE, page.value * ITEMS_PER_PAGE),
)
const selectedProducts = computed(() => products.value.filter((p) => selected.value.includes(p.id)))

/** `Product_Export_2026-08-29` — UAT's own default garbles the month; this doesn't. */
function defaultExportName() {
  const today = new Date()
  const y = today.getFullYear()
  const m = String(today.getMonth() + 1).padStart(2, '0')
  const d = String(today.getDate()).padStart(2, '0')
  return `Product_Export_${y}-${m}-${d}`
}

function openExport() {
  exportFileName.value = defaultExportName()
  exportScope.value = selected.value.length ? 'selected' : 'all'
  exportDialog.value = true
}

const exportRows = computed<Product[]>(() => {
  switch (exportScope.value) {
    case 'current': return currentPageProducts.value
    case 'selected': return selectedProducts.value
    case 'search': return filteredProducts.value
    default: return products.value
  }
})

function runExport() {
  const name = exportFileName.value.trim() || defaultExportName()
  downloadCsv(name, exportRows.value, [
    { title: 'Name', value: 'name' },
    { title: 'SKU', value: 'sku' },
    { title: 'Stock', value: 'status' },
    { title: 'Price', value: (p) => `$${p.price}` },
    { title: 'Collections', value: (p) => p.collections.join(' | ') },
    { title: 'Status', value: 'publishStatus' },
  ])
  exportDialog.value = false
  toast.success(`Exported ${exportRows.value.length} product${exportRows.value.length === 1 ? '' : 's'} as CSV`)
}

// ── Da Vinci Catalog Co-Pilot ───────────────────────────────────────
// Opens the drawer in create mode. Nothing is created here: the draft is applied
// to the create stepper, and the merchant's Save as Draft / Publish persists it.
function createWithDaVinci() {
  catalog.ctaClicked('index', 'create')
  catalog.openCreate('index')
}

// ── Cross-page flash from the wizards ───────────────────────────────
const flashMessages: Record<string, string> = {
  'product-draft': 'Product saved as draft',
  'product-published': 'Product published',
  'product-updated': 'Product updated',
  'kit-draft': 'Kit saved as draft',
  'kit-published': 'Kit published',
}

// A product of a store with its own catalogue links to its page on that storefront.
const productStores = useProductStores(accountId)

onMounted(() => {
  if (catalog.ctaVisible) catalog.ctaViewed('index')
  const flash = route.query.flash
  const key = Array.isArray(flash) ? flash[0] : flash
  if (key && flashMessages[key]) {
    // The wizards name the product they saved, so the message can say where shoppers find it.
    const saved = products.value.find((p) => p.id === Number(route.query.product))
    const link = saved ? productStores.storefrontLink(saved) : null
    if (link) {
      toast.success(`${flashMessages[key]!}. Shoppers can see it in ${link.storeName}.`, {
        action: { label: 'View in store', onClick: () => window.open(link.href, '_blank', 'noopener') },
        durationMs: 10000,
      })
    } else {
      toast.success(flashMessages[key]!)
    }
    router.replace({ query: {} })
  }
})
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Commerce"
      title="Products"
      :subtitle="products.length ? `${filteredProducts.length} of ${products.length} ${products.length === 1 ? 'product' : 'products'}` : undefined"
    >
      <template #actions>
        <v-btn v-if="products.length" variant="outlined" prepend-icon="download" class="text-none" @click="openExport">Export</v-btn>

        <MpSplitButton label="Import" icon="upload" :items="importActions" @select="onImportAction" />

        <DvCatalogCta
          v-if="catalog.ctaVisible"
          label="Create with Da Vinci"
          :icon-only="ctaIconOnly"
          :disabled="!catalog.canInvoke"
          disabled-reason="You need permission to create products to use Da Vinci."
          @click="createWithDaVinci"
        />

        <MpSplitButton
          label="New product"
          icon="plus"
          emphasis="prominent"
          :items="newProductActions"
          @select="(key) => key === 'kit' ? openNewKit() : openNewProduct()"
        />
      </template>

      <template v-if="products.length" #tabs>
        <div class="d-flex align-center ga-2">
          <MpFilterTabs
            :model-value="activeView"
            :tabs="viewTabs"
            aria-label="Saved product views"
            controls-id="products-table"
            @update:model-value="onViewChange"
          />
          <MpRowActionsMenu v-if="store.productViews.length" ariaLabel="Saved view actions">
            <v-list-subheader>Saved views</v-list-subheader>
            <v-divider class="my-1" />
            <MpMenuItem
              v-for="view in store.productViews"
              :key="view.id"
              :title="view.name"
              icon="trash-2"
              danger
              @click="deleteView(view)"
            />
          </MpRowActionsMenu>
        </div>
      </template>
    </MpPageHeader>

    <v-card id="products-table" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="products.length"
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        v-model:quick-filter-value="publishStatusFilter"
        title="All products"
        :quick-filter="publishStatusQuickFilter"
        search-placeholder="Search name or SKU"
        :total-count="filteredProducts.length"
        :active-filters="activeFilterEntries"
        :headers="headers"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      >
        <!-- Filter drawer: `hide-details` throughout is deliberate — a table
             filter never carries a hint, and the drawer is a dense surface. -->
        <template #filter-content>
          <MpFormSection title="Product" />
          <MpFormGrid>
            <v-select v-model="filters.collections" :items="collectionOptions" label="Product collection" multiple chips closable-chips hide-details />
            <v-select v-model="filters.productTypes" :items="PRODUCT_TYPES" label="Product type" multiple chips closable-chips hide-details />
            <v-select v-model="filters.vendors" :items="vendorOptions" label="Brand" multiple chips closable-chips hide-details />
            <v-select v-model="filters.salesChannels" :items="channelOptions" label="Sales channel" multiple chips closable-chips hide-details />
          </MpFormGrid>

          <MpFormSection title="Price" />
          <MpFormGrid :cols="2">
            <v-text-field v-model="filters.minPrice" label="Min price" type="number" prefix="$" min="0" />
            <v-text-field
              v-model="filters.maxPrice"
              label="Max price"
              type="number"
              prefix="$"
              min="0"
              :error-messages="priceRangeError ? [priceRangeError] : []"
            />
          </MpFormGrid>

          <MpFormSection title="Kits" />
          <MpFormField label="Kitted products">
            <template #default="{ labelId }">
              <v-radio-group v-model="filters.kitted" hide-details :aria-labelledby="labelId">
                <v-radio label="Include kits and products" value="any" />
                <v-radio label="Kits only" value="yes" />
                <v-radio label="Exclude kits" value="no" />
              </v-radio-group>
            </template>
          </MpFormField>

          <v-btn variant="outlined" prepend-icon="bookmark-plus" class="text-none align-self-start" @click="openSaveView">
            Save as view
          </v-btn>
        </template>
      </MpDataTableToolbar>

      <MpTableSkeleton v-if="loading" :rows="8" :columns="6" />
      <v-data-table
        v-else
        v-model="selected"
        v-model:page="page"
        :headers="visibleHeaders"
        :items="filteredProducts"
        :hide-default-header="!products.length"
        :hide-default-footer="!products.length"
        :items-per-page="ITEMS_PER_PAGE"
        item-value="id"
        show-select
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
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
          <div class="d-flex align-center ga-3 py-2">
            <v-avatar :size="40" rounded="lg" class="border flex-shrink-0">
              <v-img v-if="productPicture(item)" :src="productPicture(item)" alt="" cover />
              <div v-else class="prod-thumb"><v-icon size="16">image</v-icon></div>
            </v-avatar>
            <div>
              <RouterLink
                :to="{ name: 'ProductEdit', params: { accountId, productId: item.id } }"
                class="prod-link text-body-2 font-weight-medium text-break"
              >
                {{ item.name }}
              </RouterLink>
              <v-chip v-if="item.hiddenFromStorefront" size="x-small" variant="tonal" label class="ml-2" title="Hidden from the storefront">Hidden</v-chip>
              <div v-if="item.variants > 1" class="text-caption text-medium-emphasis">{{ item.variants }} variants</div>
              <div v-else-if="item.type === 'kit'" class="text-caption text-medium-emphasis">Kit</div>
              <!-- What has no room for its own column is said here. -->
              <div v-if="folded('price')" class="text-body-2">{{ money(item) }}</div>
              <div v-if="folded('publishStatus')" class="mt-1"><MpStatusChip :status="item.publishStatus" type="general" size="sm" /></div>
            </div>
          </div>
        </template>
        <template #item.sku="{ item }">
          <span class="prod-mono text-body-2">{{ item.sku }}</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="general" size="sm" />
        </template>
        <template #item.price="{ item }">
          <span class="text-body-2">{{ money(item) }}</span>
        </template>
        <template #item.collections="{ item }">
          <MpExpandableList :items="item.collections" empty-text="Not in a collection" />
        </template>
        <template #item.publishStatus="{ item }">
          <MpStatusChip :status="item.publishStatus" type="general" size="sm" />
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Product actions" :item-label="item.name">
            <MpMenuItem icon="pencil" title="Edit" @click="openEdit(item)" />
            <MpMenuItem
              v-if="productStores.storefrontLink(item)"
              icon="external-link"
              title="View in store"
              :href="productStores.storefrontLink(item)!.href"
              target="_blank"
              rel="noopener"
            />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            :emphasis="isFiltering ? 'default' : 'prominent'"
            illustration="empty-products"
            :icon="isFiltering ? 'search-x' : 'package'"
            :title="isFiltering ? 'No products match your filters' : 'No products yet'"
            :description="isFiltering ? 'Try a different term, or clear the filters to see the whole catalog.' : 'Add your first product or import a catalog to get started.'"
            :action-label="isFiltering ? 'Clear all filters' : 'New product'"
            :action-icon="isFiltering ? 'x' : 'plus'"
            @action="isFiltering ? clearAllFilters() : openNewProduct()"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpFloatingBulkBar :count="selected.length" :total="filteredProducts.length" @clear="selected = []">
      <v-btn variant="text" class="text-none" prepend-icon="file-pen-line" @click="bulkPublish('Draft')">Set as draft</v-btn>
      <v-btn variant="text" class="text-none" prepend-icon="globe" @click="bulkPublish('Published')">Publish</v-btn>
      <v-btn variant="text" class="text-none" prepend-icon="tags" @click="openBulk('category')">Category</v-btn>
      <v-btn variant="text" class="text-none" prepend-icon="folder" @click="openBulk('collection')">Collection</v-btn>
      <v-btn variant="text" class="text-none" prepend-icon="store" @click="openBulk('channel')">Sales channel</v-btn>
      <v-btn variant="text" class="text-none text-error" prepend-icon="trash-2" @click="askBulkDelete">Delete</v-btn>
    </MpFloatingBulkBar>

    <MpDialog v-model="saveViewDialog" title="Save this view" subtitle="It appears as a tab above the table" size="sm">
      <v-text-field
        v-model="newViewName"
        label="View name *"
        placeholder="e.g. Draft apparel"
        :error-messages="newViewName.trim() ? [] : ['Give the view a name']"
      />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="saveViewDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!newViewName.trim()" @click="saveView">Save view</v-btn>
      </template>
    </MpDialog>

    <!-- ── Bulk edit dialog ────────────────────────────────────────── -->
    <MpDialog v-model="bulkDialog" :title="bulkCopy[bulkKind].title" :subtitle="`Applies to ${selected.length} selected product${selected.length === 1 ? '' : 's'}`" size="sm">
      <v-combobox
        v-model="bulkValue"
        :items="bulkCopy[bulkKind].options()"
        :label="`${bulkCopy[bulkKind].label} *`"
        :error-messages="bulkValue ? [] : [`Choose a ${bulkCopy[bulkKind].label.toLowerCase()}`]"
      />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="bulkDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!bulkValue" @click="applyBulk">Apply to selection</v-btn>
      </template>
    </MpDialog>

    <!-- ── Export dialog ───────────────────────────────────────────── -->
    <MpDialog v-model="exportDialog" title="Export products" subtitle="Downloads a CSV of the rows you choose" size="md">
      <MpFormField label="Rows to export">
        <template #default="{ labelId }">
          <v-radio-group v-model="exportScope" hide-details :aria-labelledby="labelId">
            <v-radio :label="`Current page (${currentPageProducts.length})`" value="current" />
            <v-radio :label="`All products (${products.length})`" value="all" />
            <v-radio :label="`Selected products (${selected.length})`" value="selected" :disabled="selected.length === 0" />
            <v-radio :label="`Products matching your filters (${filteredProducts.length})`" value="search" :disabled="!isFiltering" />
          </v-radio-group>
        </template>
      </MpFormField>

      <MpFormSection title="File name" />
      <v-text-field v-model="exportFileName" label="File name" suffix=".csv" />

      <template #footer>
        <v-btn variant="text" class="text-none" @click="exportDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="download" @click="runExport">Export</v-btn>
      </template>
    </MpDialog>

    <MpConfirmDialog
      v-model="confirmDelete"
      :title="bulkDelete ? 'Delete selected products?' : 'Delete this product?'"
      :message="deleteMessage"
      confirm-label="Delete"
      danger
      @confirm="doDelete"
    />
  </div>
</template>

<style scoped>
.prod-thumb {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

.prod-mono {
  font-family: var(--mp-fontFamily-mono);
  white-space: nowrap;
}

.prod-link {
  color: rgb(var(--v-theme-primary));
}
</style>
