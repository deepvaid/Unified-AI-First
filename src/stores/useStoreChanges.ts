import { watch } from 'vue'
import { defineStore } from 'pinia'
import { localDateKey } from '@/maropay/model'
import { money } from '@/maropay/money'
import { storefrontOffer } from '@/maropay/storefront'
import { demoStoreFor } from '@/storefront/demoStores'
import { DEFAULT_TRADE_SETTINGS } from '@/b2b/settings'
import { contextFor } from '@/storefront/demoStores/install'
import type { StoreSnapshot } from '@/storefront/demoStores'
import { storeKeys } from '@/storefront/createdStores'
import { toHandle } from '@/storefront/handles'
import { coreOf, sameCore, type StoreBrief, type StoreCore } from '@/storeMaker/brief'
import { buildMade } from '@/storeMaker/blueprint'
import { madeStoreOf, type MadeStore } from '@/storeMaker/madeStores'
import { caughtUp, chromeWords, featuresCaughtUp, fieldsAfter, lookAfter, menusAfter, pagesAfter, productsAfter, sectionIdOf, viewOfPage } from '@/storeMaker/storeDiff'
import type { PageView } from '@/storeMaker/storeEdits'
import { browserStorage } from './demoKeep'
import { useBookingsStore } from './useBookings'
import { useCommerceStore } from './useCommerce'
import { useDemoStores } from './useDemoStores'
import { useMaropayStore } from './useMaropay'
import { useProductExtrasStore } from './useProductExtras'
import { useSalesChannelsStore, type SalesChannel } from './useSalesChannels'
import { useStoreContentStore } from './useStoreContent'
import { useStoreNavigationStore } from './useStoreNavigation'
import { useStoreThemesStore } from './useStoreThemes'
import { useStorefrontStore } from './useStorefront'
import { useSubscriptionsStore } from './useSubscriptions'
import { useTradeAccountsStore } from './useTradeAccounts'

// Changing a store Da Vinci made while it stands. A change is worked out from the store built
// before and after it (src/storeMaker/storeDiff.ts) and goes in two places:
//   - its look, words and parts: the theme's draft, the one the theme editor shows as well;
//   - its products, name, menus, pages, and what it does beyond selling (bookings, subscriptions,
//     business accounts): applied at Publish. Until then the frame beside the
//     conversation, which keeps nothing (src/storeMaker/frameSandbox.ts), applies them for itself.

/** The parts of a store that a merchant's own hand leaves something in. */
const BY_HAND = /\.(?:themes|products|content|menus|booking-setup|plans|trade-settings|price-lists)\.v\d+$/

