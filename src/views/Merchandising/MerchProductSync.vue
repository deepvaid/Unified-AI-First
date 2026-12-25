<script setup lang="ts">
// Which of the store's products shoppers can find, and what keeps the others out: the alert, the
// number in search over two weeks when it moved, the missing products with what brings each back,
// and the pipeline they come through (rules in src/merchandising/syncHealth.ts).
import { computed, nextTick } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { useMerchSync } from '@/composables/useMerchSync'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { incidentAt, lossText, pipelineOf, type PipelineStage } from '@/merchandising/syncHealth'
import { useMerchandisingStore, type MissingProduct } from '@/stores/useMerchandising'
import type { DashboardSeriesData } from '@/stores/dashboards/types'
import { formatSyncTime } from '@/utils/merchandisingChannels'
import { keepFocusOnPage } from '@/utils/returnFocus'

const store = useMerchandisingStore()
const links = useMerchLinks()
const toast = useToast()
const { platform, state, syncing, sync: syncNow } = useMerchSync(links.channelId)
store.readSync()
const sync = computed(() => store.syncInfo)
const works = computed(() => sync.value.feedStatus === 'healthy')

const missing = computed(() => store.missingProducts)
const leftOutCount = computed(() => missing.value.filter(({ leftOut }) => leftOut).length)
const counted = computed(() => missing.value.length - leftOutCount.value)
const ofTotal = computed(() => {
  if (!missing.value.length) return works.value ? 'All of the store’s products' : undefined
  return `Of ${sync.value.catalogCount + missing.value.length} in the store${leftOutCount.value ? `, ${leftOutCount.value} left out` : ''}`
})
const wentMissingAt = computed(() => formatSyncTime(incidentAt(Date.now()).toISOString()))

const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const chart = computed<DashboardSeriesData | null>(() => {
  const history = store.syncHistory
  return history && { kind: 'series', unit: 'count', grain: 'daily', labels: history.map(({ date }) => day.format(date)), series: [{ name: 'Products in search', data: history.map(({ count }) => count) }] }
})

