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

export type TourId = 'company' | 'b2b' | 'profit' | 'marketplaces' | 'subscriptions' | 'merchandising'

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
  /** The visitor is an approved trade buyer on the store; the card says who only when the tour signed them in. */
  | 'signInBuyer'
  /** The same, and the card always says who: the step that first shows trade prices. */
  | 'signInBuyerSaying'
  /** The same as `signInBuyer`, and an empty cart gets a sample order past the store's minimum. */
  | 'signInBuyerFillCart'
  /** Sample operating costs and a tax rate, only when the account has entered none. */
  | 'fillProfitSample'
  /** Says so when the channel's rejected listings were already fixed in this browser. */
  | 'noteListingsRetried'
  /** Says so when the step's subscription is no longer a failed renewal in this browser. */
  | 'noteRenewalFixed'
  /** The visitor is signed in on the store as the tour's `shopper`. */
  | 'signInSubscriber'
  /** The tour's sample trial, as it stands at this step: each says what the store has by then, so Back works too. */
  | 'trialNew' | 'trialStocked' | 'trialPinned' | 'trialFull' | 'trialUsedUp' | 'trialEnded' | 'trialPaid'

/** A step whose page is a record picked when the step opens; `to` is where it goes when there is none. */
export type TourResolver =
  | 'companyInvoice'
  /** eBay's rejected listings, or all of them once none is rejected. */
  | 'rejectedListings'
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
  /** What it asks for goes on on other pages (the marketplace partner's own). */
  leadsOn?: true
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
  /** The same in one short line, where the tours are listed. */
  line: string
  /** The demo store the tour runs on; none for a tour of the admin alone. */
  channelId?: string
  /**
   * The tour runs on an account of its own, made when it starts and gone when it ends, and on that account's
   * store. A step's query says `:account` and `:store` where their ids belong.
   */
  sampleTrial?: { company: string; email: string }
  /** The shopper `signInSubscriber` signs in on that store. */
  shopper?: { email: string; name: string }
  steps: readonly TourStep[]
  /** What the card says after the last step. */
  closing: { title: string; body: string }
}

const tradeReview: readonly TourStep[] = [
  {
    id: 'apply', review: 'apply', side: 'Storefront', title: 'Apply for an account',
    body: 'Review Nina’s business details, tax ID and resale certificate for Northside. This practice application stays in this tab. Next fills in any skipped steps.',
    to: { name: 'StorefrontTradeApply' },
  },
  {
    id: 'validation', review: 'validation', side: 'Storefront', title: 'Check the form',
    body: 'Send application flags the missing agreement. Accept the trade terms and send again. Nothing reaches the merchant until Nina verifies her email.',
    to: { name: 'StorefrontTradeApply' },
  },
  {
    id: 'verify', review: 'verify', side: 'Storefront', title: 'Verify the email',
    body: 'Enter any six digits and choose Verify and submit. The demo sends no email. Edit application lets Nina correct her details first.',
    to: { name: 'StorefrontTradeApply' },
  },
  {
    id: 'pending', review: 'pending', side: 'Storefront', title: 'Check application status',
    body: 'Verification puts the application in the queue. Nina can return from her account to check progress or withdraw while the merchant reviews it.',
    to: { name: 'StorefrontTradeApplication', params: { id: 'ta-4004' } },
  },
  {
    id: 'queue', review: 'queue', side: 'Admin', title: 'Find Northside',
    body: 'The Business Applications badge counts pending requests. Check the age, then select two pending rows for bulk actions. Clear the selection and find Northside.',
    to: { name: 'WholesaleApplications' },
  },
  {
    id: 'decision', review: 'decision', side: 'Admin', title: 'Approve Northside',
    body: 'Check Nina’s details and resale certificate. Choose Approve, create a company, keep Wholesale pricing and confirm. Nina becomes the company admin.',
    to: { name: 'WholesaleApplicationDetail', params: { id: 'ta-4004' } },
  },
  {
    id: 'approval', review: 'approval', side: 'Storefront', title: 'See the approval',
    body: 'Nina gets an email and can now shop at trade prices. Her account links to Quick order and company management. Next, see a separate example of a rejection.',
    to: { name: 'StorefrontTradeApplication', params: { id: 'ta-4004' } },
  },
  {
    id: 'reject', review: 'reject', side: 'Admin', title: 'Decline another request',
    body: 'Greg applied for Bargain Bay Parts. Choose Reject and give a reason. Add an internal note for your team, and choose whether Greg gets the reason.',
    to: { name: 'WholesaleApplicationDetail', params: { id: 'ta-4005' } },
  },
  {
    id: 'rejected', review: 'rejected', side: 'Storefront', title: 'Read the decision',
    body: 'Greg gets an email and sees that he was not approved. The reason shows only if it was shared. Internal notes stay private. He can apply again.',
    to: { name: 'StorefrontTradeApplication', params: { id: 'ta-4005' } },
  },
]

