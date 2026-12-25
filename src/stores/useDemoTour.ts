import { useTradeReplay } from './useTradeReplay'
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'
import type { RouteLocationRaw, Router } from 'vue-router'
import { businessName } from '@/b2b/applications'
import { quickOrderRows } from '@/b2b/ordering'
import { WHOLESALE_GROUP } from '@/b2b/settings'
import { RETRY_SETTLE_MS, countListings } from '@/marketplace/listings'
import { productHandle } from '@/storefront/handles'
import {
  backward, currentStep, forward, offered, readTour, resized, started, stepCount, tourFor, writeTour,
} from '@/tour/tour'
import type { TourId, TourPlace, TourProgress, TourResolver, TourSetup, TourStep } from '@/tour/tour'
import { storefrontProducts } from '@/views/Storefront/storefrontCatalog'
import { useAccountsStore } from './useAccounts'
import { useCommerceStore } from './useCommerce'
import { useMarketplacesStore } from './useMarketplaces'
import type { MarketplaceChannel } from './useMarketplaces'
import { useProfitStore } from './useProfit'
import { useSalesChannelsStore } from './useSalesChannels'
import { useStorefrontCartStore } from './useStorefrontCart'
import { useStorefrontShopperStore } from './useStorefrontShopper'
import { useSubscriptionsStore } from './useSubscriptions'
import { useTradeAccountsStore } from './useTradeAccounts'

// A guided tour as the app runs it (the tours and their steps are data, in
// src/tour/tour.ts): where this tab is in the tour, the route each step opens, and what
// the tour does so that the page has something to show. A step names its set-up and, when
// its page is a record picked on the spot, its resolver; each is a few lines here. Trade
// reviews run in a tab-local replay. Checkout uses the store’s approved buyer.

function tabStorage(): Storage | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage
  } catch {
    return undefined
  }
}

