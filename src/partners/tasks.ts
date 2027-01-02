// What the portal's Home asks a partner to do: the first steps of a new one, and what waits for an answer, worked
// out from its records. Pure, see model.ts.

import { payoutGaps, agreementSigned, agreementToSign } from './office.ts'
import type { PortalPlace } from './activity.ts'
import { isNotFixed } from './approvals.ts'
import type { PartnerApp } from './apps.ts'
import { listingGaps } from './apps.ts'
import type { PartnerCompany, PartnerLook, PartnerReview } from './model.ts'
import { isAgency, refersCustomers, sellsApps } from './model.ts'
import { hasNewVersion, profileGaps } from './profile.ts'
import type { CompanyRecord } from './seedKit.ts'
import { newest } from './themes.ts'

export interface PartnerTask {
  id: string
  icon: string
  title: string
  detail: string
  /** The page it is done on. */
  to: PortalPlace
  /** The mark of the app or theme it is about. */
  look?: PartnerLook
  /** What its button says where it is shown by itself. */
  button: string
  /** What it is about, word for word: the changes asked for, or the review. */
  lines?: string[]
}

/** How soon a task wants doing. */
export type TaskGroup = 'now' | 'ready' | 'later'
export const TASK_GROUPS: { id: TaskGroup; label: string }[] = [{ id: 'now', label: 'Needs you now' }, { id: 'ready', label: 'Ready to go live' }, { id: 'later', label: 'When you have time' }]
export type RankedTask = PartnerTask & { group: TaskGroup }

const things = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`
/** "a", "a and b", "a, b and c". */
const listed = (words: readonly string[]): string => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`)

/** A review waits for an answer when it has none and gave three stars or fewer. */
export const needsReply = (review: PartnerReview): boolean => !review.reply && review.rating <= 3

/** The newest of them word for word, and what its button says. */
const toAnswer = (reviews: readonly PartnerReview[]): Pick<PartnerTask, 'button' | 'lines'> => {
  const [newest] = [...reviews].sort((a, b) => b.date.localeCompare(a.date))
  return { button: reviews.length > 1 ? 'Answer them' : 'Answer it', lines: [`“${newest!.text}” ${newest!.store}`] }
}

export interface FirstStep extends PartnerTask {
  done: boolean
}

/** What a partner sets up once, in order. */
export function firstSteps(company: PartnerCompany, record: CompanyRecord): FirstStep[] {
  const steps: (FirstStep | false)[] = [
    { id: 'agreement', icon: 'file-signature', title: 'Sign the partner agreement', detail: 'You need it before you can send anything to Maropost', to: { name: 'PartnerSettings', query: { tab: 'agreement' } }, button: 'Read and sign', done: agreementSigned(record.agreement) },
    { id: 'details', icon: 'building-2', title: 'Complete your company details', detail: 'Maropost needs them to pay you', to: { name: 'PartnerSettings' }, button: 'Add details', done: !payoutGaps(record.details).length },
    { id: 'team', icon: 'user-plus', title: 'Invite someone from your team', detail: 'You choose what each person can do', to: { name: 'PartnerTeam' }, button: 'Invite', done: record.team.length > 1 },
    (sellsApps(company) || isAgency(company)) && { id: 'account', icon: 'flask-conical', title: 'Create a sandbox account', detail: 'A Maropost account to build and test in', to: { name: 'PartnerAccounts' }, button: 'Create', done: record.accounts.length > 0 },
    sellsApps(company) && { id: 'app', icon: 'blocks', title: 'Add your first app', detail: 'A name is enough to start', to: { name: 'PartnerApps', query: { new: '1' } }, button: 'Add app', done: record.apps.length > 0 },
    refersCustomers(company) && { id: 'referral', icon: 'handshake', title: 'Refer your first customer', detail: 'Share your link, or tell us who to talk to', to: { name: 'PartnerReferrals' }, button: 'Refer', done: record.referrals.length > 0 },
  ]
  return steps.filter((step): step is FirstStep => !!step)
}

