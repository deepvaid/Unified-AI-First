import type { ReviewStage } from '../storefront/torqlineDemo.ts'
// Guided tours of the prototype: a link (`?tour=b2b`, `?tour=profit`, …) offers one, and a
// small card then leads the visitor from page to page, in the storefront and in the admin.
// Pure: the tours, their steps as data (the page each opens, and what has to be set up for
// it), where a tab is in one and what the tab keeps. No Vue, no Pinia, no `@/` imports, so
// `npm run test:tour` runs it in Node. The app's side (turning a step into a route, signing a
// shopper in, filling a cart) is src/stores/useDemoTour.ts; the card is
// src/components/tour/DemoTourCard.vue.

/** What the tab keeps (sessionStorage): the tour it was offered, and where it is in it. */
export const TOUR_KEY = 'mp_demo_tour'

export type TourId = 'company' | 'b2b' | 'profit' | 'marketplaces' | 'subscriptions'

/** The page a step opens: a route by its name. The app adds the account, and the tour's store on a Storefront step. */
export interface TourPlace {
  name: string
  params?: Record<string, string>
  query?: Record<string, string>
}

/**
 * What the app does before a step's page opens, so the page has something to show
 * (src/stores/useDemoTour.ts has each one). The card says what was done.
 */
export type TourSetup =
  | 'companyAdmin' | 'shopBuyer' | 'shopCheckout'
  /** The buyer the tour signed in is signed out again, so the application form shows. */
  | 'signOutTourBuyer'
  /** The visitor is an approved trade buyer on the store; the card says who only when the tour signed them in. */
  | 'signInBuyer'
  /** The same, and the card always says who: the step that first shows trade prices. */
  | 'signInBuyerSaying'
  /** The same as `signInBuyer`, and an empty cart gets a sample order past the store's minimum. */
  | 'signInBuyerFillCart'
  /** Sample operating costs and a tax rate, only when the account has entered none. */
  | 'fillProfitSample'
  /** Says so when the channel's rejected listings were already retried in this browser. */
  | 'noteListingsRetried'
  /** Says so when the step's subscription is no longer a failed renewal in this browser. */
  | 'noteRenewalFixed'
  /** The visitor is signed in on the store as the tour's `shopper`. */
  | 'signInSubscriber'

/** A step whose page is a record picked when the step opens; `to` is where it goes when there is none. */
export type TourResolver =
  | 'companyInvoice'
  /** The application the visitor sent from this tab, else the first one still waiting. */
  | 'tradeApplication'
  /** The first product the store sells. */
  | 'firstProduct'
  /** The newest order an approved trade buyer placed on the store. */
  | 'wholesaleOrder'

export interface TourStep {
  id: string
  /** Whose screen it is: the card says so, because a tour crosses between the two. */
  side: 'Storefront' | 'Admin'
  title: string
  body: string
  to: TourPlace
  review?: ReviewStage
  setup?: TourSetup
  resolve?: TourResolver
}

export interface Tour {
  id: TourId
  /** "B2B tour": the card's label, and the button that starts it ("Start the B2B tour"). */
  name: string
  /** What the offer says before it starts. */
  pitch: string
  /** The demo store the tour runs on; none for a tour of the admin alone. */
  channelId?: string
  /** The shopper `signInSubscriber` signs in on that store. */
  shopper?: { email: string; name: string }
  steps: readonly TourStep[]
  /** What the card says after the last step. */
  closing: { title: string; body: string }
}

