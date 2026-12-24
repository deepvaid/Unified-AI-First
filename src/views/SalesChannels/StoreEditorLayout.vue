<script setup lang="ts">
import { computed, provide, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { isMarketplaceChannel } from '@/stores/useMarketplaces'
import StoreEditorSidebar from '@/components/saleschannels/StoreEditorSidebar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MarketplaceChannelDetail from '@/views/SalesChannels/MarketplaceChannelDetail.vue'
import { TABLE_FITS_CONTAINER } from '@/composables/useResponsiveTableHeaders'
import { pageKey } from '@/router/pageKey'

// Store editor shell (UAT parity A06b): keeps the global sidebar and adds a
// per-store section rail — the redesigned answer to legacy's full sidebar swap.
// Offline/POS channels render without the rail (its sections are web-store concepts).
// A marketplace channel has a page of its own: no storefront, payments, themes or POS.
// Beside the rail a table is far narrower than the window, so it chooses its columns by its own width.
provide(TABLE_FITS_CONTAINER, true)

const route = useRoute()
const router = useRouter()
const salesChannelsStore = useSalesChannelsStore()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})

const channelId = computed(() => {
  const value = route.params.channelId
  return (Array.isArray(value) ? value[0] : value) ?? ''
})

const channel = computed(() => salesChannelsStore.getChannel(accountId.value, channelId.value))
const showRail = computed(() => channel.value?.type === 'web_store')
const marketplaceChannel = computed(() => (isMarketplaceChannel(channel.value) ? channel.value : null))

// The store editor's other pages (themes, payments…) are a web store's: a marketplace goes back to its page.
watch([marketplaceChannel, () => route.name], ([marketplace, name]) => {
  if (marketplace && name !== 'SalesChannelDetail') {
    router.replace({ name: 'SalesChannelDetail', params: { accountId: accountId.value, channelId: channelId.value } })
  }
}, { immediate: true })
</script>

<template>
  <div v-if="!channel" class="h-100 d-flex align-center justify-center">
    <v-card variant="flat" border rounded="lg" class="mp-card-inset" max-width="420">
      <MpEmptyState
        emphasis="prominent"
        illustration="not-found"
        title="Sales channel not found"
        description="The store you're trying to manage doesn't exist or was removed."
        action-label="Back to sales channels"
        @action="router.push({ name: 'SalesChannels', params: { accountId } })"
      />
    </v-card>
  </div>

  <div v-else-if="showRail" class="store-shell mp-frame-fill d-flex">
    <StoreEditorSidebar :channel="channel" />
    <!-- A div, not <main>: v-main is already the page's main landmark. -->
    <div class="store-shell__content" data-page-scroll>
      <router-view :key="pageKey" />
    </div>
  </div>

  <MarketplaceChannelDetail v-else-if="marketplaceChannel" :key="marketplaceChannel.id" :channel="marketplaceChannel" />

  <router-view v-else :key="pageKey" />
</template>

<style scoped lang="scss">
/* Mirrors SettingsLayout and MaropayLayout: .mp-frame-fill owns the bleed-to-edge
   margins and the frame height; the content pane restates the shell's inset as
   its padding. */
.store-shell {
  align-items: stretch;
}

.store-shell__content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--mp-space-24) var(--mp-layout-shellInsetInline) var(--mp-layout-shellInsetBlock) var(--mp-layout-shellInsetBlock);
}

/* A list page grows past the pane, which scrolls: held to the pane's height, its card would cut off its
   own rows and buttons (as in MerchandisingLayout). */
.store-shell__content > :deep(.h-100:has(.v-table)) {
  height: auto !important; /* over Vuetify's own !important */
  min-height: 100%;
}

@media (max-width: 1024px) {
  .store-shell__content {
    padding: var(--mp-space-20) var(--mp-layout-shellInsetMedium) var(--mp-layout-shellInsetMedium) var(--mp-layout-shellInsetMedium);
  }
}

@media (max-width: 900px) {
  .store-shell {
    flex-direction: column;
    height: auto;
    min-height: var(--mp-frame-height);
    overflow: visible;
  }

  .store-shell__content {
    overflow: visible;
  }
}

@media (max-width: 640px) {
  .store-shell__content {
    padding: var(--mp-space-16) var(--mp-layout-shellInsetCompact) var(--mp-layout-shellInsetCompact) var(--mp-layout-shellInsetCompact);
  }
}
</style>
