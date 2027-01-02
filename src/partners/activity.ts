// What happened lately at one partner, newest first, put together from the dates its records already hold: nothing
// is logged twice. What somebody else did is also in the bell. Pure, see model.ts.

import { BACK, FROZE, NOT_FIXED, TOLD, UNFROZEN } from './approvals.ts'
import { daysBetween } from './maropost.ts'
import type { PartnerLook, PartnerReview } from './model.ts'
import { TAKEN_BACK } from './model.ts'
import type { CompanyRecord } from './seedKit.ts'
import { needsReply } from './tasks.ts'
import { LINK } from './referrals.ts'
import { ACTIVE, SUSPENDED, TERMS_BACK } from './suspension.ts'

/** A page of the portal by its route name, so a pure module can point at one. */
export interface PortalPlace {
  name: string
  params?: Record<string, string>
  query?: Record<string, string>
}

export interface Activity {
  id: string
  icon: string
  text: string
  date: string
  to: PortalPlace
  /** The mark of the app or theme it is about. */
  look?: PartnerLook
  /** The partner did it itself. */
  own?: boolean
}

const stars = (rating: number): string => `${rating} ${rating === 1 ? 'star' : 'stars'}`

const APP_NEWS: Record<string, string> = { Draft: 'was added', Submitted: 'was sent for review', 'In review': 'is being tested', 'Changes requested': 'needs changes', Approved: 'is approved', Live: 'is live in the app store' }
/** A frozen app's events, and the one that ends it, are told apart by what they say. */
const FROZEN_NEWS: Record<string, string> = { [FROZE]: 'is frozen', [NOT_FIXED]: 'is not fixed yet', [BACK.Live]: 'is back in the app store', [BACK.Approved]: 'is approved again', [UNFROZEN]: 'is no longer frozen' }
const THEME_NEWS: Record<string, string> = {
  Submitted: 'was sent for review', 'In review': 'is being tested', 'Changes requested': 'needs changes', Approved: 'is approved', Published: 'is in the theme store', Unpublished: 'is out of the theme store', Rejected: 'was not accepted',
}
const appNews = (name: string, { status, note = '' }: { status: string; note?: string }): string =>
  note === TAKEN_BACK ? `You took ${name} back` : note === TOLD ? `You told Maropost that ${name} is fixed` : `${name} ${FROZEN_NEWS[note] ?? APP_NEWS[status]}`
/** What happened with the partner as a whole. */
const PARTNER_NEWS: Record<string, (name: string) => string> = {
  [SUSPENDED]: (name) => `Maropost suspended ${name}`, [TOLD]: () => 'You told Maropost that it is fixed', [NOT_FIXED]: () => 'Maropost checked it: it is not fixed yet', [ACTIVE]: (name) => `${name} is active again`,
  [TERMS_BACK]: () => 'Maropost took back the new terms it offered you',
}
/** What a partner does itself; the rest is Maropost's doing. A partner puts its own theme up and takes it down, but only Maropost does that with a profile. */
const OWN_STEPS = { app: ['Draft', 'Submitted', 'Live'], theme: ['Submitted', 'Published', 'Unpublished'], profile: ['Draft', 'Pending approval'] }
const isOwn = (event: { status: string; note?: string }, what: keyof typeof OWN_STEPS): boolean => event.note === TAKEN_BACK || event.note === TOLD || (!(event.note && event.note in FROZEN_NEWS) && OWN_STEPS[what].includes(event.status))
const OWN_TRANSFERS = ['Invitation sent', 'Cancelled']
const REFERRAL_NEWS: Record<string, string> = { 'In talks': 'is talking to our sales team', Won: 'signed with Maropost', Live: 'is live', 'Not won': 'did not go ahead' }
const TRANSFER_NEWS: Record<string, string> = {
  'Invitation sent': 'was offered to its merchant', 'Signed up': 'has a merchant who signed up', 'Waiting for payment': 'waits for its merchant to pay', 'Payment failed': 'has a payment that failed', Completed: 'belongs to its merchant now',
  Expired: 'has an invitation that expired', Cancelled: 'stays yours: you took the invitation back',
}

/** A note in the middle of a line: Maropost keeps its capital. */
const inLine = (note: string): string => (note.startsWith('Maropost') ? note : note.charAt(0).toLowerCase() + note.slice(1))