export const useStoreChangesStore = defineStore('storeChanges', () => {
  const channelOf = (brief: Pick<StoreBrief, 'store'>): SalesChannel | undefined =>
    brief.store ? useSalesChannelsStore().channels.find((channel) => channel.id === brief.store!.channelId) : undefined

  /** The name the store's channel goes by with this brand: the brand's, unless another channel has it. */
  function nameWith(brief: StoreBrief, channel: SalesChannel, core: StoreCore): string {
    const { name } = core.brand
    return name === brief.live?.brand.name || (channel.name !== name && useSalesChannelsStore().nameTaken(brief.accountId, name)) ? channel.name : name
  }

  /** The whole store this brief would make of `core`, as it stands on its channel. */
  function built(brief: StoreBrief, channel: SalesChannel, core: StoreCore, channelName: string): StoreSnapshot {
    const { madeId } = brief.store!
    const made: MadeStore = {
      id: madeId, version: 0, madeAt: madeStoreOf(madeId)?.madeAt ?? brief.createdAt, brand: core.brand, kind: brief.kind, product: brief.product, catalog: core.catalog,
      currency: core.currency, photos: brief.photos, words: core.words, layout: core.layout, features: core.features, numbers: brief.numbers, ...(brief.hero && { hero: brief.hero }),
    }
    return buildMade(made, { ...contextFor(demoStoreFor(madeId), channel, localDateKey(Date.now())), channelName })
  }

  const prefixOf = (brief: StoreBrief, channel: SalesChannel): string => contextFor(demoStoreFor(brief.store!.madeId), channel, localDateKey(Date.now())).prefix

  /** Draws a change into the theme's draft. */
  function draw(brief: StoreBrief, from: StoreCore, to: StoreCore): void {
    const channel = channelOf(brief)
    const themes = useStoreThemesStore()
    const theme = channel && themes.themeForChannel(channel.id)
    if (!channel || !theme) return
    const asked = Object.keys(to.words).filter((place) => to.words[place] !== from.words[place])
    const [before, after] = [built(brief, channel, from, channel.name).theme, built(brief, channel, to, channel.name).theme]
    themes.redraw(theme.id, lookAfter(theme, before, after, prefixOf(brief, channel), asked))
  }

  /** Changes what the store sells, what it is called, and its menus and pages. */
  function apply(brief: StoreBrief, from: StoreCore, to: StoreCore): void {
    const channel = channelOf(brief)
    if (!channel) return
    const name = nameWith(brief, channel, to)
    const [before, after] = [built(brief, channel, from, channel.name), built(brief, channel, to, name)]
    const commerce = useCommerceStore()
    const rows = commerce.products.filter((product) => product.channelIds?.includes(channel.id))
    if (JSON.stringify(before.products) !== JSON.stringify(after.products)) commerce.changeStoreProducts(channel.id, productsAfter(rows, before.products, after.products), 'Da Vinci')
    const words = chromeWords(after.chrome)
    if (JSON.stringify(chromeWords(before.chrome)) !== JSON.stringify(words)) useStorefrontStore().setWords(channel.id, words)
    const navigation = useStoreNavigationStore()
    const menus = navigation.menusForChannel(channel.id)
    for (const [index, menu] of menusAfter(menus, before.menus, after.menus).entries()) if (menu !== menus[index]) navigation.saveMenu(menu)
    const content = useStoreContentStore()
    for (const page of pagesAfter(content.entries.filter((entry) => entry.channelId === channel.id), before.content, after.content)) content.saveEntry(page)
    if (name !== channel.name) useSalesChannelsStore().renameCreated(channel.id, name)
    applyFeatures(channel.id, before, after)
  }

  /** What the store does beyond selling. A part that was switched off keeps what people did with it: their bookings, subscriptions and accounts. */
  function applyFeatures(channelId: string, before: StoreSnapshot, after: StoreSnapshot): void {
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
    if (!same(before.booking, after.booking)) {
      const bookings = useBookingsStore()
      const now = bookings.setupFor(channelId)
      bookings.setSetup(channelId, before.booking && after.booking && now ? fieldsAfter(now, before.booking, after.booking) : after.booking ?? null)
    }
    const [wasPlan, isPlan] = [before.plans[0], after.plans[0]]
    if (!same(wasPlan, isPlan)) {
      const subscriptions = useSubscriptionsStore()
      const now = subscriptions.plans.find((plan) => plan.id === (isPlan ?? wasPlan)!.id)
      if (isPlan) subscriptions.putPlan(wasPlan && now ? fieldsAfter(now, wasPlan, isPlan) : isPlan)
      else if (now) (subscriptions.subscribersOn(now.id) ? subscriptions.setPlanStatus(now.id, 'Paused') : subscriptions.deletePlan(now.id))
    }
    if (!same(before.trade, after.trade)) {
      const trade = useTradeAccountsStore()
      const now = trade.settingsFor(channelId)
      if (after.trade) {
        const next = fieldsAfter(now, before.trade?.settings ?? { ...DEFAULT_TRADE_SETTINGS }, after.trade.settings)
        trade.saveSettings(channelId, now.terms.text && !before.trade ? { ...next, terms: now.terms } : next)
      } else trade.saveSettings(channelId, { ...now, enabled: false, access: 'everyone' })
      const extras = useProductExtrasStore()
      const [wasList, isList] = [before.trade?.priceLists[0], after.trade?.priceLists[0]]
      const list = extras.priceListsFor(channelId).find((each) => each.id === (isList ?? wasList)?.id)
      if (isList && !same(wasList, isList)) extras.putPriceList(channelId, isList.id, wasList && list ? fieldsAfter(list, wasList, isList) : isList)
      else if (wasList && !isList) extras.putPriceList(channelId, wasList.id, null)
    }
  }

  /** Gives shoppers the draft. */
  function publish(brief: StoreBrief): void {
    const channel = channelOf(brief)
    if (!channel || !brief.live || !brief.shown) return
    apply(brief, brief.live, brief.shown)
    // Kept even when no word changed: a store without them was put back as it started (`wasRestored`).
    const storefront = useStorefrontStore()
    if (!storefront.hasOwnWords(channel.id)) storefront.setWords(channel.id, chromeWords(built(brief, channel, brief.shown, channel.name).chrome))
    publishTheme(channel.id)
  }
  function publishTheme(channelId: string): void {
    const themes = useStoreThemesStore()
    const theme = themes.themeForChannel(channelId)
    if (theme && themes.hasUnpublishedChanges(theme)) themes.publishTheme(theme.id)
  }

  /** The merchant changed the store by hand, so building it anew would lose something of theirs. */
  const touched = (channelId: string): boolean => storeKeys(browserStorage(), channelId).some((key) => BY_HAND.test(key))

  /** Another theme from the library runs on the store: Da Vinci's changes are made for its own. */
  const runsAnotherTheme = (brief: StoreBrief): string | null => {
    const running = brief.store && useDemoStores().blueprintOf(brief.store.channelId)
    return running && running.id !== brief.store!.madeId ? running.card.name : null
  }

  /** The home page as the merchant sees it, draft and their own edits in the theme editor included; with `core`, as it would be then. */
  function view(brief: StoreBrief, core = brief.shown ?? coreOf(brief)): PageView {
    const channel = channelOf(brief)
    const theme = channel && useStoreThemesStore().themeForChannel(channel.id)
    if (!channel || !theme || !brief.shown) return { parts: [], words: {} }
    const [now, next] = [built(brief, channel, brief.shown, channel.name), built(brief, channel, core, channel.name)]
    const prefix = prefixOf(brief, channel)
    return viewOfPage((sameCore(core, brief.shown) ? theme : lookAfter(theme, now.theme, next.theme, prefix)).templates.home, chromeWords(next.chrome), prefix)
  }

  /** The ways to pay the store takes now, for an answer that names them. */
  const payments = (brief: StoreBrief): string[] =>
    brief.store ? storefrontOffer(useMaropayStore().state, brief.store.channelId, money(10000, brief.currency)).methods.map((method) => method.label) : []

  /** The brief with what happened to the store since: prices changed in Products, stock that was sold, a product deleted. */
  function catchUp(brief: StoreBrief): StoreBrief {
    const channel = channelOf(brief)
    if (!channel || !brief.shown || !brief.brand || runsAnotherTheme(brief)) return brief
    const { ids } = contextFor(demoStoreFor(brief.store!.madeId), channel, localDateKey(Date.now()))
    const rows = useCommerceStore().products.filter((product) => product.channelIds?.includes(channel.id))
    const numberOf = (itemId: string) => { const n = brief.numbers[itemId]; return n === undefined ? undefined : ids.product(n) }
    const base = brief.live ?? brief.shown
    const does = {
      booking: useBookingsStore().setupFor(channel.id),
      subscribe: useSubscriptionsStore().plans.some((plan) => plan.channelId === channel.id && plan.status === 'Active'),
      trade: useTradeAccountsStore().settingsFor(channel.id).enabled,
    }
    const withFeatures = (core: StoreCore): StoreCore => {
      const features = featuresCaughtUp(core.features, base.features, does)
      return features === core.features ? core : { ...core, features }
    }
    const read = caughtUp(brief.shown, base, rows, numberOf)
    const now = { core: withFeatures(read.core), base: withFeatures(read.base) }
    if (now.core === brief.shown && now.base === base) return brief
    // Only the products can have moved. The conversation's own list may be ahead of the store by one that has no price yet.
    const catalog = caughtUp(coreOf(brief), base, rows, numberOf).core.catalog
    // What an undo goes back to catches up too, or taking back a color would bring sold stock back.
    const changes = brief.changes.map((change) => ({ ...change, before: withFeatures(caughtUp(change.before, base, rows, numberOf).core) }))
    return { ...brief, catalog, features: withFeatures(coreOf(brief)).features, shown: now.core, live: brief.live && now.base, changes }
  }

  /** The store was put back as it started since Da Vinci last published to it. */
  const wasRestored = (brief: StoreBrief): boolean => {
    const made = brief.store && madeStoreOf(brief.store.madeId)
    if (!made || !brief.live || useStorefrontStore().hasOwnWords(brief.store!.channelId)) return false
    return !sameCore(brief.live, coreOfMade(made)) && !touched(brief.store!.channelId)
  }
  const coreOfMade = (made: MadeStore): StoreCore => ({ brand: made.brand, catalog: made.catalog, currency: made.currency, words: made.words ?? {}, layout: made.layout ?? { order: null, hidden: [], added: [] }, features: made.features ?? {} })

  /**
   * Inside the frame: lays the draft over the store, and keeps doing so as it changes. The look is
   * the theme's own draft; the rest is applied here, to this page's copy of the store only.
   */
  function follow(channelId: string, read: () => StoreBrief | undefined): void {
    let drawn: StoreCore | null = null
    const show = () => {
      const brief = read()
      if (!brief?.live || !brief.shown) { drawn = null; return }
      const from = drawn ?? brief.live
      if (!sameCore(from, brief.shown)) apply(brief, from, brief.shown)
      drawn = brief.shown
    }
    // After this page's own copy of the store has come in (useDemoStores).
    setTimeout(() => watch(() => read()?.shown, show, { immediate: true }))
    // The store itself changed outside (an order took stock, a price in Products): the draft goes over it again.
    window.addEventListener('storage', (event) => {
      if (event.key && !event.key.includes(`.${channelId}.`)) return
      setTimeout(() => { drawn = null; show() })
    })
  }

  /** Where a change shows (Turn.at): a part of the home page by its section, or for a feature the page it is on ("/book"). */
  function placeOf(brief: StoreBrief, at: string): string {
    const channel = channelOf(brief)
    if (!channel || at === 'top' || at === 'bottom') return at
    if (at === 'feature:booking') return '/book'
    if (at === 'feature:trade') return '/trade/apply'
    if (at !== 'feature:subscribe') return sectionIdOf(prefixOf(brief, channel), at)
    const { plans, products } = built(brief, channel, brief.shown ?? coreOf(brief), channel.name)
    const product = products.find((each) => plans[0]?.productIds.includes(each.id))
    return product ? `/products/${toHandle(product.name)}-${product.id}` : '/collections/all'
  }

  return { draw, apply, publish, publishTheme, touched, runsAnotherTheme, view, payments, catchUp, wasRestored, coreOfMade, follow, placeOf }
})