export const B2B_TOUR: Tour = {
  id: 'b2b',
  name: 'B2B tour',
  pitch: 'Seven short steps: a business applies for a trade account, your team approves it, and it orders at its own prices.',
  channelId: 'torqline-demo',
  steps: [
    {
      id: 'store',
      side: 'Storefront',
      title: 'One store for shoppers and the trade',
      body: 'Torqline sells parts to drivers at the prices you see. Repair shops and fleets buy here too, at their own prices. The footer has the way in: Trade accounts.',
      to: { name: 'StorefrontHome' },
    },
    {
      id: 'apply',
      side: 'Storefront',
      title: 'A business applies',
      body: 'Who they are, their tax ID and where to ship. Send the form and verify with any six digits. Or go on to a sample application.',
      to: { name: 'StorefrontTradeApply' },
      setup: 'signOutTourBuyer',
    },
    {
      id: 'review',
      side: 'Admin',
      title: 'Your team approves it',
      body: 'Every application lands here. Approving puts the business in a customer group, and that group’s price list sets what it pays: 25% less on this store.',
      to: { name: 'WholesaleApplications' },
      resolve: 'tradeApplication',
    },
    {
      id: 'prices',
      side: 'Storefront',
      title: 'Trade prices on every page',
      body: 'Back on the store, signed in as an approved account. Each part shows the trade price beside the usual one, in lists, search and the cart.',
      to: { name: 'StorefrontHome' },
      setup: 'signInBuyerSaying',
      resolve: 'firstProduct',
    },
    {
      id: 'quick-order',
      side: 'Storefront',
      title: 'A whole order on one page',
      body: 'Quick order lists every part number. Type one to find its row, type quantities, and add the lot. Trade orders start at $300.',
      to: { name: 'StorefrontQuickOrder' },
      setup: 'signInBuyer',
    },
    {
      id: 'checkout',
      side: 'Storefront',
      title: 'PO number and bank transfer',
      body: 'The buyer picks where the order goes from 240 saved addresses, adds their PO number and can pay by bank transfer. Place the order to see it arrive in the admin.',
      to: { name: 'StorefrontCheckout' },
      setup: 'signInBuyerFillCart',
    },
    {
      id: 'order',
      side: 'Admin',
      title: 'The order, with all the others',
      body: 'Trade orders arrive in Commerce tagged Wholesale, with the PO number, beside the orders from every other sales channel.',
      to: { name: 'SalesOrders' },
      resolve: 'wholesaleOrder',
    },
  ],
  closing: {
    title: 'That is B2B ordering',
    body: 'Trade accounts, price lists, Quick order and purchase orders run on the same store, catalogue and orders as everything else. Have a look around.',
  },
}

export const PROFIT_TOUR: Tour = {
  id: 'profit',
  name: 'Profit tour',
  pitch: 'Five short steps: from revenue to net income, then what each sales channel and each store really earns.',
  steps: [
    {
      id: 'statement',
      side: 'Admin',
      title: 'From revenue to net income',
      body: 'Profit starts at what the business sold and takes off each cost in turn: goods, payment and marketplace fees, shipping, marketing. What is left is contribution profit.',
      to: { name: 'ProfitReport', query: { tab: 'statement' } },
    },
    {
      id: 'sources',
      side: 'Admin',
      title: 'Where each figure comes from',
      body: 'Every line says whether it is from your data, estimated, entered or still needed. Press Refine on Cost of goods to see how it is worked out.',
      to: { name: 'ProfitReport', query: { tab: 'statement' } },
    },
    {
      id: 'net-income',
      side: 'Admin',
      title: 'Down to net income',
      body: 'Operating costs and a tax rate take the report from contribution profit to net income. Enter your own in the card beside the statement; they repeat every month.',
      to: { name: 'ProfitReport', query: { tab: 'statement' } },
      setup: 'fillProfitSample',
    },
    {
      id: 'channels',
      side: 'Admin',
      title: 'What each sales channel earns',
      body: 'The same statement for every sales channel, side by side: the online store, the marketplaces and the shops. Pick a row to open its own statement below.',
      to: { name: 'ProfitReport', query: { by: 'channel' } },
    },
    {
      id: 'locations',
      side: 'Admin',
      title: 'Store by store',
      body: 'And by location: online orders and each shop. The rows add up to the whole business, so nothing is counted twice.',
      to: { name: 'ProfitReport', query: { by: 'location' } },
    },
  ],
  closing: {
    title: 'That is the Profit report',
    body: 'It reads the same orders as every other report, so the figures agree. Have a look around.',
  },
}