/** `order` is what happened while the portal was used, by id and oldest first: a day alone does not say what came first. `name` is the partner's. */
export function activityOf(record: CompanyRecord, order: readonly string[] = [], name = ''): Activity[] {
  const news: Activity[] = []
  for (const app of record.apps) {
    const to = { name: 'PartnerApp', params: { appId: app.id } }
    app.events.forEach((event, index) => news.push({ id: `app-${app.id}-${app.events.length - index}`, icon: 'blocks', text: appNews(app.name, event), date: event.date, look: app.look, to: { ...to, query: { tab: 'review' } }, own: isOwn(event, 'app') }))
    app.reviews.forEach((review) => news.push({ id: `app-${app.id}-${review.id}`, icon: 'star', text: `${review.store} gave ${app.name} ${stars(review.rating)}`, date: review.date, look: app.look, to: { ...to, query: { tab: 'reviews' } } }))
  }
  record.profile?.reviews.forEach((review) => news.push({ id: `profile-${review.id}`, icon: 'star', text: `${review.store} gave your agency ${stars(review.rating)}`, date: review.date, to: { name: 'PartnerProfile', query: { tab: 'reviews' } } }))
  record.profile?.events.forEach((event, index, all) => news.push({ id: `profile-${all.length - index}`, icon: 'store', text: `Agency profile: ${inLine(event.note ?? event.status)}`, date: event.date, to: { name: 'PartnerProfile' }, own: isOwn(event, 'profile') }))
  for (const referral of record.referrals) {
    const to = { name: 'PartnerReferrals', query: { open: referral.id } }
    Object.entries(referral.dates).reverse().forEach(([stage, date]) => news.push({
      id: `${referral.id}-${stage}`,
      icon: 'handshake',
      text: stage === 'Submitted' ? (referral.via ? `${referral.company} came through ${referral.via === LINK ? 'your referral link' : `your ${referral.via} link`}` : `You referred ${referral.company}`) : `${referral.company} ${REFERRAL_NEWS[stage]}`,
      date,
      to,
      own: stage === 'Submitted' && !referral.via,
    }))
  }
  for (const theme of record.themes) {
    theme.events.forEach((event, index) => news.push({ id: `theme-${theme.id}-${theme.events.length - index}`, icon: 'palette', text: `${theme.name} ${THEME_NEWS[event.status]}`, date: event.date, look: theme.look, to: { name: 'PartnerTheme', params: { themeId: theme.id } }, own: isOwn(event, 'theme') }))
  }
  for (const account of record.accounts) {
    const to = { name: 'PartnerAccounts', query: { open: account.id } }
    const failed = account.status === 'Failed'
    news.push({ id: `account-${account.id}`, icon: 'flask-conical', text: `Account ${account.name} ${failed ? 'could not be created' : 'was created'}`, date: account.created, to, own: !failed })
    const { status, on } = account.transfer
    if (on) news.push({ id: `account-${account.id}-${status}`, icon: 'flask-conical', text: `Account ${account.name} ${TRANSFER_NEWS[status]}`, date: on, to, own: OWN_TRANSFERS.includes(status) })
  }
  // Its tier is at the top of its portal, so a new one is no news here.
  const terms = { icon: 'file-signature', to: { name: 'PartnerSettings', query: { tab: 'agreement' } } }
  record.log?.forEach(({ date, note }, index, all) => {
    const at = all.length - index
    if (PARTNER_NEWS[note]) news.push({ id: `partner-${at}`, icon: 'building-2', text: PARTNER_NEWS[note](name), date, to: { name: 'PartnerHome' }, own: note === TOLD, ...(note === TERMS_BACK && { ...terms, id: `offer-${at}` }) })
  })
  // By its words, too: a second wish on one day gets an answer of its own.
  const wish = `wish-${record.wish?.on}-${record.wish?.text}`
  if (record.wish) news.push({ ...terms, id: wish, text: 'You asked Maropost for other terms', date: record.wish.on, own: true })
  if (record.wish?.answer) news.push({ ...terms, id: `${wish}-no`, text: 'Maropost answered your request for other terms', date: record.wish.answer.on })
  // The first in the team is who started the partnership: that they joined is no news to them.
  record.team.forEach((member, index) => news.push({ id: `team-${member.id}`, icon: 'users', text: member.status === 'Invited' ? `${member.name} was invited to your team` : `${member.name} joined your team`, date: member.since, to: { name: 'PartnerTeam' }, own: member.status === 'Invited' || index === 0 }))
  record.agreement.forEach((one) => news.push(one.signedOn
    ? { id: `agreement-${one.version}-signed`, icon: 'file-signature', text: `${one.signedBy} signed the partner agreement`, date: one.signedOn, to: { name: 'PartnerSettings', query: { tab: 'agreement' } }, own: true }
    : { id: `agreement-${one.version}`, icon: 'file-signature', text: `Version ${one.version} of the partner agreement waits for your signature`, date: one.issued, to: { name: 'PartnerSettings', query: { tab: 'agreement' } } }))
  const at = new Map(order.map((id, index) => [id, index]))
  return news.sort((a, b) => b.date.localeCompare(a.date) || (at.get(b.id) ?? -1) - (at.get(a.id) ?? -1))
}

/** What the bell tells: what somebody else did in the last 60 days. The last week's is new until it is read. */
export const newsOf = (activity: readonly Activity[], read: readonly string[], today: string): (Activity & { read: boolean })[] =>
  activity
    .filter((one) => !one.own && daysBetween(one.date, today) <= 60)
    .map((one) => ({ ...one, read: daysBetween(one.date, today) > 7 || read.includes(one.id) }))

export interface SaidOfUs {
  review: PartnerReview
  /** What it is about: an app by its name, or "Your agency". */
  about: string
  to: PortalPlace
}
/** The newest reviews of everything a partner makes and does, in the customers' own words. The ones that wait for an answer are among its tasks. */
export function saidOfUs({ apps, profile }: Pick<CompanyRecord, 'apps' | 'profile'>, count = 3): SaidOfUs[] {
  return [
    ...apps.flatMap((app) => app.reviews.map((review): SaidOfUs => ({ review, about: app.name, to: { name: 'PartnerApp', params: { appId: app.id }, query: { tab: 'reviews' } } }))),
    ...(profile?.reviews ?? []).map((review): SaidOfUs => ({ review, about: 'Your agency', to: { name: 'PartnerProfile', query: { tab: 'reviews' } } })),
  ].filter(({ review }) => !needsReply(review)).sort((a, b) => b.review.date.localeCompare(a.review.date)).slice(0, count)
}
