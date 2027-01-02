// The partner portal (/partners): the companies that build on Maropost or bring it customers.
// These modules are pure and import each other by relative `.ts` path, so node:test can load them
// (tests/partners/). `src/stores/usePartnerPortal.ts` runs them and keeps what changes in the browser.

import type { TagColor } from '../service/model.ts'

/** What a company does with Maropost. It can be more than one. */
export type PartnerType = 'app' | 'agency' | 'advisor'

export const PARTNER_TYPE_LABELS: Record<PartnerType, string> = {
  app: 'App partner',
  agency: 'Agency partner',
  advisor: 'Trusted Advisor',
}

/** Lowest first. Maropost's partner team sets a company's tier by hand (MEI-581). */
export const PARTNER_TIERS = ['Select', 'Plus', 'Premier', 'Platinum'] as const
export type PartnerTier = (typeof PARTNER_TIERS)[number]

/** The square tile that stands in for a logo or an app icon: a colour with a glyph or initials. */
export interface PartnerLook {
  hue: TagColor
  icon?: string
  initials?: string
  /** Its logo, which shows instead of the icon or the initials. */
  logo?: string
}

export interface PartnerCompany {
  id: string
  name: string
  types: PartnerType[]
  tier: PartnerTier
  /** The year it joined. */
  since: number
  look: PartnerLook
  /** Maropost suspended it: merchants see nothing of it, and it sends nothing (suspension.ts). */
  suspended?: boolean
}

/** The note on a step the partner took back: its own doing, whatever status that leaves. Both sides read it. */
export const TAKEN_BACK = 'Taken back by the partner'

export const sellsApps = (company: PartnerCompany): boolean => company.types.includes('app')
export const isAgency = (company: PartnerCompany): boolean => company.types.includes('agency')
/** Agencies and Trusted Advisors send customers to Maropost, and earn a commission on them. */
export const refersCustomers = (company: PartnerCompany): boolean => isAgency(company) || company.types.includes('advisor')
/** An agency builds the store for the customer it brings, a Trusted Advisor only makes the introduction: they earn differently, so each has figures of its own (MEI-581). A company that is both counts as an agency, as in what it earns. */
export type Sender = 'agency' | 'advisor'
export const senderOf = (company: PartnerCompany): Sender => (isAgency(company) ? 'agency' : 'advisor')
export const SENDERS: { key: Sender; label: string }[] = [{ key: 'agency', label: 'Agencies' }, { key: 'advisor', label: 'Trusted Advisors' }]

/** A name as it stands in an address: "Cobble & Quay" is `cobble-quay`. */
export const slugOf = (name: string): string => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

/** "App partner and Agency partner". */
export const typesText = (company: PartnerCompany): string => company.types.map((type) => PARTNER_TYPE_LABELS[type]).join(' and ')

/** A review a customer left, on an app or on an agency. */
export interface PartnerReview {
  id: string
  /** The store that wrote it. */
  store: string
  rating: number
  /** The day it was written, as yyyy-mm-dd. */
  date: string
  text: string
  reply?: { text: string; date: string }
}

/** A reply is being written that differs from the one that is there. `drafts` are by review. */
export const hasUnsentReply = (reviews: readonly PartnerReview[], drafts: Readonly<Record<string, string>>): boolean =>
  reviews.some(({ id, reply }) => id in drafts && drafts[id]!.trim() !== (reply?.text ?? ''))

/** The average to one decimal and how many reviews it is from; null when there are none. */
export function ratingOf(reviews: readonly PartnerReview[]): { average: number; count: number } | null {
  if (!reviews.length) return null
  const sum = reviews.reduce((total, review) => total + review.rating, 0)
  return { average: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length }
}

/** The rating to put things in order by: the average with a few ordinary reviews added, so that one five-star review does not stand above fifty at 4.8. 0 while there is none. */
export function weightedRating(reviews: readonly PartnerReview[]): number {
  const rating = ratingOf(reviews)
  return rating ? (rating.average * rating.count + 4 * 3) / (rating.count + 3) : 0
}

/** How many reviews gave each number of stars, five first. */
export const ratingSplit = (reviews: readonly PartnerReview[]): { stars: number; count: number }[] =>
  [5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((review) => review.rating === stars).length }))

/** The reviews with a reply added to one of them, or taken away when `text` is blank. */
export const withReply = (reviews: readonly PartnerReview[], id: string, text: string, date: string): PartnerReview[] =>
  reviews.map((review) => {
    if (review.id !== id) return review
    const { reply: _reply, ...rest } = review
    return text.trim() ? { ...rest, reply: { text: text.trim(), date } } : rest
  })

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const isEmail = (value: string): boolean => EMAIL.test(value.trim())

/** The host of a website as someone types it ("https://www.shop.com/about" and "shop.com" are one site), or ''. */
export function siteHost(value: string): string {
  const typed = value.trim().toLowerCase()
  if (!typed) return ''
  try {
    const { hostname } = new URL(/^[a-z]+:\/\//.test(typed) ? typed : `https://${typed}`)
    return /\.[a-z]{2,}$/.test(hostname) ? hostname.replace(/^www\./, '') : ''
  } catch {
    return ''
  }
}