export const MARKETPLACES_TOUR: Tour = {
  id: 'marketplaces',
  name: 'Marketplaces tour',
  pitch: 'Five short steps: Amazon and eBay as sales channels, a rejected listing fixed, and another marketplace connected.',
  steps: [
    {
      id: 'channels',
      side: 'Admin',
      title: 'Marketplaces are sales channels',
      body: 'Amazon and eBay sit beside the web stores and the shops. Both sync through Marketplace Maximizer: products and stock go out, orders come in.',
      to: { name: 'SalesChannels', query: { tab: 'marketplace' } },
    },
    {
      id: 'issue',
      side: 'Admin',
      title: 'eBay has a sync issue',
      body: 'eBay rejected 3 listings, so the channel says Sync issue. Everything else on it keeps selling.',
      to: { name: 'SalesChannelDetail', params: { channelId: 'marketplace-ebay' } },
      setup: 'noteListingsRetried',
    },
    {
      id: 'retry',
      side: 'Admin',
      title: 'Fix it and send again',
      body: 'Each rejected listing says what to fix in Maropost. Retry sends them to eBay again, and the channel goes back to Connected.',
      to: { name: 'SalesChannelDetail', params: { channelId: 'marketplace-ebay' }, query: { tab: 'products' } },
      setup: 'noteListingsRetried',
    },
    {
      id: 'orders',
      side: 'Admin',
      title: 'Its orders are Maropost orders',
      body: 'Amazon’s orders land in Commerce with every other order. Tracking goes back to Amazon, and returns and cancellations come in, on the tabs beside this one.',
      to: { name: 'SalesChannelDetail', params: { channelId: 'marketplace-amazon' }, query: { tab: 'orders' } },
    },
    {
      id: 'connect',
      side: 'Admin',
      title: 'Connect another marketplace',
      body: 'Pick a marketplace, then continue to Marketplace Maximizer to sign in to the seller account and choose what to list. Walmart, TikTok Shop and Temu are offered too.',
      to: { name: 'CreateSalesChannel', query: { type: 'marketplace' } },
    },
  ],
  closing: {
    title: 'That is selling on marketplaces',
    body: 'Marketplace listings, stock and orders live with everything else in Maropost. Have a look around.',
  },
}

export const SUBSCRIPTIONS_TOUR: Tour = {
  id: 'subscriptions',
  name: 'Subscriptions tour',
  pitch: 'Six short steps: a starter kit sold on a plan, a failed renewal fixed, and what the shopper can change themself.',
  channelId: 'vitaheal-demo',
  shopper: { email: 'henry.walsh@example.com', name: 'Henry Walsh' },
  steps: [
    {
      id: 'kit',
      side: 'Storefront',
      title: 'A product sold on a plan',
      body: 'The Unwind Starter Kit is sold only on the 3-month supply. The first delivery is the kit; each later one is refills, and the page says what they cost.',
      to: { name: 'StorefrontProduct', params: { handle: 'unwind-starter-kit-2017' } },
    },
    {
      id: 'plans',
      side: 'Admin',
      title: 'The plans behind it',
      body: 'A plan sets how often it delivers, the discount, what later deliveries send and how many must be taken before cancelling.',
      to: { name: 'SubscriptionPlans' },
    },
    {
      id: 'failed',
      side: 'Admin',
      title: 'Subscribers and failed renewals',
      body: 'Every subscriber, across stores. Failed renewals lists the ones whose last renewal was not charged, with the reason and the next retry.',
      to: { name: 'Subscribers', query: { tab: 'failed' } },
    },
    {
      id: 'fix',
      side: 'Admin',
      title: 'Fix one',
      body: 'Maya Reyes’s renewal is on hold: what it sends is out of stock. Swap the product, then retry the renewal, and the subscription is active again.',
      to: { name: 'SubscriptionDetail', params: { subscriptionId: 'sub-1009' } },
      setup: 'noteRenewalFixed',
    },
    {
      id: 'account',
      side: 'Storefront',
      title: 'The shopper manages their own',
      body: 'On the store’s account page a subscriber can skip a delivery, pause, or change the quantity or address, without writing in.',
      to: { name: 'StorefrontAccount' },
      setup: 'signInSubscriber',
    },
    {
      id: 'settings',
      side: 'Admin',
      title: 'What shoppers may change',
      body: 'Each of those can be switched off for a store. Switch off Skip a delivery here and it is gone from every account page.',
      to: { name: 'SubscriptionSettings' },
    },
  ],
  closing: {
    title: 'That is subscriptions',
    body: 'Plans, renewals and the shopper’s account page run on the same products and orders as the rest. Have a look around.',
  },
}

