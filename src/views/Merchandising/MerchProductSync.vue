<script setup lang="ts">
import { computed } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useMerchandisingStore, type SyncInfo } from '@/stores/useMerchandising'
import { pipelineOf, type PipelineStage } from '@/merchandising/syncHealth'

const store = useMerchandisingStore()
store.readSync()
const sync = computed(() => store.syncInfo)

/** Feed health → general status chip label. */
const FEED_STATUS_LABELS: Record<SyncInfo['feedStatus'], string> = {
  healthy: 'Active',
  failed: 'Error',
}

const feedStatusLabel = computed(() => FEED_STATUS_LABELS[sync.value.feedStatus])

const STAGE_ICONS: Record<PipelineStage, string> = { 'Feed pull': 'rss', Webhooks: 'webhook', 'Active sync': 'refresh-cw', 'Search engine': 'search' }
const statusTiles = computed(() => pipelineOf(sync.value.feedStatus === 'healthy').map(({ stage, status }) => ({ label: stage, icon: STAGE_ICONS[stage], status })))
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Product sync"
      :subtitle="`Feed health and indexing status for ${store.activeStore.domain}`"
    />

    <v-row dense>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Indexed products"
          :value="sync.catalogCount.toLocaleString('en-US')"
          icon="package"
          color="primary"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Feed status" value="" icon="rss" color="info">
          <MpStatusChip :status="feedStatusLabel" type="general" size="md" />
        </MpKpiCard>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Last full sync" :value="sync.lastFullSync" icon="database" color="secondary" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard label="Last delta sync" :value="sync.lastDeltaSync" icon="refresh-cw" color="success" />
      </v-col>
    </v-row>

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
        {{ sync.feedStatus === 'healthy'
          ? 'Syncs run automatically when a product changes. There is nothing to set up here.'
          : 'The last sync did not finish. Shoppers still find the products of the last sync that worked.' }}
      </div>
    </v-card>
  </div>
</template>

<style scoped>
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