/** Most urgent first: what Maropost waits for, what can go live, unhappy customers, then unfinished drafts. */
export function partnerTasks(record: CompanyRecord): RankedTask[] {
  const { apps, profile, themes, accounts, agreement, details, suspended } = record
  /** What a finished draft waits for. */
  const ready = (word: string) => (suspended ? 'You can send it once you are active again' : agreementSigned(agreement) ? `Ready to send for ${word}` : 'Sign the partner agreement, then you can send it')
  const tasks: (PartnerTask & { rank: number })[] = []

  const newer = agreementToSign(agreement)
  if (newer && agreementSigned(agreement)) {
    tasks.push({ id: 'agreement', rank: 0, icon: 'file-signature', title: 'Read and sign the new agreement', detail: `Version ${newer.version} ${newer.terms === undefined ? 'replaces the one you signed' : newer.terms ? 'has terms of your own' : 'goes back to the standard terms'}`, to: { name: 'PartnerSettings', query: { tab: 'agreement' } }, button: 'Read and sign' })
  }
  const gaps = payoutGaps(details)
  if (gaps.length && agreementSigned(agreement)) {
    tasks.push({ id: 'payouts', rank: 0, icon: 'landmark', title: `Add your ${listed(gaps)}`, detail: 'Maropost cannot pay you without it', to: { name: 'PartnerSettings' }, button: 'Add the details' })
  }

  for (const app of apps) {
    const to = (tab: string): PortalPlace => ({ name: 'PartnerApp', params: { appId: app.id }, query: { tab } })
    const waiting = app.requests.filter((request) => !request.done).length
    if (app.status === 'Changes requested') {
      tasks.push({ id: `changes-${app.id}`, rank: 0, look: app.look, icon: 'message-square-warning', title: waiting || suspended ? `${app.name} needs changes` : `Send ${app.name} back`, detail: waiting ? `Maropost asked for ${things(waiting, 'change')}` : suspended ? 'You can send it back once you are active again' : 'Your changes are ready to send back', to: to('review'), button: waiting ? 'Make the changes' : 'Send it back', lines: app.requests.filter((request) => !request.done).map((request) => request.text) })
    }
    if (app.frozen && !app.frozen.told) tasks.push({ id: `frozen-${app.id}`, rank: 0, look: app.look, icon: 'snowflake', title: `${app.name} is ${isNotFixed(app) ? 'not fixed yet' : 'frozen'}`, detail: app.frozen.fix, to: to('review'), button: 'See what to fix' })
    if (app.status === 'Approved' && !suspended) tasks.push({ id: `live-${app.id}`, rank: 1, look: app.look, icon: 'rocket', title: `${app.name} is approved`, detail: 'Put it in the app store when you are ready', to: to('review'), button: 'Get it live' })
    const unanswered = app.reviews.filter(needsReply)
    if (unanswered.length) tasks.push({ id: `reviews-${app.id}`, rank: 2, look: app.look, icon: 'star', title: `Answer ${things(unanswered.length, 'review')} of ${app.name}`, detail: 'Three stars or fewer, with no reply', to: to('reviews'), ...toAnswer(unanswered) })
    if (app.status === 'Draft') {
      const left = listingGaps(app).length
      tasks.push({ id: `draft-${app.id}`, rank: 3, look: app.look, icon: 'pencil', title: `Finish ${app.name}`, detail: left ? `${things(left, 'thing')} left before you can send it for review` : ready('review'), to: to('listing'), button: 'Finish it' })
    }
  }

  for (const theme of themes) {
    const to = { name: 'PartnerTheme', params: { themeId: theme.id } }
    if (theme.status === 'Changes requested') tasks.push({ id: `theme-changes-${theme.id}`, rank: 0, look: theme.look, icon: 'palette', title: `Your theme ${theme.name} needs changes`, detail: `Maropost tried version ${newest(theme).version}`, to, button: 'See the theme', ...(theme.note && { lines: [theme.note] }) })
    if (theme.status === 'Rejected') tasks.push({ id: `theme-refused-${theme.id}`, rank: 0, look: theme.look, icon: 'palette', title: `Your theme ${theme.name} was not accepted`, detail: theme.note, to, button: 'See the theme' })
    if (theme.status === 'Approved' && !suspended) tasks.push({ id: `theme-live-${theme.id}`, rank: 1, look: theme.look, icon: 'rocket', title: `Your theme ${theme.name} is approved`, detail: 'Put it in the theme store when you are ready', to, button: 'Get it live' })
  }

  if (profile) {
    const to = (tab?: string): PortalPlace => ({ name: 'PartnerProfile', ...(tab && { query: { tab } }) })
    const left = profileGaps(profile.fields).length
    const unanswered = profile.reviews.filter(needsReply)
    if (profile.status === 'Changes requested' || profile.status === 'Rejected') tasks.push({ id: 'profile-changes', rank: 0, icon: 'message-square-warning', title: profile.status === 'Rejected' ? 'Your agency profile was not accepted' : 'Your agency profile needs changes', detail: profile.note, to: to(), button: 'Open the profile' })
    else if (profile.status === 'Draft' && hasNewVersion(profile)) {
      tasks.push({ id: 'profile-draft', rank: 3, icon: 'pencil', title: profile.listed ? 'Send your profile changes' : 'Finish your agency profile', detail: left ? `${things(left, 'thing')} left before you can send it for approval` : ready('approval'), to: to(), button: 'Open the profile' })
    }
    if (unanswered.length) tasks.push({ id: 'profile-reviews', rank: 2, icon: 'star', title: `Answer ${things(unanswered.length, 'review')} of your agency`, detail: 'Three stars or fewer, with no reply', to: to('reviews'), ...toAnswer(unanswered) })
  }

  // Neither can be sent while it is suspended.
  for (const account of suspended ? [] : accounts) {
    const to = { name: 'PartnerAccounts', query: { open: account.id } }
    if (account.status === 'Failed') tasks.push({ id: `account-${account.id}`, rank: 2, icon: 'flask-conical', title: `The account ${account.name} was not created`, detail: 'Try again. If it fails twice, ask us', to, button: 'Try again' })
    if (account.transfer.status === 'Expired') tasks.push({ id: `transfer-${account.id}`, rank: 2, icon: 'flask-conical', title: `Invite the merchant of ${account.name} again`, detail: 'The invitation expired before they finished', to, button: 'Invite them again' })
  }
  return tasks.sort((a, b) => a.rank - b.rank).map(({ rank, ...task }) => ({ ...task, group: rank === 0 ? 'now' : rank === 1 ? 'ready' : 'later' }))
}