// Keep the original registration tour available. This walk-through follows
// Northside after approval, using real membership, balances and checkout.
const parent = { name: 'CompanyDetail', params: { id: 'co-ta-4004' } }
const dublin = { name: 'CompanyDetail', params: { id: 'co-ta-4004-43017' } }
export const COMPANY_TOUR: Tour = {
  id: 'company',
  name: 'B2B company tour',
  pitch: 'Follow Nina from a trade application to company approval, then order as Sam and record an invoice payment as the merchant.',
  channelId: 'torqline-demo',
  steps: [
    {
      id: 'apply', review: 'apply', side: 'Storefront', title: 'Nina · Apply for trade',
      body: 'Try Send application before accepting the terms. Fix the error, send again and enter any six digits. This sample review stays in this tab. Next fills in skipped steps.',
      to: { name: 'StorefrontTradeApply' },
    },
    {
      id: 'pending', review: 'pending', side: 'Storefront', title: 'Nina · Check application status',
      body: 'Verification puts the application in the queue. Nina can return from her account to check progress or withdraw while the merchant reviews it.',
      to: { name: 'StorefrontTradeApplication', params: { id: 'ta-4004' } },
    },
    {
      id: 'queue', review: 'queue', side: 'Admin', title: 'Merchant · Find Northside',
      body: 'Open Pending and check the count, store filter and age. Select two rows to inspect bulk actions. Clear the selection and find Northside Tire & Brake.',
      to: { name: 'WholesaleApplications' },
    },
    {
      id: 'ask', review: 'ask', side: 'Admin', title: 'Merchant · Request info',
      body: 'Review the resale certificate. Choose Request info and ask which two shops will order through this account. Send the question to Nina.',
      to: { name: 'WholesaleApplicationDetail', params: { id: 'ta-4004' } },
    },
    {
      id: 'reply', review: 'reply', side: 'Storefront', title: 'Nina · Reply to the merchant',
      body: 'Read the question and reply with Dublin and Westerville. Attach a document if needed. The same application returns to Pending.',
      to: { name: 'StorefrontTradeApplication', params: { id: 'ta-4004' } },
    },
    {
      id: 'returned', review: 'returned', side: 'Admin', title: 'Merchant · Check the reply',
      body: 'Northside is back in Pending with its original number, TA-4004. Open it to check the reply and documents before deciding.',
      to: { name: 'WholesaleApplications' },
    },
    {
      id: 'decision', review: 'decision', side: 'Admin', title: 'Merchant · Approve Northside',
      body: 'Read Nina’s reply. Choose Approve, create a company for Northside, keep Wholesale pricing and confirm. Nina becomes the company admin.',
      to: { name: 'WholesaleApplicationDetail', params: { id: 'ta-4004' } },
    },
    {
      id: 'approval', review: 'approval', side: 'Storefront', title: 'Nina · See the approval',
      body: 'Nina can now shop at trade prices. Her account links to Quick order and company management. Next, see a separate example of a rejection.',
      to: { name: 'StorefrontTradeApplication', params: { id: 'ta-4004' } },
    },
    {
      id: 'reject', review: 'reject', side: 'Admin', title: 'Merchant · Decline another request',
      body: 'Greg applied for Bargain Bay Parts. Choose Reject and give a reason. Keep the reason private and write a short message for Greg.',
      to: { name: 'WholesaleApplicationDetail', params: { id: 'ta-4005' } },
    },
    {
      id: 'rejected', review: 'rejected', side: 'Storefront', title: 'Greg · Read the decision',
      body: 'Greg sees the rejection and any shared message. Internal notes stay private. Next returns to Northside a few weeks later, with its shops and order history.',
      to: { name: 'StorefrontTradeApplication', params: { id: 'ta-4005' } },
    },
    {
      id: 'people', side: 'Admin', title: 'Merchant · Manage Northside',
      body: 'Users shows the company admin and buyers. Add user grants immediate access. Only the merchant can appoint a replacement or revoke access and appoint later.',
      to: parent,
    },
    {
      id: 'shops', side: 'Admin', title: 'Merchant · Add a location',
      body: 'Try Add sub-company. Enter a shop name and address. The tax ID is editable. Each shop starts with the parent’s group and terms, and needs its own credit limit.',
      to: parent,
    },
    {
      id: 'terms', side: 'Admin', title: 'Merchant · Set Dublin’s credit',
      body: 'Under Credit and payment terms, choose Edit. Try a $400 limit and Net 30 to show a shortfall later. Choose $5,000 for an uninterrupted checkout.',
      to: dublin,
    },
    {
      id: 'admin', side: 'Storefront', title: 'Buyer admin · Your account',
      body: 'The company admin can switch between My orders and Company orders. Company opens users and balances for every Northside location.',
      to: { name: 'StorefrontAccount' }, setup: 'companyAdmin',
    },
    {
      id: 'invite', side: 'Storefront', title: 'Buyer admin · Add Sam to Dublin',
      body: 'Choose Add user. Enter Sam Patel, sam.patel@example.com and Northside Dublin. Save to give Sam trade access now. If you skip this, Luis is the sample buyer.',
      to: { name: 'StorefrontCompany' }, setup: 'companyAdmin',
    },
    {
      id: 'buyer', side: 'Storefront', title: 'Buyer · Order at trade prices',
      body: 'Enter 10 beside the first front brake pads and add them to the cart. At $48.74 each, this clears the $300 minimum. An empty cart gets a sample on the next step.',
      to: { name: 'StorefrontQuickOrder' }, setup: 'shopBuyer',
    },
    {
      id: 'limit', side: 'Storefront', title: 'Buyer · Check available credit',
      body: 'Scroll to Payment. A $487.40 cart exceeds $400 by $87.40. Pay on account is disabled when short. Card and bank transfer remain available. Wait to place the order.',
      to: { name: 'StorefrontCheckout' }, setup: 'shopCheckout',
    },
    {
      id: 'increase', side: 'Admin', title: 'Merchant · Confirm Dublin’s limit',
      body: 'Edit Credit and payment terms. Set Dublin to $5,000 and Net 30, then save. The other locations keep their own balances.',
      to: dublin,
    },
    {
      id: 'checkout', side: 'Storefront', title: 'Buyer · Place the order',
      body: 'Enter PO number DUB-1048, choose Pay on account (Net 30) and select Place order. Wait for the receipt. Remember the invoice number and due date.',
      to: { name: 'StorefrontCheckout' }, setup: 'shopCheckout',
    },
    {
      id: 'orders', side: 'Storefront', title: 'Buyer admin · Find a colleague’s PO',
      body: 'Search for DUB-1048 or filter by Dublin. Open the order to see who bought the parts and when payment is due. If you skipped checkout, try PO-64003.',
      to: { name: 'StorefrontAccount', query: { orders: 'company' } }, setup: 'companyAdmin',
    },
    {
      id: 'invoices', side: 'Admin', title: 'Merchant · Reconcile invoices',
      body: 'Find DUB-1048 under Open or search by PO. Invoice numbers repeat across stores, so check the company and store. Overdue shows bills past their due date.',
      to: { name: 'TradeInvoices' },
    },
    {
      id: 'payment', side: 'Admin', title: 'Merchant · Record payment',
      body: 'In Payment, choose Record payment. Confirm the full amount, method and date, then save. The invoice turns Paid and the location regains the credit once.',
      to: { name: 'TradeInvoices' }, resolve: 'companyInvoice',
    },
    {
      id: 'credit', side: 'Storefront', title: 'Buyer admin · Check the balance',
      body: 'Check the location’s available credit. You can remove Sam from Users. His trade access ends immediately and the order stays under Company orders.',
      to: { name: 'StorefrontCompany' }, setup: 'companyAdmin',
    },
    {
      id: 'retention', side: 'Storefront', title: 'Buyer admin · Keep purchase history',
      body: 'Find the same PO again. Confirm the buyer, shop, status and original due date. Ordinary buyers see their own purchases only.',
      to: { name: 'StorefrontAccount', query: { orders: 'company' } }, setup: 'companyAdmin',
    },
  ],
  closing: {
    title: 'Northside’s order is traceable',
    body: 'To replay from the starting data, open Torqline → Settings → Restore original store. This resets Torqline’s B2B activity and keeps retail orders.',
  },
}

