<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useChatbotStore } from '@/stores/useChatbot'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { waysHidden } from '@/b2b/payWays'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMaropayStore } from '@/stores/useMaropay'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useSizeChartsStore } from '@/stores/useSizeCharts'
import { useStoreCampaignsStore } from '@/stores/useStoreCampaigns'
import { useStoreThemesStore } from '@/stores/useStoreThemes'
import { useStorefrontStore } from '@/stores/useStorefront'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import type { Money } from '@/maropay/money'
import { storefrontOffer } from '@/maropay/storefront'
import { activeCampaign } from '@/storefront/campaigns'
import { canSearch } from '@/storefront/storeSearch'
import { checkoutProfile } from '@/storefront/checkoutProfile'
import { formatStorePrice } from '@/storefront/price'
import { chartFor } from '@/storefront/sizeCharts'
import { fitState, sellsParts as sellsPartsIn } from '@/storefront/fitment'
import type { FitmentProduct, Vehicle } from '@/storefront/fitment'
import { useStorefrontVehicleStore } from '@/stores/useStorefrontVehicle'
import { storefrontProducts } from './storefrontCatalog'
import type { SizedProduct } from '@/storefront/sizeCharts'
import { roundForDisplay } from '@/subscriptions/plans'
import { storefrontThemeVars } from '@/stores/themeBuilderData'
import { checkoutLookVars, shownExpress } from '@/storefront/checkoutSettings'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { STORE_SHOWN, inStoreFrame, isLookAt } from '@/storeMaker/frame'
import { useStoreChangesStore } from '@/stores/useStoreChanges'
import { useStoreMakerStore } from '@/stores/useStoreMaker'
import StorefrontChat from './StorefrontChat.vue'
import StorefrontFooter from './StorefrontFooter.vue'
import StorefrontStoreChanged from './StorefrontStoreChanged.vue'
import { useDemoStores } from '@/stores/useDemoStores'
import StorefrontBuyingFor from './StorefrontBuyingFor.vue'
import StorefrontHeader from './StorefrontHeader.vue'
import StorefrontHome from './StorefrontHome.vue'
import StorefrontVehicleDrawer from './StorefrontVehicleDrawer.vue'
import { STOREFRONT, storefrontControlVars } from './storefrontContext'
import { useCheckoutSettings } from './storefrontCheckoutSettings'
import { storefrontTrade } from './storefrontTrade'
import { announce } from './storefrontAnnouncer'
import { useMerchandisingStore } from '@/stores/useMerchandising'

// A Maropost web store as its shoppers see it — full page, no admin chrome. Opened
// from Themes › Show store and the store editor's View store. It draws the store's
// theme as last published, never the builder's draft (colours, fonts, corner radius as CSS custom properties) and the
// header and footer the storefront renders (useStorefront; drawn by StorefrontHeader
// and StorefrontFooter). Neelam-Store's is the
// UAT crawl (docs/rebuild/neelam-store/CRAWL-SUMMARY.md). How the store takes
// payment — methods, express buttons, instalments — is the store's Maropay setup
// (Store › Payments), shared with every page as `offerFor`. Checkout gets a
// distraction-free header (logo only) and no footer, as hosted checkouts do.
// A store with business accounts shares them as `trade`: an approved trade buyer who
// is signed in sees trade prices (storefrontProducts), may be offered bank
// transfer, and has their cart kept at those prices.

const route = useRoute()
const router = useRouter()
const salesChannels = useSalesChannelsStore()
const themes = useStoreThemesStore()
const storefronts = useStorefrontStore()
const maropay = useMaropayStore()

const accountId = computed(() => String(route.params.accountId ?? '2000290'))
const channelId = computed(() => String(route.params.channelId ?? ''))
const found = computed(() => {
  const channel = salesChannels.getChannel(accountId.value, channelId.value)
  return channel?.type === 'web_store' ? channel : undefined
})

const base = computed(() => `/accounts/${accountId.value}/sales_channels/${channelId.value}/storefront`)

function link(href: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return href
  if (href === '/') return base.value
  // A relative href without a leading slash resolves from the storefront root, as it does from the real home page.
  return href.startsWith('/') ? `${base.value}${href}` : `${base.value}/${href}`
}