export const useDemoTourStore = defineStore('demoTour', () => {
  const progress = ref<TourProgress | null>(readTour(tabStorage()))
  /** What the tour did for the visitor on the step it is on; said on the card. */
  const note = ref('')
  function keep(next: TourProgress | null): void {
    progress.value = next
    writeTour(tabStorage(), next)
  }

  const tour = computed(() => (progress.value ? tourFor(progress.value.id) : null))
  const step = computed(() => currentStep(progress.value))
  const buyerLabel = computed(() => {
    const store = tour.value?.channelId
    if (!store || step.value?.side !== 'Storefront' || step.value.review || step.value.id === 'store') return ''
    const buyer = useTradeAccountsStore().buyerFor(store, useStorefrontShopperStore().emailFor(store))
    return buyer ? buyer.name.split(' ')[0] + (buyer.isCompanyAdmin ? ' · Admin' : ' · Buyer') : ''
  })
  const replay = useTradeReplay()
  watch(() => step.value?.review, stage => replay.show(stage), { immediate: true, flush: 'sync' })
  const count = computed(() => (progress.value ? stepCount(progress.value) : ''))
  const isOffered = computed(() => progress.value?.status === 'offered')

  // ── The account and the store the tour runs on ─────────────────────

  /** The tour's store; '' for a tour of the admin alone, whose set-ups never ask for it. */
  const channelId = (): string => tour.value?.channelId ?? ''
  /** The account of the tour's store; the account in use for a tour without one. */
  const accountId = (): string => useSalesChannelsStore().channels.find((c) => c.id === channelId())?.accountId ?? useAccountsStore().activeId

  /** A step's page as a route: the account always, the tour's store on a Storefront step. */
  function route(side: TourStep['side'], place: TourPlace): RouteLocationRaw {
    const store = side === 'Storefront' && channelId() ? { channelId: channelId() } : {}
    return { name: place.name, params: { accountId: accountId(), ...store, ...place.params }, ...(place.query ? { query: place.query } : {}) }
  }

  // ── Set-ups: what a step needs done first ──────────────────────────

  /**
   * Makes the visitor an approved trade buyer on the store: the account they are signed
   * in with if it is one, else the store's seeded buyer. The card says who when the tour
   * signed them in, and when asked to (`say`: the step that first shows trade prices).
   */
  function signInAsBuyer(say = false): void {
    const shopper = useStorefrontShopperStore()
    const trade = useTradeAccountsStore()
    const mine = trade.buyerFor(channelId(), shopper.emailFor(channelId()))
    if (mine) {
      if (say) note.value = `You are signed in as ${mine.company.name}, an approved business account.`
      return
    }
    const seeded = trade.sampleBuyerFor(channelId())
    if (!seeded) return
    shopper.signIn(channelId(), seeded.applicant.email)
    note.value = `You are signed in as ${businessName(seeded)}, an approved business account.`
  }

  /** An empty cart gets a sample order past the store's minimum, so the checkout has something to show. */
  function fillEmptyCart(): void {
    const cart = useStorefrontCartStore()
    if (cart.linesFor(channelId()).length) return
    const minimum = useTradeAccountsStore().settingsFor(channelId()).minOrder
    let total = 0
    for (const row of quickOrderRows(storefrontProducts(useCommerceStore().products, channelId())).filter((r) => r.inStock)) {
      if (total >= Math.max(minimum * 1.2, 1)) break
      const qty = 4
      const added = cart.add(channelId(), row.product, qty, row.variant ? { variant: row.variant } : undefined)
      total += Number(row.price) * added.qty
    }
    if (total > 0) note.value = `${note.value} A sample order is in the cart.`.trim()
  }

  function companyPersona(admin: boolean, checkout = false) {
    const trade = useTradeAccountsStore()
    const id = channelId()
    const parent = trade.companyById('co-ta-4004')
    const dublin = trade.companyById('co-ta-4004-43017')
    const buyers = dublin ? trade.members(dublin).filter(b => !b.isCompanyAdmin) : []
    const person = admin ? parent && trade.adminFor(parent)
      : buyers.find(b => b.email === 'sam.patel@example.com') ?? buyers.find(b => b.email === 'luis.salgado@example.com') ?? buyers[0]
    const shopper = useStorefrontShopperStore()
    if (!person) {
      shopper.signOut(id)
      note.value = admin ? 'Appoint an admin on Northside’s company page first.' : 'Add a buyer at Northside Dublin first.'
      return
    }
    if (shopper.emailFor(id) !== person.email) shopper.signIn(id, person.email)
    note.value = person.name + ' · ' + person.company.name
    if (!checkout || useStorefrontCartStore().linesFor(id).length) return
    const row = quickOrderRows(storefrontProducts(useCommerceStore().products, id)).find(r => r.inStock)
    if (row) {
      useStorefrontCartStore().add(id, row.product, 10, row.variant ? { variant: row.variant } : undefined)
      note.value += ' · Added 10 items to an empty cart.'
    }
  }

  /**
   * How many listings a marketplace rejects, by the answers a retry is waiting for (one sent again with
   * nothing fixed comes back rejected); null when the channel is not there.
   */
  function rejectedOn(channelId: string | undefined): number | null {
    const channel = useSalesChannelsStore().channels.find((c) => c.id === channelId)
    return channel?.marketplace ? countListings(useMarketplacesStore().listings(channel as MarketplaceChannel, Date.now() + RETRY_SETTLE_MS)).failed : null
  }

  const SETUPS: Record<TourSetup, (place: TourPlace) => void> = {
    companyAdmin: () => companyPersona(true),
    shopBuyer: () => companyPersona(false),
    shopCheckout: () => companyPersona(false, true),
    signInBuyer: () => signInAsBuyer(),
    signInBuyerSaying: () => signInAsBuyer(true),
    signInBuyerFillCart() {
      signInAsBuyer()
      fillEmptyCart()
    },
    // Net income needs operating costs and a tax rate. Figures the account entered are never replaced.
    fillProfitSample() {
      const profit = useProfitStore()
      const { operating, taxRatePct } = profit.inputs
      if (operating) return
      profit.fillSample()
      if (taxRatePct !== null) profit.setTaxRate(taxRatePct)
      note.value = taxRatePct === null ? 'Sample operating costs and a tax rate are filled in.' : 'Sample operating costs are filled in.'
    },
    noteListingsRetried(place) {
      if (rejectedOn(place.params?.channelId) === 0) note.value = 'These listings were already fixed in this browser, so none is waiting.'
    },
    noteRenewalFixed(place) {
      const contract = useSubscriptionsStore().contractById(place.params?.subscriptionId ?? '')
      if (contract && contract.status !== 'Payment failed') note.value = 'This renewal was already fixed in this browser.'
    },
    signInSubscriber() {
      const who = tour.value?.shopper
      if (!who) return
      useStorefrontShopperStore().signIn(channelId(), who.email)
      note.value = `You are signed in as ${who.name}, a subscriber.`
    },
  }

  // ── Resolvers: a step whose page is a record picked now ────────────

  const RESOLVERS: Record<TourResolver, () => RouteLocationRaw | null> = {
    companyInvoice() {
      const trade = useTradeAccountsStore()
      const placed = useCommerceStore().orders.filter(o => o.channelId === channelId() && o.companyId === 'co-ta-4004-43017'
        && o.paymentId && o.status !== 'Cancelled' && trade.invoiceFor(channelId(), o.id)).sort((a, b) => b.id - a.id)
      const order = placed.find(o => o.poNumber === 'DUB-1048') ?? placed[0]
      const invoice = trade.invoiceFor(channelId(), order?.id ?? 64003)
      if (!invoice) return null
      note.value = (order ? 'Dublin' : 'Westerville sample') + ' · ' + invoice.number + (invoice.receipt ? ' · Already paid' : '')
      return { name: 'OrderDetail', params: { accountId: accountId(), orderId: invoice.orderId } }
    },
    rejectedListings: () => rejectedOn('marketplace-ebay') === 0
      ? { name: 'SalesChannelDetail', params: { accountId: accountId(), channelId: 'marketplace-ebay' }, query: { tab: 'products' } }
      : null,
    firstProduct() {
      const [first] = storefrontProducts(useCommerceStore().products, channelId())
      return first ? route('Storefront', { name: 'StorefrontProduct', params: { handle: productHandle(first) } }) : null
    },
    wholesaleOrder() {
      const placed = useCommerceStore().orders
        .filter((order) => order.channelId === channelId() && order.tags.includes(WHOLESALE_GROUP))
        .reduce<{ id: number } | null>((latest, order) => (!latest || order.id > latest.id ? order : latest), null)
      if (placed) return { name: 'OrderDetail', params: { accountId: accountId(), orderId: String(placed.id) } }
      note.value = 'No trade order has been placed in this tab yet. Go back a step and place one to see it here.'
      return null
    },
  }

  /** The page a step opens, after the tour has set things up for it. */
  function open(at: TourStep): RouteLocationRaw {
    note.value = ''
    if (at.setup) SETUPS[at.setup](at.to)
    return (at.resolve ? RESOLVERS[at.resolve]() : null) ?? route(at.side, at.to)
  }

  /** Where the tour is now, as a page to go to; null when it is not on a step. */
  function here(): RouteLocationRaw | null {
    return step.value ? open(step.value) : null
  }

  // ── Moving through it ──────────────────────────────────────────────

  /** A link named the tour: offered afresh, whatever this tab had before. */
  function offer(id: TourId): void {
    note.value = ''
    keep(offered(id))
  }

  function start(): RouteLocationRaw | null {
    if (!progress.value) return null
    keep(started(progress.value))
    return here()
  }

  function next(): RouteLocationRaw | null {
    if (!progress.value) return null
    keep(forward(progress.value))
    note.value = ''
    return here()
  }

  function back(): RouteLocationRaw | null {
    if (!progress.value) return null
    keep(backward(progress.value))
    return here()
  }

  function resize(small: boolean): void {
    if (progress.value) keep(resized(progress.value, small))
  }

  /** "Not now", End tour, or a place chosen on the closing card: the tour is forgotten. */
  function end(): void {
    note.value = ''
    keep(null)
  }

  return { progress, tour, step, count, note, buyerLabel, isOffered, offer, start, next, back, here, resize, end, accountId }
})

