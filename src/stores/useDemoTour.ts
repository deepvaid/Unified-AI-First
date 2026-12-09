import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { businessName } from '@/b2b/applications'
import { quickOrderRows } from '@/b2b/ordering'
import { WHOLESALE_GROUP } from '@/b2b/settings'
import { countListings } from '@/marketplace/listings'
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
// its page is a record picked on the spot, its resolver; each is a few lines here. What
// the visitor did themself comes first: an application they sent is the one the admin
// step opens, an account they approved is the one they stay signed in with, and figures
// they entered are left alone.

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
  /** The email the tour signed the visitor in with on the store, so it can sign them out again. */
  let signedInByTour: string | null = null

  function keep(next: TourProgress | null): void {
    progress.value = next
    writeTour(tabStorage(), next)
  }

  const tour = computed(() => (progress.value ? tourFor(progress.value.id) : null))
  const step = computed(() => currentStep(progress.value))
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

  /** The application the visitor sent from this tab, if they did: the newest for the email they are signed in with. */
  function ownApplication() {
    const email = useStorefrontShopperStore().emailFor(channelId())
    return email ? useTradeAccountsStore().applicationsFor(channelId()).find((app) => app.applicant.email.toLowerCase() === email) : undefined
  }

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
      if (say) note.value = `You are signed in as ${businessName(mine)}, an approved trade account.`
      return
    }
    const seeded = trade.applicationsFor(channelId()).find((app) => trade.buyerFor(channelId(), app.applicant.email))
    if (!seeded) return
    shopper.signIn(channelId(), seeded.applicant.email)
    signedInByTour = shopper.emailFor(channelId())
    note.value = `You are signed in as ${businessName(seeded)}, an approved trade account.`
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
      cart.add(channelId(), row.product, qty, row.variant ? { variant: row.variant } : undefined)
      total += Number(row.price) * qty
    }
    if (total > 0) note.value = `${note.value} A sample order is in the cart.`.trim()
  }

  const SETUPS: Record<TourSetup, (place: TourPlace) => void> = {
    // Back from a later step: the account the tour signed in has no form to fill, so it is signed out again.
    signOutTourBuyer() {
      const shopper = useStorefrontShopperStore()
      if (signedInByTour && shopper.emailFor(channelId()) === signedInByTour) shopper.signOut(channelId())
      signedInByTour = null
    },
    signInBuyer: () => signInAsBuyer(),
    signInBuyerSaying: () => signInAsBuyer(true),
    signInBuyerFillCart() {
      signInAsBuyer()
      fillEmptyCart()
    },
    // Net income needs operating costs and a tax rate. Figures the account entered are never replaced.
    fillProfitSample() {
      const profit = useProfitStore()
      if (profit.inputs.operating || profit.inputs.taxRatePct !== null) return
      profit.fillSample()
      note.value = 'Sample operating costs and a tax rate are filled in.'
    },
    noteListingsRetried(place) {
      const channel = useSalesChannelsStore().channels.find((c) => c.id === place.params?.channelId)
      if (!channel?.marketplace) return
      const failed = countListings(useMarketplacesStore().listings(channel as MarketplaceChannel, Date.now())).failed
      if (!failed) note.value = 'These listings were already retried in this browser, so none is waiting.'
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
    tradeApplication() {
      const apps = useTradeAccountsStore().applicationsFor(channelId())
      const mine = ownApplication()
      const shown = mine ?? apps.find((app) => app.status === 'Pending') ?? apps[0]
      if (mine) note.value = 'This is the application you just sent.'
      return shown ? { name: 'WholesaleApplicationDetail', params: { accountId: accountId(), id: shown.id } } : null
    },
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

  return { progress, tour, step, count, note, isOffered, offer, start, next, back, resize, end, accountId }
})

/** The tour's moves for a component: each takes the visitor to the page the step opens. */
export function useDemoTourNav() {
  const tour = useDemoTourStore()
  const router = useRouter()
  const go = (to: RouteLocationRaw | null): void => {
    if (to) void router.push(to)
  }
  return {
    start: () => go(tour.start()),
    next: () => go(tour.next()),
    back: () => go(tour.back()),
    /** A place to go after the tour, which ends it. */
    explore(where: 'dashboard' | 'da-vinci' | 'whats-new'): void {
      const accountId = tour.accountId()
      tour.end()
      go({ name: where === 'dashboard' ? 'Dashboard' : where === 'da-vinci' ? 'DaVinciExperience' : 'WhatsNew', params: { accountId } })
    },
  }
}
