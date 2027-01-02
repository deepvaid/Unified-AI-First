<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import ChannelMark from '@/components/saleschannels/ChannelMark.vue'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore, type SalesChannel } from '@/stores/useSalesChannels'
import { localDayOf } from '@/utils/localDate'
import {
  channelDomain,
  merchandisingChannels,
  merchandisingStatus,
  MERCHANDISING_STATUS_LABELS,
  providerLabel,
  syncWords,
} from '@/utils/merchandisingChannels'

const route = useRoute()
const router = useRouter()
const salesChannels = useSalesChannelsStore()
const accountId = computed(() => String(route.params.accountId ?? '2000290'))
const merchandising = useMerchandisingStore()
/** What Merchandising brought each store in the last 30 days, the store's own report's figure. */
const channels = computed(() => merchandisingChannels(salesChannels.channels, accountId.value)
  .map((channel) => ({ ...channel, earned: merchandisingStatus(channel) === 'setup_required' ? 0 : merchandising.reportFor(channel.id)?.snapshot.mcRevenue ?? 0 }))
  .sort((a, b) => b.earned - a.earned))
const money = (amount: number) => `$${Math.round(amount).toLocaleString('en-US')}`

merchandising.readSync()
/** A store that is not connected yet has nothing to sync. */
const healthOf = (channel: SalesChannel) => (merchandisingStatus(channel) === 'setup_required' ? 'Not synced yet' : syncWords(merchandising.syncStateFor(channel.id), merchandising.missingFor(channel.id)))

const search = ref('')

const filteredChannels = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return channels.value
  return channels.value.filter(
    (channel) =>
      channel.name.toLowerCase().includes(term) ||
      providerLabel(channel).toLowerCase().includes(term) ||
      channelDomain(channel).toLowerCase().includes(term),
  )
})

const headers = [
  { title: 'Channel', key: 'name', sortable: true },
  { title: 'Sales it brought in, 30 days', key: 'earned', align: 'end' as const, sortable: true, hideBelow: 'md' as const },
  { title: 'Merchandise', key: 'status', sortable: false, hideBelow: 'sm' as const },
  { title: 'Sync health', key: 'health', sortable: false, hideBelow: 'sm' as const },
  { title: 'Last activity', key: 'lastActivityAt', sortable: true, hideBelow: 'lg' as const },
  // The name is the way in on a phone.
  { title: 'Open', key: 'open', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, hideBelow: 'sm' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

function channelLocation(channel: SalesChannel) {
  return { name: 'MerchandisingChannelOverview', params: { accountId: accountId.value, channelId: channel.id } }
}
function openChannel(channel: SalesChannel) {
  router.push(channelLocation(channel))
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Merchandising"
      subtitle="Pick a store to manage its search, collections and recommendations."
    >
      <template #actions>
        <v-btn
          variant="outlined"
          color="primary"
          class="text-none"
          prepend-icon="store"
          :to="{ name: 'SalesChannels', params: { accountId } }"
        >
          Manage sales channels
        </v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        title="Online channels"
        search-placeholder="Search channels or domains…"
        :total-count="filteredChannels.length"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="filteredChannels"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1 row-clickable"
        @click:row="(_event: MouseEvent, { item }: { item: SalesChannel }) => openChannel(item)"
      >
        <template v-slot:item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <ChannelMark :channel="item" />
            <div class="min-width-0">
              <!-- The row also opens on click; the link is its keyboard- and AT-operable form. -->
              <router-link :to="channelLocation(item)" class="mp-link d-block text-body-2 font-weight-bold" :class="isVisible('status') ? 'text-truncate' : 'text-break'" @click.stop>{{ item.name }}</router-link>
              <div class="text-caption text-medium-emphasis text-truncate">{{ channelDomain(item) }}</div>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!isVisible('earned') && item.earned" class="text-body-2">{{ money(item.earned) }} in 30 days</div>
              <div v-if="!isVisible('health')" class="text-caption text-medium-emphasis">Sync: {{ healthOf(item).toLowerCase() }}</div>
              <MpStatusChip v-if="!isVisible('status')" :status="MERCHANDISING_STATUS_LABELS[merchandisingStatus(item)]" type="general" size="sm" show-icon class="mt-1" />
            </div>
          </div>
        </template>

        <template v-slot:item.earned="{ item }">
          <span v-if="item.earned" class="font-weight-bold">{{ money(item.earned) }}</span>
          <span v-else class="text-medium-emphasis">—</span>
        </template>

        <template v-slot:item.status="{ item }">
          <MpStatusChip
            :status="MERCHANDISING_STATUS_LABELS[merchandisingStatus(item)]"
            type="general"
            size="sm"
            show-icon
          />
        </template>

        <template v-slot:item.health="{ item }">
          <span class="d-flex align-center gap-2 text-body-2">
            <span
              class="health-dot flex-shrink-0"
              :class="healthOf(item) === 'Healthy' ? 'health-dot--healthy' : 'health-dot--warning'"
              aria-hidden="true"
            ></span>
            {{ healthOf(item) }}
          </span>
        </template>

        <template v-slot:item.lastActivityAt="{ item }">
          <span class="text-body-2">{{ localDayOf(item.lastActivityAt) }}</span>
        </template>

        <template v-slot:item.open="{ item }">
          <span class="d-inline-flex align-center gap-1 text-body-2 font-weight-medium text-primary">
            {{ merchandisingStatus(item) === 'setup_required' ? 'Set up' : 'Open overview' }}
            <v-icon size="16">chevron-right</v-icon>
          </span>
        </template>

        <template v-slot:no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="connect"
            icon="globe"
            :title="search ? 'No sales channels match your search' : 'No online sales channels'"
            :description="search ? 'Try a different search term.' : 'Create or connect an online sales channel before opening Merchandising.'"
            :action-label="search ? 'Clear search' : 'View sales channels'"
            :action-icon="search ? 'x' : 'store'"
            @action="search ? (search = '') : router.push({ name: 'SalesChannels', params: { accountId } })"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped>
.row-clickable :deep(tbody tr) {
  cursor: pointer;
}

/* Sync-health marker: an 8px dot on the theme colour, always paired with its label. */
.health-dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
}
.health-dot--healthy { background: var(--pos); }
.health-dot--warning { background: var(--warn); }
</style>