const TOURS: Record<TourId, Tour> = { b2b: B2B_TOUR, company: COMPANY_TOUR, profit: PROFIT_TOUR, marketplaces: MARKETPLACES_TOUR, subscriptions: SUBSCRIPTIONS_TOUR }

/** Every tour there is, in the order they are offered. */
export function allTours(): Tour[] {
  return Object.values(TOURS)
}

/** Whether it names a tour there is: an own key, so "constructor" names none. */
const isTourId = (id: string): id is TourId => Object.prototype.hasOwnProperty.call(TOURS, id)

export function tourFor(id: TourId): Tour {
  return TOURS[id]
}

/** The tour a link's `?tour=` names; null for anything else. */
export function tourFromQuery(value: unknown): TourId | null {
  const given = Array.isArray(value) ? value[0] : value
  return typeof given === 'string' && isTourId(given.trim().toLowerCase()) ? (given.trim().toLowerCase() as TourId) : null
}

// ── Where a tab is in a tour ─────────────────────────────────────────────────

/**
 * `offered`: the link named the tour and the visitor has not started it.
 * `running`: on `step` (0-based). `finished`: past the last step, on the closing card.
 * A tour that was ended or turned down is not kept at all.
 */
export interface TourProgress {
  id: TourId
  status: 'offered' | 'running' | 'finished'
  step: number
  /** Shrunk to its pill, so it is out of the page's way. */
  small: boolean
}

