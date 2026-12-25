<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useAnalyticsStore, type WebsiteReport } from '@/stores/useAnalytics'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { routeAccess } from '@/router/access'
import { productByHandle, toHandle } from '@/storefront/handles'
import { productPicture } from '@/utils/productPicture'
import { storeToRefs } from 'pinia'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { downloadCsv } from '@/utils/exportCsv'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { useToast } from '@/composables/useToast'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'

const store = useAnalyticsStore()
const { websiteReports } = storeToRefs(store)
const accounts = useAccountsStore()
const { products: catalogue } = useAccountRecords(() => accounts.activeId)
const route = useRoute()
const router = useRouter()
const toast = useToast()
const search = ref('')
const filterCategory = ref<string[]>([])

const headers = [
  { title: 'Page', key: 'path', sortable: true },
  { title: 'Category', key: 'category', hideBelow: 'md' as const },
  { title: 'Pageviews', key: 'views', align: 'end' as const },
  { title: 'Share of Views', key: 'share', sortable: false, width: '20%', hideBelow: 'md' as const },
  { title: 'Unique Visitors', key: 'visitors', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Avg. Time on Page', key: 'avgTime', hideBelow: 'md' as const },
]

// Identity + headline metric always show; supporting columns drop out
// progressively so the table never side-scrolls on a phone.
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const { loading } = useInitialLoad()

const categories = ['Landing', 'Product', 'Checkout', 'Content']
// The one filter this report has, so it lives in the toolbar as a pill rather
// than behind a drawer.
const filterCategoryQuickFilter = {
  key: 'category',
  label: 'Category',
  options: (categories).map((v) => ({ label: v, value: v })),
}


/* ── What a path is a page of ─────────────────────────────────── */
/** The product a `/products/…` path names, by its handle or the start of its name; one page can sell several colours, whose shared name it goes by. */
const products = computed(() => new Map(websiteReports.value.flatMap(({ path }) => {
  const handle = /^\/products\/(.+)$/.exec(path)?.[1]
  if (!handle) return []
  const exact = productByHandle(catalogue.value, handle)
  const found = exact ? [exact] : catalogue.value.filter((p) => `${toHandle(p.name)}-`.startsWith(`${handle}-`))
  const product = found[0]
  return product ? [[path, { id: product.id, name: found.length > 1 ? product.name.split(' - ')[0]! : product.name, picture: productPicture(product) }] as const] : []
})))
const PAGE_ICONS: Record<WebsiteReport['category'], string> = { Landing: 'panel-top', Product: 'layout-grid', Checkout: 'shopping-cart', Content: 'file-text' }
const productLink = (productId: number) => ({ name: 'ProductEdit', params: { accountId: route.params.accountId as string, productId } })
const opensProducts = computed(() => routeAccess(router, accounts, productLink(0)).open)

/* ── How the pages compare ────────────────────────────────────── */
// Out of every page in the report, so a page's share stays the same while someone searches or filters.
const allViews = computed(() => websiteReports.value.reduce((sum, page) => sum + page.views, 0))
const mostViews = computed(() => Math.max(1, ...websiteReports.value.map((page) => page.views)))
const share = (page: WebsiteReport) => `${((page.views / allViews.value) * 100).toFixed(1)}%`
const barWidth = (page: WebsiteReport) => `${(page.views / mostViews.value) * 100}%`

const activeFilterEntries = computed(() => {
  const filters: Array<{ key: string; label: string }> = []
  if (filterCategory.value.length > 0) filters.push({ key: 'category', label: `Category: ${filterCategory.value.join(', ')}` })
  return filters
})

function removeFilter(_key: string) {
  filterCategory.value = []
}

function clearAllFilters() {
  filterCategory.value = []
}

// Page rows are totals of the last 30 days with no dates of their own, so there is no range to choose.
const empty = computed(() => !websiteReports.value.length)
const filteredReports = computed(() =>
  websiteReports.value.filter(r => filterCategory.value.length === 0 || filterCategory.value.includes(r.category))
)

/** The rows the search leaves: what is counted and exported. */
const searched = [...headers, { value: (page: WebsiteReport) => products.value.get(page.path)?.name }]
const shownRows = computed(() => matchingRows(filteredReports.value, searched, search.value))

function exportCsv() {
  downloadCsv('website-reports', shownRows.value, [
    { title: 'Page Path', value: 'path' },
    { title: 'Category', value: 'category' },
    { title: 'Pageviews', value: 'views' },
    { title: 'Unique Visitors', value: 'visitors' },
    { title: 'Avg. Time on Page', value: 'avgTime' },
  ])
  toast.success(`Exported ${shownRows.value.length} row${shownRows.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Website Reports"
      :subtitle="empty ? undefined : `Page-level traffic and engagement analytics. Shares are out of the ${allViews.toLocaleString('en-US')} views of the ${websiteReports.length} pages in this report.`"
    >
      <template v-if="!empty" #actions>
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:quick-filter-value="filterCategory"
        :quick-filter="filterCategoryQuickFilter"
        v-model:search="search"
        title="Page Analytics · Last 30 days"
        :active-filters="activeFilterEntries"
        :total-count="shownRows.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="5" />
      <MpEmptyState
        v-else-if="empty"
        emphasis="prominent"
        illustration="empty-reports"
        title="No page views yet"
        description="The pages people visit are listed here once web tracking is on your site."
        action-label="Set up web tracking"
        @action="$router.push({ name: 'WebTracking', params: $route.params })"
      />

      <v-data-table v-else :headers="visibleHeaders" :items="shownRows" :search="search" no-filter hover density="comfortable" :items-per-page="15" fixed-header class="flex-grow-1">
        <template v-slot:item.path="{ item }">
          <div class="d-flex align-center ga-3">
            <v-avatar :size="40" rounded="lg" class="border flex-shrink-0">
              <v-img v-if="products.get(item.path)?.picture" :src="products.get(item.path)!.picture" alt="" cover />
              <span v-else class="page-mark"><v-icon size="16">{{ products.has(item.path) ? 'image' : PAGE_ICONS[item.category] }}</v-icon></span>
            </v-avatar>
            <div class="page-text">
              <template v-if="products.has(item.path)">
                <RouterLink v-if="opensProducts" :to="productLink(products.get(item.path)!.id)" class="mp-link font-weight-medium">{{ products.get(item.path)!.name }}</RouterLink>
                <span v-else class="font-weight-medium">{{ products.get(item.path)!.name }}</span>
                <div class="page-path text-caption text-medium-emphasis text-truncate" :title="item.path">{{ item.path }}</div>
              </template>
              <span v-else class="font-weight-medium text-break">{{ item.path }}</span>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!isVisible('share')" class="text-caption text-medium-emphasis">{{ item.category }} · {{ share(item) }} of views</div>
            </div>
          </div>
        </template>
        <template v-slot:item.share="{ item }">
          <div class="d-flex align-center ga-3">
            <span class="share-track" aria-hidden="true"><span class="mp-figure-table__bar" :style="{ width: barWidth(item) }" /></span>
            <span class="share-figure">{{ share(item) }}</span>
          </div>
        </template>
        <template v-slot:item.views="{ item }">
          <span class="font-weight-medium">{{ item.views.toLocaleString() }}</span>
        </template>
        <template v-slot:item.visitors="{ item }">{{ item.visitors.toLocaleString() }}</template>
        <template #no-data>
          <MpEmptyState
            icon="globe"
            :title="search || filterCategory.length ? 'No pages match your filters' : 'No website data'"
            :description="search || filterCategory.length ? 'Try a different search or clear filters.' : 'Page traffic will appear here once tracking is live.'"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped>
.page-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

.page-text {
  flex: 1 1 auto;
  min-width: 0;
}

/* One line, as wide as the page column turns out: a long path never widens it. */
.page-path {
  width: 0;
  min-width: 100%;
}

.share-track {
  flex: 1 1 auto;
  border-radius: var(--mp-radius-4);
  background: var(--surface-secondary);
}

.share-figure {
  min-width: 5ch;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
</style>
