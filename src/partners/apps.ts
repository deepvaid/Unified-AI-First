// A partner's app: what its listing holds, what is missing before it can be sent for review, the
// statuses it goes through and its keys. Pure, see model.ts.

import type { Frozen } from './approvals.ts'
import type { PartnerLook, PartnerReview } from './model.ts'
import { TAKEN_BACK, isEmail, siteHost, slugOf } from './model.ts'

export const APP_CATEGORIES = [
  'Accounting and reporting',
  'Customer service',
  'Inventory',
  'Marketing',
  'Orders and returns',
  'Product pages',
  'Reviews and loyalty',
  'Shipping and delivery',
]

/** In the order an app goes through them. Changes requested goes back to Submitted. Frozen is out of the store until two people at Maropost put it back (approvals.ts). */
export const APP_STATUSES = ['Draft', 'Submitted', 'In review', 'Changes requested', 'Approved', 'Live', 'Frozen'] as const
export type AppStatus = (typeof APP_STATUSES)[number]

/** The store data an app can ask for. */
export const ACCESS_AREAS = [
  { id: 'products', label: 'Products', detail: 'Names, prices, pictures and variants' },
  { id: 'orders', label: 'Orders', detail: 'What was bought, totals and delivery details' },
  { id: 'customers', label: 'Customers', detail: 'Names, emails and addresses' },
  { id: 'inventory', label: 'Inventory', detail: 'Stock at each location' },
  { id: 'contacts', label: 'Marketing contacts', detail: 'Lists, tags and consent' },
  { id: 'storefront', label: 'Storefront', detail: 'Blocks the app adds to store pages' },
] as const
export type AccessArea = (typeof ACCESS_AREAS)[number]['id']
export type AccessLevel = 'none' | 'view' | 'edit'
export type AppAccess = Record<AccessArea, AccessLevel>

export const NO_ACCESS: AppAccess = { products: 'none', orders: 'none', customers: 'none', inventory: 'none', contacts: 'none', storefront: 'none' }

export interface AppPlan {
  id: string
  name: string
  /** US dollars a month; 0 is free. */
  price: number
  includes: string
}

export interface AppEvent {
  /** yyyy-mm-dd. */
  date: string
  status: AppStatus
  note?: string
}

/** One thing Maropost asked the partner to change. */
export interface ReviewRequest {
  id: string
  text: string
  done: boolean
}

export interface PartnerApp {
  /** The number that names the app everywhere: in its address, its keys and the app store. */
  id: string
  name: string
  category: string
  look: PartnerLook
  /** One line under the name. */
  summary: string
  description: string
  features: string[]
  /** `art:<drawing>` for the sample apps (appArt.ts), a data URL for one the partner added. */
  pictures: string[]
  plans: AppPlan[]
  supportEmail: string
  docsUrl: string
  privacyUrl: string
  access: AppAccess
  status: AppStatus
  /** Newest first. */
  events: AppEvent[]
  requests: ReviewRequest[]
  /** The agent's checks that were left to a person and that someone at Maropost has gone through, by id. */
  seen: string[]
  /** Goes up each time the sandbox key is replaced. */
  keyVersion: number
  /** Stores on each plan at the end of each of the last 12 months, the current month last. */
  stores: Record<string, number[]>
  /** Why it is frozen, while it is. */
  frozen?: Frozen
  /** Who had it, by plan, when it stopped for its stores, with the app alone or with everything its partner makes. Nobody pays for it meanwhile, and they have it back afterwards. */
  held?: Record<string, number>
  reviews: PartnerReview[]
}

/** The parts of an app its listing form edits. */
export type AppListing = Pick<PartnerApp, 'name' | 'category' | 'summary' | 'description' | 'features' | 'pictures' | 'plans' | 'supportEmail' | 'docsUrl' | 'privacyUrl' | 'access'>

export const SUMMARY_MAX = 80
export const DESCRIPTION_MIN = 80
export const FEATURES_MIN = 3
export const FEATURES_MAX = 6

export const listingOf = (app: PartnerApp): AppListing => ({
  name: app.name,
  category: app.category,
  summary: app.summary,
  description: app.description,
  features: [...app.features],
  pictures: [...app.pictures],
  plans: app.plans.map((plan) => ({ ...plan })),
  supportEmail: app.supportEmail,
  docsUrl: app.docsUrl,
  privacyUrl: app.privacyUrl,
  access: { ...app.access },
})

