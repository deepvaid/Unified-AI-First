// An app's and a theme's way through review, a referral's way to a customer and an account's way to its merchant, as
// steps to draw (PartnerSteps). The partner and Maropost see the same steps, in words of their own. Pure, see model.ts.

import type { SandboxAccount, TransferStatus } from './accounts.ts'
import { TRANSFER_MEANING } from './accounts.ts'
import type { AppStatus, PartnerApp } from './apps.ts'
import type { Referral } from './referrals.ts'
import { REFERRAL_STAGES, STAGE_MEANING, stageDate } from './referrals.ts'
import type { PartnerTheme, ThemeStatus } from './themes.ts'

export interface PartnerStep {
  title: string
  detail?: string
  /** When it was reached: "Dec 12, 2026". */
  when?: string
  state: 'done' | 'current' | 'todo' | 'stopped'
}

/** How far an app is: the step it is at, 0 to 3; -1 before it is sent and 4 once it is live. */
const APP_AT: Record<AppStatus, number> = { Draft: -1, Submitted: 0, 'In review': 1, 'Changes requested': 1, Approved: 3, Live: 4 }

/** Who reads the steps. */
type Reader = 'partner' | 'maropost'
const chooses = (reader: Reader): string => (reader === 'partner' ? 'You choose when.' : 'The partner chooses when.')

export function appSteps(app: PartnerApp, day: (key: string) => string, reader: Reader = 'partner'): PartnerStep[] {
  const mine = reader === 'partner'
  const at = APP_AT[app.status]
  const state = (index: number): PartnerStep['state'] => (index < at ? 'done' : index === at ? 'current' : 'todo')
  const reached = (status: AppStatus, from: number) => {
    const date = at >= from && app.events.find((event) => event.status === status)?.date
    return date ? day(date) : undefined
  }
  // An app the agent approved by itself was never with a person.
  const tested = app.events.some((event) => event.status === 'In review')
  return [
    { title: 'Sent for review', detail: 'The review agent checks the listing, links, price and store data.', state: state(0), when: reached('Submitted', 0) },
    app.status === 'Changes requested'
      ? { title: 'Changes requested', detail: mine ? 'Make the changes and send the app back.' : 'The partner makes the changes and sends the app back.', state: 'stopped', when: reached('Changes requested', 1) }
      : at >= 3 && !tested
        ? { title: 'Checked by the review agent', detail: 'There was nothing for a person to test.', state: 'done' }
        : { title: 'Tested by a person', detail: 'Someone at Maropost tries it in a sandbox store.', state: state(1), when: reached('In review', 1) },
    { title: 'Approved', detail: mine ? 'You get the live key.' : 'The partner gets the live key.', state: state(2), when: reached('Approved', 3) },
    { title: 'Live in the app store', detail: at === 3 ? chooses(reader) : undefined, state: state(3), when: reached('Live', 4) },
  ]
}

export function referralSteps(referral: Referral, day: (key: string) => string): PartnerStep[] {
  const lost = referral.stage === 'Not won'
  const at = lost ? REFERRAL_STAGES.length : REFERRAL_STAGES.indexOf(referral.stage as (typeof REFERRAL_STAGES)[number])
  const steps = REFERRAL_STAGES.filter((stage) => !lost || referral.dates[stage]).map((stage, index): PartnerStep => ({
    title: stage,
    detail: index === at ? STAGE_MEANING[stage] : undefined,
    when: referral.dates[stage] ? day(referral.dates[stage]) : undefined,
    // Live is where it was going: nothing follows it.
    state: index < at || (index === at && stage === 'Live') ? 'done' : index === at ? 'current' : 'todo',
  }))
  return lost ? [...steps, { title: 'Not won', detail: STAGE_MEANING['Not won'], when: day(stageDate(referral)), state: 'stopped' }] : steps
}

const THEME_AT: Record<ThemeStatus, number> = { Submitted: 0, 'In review': 1, 'Changes requested': 1, Rejected: 1, Approved: 3, Unpublished: 3, Published: 4 }

/** Where the newest version is. */
export function themeSteps(theme: PartnerTheme, day: (key: string) => string, reader: Reader = 'partner'): PartnerStep[] {
  const at = THEME_AT[theme.status]
  const state = (index: number): PartnerStep['state'] => (index < at ? 'done' : index === at ? 'current' : 'todo')
  // Only what happened since this version was sent in.
  const round = theme.events.slice(0, theme.events.findIndex((event) => event.status === 'Submitted') + 1)
  const reached = (status: ThemeStatus) => {
    const date = round.find((event) => event.status === status)?.date
    return date ? day(date) : undefined
  }
  const stopped = theme.status === 'Changes requested' || theme.status === 'Rejected'
  return [
    { title: 'Sent for review', state: state(0), when: reached('Submitted') },
    stopped
      ? { title: theme.status === 'Rejected' ? 'Not accepted' : 'Changes requested', detail: theme.status === 'Rejected' ? undefined : reader === 'partner' ? 'Change it and send a new version.' : 'The partner changes it and sends a new version.', state: 'stopped', when: reached(theme.status) }
      : { title: 'Tried by a person', detail: 'In a sandbox store, on a phone and a computer.', state: state(1), when: reached('In review') },
    { title: 'Approved', state: state(2), when: reached('Approved') },
    { title: 'In the theme store', detail: at === 3 ? chooses(reader) : undefined, state: state(3), when: reached('Published') },
  ]
}

const TRANSFER_AT: Partial<Record<TransferStatus, number>> = { 'Invitation sent': 0, Expired: 0, Cancelled: 0, 'Signed up': 1, 'Waiting for payment': 2, 'Payment failed': 2, Completed: 4 }

/** An account's way to its merchant; none before the partner starts it. */
export function transferSteps(account: SandboxAccount, day: (key: string) => string): PartnerStep[] {
  const { status, to, on } = account.transfer
  const at = TRANSFER_AT[status]
  if (at === undefined) return []
  const stopped = status === 'Expired' || status === 'Cancelled' || status === 'Payment failed'
  const own = (index: number, title: string): PartnerStep => ({
    title: index === at && stopped ? status : title,
    detail: index !== at ? undefined : status === 'Invitation sent' ? `To ${to}, with a link to sign up.` : TRANSFER_MEANING[status],
    state: index < at ? 'done' : index === at ? (stopped ? 'stopped' : 'current') : 'todo',
    when: index === at || (at === 4 && index === 3) ? day(on) : undefined,
  })
  return [{ ...own(0, 'Invitation sent'), ...(at > 0 && { detail: to }) }, own(1, 'Signed up'), own(2, 'Plan chosen and paid'), own(3, 'Handed over')]
}
