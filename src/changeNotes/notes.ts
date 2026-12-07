/**
 * Change notes: what changed in this prototype, as listed on the "What's new" page
 * (user menu › What's new).
 *
 * To add a note: one entry per change someone looking at the prototype would notice,
 * in plain words, at the top of the list (newest first). `to` says where the change
 * can be seen.
 */

export type ChangeArea = 'Commerce' | 'Storefront' | 'Subscriptions' | 'Themes' | 'Platform'

export interface ChangeNote {
  id: string
  /** The day of the change, as yyyy-mm-dd. */
  date: string
  title: string
  /** One or two plain sentences: what changed and why it matters to someone giving a demo. */
  body: string
  area: ChangeArea
  /** Where to see it. The page adds the current account, so a note never names one. */
  to?: { name: string; params?: Record<string, string>; query?: Record<string, string> }
}

export const CHANGE_NOTES: ChangeNote[] = [
  {
    id: 'subscriptions-for-bkm',
    date: '2026-12-07',
    title: 'Subscriptions do what BKM needs on day one',
    body: 'Vitaheal sells an Unwind starter kit that renews as refills, and its 3-month supply asks for three deliveries before a shopper can cancel. The merchant can swap the product, change the quantity or address, order now, see failed renewals with their reason, export the next 30 days of orders and choose what shoppers change themselves; shoppers manage their own subscription on their account page. Renewals are still charged by hand with Charge now, and no emails are sent.',
    area: 'Subscriptions',
    to: { name: 'Subscribers' },
  },
  {
    id: 'vitaheal-health-theme',
    date: '2026-12-07',
    title: 'The Vitaheal store has the health and supplements theme’s must-haves',
    body: 'Shoppers choose a flavour or size, read the supplement facts, other ingredients, how to use it, warnings and questions, and see star ratings and reviews. Quality badges lead to a Quality and testing page, and the store has a FAQ page and a subscribe-and-save explainer on its Subscription collection. The store’s chat assistant also answers what is in a product and how to take it, from the product’s own label.',
    area: 'Storefront',
    to: { name: 'StorefrontProduct', params: { channelId: 'vitaheal-demo', handle: 'unwind-2001' } },
  },
  {
    id: 'trade-accounts',
    date: '2026-12-06',
    title: 'Businesses can apply for a trade account',
    body: 'A business applies on a store’s storefront, your team approves it in CDP › Wholesale Applications, and trade prices switch on for that buyer. Emails to the applicant are in the product requirements but not built here: they read the outcome on their account page.',
    area: 'Commerce',
    to: { name: 'WholesaleApplications' },
  },
  {
    id: 'trade-ordering',
    date: '2026-12-06',
    title: 'Trade buyers can order in bulk and pay by bank transfer',
    body: 'An approved trade buyer has a quick order page, can order again from a past order, add a PO number and pay by bank transfer. This part goes beyond the current product requirements and is shown as a proposal.',
    area: 'Storefront',
    to: { name: 'StorefrontQuickOrder', params: { channelId: 'vitaheal-demo' } },
  },
  {
    id: 'change-notes-page',
    date: '2026-12-06',
    title: 'Changes to this prototype are now listed here',
    body: 'Each change you would notice in the prototype gets a short note on this page, newest first, so you can see what is new before a demo.',
    area: 'Platform',
  },
]
