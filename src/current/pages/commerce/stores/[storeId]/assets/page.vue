<script setup lang="ts">
// Assets — live /commerce/:accountId/stores/:storeId/assets (docs/current-app/specs/store-admin.md): the
// store's pictures in a grid, each with its file name, sorted by live's "Sort by", fifteen to a page.
import { computed, ref } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { useCommerceStore } from '@/stores/useCommerce'
import CurPage from '../../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../../kit/useStorePage'

const { store } = useStorePage()
const PER_PAGE = 15
const SORTS = ['Uploaded At', 'Name']
const sort = ref('Uploaded At')
const page = ref(1)

const files = useCommerceStore().products
  .filter((p) => p.channelIds?.includes(store.channelId))
  .flatMap((p) => p.imageUrls ?? [])
  .filter((url, i, all) => all.indexOf(url) === i)
  .map((url) => ({ url, name: url.split('/').pop() ?? url }))
const sorted = computed(() => (sort.value === 'Name' ? [...files].sort((a, b) => a.name.localeCompare(b.name)) : files))
const shown = computed(() => sorted.value.slice((page.value - 1) * PER_PAGE, page.value * PER_PAGE))
const pages = Math.ceil(files.length / PER_PAGE)
</script>

<template>
  <CurPage title="Assets">
    <template #actions>
      <!-- A control in the title row: no label and no message line, so it sits flush there. -->
      <v-select v-model="sort" :items="SORTS" aria-label="Sort by" prepend-inner-icon="arrow-down-up" hide-details class="assets-sort" />
      <v-btn color="primary" variant="flat" prepend-icon="upload">Upload Assets</v-btn>
    </template>
    <template v-if="files.length">
      <ul class="assets-grid">
        <li v-for="file in shown" :key="file.url">
          <v-card flat border rounded="lg" class="assets-card">
            <img :src="file.url" alt="" loading="lazy" class="assets-card__picture" />
            <div class="assets-card__name text-truncate" :title="file.name">{{ file.name }}</div>
          </v-card>
        </li>
      </ul>
      <div class="d-flex flex-wrap align-center justify-space-between ga-3">
        <span class="text-body-2 text-medium-emphasis">{{ (page - 1) * PER_PAGE + 1 }} - {{ Math.min(page * PER_PAGE, files.length) }} of {{ files.length }}</span>
        <v-pagination v-if="pages > 1" v-model="page" :length="pages" density="comfortable" aria-label="Asset pages" />
      </div>
    </template>
    <v-card v-else flat border rounded="lg">
      <MpEmptyState icon="images" title="No assets yet" description="Upload the pictures this store's pages and theme use." :heading-level="2" />
    </v-card>
  </CurPage>
</template>

<style scoped>
.assets-sort {
  width: var(--mp-component-toolbar-searchMinWidth);
}

.assets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

.assets-card {
  overflow: hidden;
}

.assets-card__picture {
  display: block;
  width: 100%;
  background: var(--surface-sunken);
  aspect-ratio: 1;
  object-fit: cover;
}

.assets-card__name {
  padding: var(--mp-space-8) var(--mp-space-12);
  font-size: var(--mp-fontSize-12);
}
</style>
