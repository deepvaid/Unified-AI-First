import { useTradeReplay } from './useTradeReplay'
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { NavigationFailureType, isNavigationFailure, useRouter } from 'vue-router'
import type { RouteLocationRaw, Router } from 'vue-router'
import { businessName } from '@/b2b/applications'
import { quickOrderRows } from '@/b2b/ordering'
import { WHOLESALE_GROUP } from '@/b2b/settings'
import { RETRY_SETTLE_MS, countListings } from '@/marketplace/listings'
import { includes } from '@/plg/merchandising'
import { productHandle } from '@/storefront/handles'
import {
  backward, currentStep, forward, offered, readTour, resized, started, stepCount, tourFor, writeTour,
} from '@/tour/tour'
import type { TourId, TourPlace, TourProgress, TourResolver, TourSetup, TourStep } from '@/tour/tour'
import { storefrontProducts } from '@/views/Storefront/storefrontCatalog'
import { MERCH_TOUR_SEARCH } from '@/tour/tour'
import { readStored, writeStored } from '@/utils/browserStorage'
import { useAccountsStore } from './useAccounts'
import { useCommerceStore } from './useCommerce'
import { useDemoStores } from './useDemoStores'
import { useMarketplacesStore } from './useMarketplaces'
import { useMerchandisingStore } from './useMerchandising'
import { useOnboardingStore } from './useOnboarding'
import { usePlgStore } from './usePlg'
import type { MarketplaceChannel } from './useMarketplaces'
import { useProfitStore } from './useProfit'
import { useSalesChannelsStore } from './useSalesChannels'
import { useStorefrontCartStore } from './useStorefrontCart'
import { useStorefrontShopperStore } from './useStorefrontShopper'
import { useSubscriptionsStore } from './useSubscriptions'
import { useTradeAccountsStore } from './useTradeAccounts'
import { useTrialLabStore } from './useTrialLab'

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

/** The account a tour made for itself, its store, and the account the visitor was in. */
interface SampleTrial {
  accountId: string
  channelId: string
  home: string
  /** When it was made, in milliseconds since 1970. */
  at: number
}
/** A sample trial older than this, in a browser with no tour running, was left by a tab that was closed. */
const SAMPLE_DAY = 86_400_000
const SAMPLE_KEY = 'mp_demo_tour_sample'
function readSample(): SampleTrial | null {
  try {
    const kept = JSON.parse(readStored(SAMPLE_KEY) ?? 'null') as Partial<SampleTrial> | null
    return kept && [kept.accountId, kept.channelId, kept.home].every((id) => typeof id === 'string') && typeof kept.at === 'number' ? (kept as SampleTrial) : null
  } catch {
    return null
  }
}