/**
 * The one thing Home shows by itself. For a partner that is still starting, `next` is its next step: that goes first, unless
 * Maropost waits for something or something can go live. What a payout needs is such a step, so it is not asked twice.
 */
export function firstThing(tasks: readonly RankedTask[], next?: FirstStep): RankedTask | FirstStep | undefined {
  return next ? tasks.find((task) => task.group !== 'later' && task.id !== 'payouts') ?? next : tasks[0]
}

/** What happens next with an app, whoever has it: one line for the list of apps. `suspended`: its partner is, and sends nothing. */
export function appNext(app: PartnerApp, suspended = false): string {
  const asked = app.requests.filter((request) => !request.done).length
  const unanswered = app.reviews.filter(needsReply).length
  const gaps = app.status === 'Draft' ? listingGaps(app).length : 0
  switch (app.status) {
    case 'Draft': return gaps ? `${things(gaps, 'thing')} left to fill in` : suspended ? 'Send it once you are active again' : 'Ready to send for review'
    case 'Submitted': return 'A person tests it next'
    case 'In review': return 'A person is testing it'
    case 'Changes requested': return asked ? `${things(asked, 'change')} to make` : suspended ? 'Send it back once you are active again' : 'Ready to send back'
    case 'Approved': return suspended ? 'Put it live once you are active again' : 'Put it live when you like'
    case 'Live': return unanswered ? `${things(unanswered, 'review')} to answer` : suspended ? 'Back once you are active again' : 'Nothing to do'
    case 'Frozen': return app.frozen?.told ? 'Maropost checks your fix' : 'Fix it, then tell Maropost'
  }
}
