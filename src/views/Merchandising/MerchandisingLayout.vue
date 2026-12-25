<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/stores/useCommerce'
import { catalogFor } from '@/storefront/catalog'
import { sellsOnlyItsOwn } from '@/utils/ownCatalogue'
import { canSearch } from '@/storefront/storeSearch'
import MpBanner from '@/components/MpBanner.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { channelDomain, merchandisingStatus, MERCHANDISING_STATUS_LABELS, providerLabel, syncWords } from '@/utils/merchandisingChannels'
import { pageKey } from '@/router/pageKey'
import { DEFAULTS_PAGES, includes, PAGE_FEATURES } from '@/plg/merchandising'
import MerchLocked from '@/components/merchandising/MerchLocked.vue'
import MerchSessionBanner from '@/components/merchandising/MerchSessionBanner.vue'
import MerchandisingSidebar from './MerchandisingSidebar.vue'
import { TABLE_FITS_CONTAINER } from '@/composables/useResponsiveTableHeaders'

// Beside the rail a table is far narrower than the window, so it chooses its columns by its own width.
provide(TABLE_FITS_CONTAINER, true)

const route = useRoute()
const router = useRouter()
const salesChannels = useSalesChannelsStore()
const merchandising = useMerchandisingStore()
const accountId = computed(() => String(route.params.accountId ?? '2000290'))
const channelId = computed(() => String(route.params.channelId ?? ''))
watch(channelId, (id) => merchandising.setActiveChannel(id), { immediate: true })
// Leaving Merchandising hands the store back: the dashboards' Merchandise cards read the account's own store, not the last one opened here.
onBeforeUnmount(() => { if (merchandising.activeChannelId === channelId.value) merchandising.setActiveChannel('') })
const channel = computed(() => salesChannels.getChannel(accountId.value, channelId.value))
const status = computed(() => channel.value ? merchandisingStatus(channel.value) : 'unsupported')
const needsSetup = computed(() => status.value === 'setup_required')
// Said on every page of the store but the two that say it themselves.
const syncState = computed(() => merchandising.syncStateFor(channelId.value))
const syncBanner = computed(() => {
  if (['MerchandisingChannelProductSync', 'MerchandisingChannelSetup'].includes(String(route.name))) return null
  switch (syncState.value) {
    case 'missing': return { title: `${syncWords('missing', merchandising.missingFor(channelId.value))} from search.`, text: `Shoppers of ${channel.value!.name} cannot find them.`, action: 'See which' }
    case 'late': return { title: 'No sync for more than a day.', text: `What changed in ${channel.value!.name} since then is not in search yet.`, action: 'See product sync' }
    case 'failed': return { title: 'Syncs are not coming through.', text: `Search on ${channel.value!.name} runs on the products of the last sync that worked.`, action: 'Reconnect' }
    default: return null
  }
})
const syncBannerDismissed = ref(false)
watch(channelId, () => { syncBannerDismissed.value = false })
// Wizard routes (route meta `wizardFlush`) bring their own MpWizardShell bands,
// so the content pane hands them its full box: no padding, no scroll of its own.
const flushChild = computed(() => !!route.meta.wizardFlush && !needsSetup.value)

// The feature this page is, when the store's package leaves it out: the page gives way to what has it.
const locked = computed(() => {
  const feature = PAGE_FEATURES[String(route.name)]
  return feature && !includes(merchandising.planFor(channelId.value), feature) ? feature : null
})

const defaultsPage = computed(() => DEFAULTS_PAGES[String(route.name)])

function backToSelector() {
  router.push({ name: 'MerchandisingHome', params: { accountId: accountId.value } })
}

function reviewSync() {
  router.push({ name: syncState.value === 'failed' ? 'MerchandisingChannelSetup' : 'MerchandisingChannelProductSync', params: { accountId: accountId.value, channelId: channelId.value } })
}

// Connecting syncs the store's products, then opens the workspace. The count
// is the store's own published products, the ones its search will find.
const toast = useToast()
const commerce = useCommerceStore()
const productCount = computed(() => catalogFor(commerce.products, channelId.value, sellsOnlyItsOwn(channel.value)).length)
const content = ref<HTMLElement | null>(null)
const synced = ref<number | null>(null)
let syncTimer = 0

function connectChannel() {
  if (synced.value !== null) return
  synced.value = 0
  syncTimer = window.setInterval(() => {
    if (synced.value! < productCount.value) {
      synced.value = Math.min(productCount.value, synced.value! + Math.max(1, Math.ceil(productCount.value / 8)))
      return
    }
    window.clearInterval(syncTimer)
    const name = channel.value!.name
    salesChannels.connectMerchandising(accountId.value, channelId.value)
    synced.value = null
    // Only what the shop has from now on: a store with nothing to sell yet has no search, and one with no product engine no recommendations.
    const on = !canSearch(channel.value, commerce.products) ? '' : merchandising.productEngineFor(channelId.value) ? ` Search and recommendations are on for ${name}.` : ` Search is on for ${name}.`
    toast.success(`${productCount.value} ${productCount.value === 1 ? 'product is' : 'products are'} synced.${on}`, { title: 'Merchandising connected' })
    // The button that was pressed is gone: the keyboard goes on from the page that took its place.
    void nextTick(() => content.value?.focus())
  }, 160)
}
onBeforeUnmount(() => window.clearInterval(syncTimer))
</script>