const LOOKS: PartnerLook[] = [
  { hue: 'blue', icon: 'blocks' },
  { hue: 'violet', icon: 'puzzle' },
  { hue: 'green', icon: 'package' },
  { hue: 'orange', icon: 'zap' },
]

/** The next free app number across every partner: two apps never share one. */
export const nextAppId = (ids: readonly string[]): string => String(Math.max(1000, ...ids.map(Number).filter(Number.isFinite)) + 1)

/** A new app needs only a name and a category: everything else can be filled in later. */
export const newApp = (id: string, name: string, category: string, summary: string, today: string): PartnerApp => ({
  id,
  name: name.trim(),
  category,
  look: LOOKS[Number(id) % LOOKS.length]!,
  summary: summary.trim(),
  description: '',
  features: [],
  pictures: [],
  plans: [],
  supportEmail: '',
  docsUrl: '',
  privacyUrl: '',
  access: { ...NO_ACCESS },
  status: 'Draft',
  events: [{ date: today, status: 'Draft', note: 'App added' }],
  requests: [],
  seen: [],
  keyVersion: 1,
  stores: {},
  reviews: [],
})

/** Where the app store shows it: its name, or its number for a name with no letters an address can hold. */
export const appSlug = (app: Pick<PartnerApp, 'id' | 'name'>): string => slugOf(app.name) || app.id

/**
 * What keeps a name from being used: blank, on another of the company's apps, or on another partner's. A name is
 * an app's address in the app store, so two names that make the same address count as one.
 */
export function appNameProblem(name: string, own: readonly Pick<PartnerApp, 'name'>[], elsewhere: readonly Pick<PartnerApp, 'name'>[] = []): string {
  if (!name.trim()) return 'Give the app a name.'
  const same = (app: Pick<PartnerApp, 'name'>) => app.name.trim().toLowerCase() === name.trim().toLowerCase() || (!!slugOf(name) && slugOf(app.name) === slugOf(name))
  if (own.some(same)) return 'You already have an app with this name.'
  return elsewhere.some(same) ? 'Another partner’s app has this name.' : ''
}

/** What each part of a listing still needs. The id is the form field it belongs to. */
export interface ListingGap {
  id: 'name' | 'category' | 'summary' | 'description' | 'features' | 'pictures' | 'plans' | 'supportEmail' | 'docsUrl' | 'privacyUrl' | 'access'
  label: string
}

const planReady = (plan: AppPlan): boolean => !!plan.name.trim() && plan.price >= 0

/** Everything a listing needs before it can be sent for review, in the order of the form. */
export function listingGaps(app: AppListing): ListingGap[] {
  const gaps: (ListingGap | false)[] = [
    !app.name.trim() && { id: 'name', label: 'Name the app' },
    !app.category && { id: 'category', label: 'Choose a category' },
    !app.summary.trim() && { id: 'summary', label: 'Write a one-line summary' },
    app.description.trim().length < DESCRIPTION_MIN && { id: 'description', label: `Describe the app in at least ${DESCRIPTION_MIN} characters` },
    app.features.filter((feature) => feature.trim()).length < FEATURES_MIN && { id: 'features', label: `List at least ${FEATURES_MIN} things it does` },
    !app.pictures.length && { id: 'pictures', label: 'Add a picture of the app' },
    (!app.plans.length || !app.plans.every(planReady)) && { id: 'plans', label: app.plans.length ? 'Give every price plan a name' : 'Add a price plan' },
    !isEmail(app.supportEmail) && { id: 'supportEmail', label: 'Give an email for support' },
    !siteHost(app.docsUrl) && { id: 'docsUrl', label: 'Link to the set-up guide' },
    !siteHost(app.privacyUrl) && { id: 'privacyUrl', label: 'Link to the privacy policy' },
    Object.values(app.access).every((level) => level === 'none') && { id: 'access', label: 'Choose the store data it uses' },
  ]
  return gaps.filter((gap): gap is ListingGap => !!gap)
}

/** How many things `listingGaps` looks at. */
export const LISTING_PARTS = 11

