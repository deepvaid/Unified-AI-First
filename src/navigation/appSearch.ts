// What the app bar's search finds: the pages of the app, by their names and the words people use for
// them, and records (a product, a contact, an order) by name or number. Pure, so node:test runs it
// (tests/davinci/appSearch.test.ts); the app bar says which pages the account may open.

import { PLACES } from '../davinci/places.ts'
import type { Place } from '../davinci/places.ts'

const plain = (text: string): string => text.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim()

/** The bell's own page is in no menu. */
const NOTIFICATIONS: Place = {
  id: 'notifications', label: 'Notifications', trail: 'Bell › See all', about: 'Everything the bell has told you.',
  words: ['notification', 'alerts', 'bell'], to: (accountId) => `/accounts/${accountId}/notifications`,
}
export const SEARCH_PAGES: readonly Place[] = [NOTIFICATIONS, ...PLACES]

/** Shown before anything is typed. */
export const SUGGESTED_PAGES = ['dashboards/home', 'commerce/orders/sales-orders', 'marketing/campaigns/email-campaigns', 'cdp/all-contacts', 'da-vinci-ai/overview', 'apps', 'account-menu/all-settings']

/** How well a page answers a query: its name first, then a nickname, then where it sits in the menu. */
function pageScore(page: Place, query: string): number {
  const label = plain(page.label)
  if (label === query) return 6
  if (page.words.some((word) => plain(word) === query)) return 5
  if (label.startsWith(query)) return 4
  if (` ${label}`.includes(` ${query}`)) return 3
  if (page.words.some((word) => ` ${plain(word)}`.includes(` ${query}`))) return 2
  return plain(page.trail).includes(query) ? 1 : 0
}

/** The pages a query names, best first. */
export function searchPages(text: string, limit: number, pages: readonly Place[] = SEARCH_PAGES): Place[] {
  const query = plain(text)
  if (!query) return []
  return pages
    .map((page) => ({ page, score: pageScore(page, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.page)
}

/**
 * The first few records whose text holds every word of the query. Stops as soon as it has enough, so a
 * list of tens of thousands costs little; one letter is too little to look for.
 */
export function searchRecords<T>(records: readonly T[], text: string, limit: number, textOf: (record: T) => string): T[] {
  const words = plain(text).replace(/#/g, '').split(' ').filter(Boolean)
  if (words.join('').length < 2) return []
  const found: T[] = []
  for (const record of records) {
    const line = textOf(record).toLowerCase().replace(/[’']/g, '')
    if (!words.every((word) => line.includes(word))) continue
    found.push(record)
    if (found.length === limit) break
  }
  return found
}
