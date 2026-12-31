// The app store: which apps a search and its filters show, in which order. Only live apps are in it. Pure,
// see model.ts.

import type { PartnerApp } from './apps.ts'
import { appSlug, storesAt } from './apps.ts'
import type { MadeApp } from './maropost.ts'
import { ratingOf } from './model.ts'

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

export const inAppStore = (all: readonly MadeApp[]): MadeApp[] => all.filter(({ app }) => app.status === 'Live')

/** The day an app came into the store. */
export const liveSince = (app: PartnerApp): string => app.events.find((event) => event.status === 'Live')?.date ?? ''

/** Every word typed is somewhere in the app's name, maker, category or text. */
function speaksOf({ app, company }: MadeApp, text: string): boolean {
  const said = [app.name, company.name, app.category, app.summary, app.description, ...app.features].join(' ').toLowerCase()
  return text.toLowerCase().split(/\s+/).filter(Boolean).every((word) => said.includes(word))
}

/** The average, with a few average reviews added: one five-star review does not beat fifty at 4.8. */
const standing = (app: PartnerApp): number => {
  const rating = ratingOf(app.reviews)
  return rating ? (rating.average * rating.count + 4 * 3) / (rating.count + 3) : 0
}

const ORDER: Record<AppSort, (a: MadeApp, b: MadeApp) => number> = {
  popular: (a, b) => storesAt(b.app) - storesAt(a.app),
  rating: (a, b) => standing(b.app) - standing(a.app),
  newest: (a, b) => liveSince(b.app).localeCompare(liveSince(a.app)),
}

export function findApps(all: readonly MadeApp[], query: AppQuery): MadeApp[] {
  return inAppStore(all)
    .filter(({ app }) => !query.category || app.category === query.category)
    .filter(({ app }) => !query.free || app.plans.some((plan) => plan.price === 0))
    .filter((made) => speaksOf(made, query.text))
    .sort((a, b) => ORDER[query.sort](a, b) || a.app.name.localeCompare(b.app.name))
}

/** The categories that have an app, with how many. */
export function storeCategories(all: readonly MadeApp[]): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const { app } of inAppStore(all)) counts.set(app.category, (counts.get(app.category) ?? 0) + 1)
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name))
}

export const appAt = (all: readonly MadeApp[], slug: string): MadeApp | undefined => inAppStore(all).find(({ app }) => appSlug(app) === slug)

/** Up to three others for the foot of an app's page: the same maker's first, then the same category's. */
export function othersLike(all: readonly MadeApp[], { app, company }: MadeApp): MadeApp[] {
  const rest = findApps(all, everyApp()).filter((one) => one.app.id !== app.id)
  const close = (one: MadeApp) => (one.company.id === company.id ? 0 : one.app.category === app.category ? 1 : 2)
  return rest.filter((one) => close(one) < 2).sort((a, b) => close(a) - close(b)).slice(0, 3)
}