/** Ten pairs a clothing shop would really have: as many as a trial may. */
const SAMPLE_SYNONYMS = [
  ['jacket', 'parka'], ['sweater', 'jumper'], ['trousers', 'pants'], ['tee', 't-shirt'], ['beanie', 'winter hat'],
  ['tote', 'shopping bag'], ['cardigan', 'knit jacket'], ['shirt', 'button-down'], ['chino', 'khakis'], ['scarf', 'wrap'],
] as const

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
  const channelId = (): string => (tour.value?.sampleTrial ? sample.value?.channelId : tour.value?.channelId) ?? ''
  /** The account of the tour's store; the account in use for a tour without one. */
  const accountId = (): string => useSalesChannelsStore().channels.find((c) => c.id === channelId())?.accountId ?? useAccountsStore().activeId

  /** A step's page as a route: the account always, the tour's store on a Storefront step. */
  function route(side: TourStep['side'], place: TourPlace): RouteLocationRaw {
    const store = channelId() && (side === 'Storefront' || place.name.startsWith('MerchandisingChannel')) ? { channelId: channelId() } : {}
    const query = place.query && Object.fromEntries(Object.entries(place.query).map(([key, value]) => [key, value.replace(':store', channelId()).replace(':account', accountId())]))
    return { name: place.name, params: { accountId: accountId(), ...store, ...place.params }, ...(query ? { query } : {}) }
  }

  // ── A tour with an account of its own ──────────────────────────────

  /** The sample trial the Merchandising tour runs on. Kept in the browser, so a tour left half-way is cleared up by the next one. */
  const sample = ref<SampleTrial | null>(readSample())
  function keepSample(next: SampleTrial | null): void {
    sample.value = next
    writeStored(SAMPLE_KEY, next ? JSON.stringify(next) : null)
  }

  /** Signs the tour's company up, as /signup does. The account in use now is the one to go back to. */
  function openSample(): SampleTrial {
    const accounts = useAccountsStore()
    const kept = sample.value
    // Another tab that ended the tour took the account, its plan or its store with it: then a new one is made.
    if (kept && usePlgStore().states[kept.accountId] && useSalesChannelsStore().channels.some((channel) => channel.id === kept.channelId)) {
      accounts.switchTo(kept.accountId)
      return kept
    }
    closeSample()
    const { company, email } = tour.value!.sampleTrial!
    const home = accounts.activeId
    const accountId = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email, companyName: company, ownerName: null })
    accounts.switchTo(accountId)
    useOnboardingStore().reset()
    // The welcome dialog asks what the live sign-up has asked already.
    accounts.updateAccount(accountId, { owner: { ...accounts.activeAccount.owner!, welcomedAt: new Date().toISOString() } })
    keepSample({ accountId, channelId: useDemoStores().createTrialStore(accountId, company).id, home, at: Date.now() })
    return sample.value!
  }

  /** Removes the sample account with everything in it. The account to go back to, when there was one. */
  function closeSample(): string | null {
    const was = sample.value
    if (!was) return null
    keepSample(null)
    const accounts = useAccountsStore()
    if (accounts.activeId === was.accountId) accounts.switchTo(was.home)
    useTrialLabStore().cleanupAccount(was.accountId)
    return was.home
  }

  /** A sample trial whose tour is over but was never ended: its tab was closed. */
  const sampleIsOld = (): boolean => !progress.value && !!sample.value && Date.now() - sample.value.at > SAMPLE_DAY

  const TRIAL_STAGES = ['trialNew', 'trialStocked', 'trialPinned', 'trialFull', 'trialUsedUp', 'trialEnded', 'trialPaid'] as const
  type TrialStage = (typeof TRIAL_STAGES)[number]

  /**
   * Brings the sample trial to a stage: what the store has made by then, its sessions and its plan. Going
   * back a step takes the plan and the sessions back; products and rules stay, as they would.
   */
  function stageTrial(stage: TrialStage): void {
    const { accountId: id, channelId: store } = openSample()
    const plg = usePlgStore()
    const merch = useMerchandisingStore()
    const demo = useDemoStores()
    const at = TRIAL_STAGES.indexOf(stage)
    merch.setActiveChannel(store)

    if (stage === 'trialPaid') {
      // A visitor who paid on the step before has done this, two-step sign-in included. An order without
      // a package that opens the report is taken back, so the page these steps are about is open.
      const paid = plg.stateFor(id).mode === 'paid'
      if (!paid || !includes(merch.planFor(store), 'report_searches')) {
        if (paid) plg.resetAccount(id)
        plg.activatePaidPlan({
          selections: { commerce: 'build' }, packages: { [store]: 'essential' }, cycle: 'annual',
          payment: { description: 'Commerce Cloud — Build, Merchandising — Essential (Birch Supply)', amount: 3228, card: { last4: '4242', expiry: '12/28' } },
        })
        plg.turnOnTwoStep()
        merch.setSessions(store, 1_240)
        note.value = 'The sample order is paid for you.'
      }
      return
    }

    if (plg.stateFor(id).mode === 'paid') plg.resetAccount(id)
    const state = plg.states[id]!
    // Sessions are counted over the trial, so they are set while it runs.
    state.trialEndsAt = new Date(Date.now() + 13 * 86_400_000).toISOString()
    const jackets = () => storefrontProducts(useCommerceStore().products, store).filter((product) => new RegExp(MERCH_TOUR_SEARCH, 'i').test(product.name))
    // Also after a visitor picked a theme or added a product by hand: the next steps search for this word.
    if (at >= 1 && !jackets().length) {
      demo.useSampleProducts(store)
      note.value = 'The 20 sample products are in the store.'
    }
    if (at >= 2 && !merch.searchPinList.length) {
      const jacket = jackets().pop()
      if (jacket) merch.createSearchPin({ query: MERCH_TOUR_SEARCH, pinnedProductIds: [String(jacket.id)] })
    }
    if (at >= 3) for (const queries of SAMPLE_SYNONYMS) if (!merch.createSynonym({ type: 'two_way', queries: [...queries], leadsTo: [] })) break
    merch.setSessions(store, at >= 4 ? 50_000 : 640 * (at + 1))
    if (stage === 'trialEnded') state.trialEndsAt = new Date(Date.now() - 86_400_000).toISOString()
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
    // Net income needs operating costs and a tax rate. Figures the account entered are never replaced, and an
    // account someone signed up for is given none: the sample ones are the demo company's.
    fillProfitSample() {
      const profit = useProfitStore()
      const { operating, taxRatePct } = profit.inputs
      if (operating || useAccountsStore().signedUp) return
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
    ...(Object.fromEntries(TRIAL_STAGES.map((stage) => [stage, () => stageTrial(stage)])) as Record<TrialStage, () => void>),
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
    // A sample trial left behind by a tour that was not ended goes first.
    if (tour.value?.sampleTrial) closeSample()
    keep(started(progress.value))
    return here()
  }

  function next(): RouteLocationRaw | null {
    if (!progress.value) return null
    // Paid from the packages page itself: the checkout step is behind them.
    const paid = step.value?.id === 'packages' && !!homeAccount() && usePlgStore().active.mode === 'paid'
    keep(forward(progress.value))
    if (paid) keep(forward(progress.value))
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

  /** "Not now", End tour, or a place chosen on the closing card: the tour is forgotten, and the sample trial it ran on with it. */
  function end(): void {
    note.value = ''
    // An offer turned down, or another tour ended, leaves the sample of a tour in another tab alone.
    const ran = (tour.value?.sampleTrial && !isOffered.value) || !!homeAccount()
    keep(null)
    if (ran) closeSample()
  }
  /** The visitor's own account, to go back to while the tour's sample one is open; null when they are in an account of theirs. */
  const homeAccount = (): string | null => (sample.value && useAccountsStore().activeId === sample.value.accountId ? sample.value.home : null)

  return { progress, tour, step, count, note, buyerLabel, isOffered, offer, start, next, back, here, resize, end, accountId, homeAccount, closeSample, sampleIsOld }
})

