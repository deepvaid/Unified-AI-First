// The app store: which apps a search and its filters show, in which order. Only live apps are in it. Pure,
// see model.ts.

import type { PartnerApp } from './apps.ts'
import { appSlug, storesAt } from './apps.ts'
import type { MadeApp } from './maropost.ts'
import { weightedRating } from './model.ts'

export type AppSort = 'popular' | 'rating' | 'newest'
export const APP_SORTS: { value: AppSort; title: string }[] = [
  { value: 'popular', title: 'Most used' },
  { value: 'rating', title: 'Best rated' },
  { value: 'newest', title: 'Newest' },
]

export interface AppQuery {
  text: string
  /** One of APP_CATEGORIES, or '' for all. */
  category: string
  /** Only apps with a plan that costs nothing. */
  free: boolean
  sort: AppSort
}

export const everyApp = (): AppQuery => ({ text: '', category: '', free: false, sort: 'popular' })

export const inAppStore = (all: readonly MadeApp[]): MadeApp[] => all.filter(({ app, company }) => app.status === 'Live' && !company.suspended)

/** The day an app first came into the store: one that was frozen in between is not new. */
export const liveSince = (app: PartnerApp): string => app.events.filter((event) => event.status === 'Live').pop()?.date ?? ''

/** Every word typed is somewhere in the app's name, maker, category or text. */
function speaksOf({ app, company }: MadeApp, text: string): boolean {
  const said = [app.name, company.name, app.category, app.summary, app.description, ...app.features].join(' ').toLowerCase()
  return text.toLowerCase().split(/\s+/).filter(Boolean).every((word) => said.includes(word))
}

const ORDER: Record<AppSort, (a: MadeApp, b: MadeApp) => number> = {
  popular: (a, b) => storesAt(b.app) - storesAt(a.app),
  rating: (a, b) => weightedRating(b.app.reviews) - weightedRating(a.app.reviews),
  newest: (a, b) => liveSince(b.app).localeCompare(liveSince(a.app)),
}

export function findApps(all: readonly MadeApp[], query: AppQuery): MadeApp[] {
  return inAppStore(all)
    .filter(({ app }) => !query.category || app.category === query.category)
    .filter(({ app }) => !query.free || app.plans.some((plan) => plan.price === 0))
    .filter((made) => speaksOf(made, query.text))
    .sort((a, b) => ORDER[query.sort](a, b) || a.app.name.localeCompare(b.app.name))
}

const wordsOf = (text: string): string[] => text.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean)
/** Words of a sentence that say nothing about an app. */
const LITTLE = /^(.{1,2}|the|and|for|with|that|this|our|your|let|lets|can|how|get|want|need|apps?)$/

/**
 * The three apps that come closest to a search no app has every word of, among those the filters leave. A word
 * counts when one of the app's own starts with it: twice in its name or its one line, once in the rest.
 */
export function closestApps(all: readonly MadeApp[], query: AppQuery): MadeApp[] {
  if (findApps(all, { ...everyApp(), text: query.text }).length) return []
  const asked = wordsOf(query.text).filter((word) => !LITTLE.test(word))
  const score = ({ app }: MadeApp): number => {
    const first = wordsOf(`${app.name} ${app.summary}`)
    const rest = wordsOf([app.category, app.description, ...app.features].join(' '))
    return asked.reduce((total, word) => {
      const has = (words: string[]) => words.some((one) => one.startsWith(word))
      return total + (has(first) ? 2 : has(rest) ? 1 : 0)
    }, 0)
  }
  return findApps(all, { ...query, text: '' })
    .map((made) => ({ made, points: score(made) }))
    .filter(({ points }) => points)
    .sort((a, b) => b.points - a.points)
    .slice(0, 3)
    .map(({ made }) => made)
}

/** The categories that have an app, with how many. */
export function storeCategories(all: readonly MadeApp[]): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const { app } of inAppStore(all)) counts.set(app.category, (counts.get(app.category) ?? 0) + 1)
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name))
}

/** An address as a store reads it: without what comes before the site's name. */
export const bareAddress = (url: string): string => url.replace(/^https?:\/\/(www\.)?/, '')

export const appAt = (all: readonly MadeApp[], slug: string): MadeApp | undefined => inAppStore(all).find(({ app }) => appSlug(app) === slug)

/**
 * Three others for the foot of an app's page, without the ones the store has: the same maker's first, then the same
 * category's, then what helps with the same thing. Among equals the ones about as widely used come first, so that every app
 * is suggested somewhere.
 */
export function othersLike(all: readonly MadeApp[], { app, company }: MadeApp, have: Record<string, unknown> = {}): MadeApp[] {
  const list = findApps(all, everyApp())
  const place = ({ app: { id } }: { app: PartnerApp }) => list.findIndex((one) => one.app.id === id)
  const here = place({ app })
  const goal = STORE_GOALS.find(({ categories }) => categories.includes(app.category))
  const far = (one: MadeApp) => (one.company.id === company.id ? 0 : one.app.category === app.category ? 1 : goal?.categories.includes(one.app.category) ? 2 : 3)
  return list.filter((one) => one.app.id !== app.id && !(one.app.id in have))
    .sort((a, b) => far(a) - far(b) || Math.abs(place(a) - here) - Math.abs(place(b) - here))
    .slice(0, 3)
}

/** What a merchant wants done on the app store's front, and the categories that do it. Every category is in one. */
export const STORE_GOALS: { title: string; line: string; categories: string[] }[] = [
  { title: 'Bring shoppers back', line: 'For people who have already bought from you', categories: ['Reviews and loyalty', 'Marketing'] },
  { title: 'Make each order better', line: 'Kits, gift notes, and answers about an order', categories: ['Product pages', 'Orders and returns', 'Customer service'] },
  { title: 'Deliver on time', line: 'Shoppers choose the day, and see where their parcel is', categories: ['Shipping and delivery'] },
  { title: 'Run the shop', line: 'Know what to reorder, and keep your accounts up to date', categories: ['Inventory', 'Accounting and reporting'] },
]

/** The three most used apps, then every app under what it is for, also those three: who looks for reviews wants the best one there. A goal with no app is not there. */
export function storeFront(all: readonly MadeApp[]): { top: MadeApp[]; goals: { title: string; line: string; apps: MadeApp[] }[] } {
  const apps = findApps(all, everyApp())
  const goals = STORE_GOALS.map(({ title, line, categories }) => ({ title, line, apps: apps.filter(({ app }) => categories.includes(app.category)) }))
  return { top: apps.slice(0, 3), goals: goals.filter((goal) => goal.apps.length) }
}