const headers = [
  { title: 'Product', key: 'product.title' },
  { title: 'Why it is missing', key: 'reason', sortable: false, hideBelow: 'sm' as const },
  { title: 'What brings it back', key: 'next', sortable: false, hideBelow: 'md' as const },
  { title: 'Action', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const, width: 132 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const text = (row: MissingProduct) => ({ ...lossText(row.reason, platform.value), ...(row.leftOut ? { next: 'Left out, so it is not counted as missing. Count it again to see what brings it back.' } : {}) })

function leaveOut(row: MissingProduct, leftOut: boolean) {
  const { id, channelId } = row.product
  store.setLeftOut(channelId, id, leftOut)
  // One a sync has brought back leaves the list as it is counted again.
  void nextTick(keepFocusOnPage)
  if (!leftOut) return
  toast.info(`${row.product.title} is no longer counted as missing.`, { action: { label: 'Undo', onClick: () => store.setLeftOut(channelId, id, false) } })
}

const STAGE_ICONS: Record<PipelineStage, string> = { 'Feed pull': 'rss', Webhooks: 'webhook', 'Active sync': 'refresh-cw', 'Search engine': 'search' }
const statusTiles = computed(() => pipelineOf(works.value).map(({ stage, status }) => ({ label: stage, icon: STAGE_ICONS[stage], status })))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader
      title="Product sync"
      :subtitle="`Which products of ${store.activeStore.domain} shoppers can find`"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="refresh-cw" :loading="syncing" @click="syncNow">{{ works ? 'Sync now' : `Reconnect to ${platform}` }}</v-btn>
      </template>
    </MpPageHeader>

    <MpAlert v-if="state === 'failed'" tone="error" title="Syncs are not coming through">
      The last one that worked was {{ sync.lastDeltaSync }}. Shoppers still find the products it brought; prices, stock and new products changed since then are not in search.
    </MpAlert>
    <MpAlert v-else-if="state === 'missing'" tone="warning" :title="`${counted} of ${sync.expected} products are missing from search`">
      A sync broke off on {{ wentMissingAt }}. Shoppers cannot find these products until they are back.
    </MpAlert>
    <MpAlert v-else-if="state === 'late'" tone="warning" title="No sync for more than a day">
      The last one was {{ sync.lastDeltaSync }}. Changes made since then are not in search yet.
    </MpAlert>

    <v-row dense>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Products in search"
          :value="sync.catalogCount.toLocaleString('en-US')"
          :sub-stat="ofTotal"
          icon="package"
          color="primary"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Feed status" value="" icon="rss" color="info">
          <div><MpStatusChip :status="works ? 'Active' : 'Error'" type="general" size="md" /></div>
        </MpKpiCard>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Last full sync" :value="sync.lastFullSync" icon="database" color="secondary" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Last delta sync" :value="sync.lastDeltaSync" icon="refresh-cw" color="success" />
      </v-col>
    </v-row>

    <v-card v-if="missing.length" flat border rounded="lg">
      <div class="missing__head">
        <h2 class="text-subtitle-1 font-weight-bold">Missing products</h2>
        <p class="text-caption text-medium-emphasis mb-0">In {{ platform }}, not in search. Leave one out if shoppers should not find it.</p>
      </div>
      <v-data-table :headers="visibleHeaders" :items="missing" item-value="productId" :items-per-page="-1" hide-default-footer>
        <template #item.product.title="{ item }">
          <div class="d-flex align-center ga-3 py-2">
            <v-avatar rounded="lg" size="40" color="secondary" variant="tonal" class="flex-shrink-0">
              <v-icon v-if="item.reason === 'no_image'" size="18">image-off</v-icon>
              <v-img v-else :src="item.product.image" alt="" cover />
            </v-avatar>
            <div class="min-width-0">
              <div class="text-body-2 font-weight-medium">{{ item.product.title }}</div>
              <template v-if="!isVisible('reason')">
                <div class="text-caption text-medium-emphasis">{{ text(item).why }}</div>
              </template>
              <div v-if="!isVisible('next')" class="text-caption text-medium-emphasis">{{ text(item).next }}</div>
              <MpStatusChip v-if="item.leftOut" status="Left out" type="general" size="sm" class="mt-1" />
            </div>
          </div>
        </template>
        <template #item.reason="{ item }"><span class="text-body-2">{{ text(item).why }}</span></template>
        <template #item.next="{ item }"><span class="text-body-2 text-medium-emphasis">{{ text(item).next }}</span></template>
        <template #item.actions="{ item }">
          <v-btn variant="text" size="small" class="text-none" :aria-label="item.leftOut ? `Count ${item.product.title} again` : `Leave ${item.product.title} out`" @click="leaveOut(item, !item.leftOut)">{{ item.leftOut ? 'Count again' : 'Leave out' }}</v-btn>
        </template>
      </v-data-table>
    </v-card>

    <MpWidgetCard v-if="chart" title="Products in search" subtitle="Last 14 days">
      <DashboardChartWidget :data="chart" widget-type="timeseries" chart-variant="area" :height="200" />
    </MpWidgetCard>

    <v-card flat border rounded="lg" class="pa-5">
      <div class="text-subtitle-1 font-weight-bold mb-1">Sync pipeline</div>
      <p class="text-caption text-medium-emphasis mb-4">
        Every stage of the product feed pipeline, from pull to searchable index.
      </p>
      <div class="sync-tile-grid">
        <div v-for="tile in statusTiles" :key="tile.label" class="sync-tile">
          <v-avatar size="36" color="primary" variant="tonal" rounded="lg">
            <v-icon size="18">{{ tile.icon }}</v-icon>
          </v-avatar>
          <span class="text-body-2 font-weight-medium">{{ tile.label }}</span>
          <MpStatusChip :status="tile.status" type="general" size="sm" />
        </div>
      </div>
      <div class="d-flex align-center ga-2 text-caption text-medium-emphasis mt-4">
        <v-icon size="14">info</v-icon>
        {{ works ? 'Syncs run by themselves every hour, and in full every night.' : 'Syncs run by themselves again once the store is reconnected.' }}
      </div>
    </v-card>
  </div>
</template>

<style scoped>
.missing__head { padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-space-8); }
.sync-tile-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.sync-tile {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-10);
  padding: var(--mp-space-14);
  border: 1px solid rgba(var(--v-theme-on-surface), 0.10);
  border-radius: var(--mp-radius-8);
}

@media (max-width: 900px) {
  .sync-tile-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .sync-tile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
