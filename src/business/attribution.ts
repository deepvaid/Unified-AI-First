// Where each web order came from: email, or one of the ways a shopper finds the site unprompted.
// One rule, read by Sales Summary and the dashboards, so a channel's revenue is the same wherever it
// is shown.
//
// Email always brings a steady share (journeys and automated emails), and more in the two weeks after
// a campaign, as far as the campaign's revenue calls for, up to a ceiling. The rest are shared out in
// fixed proportions. It used to be six typed-in totals that added up to $1.25M.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/business/).

import { seeded } from './random.ts'

export const SOURCES = ['Email', 'Direct', 'Organic search', 'Paid search', 'Social', 'Referral'] as const
export type Source = (typeof SOURCES)[number]

/** A sale at a register has no web source. */
export const IN_STORE = 'In store'

/** How the orders email did not bring are shared out. Adds up to 1. */
const UNPROMPTED: readonly (readonly [Source, number])[] = [
  ['Direct', 0.34], ['Organic search', 0.28], ['Paid search', 0.17], ['Social', 0.12], ['Referral', 0.09],
]

/** A campaign's revenue arrives evenly over this many days, the day it is sent included. */
export const EMAIL_DAYS = 14
/** Journeys and automated emails bring this share of orders on a day with no campaign behind it. */
export const EMAIL_FLOOR = 0.16
/**
 * However large the campaigns, email is not credited with more than this share of a day. (Without a
 * ceiling a run of holiday campaigns took most of every day, and every other channel fell by a third.)
 */
const EMAIL_CEILING = 0.36

export interface CampaignSend {
  /** 0 is today. */
  daysAgo: number
  revenue: number
}

/**
 * The share of each day's orders credited to email, by days ago (index 0 is today), given what the
 * shop took each day.
 */
export function emailShareByDay(sends: readonly CampaignSend[], dayRevenue: readonly number[]): number[] {
  return dayRevenue.map((taken, daysAgo) => {
    // The campaigns sent on this day or in the 13 before it.
    const due = sends
      .filter((send) => send.daysAgo >= daysAgo && send.daysAgo < daysAgo + EMAIL_DAYS)
      .reduce((sum, send) => sum + send.revenue / EMAIL_DAYS, 0)
    if (taken <= 0) return EMAIL_FLOOR
    return Math.min(EMAIL_CEILING, EMAIL_FLOOR + due / taken)
  })
}

/** The source of the web order `orderId`, on a day when email is credited with `emailShare` of orders. */
export function sourceOf(orderId: number, emailShare: number): Source {
  const next = seeded(orderId * 2654435 + 71)
  // The first number of nearby seeds is nearly the same.
  next()
  if (next() < emailShare) return 'Email'
  let at = next()
  for (const [source, share] of UNPROMPTED) {
    at -= share
    if (at <= 0) return source
  }
  return 'Direct'
}