export const B2B_TOUR: Tour = {
  id: 'b2b',
  name: 'B2B tour',
  pitch: 'Follow Nina through trade verification and merchant review, then try Quick order and checkout as an approved buyer.',
  line: 'A business applies, is approved, and orders at trade prices.',
  channelId: 'torqline-demo',
  steps: [
    {
      id: 'store',
      side: 'Storefront',
      title: 'One store for shoppers and the trade',
      body: 'Torqline sells parts to drivers at the prices you see. Repair shops and fleets buy here too, at their own prices. The footer has the way in: Business accounts.',
      to: { name: 'StorefrontHome' },
    },
    ...tradeReview,
    {
      id: 'prices',
      side: 'Storefront',
      title: 'Trade prices on every page',
      body: 'Now shop as an approved buyer. The Wholesale price list charges 25% less than retail. Compare both prices before ordering.',
      to: { name: 'StorefrontHome' },
      setup: 'signInBuyerSaying',
      resolve: 'firstProduct',
    },
    {
      id: 'quick-order',
      side: 'Storefront',
      title: 'A whole order on one page',
      body: 'Quick order lists every part number. Enter quantities and use Add to cart in the sticky bar. Trade orders start at $300.',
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
    body: 'Business accounts, price lists, Quick order and purchase orders run on the same store, catalogue and orders as everything else. Have a look around.',
  },
}

export const PROFIT_TOUR: Tour = {
  id: 'profit',
  name: 'Profit tour',
  pitch: 'Five short steps: from revenue to net income, then what each sales channel and each store really earns.',
  line: 'From revenue to net income, by sales channel and by store.',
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
  line: 'Amazon and eBay orders, and a rejected listing fixed.',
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
      body: 'eBay rejected a few listings, so the channel says Sync issue. Everything else on it keeps selling.',
      to: { name: 'SalesChannelDetail', params: { channelId: 'marketplace-ebay' } },
      setup: 'noteListingsRetried',
    },
    {
      id: 'retry',
      side: 'Admin',
      title: 'Fix it and send again',
      body: 'Open a listing, add what is missing under Attributes and save, then press Retry. eBay rejects it again if nothing changed. With all three fixed, the channel is Connected.',
      to: { name: 'SalesChannelDetail', params: { channelId: 'marketplace-ebay' }, query: { tab: 'products', status: 'failed' } },
      setup: 'noteListingsRetried',
      resolve: 'rejectedListings',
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
      body: 'Pick a marketplace, then press Continue to Cresco to sign in to the seller account and choose what to list. Walmart, TikTok Shop and Temu are offered too.',
      to: { name: 'CreateSalesChannel', query: { type: 'marketplace' } },
      leadsOn: true,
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
  pitch: 'Six short steps: a starter kit sold on a plan, a held renewal fixed, and what the shopper can change themself.',
  line: 'A kit sold on a plan, a held renewal fixed, a shopper’s account.',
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
      title: 'Subscribers and renewals on hold',
      body: 'Every subscriber, across stores. On hold lists renewals waiting on a product, and Failed renewals the declined payments, with the next retry.',
      to: { name: 'Subscribers' },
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
  pitch: 'Follow Nina from a business application to company approval, then order as Sam and record an invoice payment as the merchant.',
  line: 'A company’s locations and credit, a buyer’s order, and its invoice paid.',
  channelId: 'torqline-demo',
  steps: [
    ...tradeReview,
    {
      id: 'people', side: 'Admin', title: 'Manage Northside',
      body: 'Users shows the company admin and buyers. Add user grants immediate access. Only the merchant can appoint a replacement or revoke access and appoint later.',
      to: parent,
    },
    {
      id: 'shops', side: 'Admin', title: 'Add a location',
      body: 'Try Add sub-company. Enter a sub-company name and address. The tax ID is editable. It starts with the parent’s group and terms, and needs its own credit limit.',
      to: parent,
    },
    {
      id: 'terms', side: 'Admin', title: 'Set Dublin’s credit',
      body: 'Under Credit and payment terms, choose Edit. Try a $400 limit and Net 30 to show a shortfall later. Choose $5,000 for an uninterrupted checkout.',
      to: dublin,
    },
    {
      id: 'admin', side: 'Storefront', title: 'Your account',
      body: 'The company admin can switch between My orders and Company orders. Company opens users and balances for every Northside location.',
      to: { name: 'StorefrontAccount' }, setup: 'companyAdmin',
    },
    {
      id: 'invite', side: 'Storefront', title: 'Add Sam to Dublin',
      body: 'Choose Add user. Enter Sam Patel, sam.patel@example.com and Northside Dublin. Save to give Sam trade access now. If you skip this, Luis is the sample buyer.',
      to: { name: 'StorefrontCompany' }, setup: 'companyAdmin',
    },
    {
      id: 'buyer', side: 'Storefront', title: 'Order at trade prices',
      body: 'Enter 10 beside the first front brake pads and select Add to cart in the sticky bar. At $48.74 each, this clears the $300 minimum. An empty cart gets a sample on the next step.',
      to: { name: 'StorefrontQuickOrder' }, setup: 'shopBuyer',
    },
    {
      id: 'limit', side: 'Storefront', title: 'Check available credit',
      body: 'Scroll to Payment. A $487.40 cart exceeds $400 by $87.40. Pay on account is disabled when short. Card and bank transfer remain available. Wait to place the order.',
      to: { name: 'StorefrontCheckout' }, setup: 'shopCheckout',
    },
    {
      id: 'increase', side: 'Admin', title: 'Confirm Dublin’s limit',
      body: 'Edit Credit and payment terms. Set Dublin to $5,000 and Net 30, then save. The other locations keep their own balances.',
      to: dublin,
    },
    {
      id: 'checkout', side: 'Storefront', title: 'Place the order',
      body: 'Enter PO number DUB-1048, choose Pay on account (Net 30) and select Place order. Wait for the receipt. Remember the invoice number and due date.',
      to: { name: 'StorefrontCheckout' }, setup: 'shopCheckout',
    },
    {
      id: 'orders', side: 'Storefront', title: 'Find a colleague’s PO',
      body: 'Search for DUB-1048 or filter by Dublin. Open the order to see who bought the parts and when payment is due. If you skipped checkout, try PO-64003.',
      to: { name: 'StorefrontAccount', query: { orders: 'company' } }, setup: 'companyAdmin',
    },
    {
      id: 'invoices', side: 'Admin', title: 'Reconcile invoices',
      body: 'Find DUB-1048 under Open or search by PO. Invoice numbers repeat across stores, so check the company and store. Overdue shows bills past their due date.',
      to: { name: 'TradeInvoices' },
    },
    {
      id: 'payment', side: 'Admin', title: 'Record payment',
      body: 'In Payment, choose Record payment. Confirm the full amount, method and date, then save. The invoice turns Paid and the location regains the credit once.',
      to: { name: 'TradeInvoices' }, resolve: 'companyInvoice',
    },
    {
      id: 'credit', side: 'Storefront', title: 'Check the balance',
      body: 'Check the location’s available credit. If you added Sam, remove him from Users. His access ends immediately and his orders stay under Company orders.',
      to: { name: 'StorefrontCompany' }, setup: 'companyAdmin',
    },
    {
      id: 'retention', side: 'Storefront', title: 'Keep purchase history',
      body: 'Find the same PO again. Confirm the buyer, shop, status and original due date. Ordinary buyers see their own purchases only.',
      to: { name: 'StorefrontAccount', query: { orders: 'company' } }, setup: 'companyAdmin',
    },
  ],
  closing: {
    title: 'Northside’s order is traceable',
    body: 'To replay from the starting data, open Torqline → Settings → Restore original store. This resets Torqline’s B2B activity and keeps retail orders.',
  },
}

/** What the sample store searches for in the tour: two of the sample products answer it. */
export const MERCH_TOUR_SEARCH = 'jacket'
const merchOrder = {
  tab: 'merchandising', store: ':store', feature: 'report_searches', return: '/accounts/:account/sales_channels/:store/merchandising?tab=search',
  commerce: 'build', merchandising: ':store:essential', cycle: 'annual',
}

export const MERCHANDISING_TOUR: Tour = {
  id: 'merchandising',
  name: 'Merchandising tour',
  pitch: 'Twelve short steps: Merchandising in a free trial, what its limits feel like, and buying a package for one store.',
  line: 'Merchandising in a free trial, its limits, and buying a package.',
  sampleTrial: { company: 'Birch Supply', email: 'sam@birchsupply.example' },
  steps: [
    {
      id: 'started', side: 'Admin', title: 'A free trial has Merchandising',
      body: 'Birch Supply signed up with an email, a country and a company. The trial opens with one empty store, connected to Merchandising, and a short list of steps.',
      to: { name: 'GetStarted' }, setup: 'trialNew',
    },
    {
      id: 'search', side: 'Admin', title: 'Search starts with the products',
      body: 'Use sample products fills the store with 20 products and a theme. Type a word here to see what shoppers find, and why each product ranks where it does.',
      to: { name: 'MerchandisingChannelSearchPreview', query: { q: MERCH_TOUR_SEARCH } }, setup: 'trialStocked',
    },
    {
      id: 'pin', side: 'Admin', title: 'Put a product first',
      body: 'A pin decides what a search shows first: here, the quilted jacket for “jacket”. Rules, promo cards and synonyms are in the trial too.',
      to: { name: 'MerchandisingChannelSearchDefaults' }, setup: 'trialPinned',
    },
    {
      id: 'shopper', side: 'Storefront', title: 'What the shopper sees',
      body: 'The pinned jacket comes first in the store’s own search as soon as the pin is saved.',
      to: { name: 'StorefrontSearch', query: { q: MERCH_TOUR_SEARCH } }, setup: 'trialPinned',
    },
    {
      id: 'limit', side: 'Admin', title: 'A trial has limits',
      body: 'Ten synonyms here. The page counts them, and at ten adding switches off and the page says why. A copy or an upload cannot get past it either.',
      to: { name: 'MerchandisingChannelSynonyms' }, setup: 'trialFull',
    },
    {
      id: 'locked', side: 'Admin', title: 'What a package adds',
      body: 'Reports are not in the trial. The page names the first package that has them, and See packages leads straight to it.',
      to: { name: 'MerchandisingChannelOverview', query: { tab: 'search' } }, setup: 'trialFull', leadsOn: true,
    },
    {
      id: 'sessions', side: 'Admin', title: 'When the sessions run out',
      body: 'A trial has 50,000 sessions. After that shoppers still search and buy, while pins, rules and recommendations pause until a package is chosen.',
      to: { name: 'MerchandisingChannelOverview' }, setup: 'trialUsedUp',
    },
    {
      id: 'ended', side: 'Admin', title: 'When the trial ends',
      body: 'One page says what is kept and until when, what has stopped, and the plan that brings it back.',
      to: { name: 'TrialEnded' }, setup: 'trialEnded', leadsOn: true,
    },
    {
      id: 'packages', side: 'Admin', title: 'Four packages, one suggested',
      body: 'The lowest package that keeps what this store made is marked, and a cheaper one says what it would not bring back. Every Commerce plan includes Basic.',
      to: { name: 'Plans', query: merchOrder }, setup: 'trialEnded', leadsOn: true,
    },
    {
      id: 'checkout', side: 'Admin', title: 'Bought for one store',
      body: 'The order has a line for Commerce and one for the store’s package. Pay with the sample card to see it through, or press Next.',
      to: { name: 'Checkout', query: merchOrder }, setup: 'trialEnded', leadsOn: true,
    },
    {
      id: 'open', side: 'Admin', title: 'The locked page is open',
      body: 'After paying, a merchant comes back to the page that was locked. A paid account also sets up two-step sign-in.',
      to: { name: 'MerchandisingChannelOverview', query: { tab: 'search' } }, setup: 'trialPaid',
    },
    {
      id: 'billing', side: 'Admin', title: 'A package for each store',
      body: 'Account & Billing lists every store with its package, its sessions and its price. A store without a package has Basic, at no cost.',
      to: { name: 'Billing' }, setup: 'trialPaid',
    },
  ],
  closing: {
    title: 'That is Merchandising, from trial to paid',
    body: 'Birch Supply was made for this tour and goes when you end it. Sign up at /signup to try your own.',
  },
}

const TOURS: Record<TourId, Tour> = { b2b: B2B_TOUR, company: COMPANY_TOUR, profit: PROFIT_TOUR, marketplaces: MARKETPLACES_TOUR, subscriptions: SUBSCRIPTIONS_TOUR, merchandising: MERCHANDISING_TOUR }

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

const hasTradeReview = (id: TourId) => id === 'company' || id === 'b2b'

export function readTour(storage: TabStorage | undefined): TourProgress | null {
  try {
    const saved: unknown = JSON.parse(storage?.getItem(TOUR_KEY) ?? 'null')
    return isProgress(saved) && (!hasTradeReview(saved.id) || ('version' in saved && saved.version === 4)) ? { id: saved.id, status: saved.status, step: saved.step, small: saved.small } : null
  } catch {
    return null
  }
}

/** Keeps the progress for the tab; `null` forgets it. A browser that blocks storage keeps nothing. */
export function writeTour(storage: TabStorage | undefined, progress: TourProgress | null): void {
  try {
    if (progress) storage?.setItem(TOUR_KEY, JSON.stringify(hasTradeReview(progress.id) ? { ...progress, version: 4 } : progress))
    else storage?.removeItem(TOUR_KEY)
  } catch {
    // The page keeps it while it is open.
  }
}
