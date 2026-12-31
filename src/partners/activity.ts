// What happened lately at one partner, newest first, put together from the dates its records already hold: nothing
// is logged twice. Pure, see model.ts.

import type { PartnerLook } from './model.ts'
import type { CompanyRecord } from './seedKit.ts'
import { LINK } from './referrals.ts'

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
}

const stars = (rating: number): string => `${rating} ${rating === 1 ? 'star' : 'stars'}`

const APP_NEWS: Record<string, string> = { Draft: 'was added', Submitted: 'was sent for review', 'In review': 'is being tested', 'Changes requested': 'needs changes', Approved: 'is approved', Live: 'is live in the app store' }
const THEME_NEWS: Record<string, string> = {
  Submitted: 'was sent for review', 'In review': 'is being tested', 'Changes requested': 'needs changes', Approved: 'is approved', Published: 'is in the theme store', Unpublished: 'is out of the theme store', Rejected: 'was not accepted',
}
const REFERRAL_NEWS: Record<string, string> = { 'In talks': 'is talking to our sales team', Won: 'signed with Maropost', Live: 'is live', 'Not won': 'did not go ahead' }
const TRANSFER_NEWS: Record<string, string> = {
  'Invitation sent': 'was offered to its merchant', 'Signed up': 'has a merchant who signed up', 'Waiting for payment': 'waits for its merchant to pay', 'Payment failed': 'has a payment that failed', Completed: 'belongs to its merchant now',
  Expired: 'has an invitation that expired', Cancelled: 'stays yours: you took the invitation back',
}

export function activityOf(record: CompanyRecord): Activity[] {
  const news: Activity[] = []
  for (const app of record.apps) {
    const to = { name: 'PartnerApp', params: { appId: app.id } }
    app.events.forEach((event) => news.push({ id: `app-${app.id}-${event.status}-${event.date}`, icon: 'blocks', text: `${app.name} ${APP_NEWS[event.status]}`, date: event.date, look: app.look, to: { ...to, query: { tab: 'review' } } }))
    app.reviews.forEach((review) => news.push({ id: review.id, icon: 'star', text: `${review.store} gave ${app.name} ${stars(review.rating)}`, date: review.date, look: app.look, to: { ...to, query: { tab: 'reviews' } } }))
  }
  record.profile?.reviews.forEach((review) => news.push({ id: review.id, icon: 'star', text: `${review.store} gave your agency ${stars(review.rating)}`, date: review.date, to: { name: 'PartnerProfile', query: { tab: 'reviews' } } }))
  record.profile?.events.forEach((event) => news.push({ id: `profile-${event.status}-${event.date}`, icon: 'store', text: `Agency profile: ${(event.note ?? event.status).toLowerCase()}`, date: event.date, to: { name: 'PartnerProfile' } }))
  for (const referral of record.referrals) {
    const to = { name: 'PartnerReferrals', query: { open: referral.id } }
    Object.entries(referral.dates).forEach(([stage, date]) => news.push({
      id: `${referral.id}-${stage}`,
      icon: 'handshake',
      text: stage === 'Submitted' ? (referral.via ? `${referral.company} came through ${referral.via === LINK ? 'your referral link' : `your ${referral.via} link`}` : `You referred ${referral.company}`) : `${referral.company} ${REFERRAL_NEWS[stage]}`,
      date,
      to,
    }))
  }
  for (const theme of record.themes) {
    theme.events.forEach((event) => news.push({ id: `theme-${theme.id}-${event.status}-${event.date}`, icon: 'palette', text: `${theme.name} ${THEME_NEWS[event.status]}`, date: event.date, look: theme.look, to: { name: 'PartnerTheme', params: { themeId: theme.id } } }))
  }
  for (const account of record.accounts) {
    const to = { name: 'PartnerAccounts', query: { open: account.id } }
    news.push({ id: `account-${account.id}`, icon: 'flask-conical', text: `Account ${account.name} was created`, date: account.created, to })
    const { status, on } = account.transfer
    if (on) news.push({ id: `account-${account.id}-${status}`, icon: 'flask-conical', text: `Account ${account.name} ${TRANSFER_NEWS[status]}`, date: on, to })
  }
  record.team.forEach((member) => news.push({ id: `team-${member.id}`, icon: 'users', text: member.status === 'Invited' ? `${member.name} was invited to your team` : `${member.name} joined your team`, date: member.since, to: { name: 'PartnerTeam' } }))
  record.agreement.filter((one) => one.signedOn).forEach((one) => news.push({ id: `agreement-${one.version}`, icon: 'file-signature', text: `${one.signedBy} signed the partner agreement`, date: one.signedOn, to: { name: 'PartnerSettings', query: { tab: 'agreement' } } }))
  return news.sort((a, b) => b.date.localeCompare(a.date))
}