/** The page the current step opened. */
const stepPath = ref('')

/** Goes to the page a step opens, and keeps which one that is. */
export function openTourStep(router: Router, to: RouteLocationRaw): void {
  void router.push(to).then(() => { stepPath.value = router.currentRoute.value.path })
}

/** The tour's moves for a component: each takes the visitor to the page the step opens. */
export function useDemoTourNav() {
  const tour = useDemoTourStore()
  const router = useRouter()
  const go = (to: RouteLocationRaw | null): void => {
    if (to) openTourStep(router, to)
  }
  return {
    start: () => go(tour.start()),
    next: () => go(tour.next()),
    back: () => go(tour.back()),
    /** The visitor went elsewhere (the browser's Back, a menu): the step's own page again. */
    returnToStep: () => go(tour.here()),
    /** True while the page on screen is not the one the step opened. Unknown after a refresh, and then not said, nor for a step that sends the visitor on. */
    away: computed(() => !!stepPath.value && !tour.step?.leadsOn && tour.progress?.status === 'running' && router.currentRoute.value.path !== stepPath.value),
    /** A place to go after the tour, which ends it. */
    explore(where: 'dashboard' | 'da-vinci' | 'whats-new'): void {
      const accountId = tour.accountId()
      tour.end()
      go({ name: where === 'dashboard' ? 'Dashboard' : where === 'da-vinci' ? 'DaVinciExperience' : 'WhatsNew', params: { accountId } })
    },
  }
}
