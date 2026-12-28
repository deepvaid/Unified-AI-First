<script setup lang="ts">
// Products — live /commerce/:accountId/products (docs/current-app/specs/products.md).
// Newer layout: eyebrow, Filter / Export / Import / Import Logs / New Product, the saved-view tabs
// with "Add filter +", and a table card with its record count.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import CustomViewsMenu from './CustomViewsMenu.vue'
import ProductFiltersDrawer from './ProductFiltersDrawer.vue'
import { VIEWS, productRows, type ProductRow } from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const view = ref('all')
const shownViews = ref<string[]>(['all'])
const tabs = computed(() => VIEWS.filter((v) => shownViews.value.includes(v.key)).map((v) => ({ key: v.key, label: v.label })))
const status = ref<string | null>(null)
// "Purchasable Gift Cards" opens this page with ?is_giftcard=yes: the "Is giftcard: Yes" filter, applied on load.
const gift = ref<string | null>(route.query.is_giftcard === 'yes' ? 'Yes' : null)
// The one gift card product the account has; the demo catalogue has none, so it is listed only under that filter.
const GIFT_CARD: ProductRow = { id: 7900, name: 'Village Gift Card', variants: 4, sku: 'gift-card', stock: 'In Stock', price: '$50.00', category: 'N/A', status: 'Published' }
const drawerOpen = ref(false)
const removed = ref<number[]>([])

function chooseView(key: string) {
  view.value = key
  status.value = key === 'draft' ? 'Draft' : null
}
const filterCount = computed(() => (status.value ? 1 : 0) + (gift.value ? 1 : 0))
const rows = computed(() =>
  (gift.value === 'Yes' ? [GIFT_CARD] : productRows).filter((row) => !removed.value.includes(row.id) && (!status.value || row.status === status.value) && view.value !== 'kit'),
)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'SKU', key: 'sku', sortable: false },
  { title: 'Stock', key: 'stock', sortable: false },
  { title: 'Price', key: 'price', sortable: false, align: 'end' as const },
  { title: 'Categories', key: 'category', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const productPath = (row: ProductRow) => c(`/products/${row.id}`)
</script>

<template>
  <CurPage title="Products" eyebrow="Products">
    <template #actions>
      <v-btn variant="outlined">Export</v-btn>
      <MpSplitButton label="Import" :items="[{ key: 'ftp', title: 'Import FTP' }, { key: 'upload', title: 'Upload File' }]" />
      <v-btn icon="list" variant="outlined" aria-label="Import Logs" :to="c('/products/import')" />
      <MpSplitButton
        label="New Product"
        emphasis="prominent"
        :items="[{ key: 'product', title: 'New Product' }, { key: 'kit', title: 'New Kit' }]"
        @select="(key: string) => router.push(c(key === 'kit' ? '/products/kits/new' : '/products/new'))"
      />
    </template>

    <template #tabs>
      <div class="d-flex align-center ga-2">
        <MpFilterTabs :model-value="view" :tabs="tabs" aria-label="Product views" @update:model-value="chooseView" />
        <CustomViewsMenu v-model="shownViews" @new="drawerOpen = true" />
      </div>
    </template>

    <CurTable :headers="headers" :items="rows" title="All products" :meta="recordsLabel" empty-text="No records found" @click:row="(_: unknown, { item }: { item: ProductRow }) => router.push(productPath(item))">
      <template #actions><MpFilterButton :count="filterCount" @click="drawerOpen = true" /></template>
      <template v-if="gift" #filters>
        <div class="d-flex align-center flex-wrap ga-2">
          <span class="text-body-2 text-medium-emphasis">Filter by:</span>
          <v-chip color="primary" variant="tonal" size="small" closable @click:close="gift = null">Is giftcard: {{ gift }}</v-chip>
          <button type="button" class="mp-link text-body-2" @click="gift = null">Clear</button>
        </div>
      </template>
      <template #item.name="{ item }">
        <div class="d-flex align-center ga-3">
          <v-avatar rounded="lg" size="28" color="surface-variant"><v-icon icon="package" size="16" /></v-avatar>
          <div>
            <router-link class="mp-link" :to="productPath(item)" @click.stop>{{ item.name }}</router-link>
            <div v-if="item.variants" class="text-caption text-medium-emphasis">{{ item.variants }} variants</div>
          </div>
        </div>
      </template>
      <template #item.stock="{ item }"><MpStatusChip :status="item.stock" type="stock" size="sm" variant="outlined" /></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end" @click.stop>
          <MpRowActionsMenu ariaLabel="Product actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" :to="productPath(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="removed.push(item.id)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <ProductFiltersDrawer v-model="drawerOpen" v-model:status="status" v-model:gift="gift" @apply="view = 'all'" />
  </CurPage>
</template>
