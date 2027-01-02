// The merchant who visits the app store and the directory: the apps its store has, what they cost on its Maropost
// bill, and what it may review. A store reviews an app it installed and an agency it worked with, once each.
// Pure, see model.ts.

import { localDateKey } from '../utils/localDate.ts'
import type { AppPlan, PartnerApp } from './apps.ts'
import type { PartnerReview } from './model.ts'

/** The prototype's own shop. */
export const VISITOR = { store: 'Scooter Village', agencies: ['quillmark'] } as const

/** The list as the visitor left it: the address behind a page (`history.state.back`), when it is that list with something asked. */
export const searchBehind = (back: unknown, list: string): string | undefined => (typeof back === 'string' && back.startsWith(`${list}?`) ? back : undefined)

/** Whether the page behind is that list, asked for something or not. */
export const listBehind = (back: unknown, list: string): boolean => back === list || !!searchBehind(back, list)

/** An email to an agency that says who writes and where it was found. */
export const mailToAgency = (agency: string, email: string): string =>
  `mailto:${email}?subject=${encodeURIComponent(`${VISITOR.store} is looking for an agency`)}&body=${encodeURIComponent(`Hello ${agency}, we found you in the Maropost agency directory. We need help with `)}`

export interface Install {
  planId: string
  /** The day it was installed, as yyyy-mm-dd. */
  since: string
}
/** By app ID. */
export type Installs = Record<string, Install>

/** What the shop has at first. Both are counted in the apps' own store numbers already. */
export function startingInstalls(today: Date): Installs {
  const ago = (days: number) => localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
  return { 1043: { planId: 'plus', since: ago(52) }, 1011: { planId: 'standard', since: ago(203) } }
}

export const planOf = (app: PartnerApp, install: Install | undefined): AppPlan | undefined => app.plans.find((plan) => plan.id === install?.planId)

/** The app with one store more or fewer on a plan, from this month on. One that is stopped for its stores has them back later, so the change waits with them. */
export function withStore(app: PartnerApp, planId: string, change: 1 | -1): PartnerApp {
  if (app.held) return { ...app, held: { ...app.held, [planId]: Math.max(0, (app.held[planId] ?? 0) + change) } }
  const months = app.stores[planId] ?? Array.from({ length: 12 }, () => 0)
  return { ...app, stores: { ...app.stores, [planId]: months.map((count, index) => (index === months.length - 1 ? Math.max(0, count + change) : count)) } }
}

/** What the store pays a month for its apps: nothing for one that Maropost stopped. */
export const monthlyCharge = (apps: readonly PartnerApp[], installs: Installs): number =>
  apps.reduce((total, app) => total + (app.held ? 0 : planOf(app, installs[app.id])?.price ?? 0), 0)

export const REVIEW_MIN = 20

export const visitorReview = (reviews: readonly PartnerReview[]): PartnerReview | undefined => reviews.find((review) => review.store === VISITOR.store)

/** What a review still needs before it can be posted. */
export function reviewProblems(rating: number, text: string): { rating?: string; text?: string } {
  return {
    ...((!Number.isInteger(rating) || rating < 1 || rating > 5) && { rating: 'Choose one to five stars.' }),
    ...(text.trim().length < REVIEW_MIN && { text: `Write at least ${REVIEW_MIN} characters.` }),
  }
}

/** The reviews with the visitor's own added, or changed. A changed one is a new one: it loses its reply, which answered other words, and the partner hears of it. */
export function withVisitorReview(reviews: readonly PartnerReview[], rating: number, text: string, date: string): PartnerReview[] {
  const times = Number(visitorReview(reviews)?.id.split('-').pop()) || 0
  return [{ id: `visitor-${times + 1}`, store: VISITOR.store, rating, date, text: text.trim() }, ...reviews.filter((review) => review.store !== VISITOR.store)]
}
