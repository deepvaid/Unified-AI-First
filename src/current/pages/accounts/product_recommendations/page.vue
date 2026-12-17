<script setup lang="ts">
// Product Recommendations — live /accounts/:accountId/product_recommendations
// (docs/current-app/specs/product-recommendations.md). Newer layout: eyebrow, the tab's main action in the
// title row, three tabs (catalog, feeds, feed templates), each with its notice and a table card whose head holds its select.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import EditProductDrawer from './EditProductDrawer.vue'
import NewFeedDrawer from './NewFeedDrawer.vue'
import { catalogRows, type CatalogRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const TABS = [
  { key: 'catalog', label: 'Product Catalog' },
  { key: 'feeds', label: 'Product Feeds' },
  { key: 'templates', label: 'Product Feed Templates' },
]
const tab = ref('catalog')
const SOURCES: string[] = ['All']
const source = ref('All')
const TEMPLATE_FILTERS: string[] = ['Active Product Feed Templates']
const templateFilter = ref('Active Product Feed Templates')

const editing = ref<CatalogRow | null>(null)
const editOpen = ref(false)
const feedOpen = ref(false)
const NONE: never[] = []

const recordsLabel = computed(() => `${catalogRows.length} records`)

const catalogHeaders = [
  { title: 'Item ID', key: 'id', sortable: false },
  { title: '', key: 'image', sortable: false },
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Price', key: 'price', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'center' as const },
]
const feedHeaders = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Metric', key: 'metric', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const templateHeaders = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Block Layout', key: 'layout', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function edit(row: CatalogRow) {
  editing.value = row
  editOpen.value = true
}
</script>

<template>
  <CurPage title="Product Recommendations" eyebrow="My Product Recommendations">
    <template #actions>
      <v-btn v-if="tab === 'catalog'" color="primary" variant="flat">Import Product Catalog</v-btn>
      <v-btn v-else-if="tab === 'feeds'" color="primary" variant="flat" @click="feedOpen = true">New Product Feed</v-btn>
      <v-btn v-else color="primary" variant="flat" :to="cur(`/accounts/${accountId}/product_recommendations/product_feed_templates/new`)">
        New Product Feed Template
      </v-btn>
    </template>
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="TABS" aria-label="Product recommendations" />
    </template>

    <template v-if="tab === 'catalog'">
      <MpAlert tone="warning" live="off">
        Import Product Catalog to create or update existing products. Products with incomplete information will not be included in product recommendations.
        <a class="mp-link" href="#" @click.prevent>Learn more about Product Catalog.</a>
      </MpAlert>
      <CurTable :headers="catalogHeaders" :items="catalogRows" title="Product Catalog" :meta="recordsLabel" empty-text="No records found">
        <template #actions>
          <!-- Live's caption under the select ("Select Source") sits beside it, so the select keeps the head row's 40px. -->
          <span class="text-caption text-medium-emphasis" aria-hidden="true">Select Source</span>
          <v-select v-model="source" :items="SOURCES" aria-label="Select Source" hide-details class="cur-head-select" />
        </template>
        <template #item.image><v-icon icon="image" aria-hidden="true" /></template>
        <template #item.price="{ item }"><span class="text-no-wrap">{{ item.price }}</span></template>
        <template #item.createdAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.createdAt) }}</span></template>
        <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-center">
            <MpRowActionsMenu ariaLabel="Product actions" :itemLabel="item.name">
              <MpMenuItem title="Edit Product" icon="pencil" @click="edit(item)" />
            </MpRowActionsMenu>
          </div>
        </template>
      </CurTable>
    </template>

    <template v-else-if="tab === 'feeds'">
      <MpAlert tone="warning" live="off">Without importing a product catalog, product recommendations will not be generated.</MpAlert>
      <CurTable :headers="feedHeaders" :items="NONE" title="Product Feeds" meta="0 records" empty-text="No records found" />
    </template>

    <CurTable v-else :headers="templateHeaders" :items="NONE" title="Product Feed Templates" meta="0 records" empty-text="No records found">
      <template #actions>
        <!-- The table's filter in its head: no label, no message line, as live. -->
        <v-select v-model="templateFilter" :items="TEMPLATE_FILTERS" aria-label="Template filter" hide-details class="cur-head-select" />
      </template>
      <template #header.layout="{ column }">
        <span class="d-inline-flex align-center ga-1">{{ column.title }}<v-icon icon="info" size="small" aria-label="About block layout" /></span>
      </template>
    </CurTable>

    <EditProductDrawer v-model="editOpen" :row="editing" />
    <NewFeedDrawer v-model="feedOpen" />
  </CurPage>
</template>

<style scoped>
.cur-head-select {
  flex: 0 0 var(--mp-component-toolbar-searchMinWidth);
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