const channel = computed(() => found.value!)
// A store Da Vinci made is not open until its merchant opens it. Until then shoppers read that it is opening
// soon; the frame beside the conversation shows all of it, and on an open store the draft: the theme's, and
// the products, name and pages laid over this page's own copy (useStoreChanges).
const inDaVinciFrame = inStoreFrame()
const root = ref<HTMLElement | null>(null)
if (inDaVinciFrame) {
  const accountId = String(route.params.accountId)
  useStoreChangesStore().follow(channelId.value, () => useStoreMakerStore().briefs(accountId).find((brief) => brief.store?.channelId === channelId.value))
  // The part of the page a change was made in, asked for by the page around the frame.
  const onAsked = async (event: MessageEvent) => {
    if (event.origin !== window.location.origin || event.source !== window.parent || !isLookAt(event.data)) return
    const { section } = event.data
    if (section.startsWith('/')) return void router.push(link(section))
    if (route.name !== 'StorefrontHome') await router.push({ name: 'StorefrontHome', params: { accountId, channelId: channelId.value } })
    // The change itself comes by the browser's storage, a moment after this: a new part is not on the page yet.
    const find = () => root.value?.querySelector(`[data-section="${CSS.escape(section)}"]`)
    for (let tries = 0; tries < 20 && section !== 'top' && section !== 'bottom' && !find(); tries++) await new Promise((resolve) => setTimeout(resolve, 50))
    const box = find()?.getBoundingClientRect()
    const page = document.documentElement
    const top = section === 'top' ? 0 : section === 'bottom' ? page.scrollHeight : box ? window.scrollY + box.top - Math.max(80, (window.innerHeight - box.height) / 2) : null
    // Not scrollIntoView: that would scroll the page around the frame as well.
    if (top !== null) window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  onMounted(() => {
    window.addEventListener('message', onAsked)
    // After the draft is laid over the store, which waits for this page's copy of it.
    setTimeout(() => window.parent.postMessage(STORE_SHOWN, window.location.origin), 50)
  })
  onBeforeUnmount(() => window.removeEventListener('message', onAsked))
}
const unopened = computed(() => !!found.value?.webStore?.unopened && !inDaVinciFrame)
const ownTheme = computed(() => (found.value ? (inDaVinciFrame ? themes.themeForChannel(found.value.id) : themes.publishedThemeFor(found.value.id)) : undefined))
const theme = computed(() => (unopened.value ? undefined : ownTheme.value))
const chrome = computed(() => storefronts.chromeFor(channel.value))
const currency = computed(() => found.value?.webStore?.currency ?? maropay.account?.currency ?? 'USD')
// Kronor are shown whole ("586 kr" for 585,90): only the display is rounded, the order keeps the exact amount.
// An amount in another currency (an order placed while another theme ran) keeps its own format: "$64.99", not "64,99 US$".
const localeFor = (amount: Money) => (amount.currency === currency.value ? found.value?.webStore?.locale : undefined)
const formatMoney = (amount: Money) => formatStorePrice(roundForDisplay(amount), localeFor(amount))
// What is charged is never rounded: the checkout, the pay button and the receipt read "585,90 kr".
const formatExact = (amount: Money) => formatStorePrice(amount, localeFor(amount))
const ownMoneyFormat = computed(() => Boolean(found.value?.webStore?.locale))
const checkout = computed(() => checkoutProfile(found.value?.webStore?.currency))
const demo = computed(() => found.value?.webStore?.demo === true)

// Business accounts: the store's settings, and whether whoever is signed in on this tab is an approved trade buyer.
const trade = storefrontTrade(() => channelId.value)

const { settings: checkoutSettings } = useCheckoutSettings(channelId)

// A link that opens the store as one of its business buyers (`?as=avery.keene@example.com`), to show somebody their side. Sign-in is mocked.
watch(() => [route.query.as, found.value?.id] as const, async ([as, id]) => {
  if (typeof as !== 'string' || !id || !useTradeAccountsStore().companiesOfBuyer(id, as).length) return
  useStorefrontShopperStore().signIn(id, as)
  const { as: _as, ...query } = route.query
  await router.replace({ query })
}, { immediate: true })

// An approved trade buyer is also offered bank transfer where the store lets them; checkout starts the payment with the same flag.
const tradeAccounts = useTradeAccountsStore()
function offerFor(amount: Money) {
  const company = trade.buyer.value?.company
  // The checkout builder says which express buttons show, on every page that has them.
  return storefrontOffer(maropay.state, channelId.value, amount, { format: formatExact, tradeBankTransfer: trade.bankTransfer.value,
    hiddenWays: [...waysHidden(tradeAccounts.records[channelId.value]?.hiddenWays, trade.buyer.value?.customerGroup), ...(trade.buyer.value && !trade.can('account') ? ['account' as const] : [])],
    tradeCredit: company && tradeAccounts.creditFor(company), companyName: company?.name, order: checkoutSettings.value.payment.order, off: checkoutSettings.value.payment.off,
    shownExpress: (methods) => shownExpress(methods, checkoutSettings.value) })
}

// A running campaign's message takes the store's announcement bar for as long as it runs.
const campaignMessage = computed(() => activeCampaign(useStoreCampaignsStore().campaigns, channelId.value)?.offer?.message.trim() ?? '')

// A visit is one session on the store's Merchandising package, however many pages it opens: once per tab.
const merchandising = useMerchandisingStore()
watch(channelId, (id) => {
  const key = `mp.storefront.session.${id}`
  try {
    if (!id || sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    return
  }
  merchandising.countSession(id)
}, { immediate: true })

// Search is Merchandise Cloud's: a store has it once it is connected (canSearch, the rule the admin's previews share).
const searchable = computed(() => canSearch(found.value, useCommerceStore().products))

// The richer theme drawing (Northfold, Torqline) and what its pieces read: the store's size charts.
const demoStores = useDemoStores()
const torqline = computed(() => demoStores.blueprintOf(channelId.value)?.id === 'torqline')
const sectionsDrawing = computed(() => theme.value?.styles.drawing === 'sections')
const sizeChartsStore = useSizeChartsStore()
const sizeCharts = computed(() => sizeChartsStore.chartsForChannel(channelId.value))
const sizeChartFor = (product: SizedProduct) => chartFor(product, sizeCharts.value)

// An auto-parts store (Torqline): the shopper's vehicle, kept per store for the tab, and how each part fits it.
const commerce = useCommerceStore()
const sellsParts = computed(() => sectionsDrawing.value && sellsPartsIn(storefrontProducts(commerce.products, channelId.value)))
const vehicles = useStorefrontVehicleStore()
const vehicle = computed(() => (sellsParts.value ? vehicles.vehicleFor(channelId.value) : null))
const setVehicle = (next: Vehicle | null) => vehicles.setVehicle(channelId.value, next)
const fitOf = (product: FitmentProduct) => fitState(product, vehicle.value)
// The vehicle selector's drawer is open; any page, the header chip and the chat open it.
const vehicleDrawer = ref(false)
const chooseVehicle = () => { if (sellsParts.value) vehicleDrawer.value = true }
// A wishlist (Lumos): the sections drawing, with the wishlist among the header's tools. Kept per store in
// this browser (useStorefrontWishlist); the classic drawing keeps its own header heart.
const wishlist = computed(() => sectionsDrawing.value && chrome.value.headerTools.includes('wishlist'))
provide(STOREFRONT, {
  channel, theme, chrome, link, currency, formatMoney, formatExact, ownMoneyFormat, checkout, demo, searchable, campaignMessage, offerFor,
  sectionsDrawing, sizeCharts, sizeChartFor, announce, sellsParts, vehicle, setVehicle, fitOf, chooseVehicle, wishlist, trade,
})

// A cart line keeps its price as added, so the cart follows the shopper's trade discount: when it
// changes (they sign in or out, the merchant approves or revokes them, or edits the price list, here
// or in the admin's tab) the lines bought once are put at the prices this shopper is shown now.
const cart = useStorefrontCartStore()
watch(() => [channelId.value, trade.pricedBy.value] as const, ([id, by]) => {
  cart.followTradeDiscount(id, by, storefrontProducts(commerce.products, id))
}, { immediate: true })
// A product this shopper may no longer see (they signed out, or buy for another company) leaves the cart, and the cart says so.
watch(() => [channelId.value, trade.buyer.value?.id ?? '', tradeAccounts.accessFor(channelId.value)] as const, ([id, , rules]) => {
  if (!rules.length || !cart.linesFor(id).length) return
  const gone = cart.prune(id, storefrontProducts(commerce.products, id).map((product) => product.id))
  if (gone.length) cart.noteUnavailable(id, gone.map((line) => line.name))
}, { immediate: true })
// An approved trade buyer is offered no plan (plansOfferedTo), whatever their discount: a subscription
// put in the cart before they signed in, or before they were approved, is bought once instead; one sold
// only on a plan (a starter kit) is taken out, and the cart page says why.
watch(() => [channelId.value, !!trade.buyer.value] as const, ([id, isBuyer]) => {
  if (isBuyer) cart.buyOnce(id, storefrontProducts(commerce.products, id))
}, { immediate: true })

/** After the store-change note goes, the keyboard moves to the page's heading. */
function focusPageHeading(): void {
  const heading = document.querySelector<HTMLElement>('.sf-body h1')
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus()
}

// A store shown to prospects names itself in the browser tab, where the router's fallback reads "Storefront home · Maropost".
// The wordmark too: a theme applied in another tab renames the store without a navigation.
watch(() => [route.fullPath, demo.value, found.value && chrome.value.wordmark], () => {
  if (demo.value) document.title = chrome.value.wordmark
}, { immediate: true, flush: 'post' })

const minimal = computed(() => route.meta.minimalChrome === true)

// The store's chatbot, on its pages. Only a store shown to prospects has the widget so far; other
// stores keep their chatbot in the admin alone. It stays off the checkout, which is distraction-free.
const chatbots = useChatbotStore()
const chatbot = computed(() => (demo.value ? chatbots.onStorefront(channelId.value) : undefined))
// The theme's variables, and its form controls' when it draws its own (storefrontControlVars).
// On the checkout, the look the store's checkout builder gives it (its Background layer) goes
// over the theme's: only what the merchant set there, so the rest stays the theme's.
const themeVars = computed(() => ({
  ...storefrontThemeVars(ownTheme.value?.styles),
  ...storefrontControlVars(theme.value?.styles),
  ...(minimal.value ? checkoutLookVars(checkoutSettings.value.look) : {}),
}))
</script>

<template>
  <!-- A store is drawn in its theme's colours whatever the merchant's app is set to: the app's own
       parts in it (fields, rows, drawers and dialogs) stay light too. -->
  <v-theme-provider v-if="found" theme="maropostLight">
    <div ref="root" class="storefront sf-surface mp-force-light" :class="{ 'sf-surface--sections': sectionsDrawing, 'sf--torqline': torqline }" :style="themeVars">
      <!-- The sections drawing's own skip link, in the theme's button colours; it stands in for the app's (same target). -->
      <a v-if="sectionsDrawing" href="#main-content" class="sf-skip">Skip to main content</a>
      <StorefrontHome v-if="unopened" class="sf-body" />
      <template v-else>
        <StorefrontHeader :torqline="torqline" />
        <StorefrontBuyingFor />

        <div class="sf-body">
          <!-- Why the cart was emptied, on whatever page the shopper is on when the store changes (the cart page places its own). -->
          <StorefrontStoreChanged v-if="route.name !== 'StorefrontCart'" class="sf-body__changed" @dismissed="focusPageHeading" />
          <RouterView />
        </div>

        <StorefrontFooter />

        <!-- An auto-parts store's vehicle selector: one drawer, opened from any page by `chooseVehicle`. -->
        <StorefrontVehicleDrawer v-if="sellsParts" v-model="vehicleDrawer" />

        <!-- Hidden, not removed, on the checkout: the conversation is still there when the shopper comes back. -->
        <StorefrontChat v-if="chatbot" v-show="!minimal" :key="chatbot.id" :chatbot="chatbot" />
      </template>
    </div>
  </v-theme-provider>

  <MpEmptyState
    v-else
    icon="store"
    title="Storefront not found"
    description="This sales channel doesn’t exist or isn’t a web store."
    :heading-level="1"
  />
</template>

<style scoped src="./storefront-surface.css"></style>
<style scoped src="./torqline.css"></style>
<style scoped>
/* ─────────────────────────────────────────────────────────────────────────────
 * P4-8 — DELIBERATELY OUT OF SYSTEM, like StorefrontPreview. This is a
 * merchant's storefront as their theme draws it, not
 * Marobase chrome: colours, fonts and radius come from the store's theme
 * (--sf-*), and the fixed sizes below are Aurora's, measured on Neelam-Store.
 * It never follows the app's dark mode. The header and footer, and their rules,
 * are StorefrontHeader's and StorefrontFooter's.
 * ───────────────────────────────────────────────────────────────────────────── */
.storefront {
  --sf-search-border: #9e9e9e;
  --sf-gutter: 24px;
  --sf-measure: 1200px;
  /* The store is light whatever the admin's theme: its radios, checkboxes and selects too. */
  color-scheme: light;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  /* The checkout's background picture, when its builder sets one. */
  background-image: var(--sf-co-page-image, none);
  background-position: center;
  background-size: cover;
}

.storefront a {
  color: inherit;
  text-decoration: none;
}

.storefront a:hover {
  text-decoration: underline;
}

/* Body */
.sf-body {
  flex: 1;
}

/* On the page's own measure, above whatever page is open (its bottom margin is the note's own). */
.sf-body__changed {
  max-width: var(--sf-measure, 1200px);
  margin: 0 auto;
  padding: 24px var(--sf-gutter, 24px) 0;
}

.sf-body__changed:empty,
.sf-body__changed:not(:has(.sf-changed)) {
  padding: 0;
}

/* The sections drawing's skip link: the theme's text on its page colour, framed in the
   text colour so it stands out on a dark announcement bar and on the light header alike;
   square as the theme draws its buttons, fully in view when focused. The app's own
   (App.vue) stays as it is everywhere else and steps aside only while this one is here. */
.sf-skip {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 40;
  padding: 10px 16px;
  border: 2px solid var(--sf-text, #121011);
  border-radius: var(--sf-button-radius, var(--sf-corner, 0px));
  background: var(--sf-bg, #ffffff);
  color: var(--sf-text, #121011) !important;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  text-decoration: none !important;
  transform: translateY(calc(-100% - 16px));
}

.sf-skip:focus {
  transform: none;
  outline: 2px solid var(--sf-bg, #ffffff);
  outline-offset: 0;
}

:global(.v-application:has(.sf-skip) .skip-link) {
  display: none;
}
</style>