export const offered = (id: TourId): TourProgress => ({ id, status: 'offered', step: 0, small: false })

export const started = (progress: TourProgress): TourProgress => ({ ...progress, status: 'running', step: 0, small: false })

/** The step after this one; the closing card after the last. */
export function forward(progress: TourProgress): TourProgress {
  if (progress.status !== 'running') return progress
  const last = tourFor(progress.id).steps.length - 1
  return progress.step >= last ? { ...progress, status: 'finished', small: false } : { ...progress, step: progress.step + 1, small: false }
}

/** The step before this one; from the closing card, the last step. The first step stays. */
export function backward(progress: TourProgress): TourProgress {
  if (progress.status === 'finished') return { ...progress, status: 'running', small: false }
  if (progress.status !== 'running') return progress
  return { ...progress, step: Math.max(0, progress.step - 1), small: false }
}

export const resized = (progress: TourProgress, small: boolean): TourProgress => ({ ...progress, small })

/** The step a running tour is on. */
export function currentStep(progress: TourProgress | null): TourStep | null {
  return progress?.status === 'running' ? tourFor(progress.id).steps[progress.step] ?? null : null
}

/** "3 of 7". */
export function stepCount(progress: TourProgress): string {
  return `${progress.step + 1} of ${tourFor(progress.id).steps.length}`
}

// ── What the tab keeps ───────────────────────────────────────────────────────

type TabStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Saved progress is read back only when it still describes a step of a tour there is. */
function isProgress(value: unknown): value is TourProgress {
  if (!value || typeof value !== 'object') return false
  const p = value as Partial<TourProgress>
  return typeof p.id === 'string' && isTourId(p.id)
    && (p.status === 'offered' || p.status === 'running' || p.status === 'finished')
    && Number.isInteger(p.step) && p.step! >= 0 && p.step! < TOURS[p.id as TourId].steps.length
    && typeof p.small === 'boolean'
}

export function readTour(storage: TabStorage | undefined): TourProgress | null {
  try {
    const saved: unknown = JSON.parse(storage?.getItem(TOUR_KEY) ?? 'null')
    return isProgress(saved) && (saved.id !== 'company' || ('version' in saved && saved.version === 2)) ? { id: saved.id, status: saved.status, step: saved.step, small: saved.small } : null
  } catch {
    return null
  }
}

/** Keeps the progress for the tab; `null` forgets it. A browser that blocks storage keeps nothing. */
export function writeTour(storage: TabStorage | undefined, progress: TourProgress | null): void {
  try {
    if (progress) storage?.setItem(TOUR_KEY, JSON.stringify(progress.id === 'company' ? { ...progress, version: 2 } : progress))
    else storage?.removeItem(TOUR_KEY)
  } catch {
    // The page keeps it while it is open.
  }
}