/** With Maropost, the listing waits: withdraw it to change it. */
export const listingLocked = (app: Pick<PartnerApp, 'status'>): boolean => app.status === 'Submitted' || app.status === 'In review'

/** What store data an app uses is what gets reviewed, so it only changes before a review. */
export const accessLocked = (app: Pick<PartnerApp, 'status'>): boolean => app.status !== 'Draft' && app.status !== 'Changes requested'

export const canSubmit = (app: PartnerApp): boolean =>
  (app.status === 'Draft' || app.status === 'Changes requested') && !listingGaps(app).length && app.requests.every((request) => request.done)

/** The app at its next status, with the step added to its history. */
export const moved = (app: PartnerApp, status: AppStatus, date: string, note?: string): PartnerApp => ({
  ...app,
  status,
  events: [{ date, status, ...(note && { note }) }, ...app.events],
})

/** Sends an app to Maropost. With changes that were asked for, the partner can add a word on them. */
export function submitApp(app: PartnerApp, today: string, word = ''): PartnerApp {
  if (!canSubmit(app)) return app
  const note = app.status !== 'Changes requested' ? 'Sent for review' : word.trim() ? `Sent back with the changes: ${word.trim()}` : 'Sent back with the changes'
  return { ...moved(app, 'Submitted', today, note), seen: [] }
}

/** Over several apps: a store that has two of them counts twice. */
export const installsText = (count: number): string => `${count.toLocaleString('en-US')} ${count === 1 ? 'install' : 'installs'}`
export const storesText = (count: number): string => `${count.toLocaleString('en-US')} ${count === 1 ? 'store' : 'stores'}`

/** Takes an app back from the queue. Once someone at Maropost is reading it, it stays there. */
export const withdrawApp = (app: PartnerApp, today: string): PartnerApp =>
  app.status === 'Submitted' ? moved(app, app.requests.length ? 'Changes requested' : 'Draft', today, TAKEN_BACK) : app

export const publishApp = (app: PartnerApp, today: string): PartnerApp => (app.status === 'Approved' ? moved(app, 'Live', today, 'Listed in the app store') : app)

export interface AgentCheck {
  id: string
  label: string
  detail: string
  /** 'person': the agent leaves it to someone at Maropost. */
  result: 'passed' | 'person'
}

/** What the review agent works through when an app arrives: it passes what a rule can settle and hands the rest to a person. */
export function agentChecks(app: PartnerApp): AgentCheck[] {
  const edits = ACCESS_AREAS.filter((area) => app.access[area.id] === 'edit').map((area) => area.label)
  const personal = app.access.customers !== 'none' || app.access.contacts !== 'none'
  return [
    { id: 'listing', label: 'The listing is complete', detail: `All ${LISTING_PARTS} parts are filled in.`, result: 'passed' },
    { id: 'links', label: 'Links and support contact are given', detail: `Support goes to ${app.supportEmail.trim()}.`, result: 'passed' },
    { id: 'price', label: 'The price is clear', detail: app.plans.map(planText).join(', ') + '.', result: 'passed' },
    edits.length
      ? { id: 'edit', label: 'It changes store data', detail: `It can edit: ${edits.join(', ').toLowerCase()}. A person tests this in a sandbox store.`, result: 'person' }
      : { id: 'edit', label: 'It only views store data', detail: 'Nothing in a store can be changed by it.', result: 'passed' },
    personal
      ? { id: 'personal', label: 'It uses personal data', detail: 'A person reads the privacy policy.', result: 'person' }
      : { id: 'personal', label: 'It uses no personal data', detail: 'No customers or marketing contacts.', result: 'passed' },
  ]
}

/** "$19 a month", "Free". */
export const priceText = (price: number): string => (price ? `$${price} a month` : 'Free')

/** "Pro $12 a month". A plan called Free says it once. */
const planText = ({ name, price }: AppPlan): string => (name.trim() === priceText(price) ? name.trim() : `${name} ${priceText(price)}`)

/** The price line a store sees: "Free plan available", "From $19 a month". */
export function priceFrom(plans: readonly AppPlan[]): string {
  if (!plans.length) return 'No price yet'
  const lowest = Math.min(...plans.map((plan) => plan.price))
  if (plans.length === 1) return priceText(lowest)
  return lowest ? `From ${priceText(lowest)}` : 'Free plan available'
}

