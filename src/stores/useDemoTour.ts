import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { businessName } from '@/b2b/applications'
import { quickOrderRows } from '@/b2b/ordering'
import { WHOLESALE_GROUP } from '@/b2b/settings'
import { productHandle } from '@/storefront/handles'
import {
  backward, currentStep, forward, offered, readTour, resized, started, stepCount, tourFor, writeTour,
} from '@/tour/tour'
import type { TourId, TourPage, TourProgress } from '@/tour/tour'
import { storefrontProducts } from '@/views/Storefront/storefrontCatalog'
import { useCommerceStore } from './useCommerce'
import { useSalesChannelsStore } from './useSalesChannels'
import { useStorefrontCartStore } from './useStorefrontCart'
import { useStorefrontShopperStore } from './useStorefrontShopper'
import { useTradeAccountsStore } from './useTradeAccounts'

// The guided tour as the app runs it (the rules are src/tour/tour.ts): where this tab is
// in the tour, the page each step opens, and what the tour does so that the page has
// something to show — it signs the visitor in on the store as an approved trade buyer,
// and puts a sample order in an empty cart before the checkout. What the visitor did
// themself comes first: an application they sent is the one the admin step opens, and an
// account they approved is the one they stay signed in with.

const DEFAULT_ACCOUNT = '2000290'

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

  // ── The store the tour runs on ─────────────────────────────────────

  const channelId = (): string => tour.value!.channelId
  const accountId = (): string => useSalesChannelsStore().channels.find((c) => c.id === channelId())?.accountId ?? DEFAULT_ACCOUNT
  const storePage = (name: string, params: Record<string, string> = {}): RouteLocationRaw => ({ name, params: { accountId: accountId(), channelId: channelId(), ...params } })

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

  /** The page a step opens, after the tour has set the store up for it. */
  function open(page: TourPage): RouteLocationRaw {
    note.value = ''
    switch (page) {
      case 'store-home':
        return storePage('StorefrontHome')
      case 'store-apply': {
        // Back from a later step: the account the tour signed in has no form to fill, so it is signed out again.
        const shopper = useStorefrontShopperStore()
        if (signedInByTour && shopper.emailFor(channelId()) === signedInByTour) shopper.signOut(channelId())
        signedInByTour = null
        return storePage('StorefrontTradeApply')
      }
      case 'admin-application': {
        const apps = useTradeAccountsStore().applicationsFor(channelId())
        const mine = ownApplication()
        const shown = mine ?? apps.find((app) => app.status === 'Pending') ?? apps[0]
        if (mine) note.value = 'This is the application you just sent.'
        return shown
          ? { name: 'WholesaleApplicationDetail', params: { accountId: accountId(), id: shown.id } }
          : { name: 'WholesaleApplications', params: { accountId: accountId() } }
      }
      case 'store-product': {
        signInAsBuyer(true)
        const [first] = storefrontProducts(useCommerceStore().products, channelId())
        return first ? storePage('StorefrontProduct', { handle: productHandle(first) }) : storePage('StorefrontHome')
      }
      case 'store-quick-order':
        signInAsBuyer()
        return storePage('StorefrontQuickOrder')
      case 'store-checkout':
        signInAsBuyer()
        fillEmptyCart()
        return storePage('StorefrontCheckout')
      case 'admin-order': {
        const placed = useCommerceStore().orders
          .filter((order) => order.channelId === channelId() && order.tags.includes(WHOLESALE_GROUP))
          .reduce<{ id: number } | null>((latest, order) => (!latest || order.id > latest.id ? order : latest), null)
        if (placed) return { name: 'OrderDetail', params: { accountId: accountId(), orderId: String(placed.id) } }
        note.value = 'No trade order has been placed in this tab yet. Go back a step and place one to see it here.'
        return { name: 'SalesOrders', params: { accountId: accountId() } }
      }
    }
  }

  /** Where the tour is now, as a page to go to; null when it is not on a step. */
  function here(): RouteLocationRaw | null {
    return step.value ? open(step.value.page) : null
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
