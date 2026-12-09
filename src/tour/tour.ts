// A guided tour of the prototype: a link (`?tour=b2b`) offers it, and a small card then
// leads the visitor from page to page, in the storefront and in the admin. Pure: the
// tours, their steps, where a tab is in one and what the tab keeps. No Vue, no Pinia,
// no `@/` imports, so `npm run test:tour` runs it in Node. The app's side (which page a
// step opens, who is signed in on the store, what is in the cart) is
// src/stores/useDemoTour.ts; the card is src/components/tour/DemoTourCard.vue.

/** What the tab keeps (sessionStorage): the tour it was offered, and where it is in it. */
export const TOUR_KEY = 'mp_demo_tour'

export type TourId = 'b2b'

/** A page a step opens. The app turns it into a route (src/stores/useDemoTour.ts). */
export type TourPage =
  | 'store-home'
  | 'store-apply'
  | 'admin-application'
  | 'store-product'
  | 'store-quick-order'
  | 'store-checkout'
  | 'admin-order'

export interface TourStep {
  id: string
  page: TourPage
  /** Whose screen it is: the card says so, because the tour crosses between the two. */
  side: 'Storefront' | 'Admin'
  title: string
  body: string
}

export interface Tour {
  id: TourId
  /** "B2B tour": the card's label, and the button that starts it ("Start the B2B tour"). */
  name: string
  /** What the offer says before it starts. */
  pitch: string
  /** The demo store the tour runs on. */
  channelId: string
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
      page: 'store-home',
      side: 'Storefront',
      title: 'One store for shoppers and the trade',
      body: 'Torqline sells parts to drivers at the prices you see. Repair shops and fleets buy here too, at their own prices. The footer has the way in: Trade accounts.',
    },
    {
      id: 'apply',
      page: 'store-apply',
      side: 'Storefront',
      title: 'A business applies',
      body: 'Who they are, their tax ID and where to ship. Fill it in and send it if you like, or go on: an application from a repair shop is already waiting.',
    },
    {
      id: 'review',
      page: 'admin-application',
      side: 'Admin',
      title: 'Your team approves it',
      body: 'Every application lands here. Approving puts the business in a customer group, and that group’s price list sets what it pays: 25% less on this store.',
    },
    {
      id: 'prices',
      page: 'store-product',
      side: 'Storefront',
      title: 'Trade prices on every page',
      body: 'Back on the store, signed in as an approved account. Each part shows the trade price beside the usual one, in lists, search and the cart.',
    },
    {
      id: 'quick-order',
      page: 'store-quick-order',
      side: 'Storefront',
      title: 'A whole order on one page',
      body: 'Quick order lists every part number. Type one to find its row, type quantities, and add the lot. Trade orders start at $300.',
    },
    {
      id: 'checkout',
      page: 'store-checkout',
      side: 'Storefront',
      title: 'PO number and bank transfer',
      body: 'The buyer adds their purchase order number and can pay by bank transfer as well as by card. Place the order to see it arrive in the admin.',
    },
    {
      id: 'order',
      page: 'admin-order',
      side: 'Admin',
      title: 'The order, with all the others',
      body: 'Trade orders arrive in Commerce tagged Wholesale, with the PO number, beside the orders from every other sales channel.',
    },
  ],
  closing: {
    title: 'That is B2B ordering',
    body: 'Trade accounts, price lists, Quick order and purchase orders run on the same store, catalogue and orders as everything else. Have a look around.',
  },
}

const TOURS: Record<TourId, Tour> = { b2b: B2B_TOUR }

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
    return isProgress(saved) ? { id: saved.id, status: saved.status, step: saved.step, small: saved.small } : null
  } catch {
    return null
  }
}

/** Keeps the progress for the tab; `null` forgets it. A browser that blocks storage keeps nothing. */
export function writeTour(storage: TabStorage | undefined, progress: TourProgress | null): void {
  try {
    if (progress) storage?.setItem(TOUR_KEY, JSON.stringify(progress))
    else storage?.removeItem(TOUR_KEY)
  } catch {
    // The page keeps it while it is open.
  }
}