/** The page the current step opened. */
const stepPath = ref('')

/** Goes to the page a step opens, and keeps which one that is. */
export function openTourStep(router: Router, to: RouteLocationRaw): void {
  void router.push(to).then(() => { stepPath.value = router.currentRoute.value.path })
}

/** The tour's moves for a component: each takes the visitor to the page the step opens. */
export function useDemoTourNav(router: Router = useRouter()) {
  const tour = useDemoTourStore()
  const go = (to: RouteLocationRaw | null): void => {
    if (to) openTourStep(router, to)
  }
  /** Leaves the page for another. False when it asked about unsaved changes and the visitor stays on it. */
  const left = async (name: string, accountId: string): Promise<boolean> =>
    !isNavigationFailure(await router.push({ name, params: { accountId } }), NavigationFailureType.aborted)
  /** Out of the sample trial, onto the visitor's own dashboard: its page must not be on screen when its account goes. */
  async function goHome(): Promise<boolean> {
    const home = tour.homeAccount()
    return !home || left('Dashboard', home)
  }
  return {
    /** Starts the tour on offer. One started inside another's sample trial leaves that first. */
    async start(): Promise<void> {
      const inSample = !!tour.homeAccount()
      if (!(await goHome())) return
      if (inSample) tour.closeSample()
      go(tour.start())
    },
    next: () => go(tour.next()),
    back: () => go(tour.back()),
    /** Ends the tour, or turns it down, where it is; from a sample trial, back on the visitor's own dashboard first. */
    async end(): Promise<void> {
      if (await goHome()) tour.end()
    },
    /** Once, as the app opens: removes a sample trial that a closed tab left behind. */
    async tidy(): Promise<void> {
      if (tour.sampleIsOld() && (await goHome())) tour.closeSample()
    },
    /** The visitor went elsewhere (the browser's Back, a menu): the step's own page again. */
    returnToStep: () => go(tour.here()),
    /** True while the page on screen is not the one the step opened. Unknown after a refresh, and then not said, nor for a step that sends the visitor on. */
    away: computed(() => !!stepPath.value && !tour.step?.leadsOn && tour.progress?.status === 'running' && router.currentRoute.value.path !== stepPath.value),
    /** A place to go after the tour, which ends it. */
    async explore(where: 'dashboard' | 'da-vinci' | 'whats-new'): Promise<void> {
      // A visitor who signed up from the closing card is in an account of their own, and stays in it.
      const accountId = tour.homeAccount() ?? (tour.tour?.sampleTrial ? useAccountsStore().activeId : tour.accountId())
      if (await left(where === 'dashboard' ? 'Dashboard' : where === 'da-vinci' ? 'DaVinciExperience' : 'WhatsNew', accountId)) tour.end()
    },
  }
}
