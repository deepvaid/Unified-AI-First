// Suspending a partner, and making it active again: always two people (approvals.ts). Meanwhile merchants see nothing of it,
// it sends nothing to Maropost, and its payouts wait (earnings.ts). It goes on earning. Pure, see model.ts.

import type { Approval, ApprovalForm, Withheld } from './approvals.ts'
import { NOT_FIXED, TOLD, sentBack, toldFixed, withheld } from './approvals.ts'
import type { PartnerApp } from './apps.ts'
import { installsText, startApp, stopApp, storesWith } from './apps.ts'
import type { CompanyRecord } from './seedKit.ts'

export type Suspended = Withheld

/** Something that happened with a partner as a whole. */
export interface PartnerEvent {
  /** The day, as yyyy-mm-dd. */
  date: string
  note: string
}

/** What its history says, to the partner and to Maropost alike. */
export const SUSPENDED = 'Suspended by Maropost'
export const ACTIVE = 'Active again'
/** Terms of its own that it had not signed yet. */
export const TERMS_BACK = 'New terms taken back'

/** The record with one more line in its history. */
export const noted = (record: CompanyRecord, note: string, today: string): CompanyRecord => ({ ...record, log: [{ date: today, note }, ...(record.log ?? [])] })

/** `stops`: what stores have of it stops for them, too. */
export const suspend = (record: CompanyRecord, form: ApprovalForm, today: string): CompanyRecord =>
  (record.suspended ? record : {
    ...noted(record, SUSPENDED, today),
    suspended: withheld(form, today),
    apps: form.stops ? record.apps.map((app) => (storesWith(app) ? stopApp(app) : app)) : record.apps,
  })

/** An app that is frozen by itself, and stopped with that, stays so. `months`: see startApp. */
export function reactivate(record: CompanyRecord, today: string, months = 0): CompanyRecord {
  const { suspended, apps, paused = [] } = record
  if (!suspended) return record
  return {
    ...noted(record, ACTIVE, today),
    suspended: undefined,
    paused: [...paused, { from: suspended.on, until: today }],
    apps: suspended.stops ? apps.map((app) => (app.frozen?.stops ? app : startApp(app, months))) : apps,
  }
}

export const tellPartnerFixed = (record: CompanyRecord, note: string, today: string): CompanyRecord =>
  (record.suspended && !record.suspended.told && note.trim() ? { ...noted(record, TOLD, today), suspended: toldFixed(record.suspended, note, today) } : record)

/** Maropost looked, and something still has to change. One person is enough: it stays suspended. */
export const partnerNotFixed = (record: CompanyRecord, fix: string, today: string): CompanyRecord =>
  (record.suspended?.told && fix.trim() ? { ...noted(record, NOT_FIXED, today), suspended: sentBack(record.suspended, fix) } : record)

/** It went back to the partner once already. */
export const isPartnerNotFixed = ({ suspended, log = [] }: Pick<CompanyRecord, 'suspended' | 'log'>): boolean => !!suspended && log.find(({ note }) => [SUSPENDED, TOLD, NOT_FIXED].includes(note))?.note === NOT_FIXED

/* ── In words ── */

/** For a partner that shares its link: nobody should find out afterwards. */
export const LINK_WHILE_SUSPENDED = 'Customers who use your link now do not count for you. They do again once you are active.'

/** The apps stores have of it: how many, and how to speak of them. One that is `frozen` by itself stays so, and the sentence is about the others. */
function inUse({ apps }: CompanyRecord, frozen = (app: PartnerApp): boolean => !!app.frozen?.stops) {
  const all = apps.filter((app) => storesWith(app))
  const stay = all.filter(frozen)
  const [they, them, one] = stay.length ? ['The rest', 'it', true] : all.length === 1 ? ['It', 'it', true] : ['They', 'them', false]
  return {
    any: !!all.length, they, them, one,
    count: `${all.length} ${all.length === 1 ? 'app' : 'apps'}, ${installsText(all.reduce((total, app) => total + storesWith(app), 0))}`,
    says: (about: string) => [...stay.map(({ name }) => `${name} stays frozen.`), ...(all.length > stay.length ? [about] : [])].join(' '),
  }
}

/** What a request about a partner does to its apps: what it will do while it waits, and what it does while it `holds`. */
export function forItsApps({ what, stops, answer }: Approval, record: CompanyRecord, holds: boolean): string {
  const { any, count, they, them, says } = inUse(record, what === 'reactivate' ? (app) => !!app.frozen : undefined)
  if (!any) return 'No store has one yet'
  const have = `the stores that have ${them}`
  if (what === 'reactivate') return answer ? count : `${count}. ${says(record.suspended?.stops ? `${they} will work again for ${have}, and stores will pay again.` : `${they} will be back in the app store.`)}`
  if (holds) return itsApps(record)
  return answer ? count : `${count}. ${says(stops ? `${they} will stop for ${have}, and stores will not pay until it is active again.` : `${they} will keep working for ${have}.`)}`
}
/** What its apps do while it is suspended. */
export function itsApps(record: CompanyRecord): string {
  const { count, they, them, one, says } = inUse(record)
  const have = `the stores that have ${them}`
  return `${count}. ${says(record.suspended?.stops ? `${they} ${one ? 'has' : 'have'} stopped for ${have}, and stores do not pay until it is active again.` : `${they} ${one ? 'keeps' : 'keep'} working for ${have}.`)}`
}
/** The same for the partner itself; '' where no store has anything of it. */
export function yourApps(record: CompanyRecord): string {
  const { any, they, them, one, says } = inUse(record)
  if (!any) return ''
  return says(record.suspended?.stops ? `${they} ${one ? 'has' : 'have'} stopped for the stores that have ${them}, and stores do not pay until you are active again.`
    : they === 'The rest' ? 'Stores that have the rest can still use it.' : `Stores that have ${them} can still use ${them}.`)
}
/** Merchants could find something of it before: an app in the store, or its page in the directory. */
export const wasSeen = ({ apps, profile }: CompanyRecord): boolean => apps.some((app) => app.status === 'Live') || (!!profile?.listed && !profile.hidden)

/** What a live app, a published theme or a profile reads as while its partner is suspended. */
export const shownStatus = (status: string, suspended = false): string => (suspended && (status === 'Live' || status === 'Published') ? 'Suspended' : status)