<template>
  <div v-if="!channel" class="mp-frame-fill merch-shell d-flex align-center justify-center">
    <v-card flat border rounded="lg" max-width="500">
      <MpEmptyState
        emphasis="prominent"
        illustration="not-found"
        title="Merchandising channel not found"
        description="This channel may have been removed, is offline, or belongs to another account."
        action-label="All sales channels"
        action-icon="arrow-left"
        @action="backToSelector"
      />
    </v-card>
  </div>

  <div v-else class="mp-frame-fill merch-shell d-flex">
    <MerchandisingSidebar :account-id="accountId" :channel="channel" />
    <!-- A div, not <main>: v-main is already the page's main landmark (WCAG W-18). -->
    <div ref="content" tabindex="-1" data-page-scroll class="merch-shell__content" :class="{ 'merch-shell__content--flush': flushChild }">
      <MpBanner
        v-if="syncBanner && !needsSetup && !syncBannerDismissed"
        tone="warning"
        class="mb-5"
        dismissible
        @dismiss="syncBannerDismissed = true"
      >
        <strong>{{ syncBanner.title }}</strong>&nbsp;{{ syncBanner.text }}
        <template #actions>
          <v-btn variant="outlined" color="warning" size="small" class="text-none" @click="reviewSync">{{ syncBanner.action }}</v-btn>
        </template>
      </MpBanner>

      <MerchSessionBanner v-if="!needsSetup && !flushChild" class="mb-5" />

      <div v-if="needsSetup" class="merch-shell__setup d-flex align-center justify-center">
        <v-card flat border rounded="lg" class="merch-shell__setup-card" max-width="620">
          <div class="d-flex align-start ga-4">
            <v-avatar color="warning" variant="tonal" rounded="lg" size="48"><v-icon>plug</v-icon></v-avatar>
            <div>
              <div class="mp-meta-label text-warning">{{ providerLabel(channel) }}</div>
              <h1 class="mp-page-title mb-2">Connect Merchandising to {{ channel.name }}</h1>
              <p class="text-body-2 text-medium-emphasis mb-4">Connecting syncs this store's {{ productCount }} published {{ productCount === 1 ? 'product' : 'products' }}{{ productCount ? ' and turns on search and recommendations for its shoppers' : '' }}. Your Commerce data stays as it is.</p>
              <div class="d-flex flex-wrap ga-2 mb-6">
                <v-chip size="small" variant="tonal">{{ channelDomain(channel) }}</v-chip>
                <MpStatusChip :status="MERCHANDISING_STATUS_LABELS[status]" type="general" size="md" show-icon />
              </div>
              <div v-if="synced !== null" class="mb-4" role="status">
                <v-progress-linear :model-value="productCount ? (synced / productCount) * 100 : 100" color="primary" rounded height="6" aria-label="Product sync" />
                <div class="text-caption text-medium-emphasis mt-2">Syncing products: {{ synced }} of {{ productCount }}</div>
              </div>
              <div class="d-flex flex-wrap ga-3">
                <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plug" :loading="synced !== null" @click="connectChannel">Connect Merchandising</v-btn>
                <v-btn variant="text" class="text-none" :disabled="synced !== null" @click="backToSelector">Choose another channel</v-btn>
              </div>
            </div>
          </div>
        </v-card>
      </div>

      <MerchLocked v-else-if="locked" :feature="locked" :title="defaultsPage ? 'Default merchandising' : undefined" :kept="merchandising.keptOf(defaultsPage ?? [locked], channelId)" :heading-level="1" class="h-100" />

      <!-- A page's own state (a selection, an open editor) never carries to another store or rule. -->
      <router-view v-else :key="pageKey" />
    </div>
  </div>
</template>

<style scoped lang="scss">
/* .mp-frame-fill owns the bleed-to-edge margins and the frame height; the
   content pane restates the shell's inset as its own padding. */
.merch-shell {
  align-items: stretch;
}

.merch-shell__content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--mp-space-24) var(--mp-layout-shellInsetInline) var(--mp-layout-shellInsetBlock);
}

/* A list page fills the pane and grows past it, so the pane scrolls: held to the pane's height, its
   cards would shrink and cut off their own rows and buttons. */
.merch-shell__content > :deep(.h-100:has(.v-table)) {
  height: auto !important; /* over Vuetify's own !important */
  min-height: 100%;
}

/* Wizard child (MpWizardShell standalone) owns its bands and scroll. */
.merch-shell__content--flush {
  padding: 0;
  overflow: hidden;
}

/* Focused by script after connecting, never by Tab: no ring around the whole page. */
.merch-shell__content:focus {
  outline: none;
}

.merch-shell__setup {
  min-height: 60vh;
}

.merch-shell__setup-card {
  padding: var(--mp-component-card-paddingSpacious);
}

/* Below the split breakpoint the rail stacks above the content and the page
   scrolls as one — the frame's fixed height and clipping are released. */
@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .merch-shell { flex-direction: column; height: auto; overflow: visible; }
  .merch-shell__content { overflow: visible; padding: var(--mp-space-20) var(--mp-layout-shellInsetMedium) var(--mp-layout-shellInsetMedium); }
}

@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  .merch-shell__content { padding: var(--mp-space-16) var(--mp-layout-shellInsetCompact) var(--mp-layout-shellInsetCompact); }
}
</style>