/** Stores on any plan, `ago` months back. */
export const storesAt = (app: PartnerApp, ago = 0): number =>
  Object.values(app.stores).reduce((total, months) => total + (months[months.length - 1 - ago] ?? 0), 0)

/** The ones among them that pay: not who is on a free plan. */
export const payingAt = (app: PartnerApp, ago = 0): number =>
  app.plans.filter((plan) => plan.price).reduce((total, plan) => {
    const months = app.stores[plan.id] ?? []
    return total + (months[months.length - 1 - ago] ?? 0)
  }, 0)
/** "159 stores", or "96 of 322 stores" where the others are on a free plan: who paid. */
export function payingText(app: PartnerApp, ago = 0): string {
  const [all, paying] = [storesAt(app, ago), payingAt(app, ago)]
  return `${paying && paying < all ? `${paying.toLocaleString('en-US')} of ` : ''}${storesText(all)}`
}

/** The stores that have it on a plan now, also while it is stopped for them. */
export const storesOn = (app: PartnerApp, planId: string): number => {
  const months = app.stores[planId] ?? []
  return (months[months.length - 1] ?? 0) + (app.held?.[planId] ?? 0)
}
/** Every store that has it now. */
export const storesWith = (app: PartnerApp): number => Object.keys(app.stores).reduce((total, planId) => total + storesOn(app, planId), 0)

const last = (months: readonly number[]): number => months[months.length - 1] ?? 0
/** It stops for the stores that have it: they do not pay for it from this month on. */
export const stopApp = (app: PartnerApp): PartnerApp =>
  (app.held ? app : { ...app, held: Object.fromEntries(Object.entries(app.stores).map(([plan, months]) => [plan, last(months)])), stores: Object.fromEntries(Object.entries(app.stores).map(([plan, months]) => [plan, [...months.slice(0, -1), 0]])) })
/** It works again for the stores that had it. `months`: as if it had never stopped, also in that many months before this one. A month it was not stopped in keeps the stores it had. */
export function startApp({ held, ...app }: PartnerApp, months = 0): PartnerApp {
  const back = (plan: string, counts: readonly number[]) => counts.map((now, index) => (index >= counts.length - 1 - months ? now || (held?.[plan] ?? 0) : now))
  return held ? { ...app, stores: Object.fromEntries(Object.entries(app.stores).map(([plan, counts]) => [plan, back(plan, counts)])) } : app
}

/** An app somebody changed `months` months ago, as it is now: the stores that had it still have it, and the oldest months are gone. */
export const appLater = (app: PartnerApp, months: number): PartnerApp => (months > 0
  ? { ...app, stores: Object.fromEntries(Object.entries(app.stores).map(([plan, counts]) => [plan, [...counts, ...Array<number>(months).fill(counts[counts.length - 1] ?? 0)].slice(-counts.length)])) }
  : app)

/** What stores paid for the app in the month `ago` months back, before Maropost's share. */
export const appSalesAt = (app: PartnerApp, ago = 0): number =>
  app.plans.reduce((total, plan) => {
    const months = app.stores[plan.id] ?? []
    return total + plan.price * (months[months.length - 1 - ago] ?? 0)
  }, 0)

/** Twenty characters that stay the same for one app and version. Sample keys: they open nothing. */
function keyBody(seed: string): string {
  let hash = 2166136261
  let body = ''
  for (let round = 0; body.length < 20; round++) {
    for (const char of `${seed}:${round}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
    body += hash.toString(36)
  }
  return body.slice(0, 20)
}

export const sandboxKey = (app: Pick<PartnerApp, 'id' | 'keyVersion'>): string => `sandbox_${keyBody(`${app.id}/sandbox/${app.keyVersion}`)}`

/** Given out once Maropost has approved the app. It does not work while the app is stopped for its stores. */
export const liveKey = (app: Pick<PartnerApp, 'id' | 'status' | 'held'>): string | null =>
  ['Approved', 'Live', 'Frozen'].includes(app.status) && !app.held ? `live_${keyBody(`${app.id}/live`)}` : null

/** "sandbox_••••••••k3f9". */
export const maskedKey = (key: string): string => key.replace(/_.*(.{4})$/, '_••••••••$1')
