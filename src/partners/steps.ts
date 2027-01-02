// An app's and a theme's way through review, a frozen app's way back, a request that takes two people, a referral's way
// to a customer and an account's way to its merchant, as steps to draw (PartnerSteps). The partner and Maropost see the
// same steps, in words of their own. Pure, see model.ts.

import type { SandboxAccount, TransferStatus } from './accounts.ts'
import { TRANSFER_MEANING } from './accounts.ts'
import type { Approval, Staff } from './approvals.ts'
import { BACK, UNFROZEN, approveBy } from './approvals.ts'
import type { Suspended } from './suspension.ts'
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

/** How far an app is: the step it is at, 0 to 3; -1 before it is sent and 4 once it is live. A frozen one has steps of its own. */
const APP_AT: Record<AppStatus, number> = { Draft: -1, Submitted: 0, 'In review': 1, 'Changes requested': 1, Approved: 3, Live: 4, Frozen: 4 }

/** Who reads the steps. */
type Reader = 'partner' | 'maropost'
const chooses = (reader: Reader, away: boolean): string => `${reader === 'partner' ? 'You choose when' : 'The partner chooses when'}${away ? `, once ${reader === 'partner' ? 'you are' : 'it is'} active again` : ''}.`

/** What is there but not seen, because its maker is suspended. */
const outOf = (store: string, reader: Reader): PartnerStep => ({ title: `Out of the ${store}`, detail: `Back once ${reader === 'partner' ? 'you are' : 'its partner is'} active again.`, state: 'stopped' })

/** `away`: its maker is suspended. */
export function appSteps(app: PartnerApp, day: (key: string) => string, reader: Reader = 'partner', away = false): PartnerStep[] {
  const mine = reader === 'partner'
  if (app.frozen) {
    const { on, from, told } = app.frozen
    return [
      { title: 'Frozen', detail: told ? undefined : mine ? 'Fix it, then tell Maropost.' : 'The partner fixes it, then tells us.', when: day(on), state: told ? 'done' : 'stopped' },
      { title: mine ? 'Checked by Maropost' : 'Checked by us', detail: mine ? 'Two people look at it.' : 'One person asks to unfreeze it, a second person approves.', state: told ? 'current' : 'todo' },
      { title: BACK[from], state: 'todo' },
    ]
  }
  const at = APP_AT[app.status]
  const state = (index: number): PartnerStep['state'] => (index < at ? 'done' : index === at ? 'current' : 'todo')
  // The day it was first approved or live: coming back after it was frozen is not that.
  const reached = (status: AppStatus, from: number) => {
    const date = at >= from && app.events.find((event) => event.status === status && ![BACK.Live, BACK.Approved, UNFROZEN].includes(event.note ?? ''))?.date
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
    { title: 'Live in the app store', detail: at === 3 ? chooses(reader, away) : undefined, state: state(3), when: reached('Live', 4) },
    ...(at === 4 && away ? [outOf('app store', reader)] : []),
  ]
}

/** A suspended partner's way back. */
export function partnerSteps({ on, told }: Suspended, day: (key: string) => string, reader: 'partner' | 'maropost' = 'partner'): PartnerStep[] {
  const mine = reader === 'partner'
  return [
    { title: 'Suspended', detail: told ? undefined : mine ? 'Fix it, then tell Maropost.' : 'The partner fixes it, then tells us.', when: day(on), state: told ? 'done' : 'stopped' },
    { title: mine ? 'Checked by Maropost' : 'Checked by us', detail: mine ? 'Two people look at it.' : 'One person asks to reactivate it, a second person approves.', state: told ? 'current' : 'todo' },
    { title: 'Active again', state: 'todo' },
  ]
}

/** The day a partner signed its terms, and the month they count from; or why it never will. */
export interface Signing { day: string; month: string }
export type Lost = 'replaced' | 'taken back'
/** What a request comes to: its last step, and for what could not wait, what a no means. */
function outcomeOf({ what, answer }: Approval, app: PartnerApp | undefined, partner: string, accepted?: Signing | Lost, joins = false, away = false): { done: PartnerStep[]; undone: string; stays: string } {
  const step = (title: string, detail?: string): PartnerStep => ({ title, detail, state: 'todo' })
  const reads = `${partner} reads why, and what has to change.`
  const from = app?.frozen?.from ?? (app?.status === 'Approved' ? 'Approved' : 'Live')
  switch (what) {
    case 'freeze': return {
      done: [step('Frozen', `${from === 'Live' ? 'Out of the app store.' : 'It cannot go live.'} ${reads}`)],
      // "Approved again" would be a second meaning of the word, right where one presses Approve or Decline.
      undone: away ? 'it is no longer frozen' : from === 'Live' ? 'it is back in the app store' : `${partner} can put it live`,
      stays: 'it stays frozen',
    }
    case 'unfreeze': return { done: [away ? step(UNFROZEN, `${from === 'Live' ? 'Back in the app store' : 'It can go live'} once ${partner} is active again.`) : step(BACK[from])], undone: '', stays: '' }
    case 'suspend': return { done: [step('Suspended', `Merchants no longer see it, and it can send us nothing. ${reads}`)], undone: 'it is active again', stays: 'it stays suspended' }
    case 'reactivate': return { done: [step('Active again')], undone: '', stays: '' }
    case 'terms': return {
      done: [
        ...(joins ? [step(`${partner} is in`)] : []),
        accepted === 'replaced' || accepted === 'taken back' ? { title: 'Not signed', detail: accepted === 'replaced' ? 'Newer terms took their place.' : 'They were taken back before that.', state: 'stopped' }
          : accepted ? { title: `Signed by ${partner}`, detail: `The terms count from ${accepted.month}.`, when: accepted.day, state: 'done' }
          : step(answer ? `Waiting for ${partner} to sign` : `Signed by ${partner}`, 'The terms count from the month it signs.'),
      ],
      undone: '', stays: '',
    }
  }
}

/**
 * A request that takes two people: who asked, who decided, and what comes of it. `name` is a person as the reader knows
 * them, and `late` says that the second one is overdue. Terms end with the partner's own yes (`accepted`); with them a company
 * that applied is in (`joins`). `away`: the maker of the app is suspended, so nothing of it goes back into the app store.
 */
export function approvalSteps(one: Approval, { app, partner, late, accepted, joins, away }: { app?: PartnerApp; partner: string; late: boolean; accepted?: Signing | Lost; joins?: boolean; away?: boolean }, name: (who: Staff) => string, day: (key: string) => string): PartnerStep[] {
  const { what, urgent, answer } = one
  const { done, undone, stays } = outcomeOf(one, app, partner, accepted, joins, away)
  const asked: PartnerStep = { title: `${urgent ? `${what === 'freeze' ? 'Frozen' : 'Suspended'} at once` : 'Asked'} by ${name(one.by)}`, when: day(one.on), state: 'done' }
  if (!answer) {
    // "At once" belongs to what Maropost undoes itself.
    const now = undone.startsWith('it is') ? ' at once' : ''
    const waits: PartnerStep = urgent
      ? { title: late ? 'No second person yet' : 'Waiting for a second person', detail: `Approve, and ${stays}. Decline, and ${undone}${now}.`, when: `By ${day(approveBy(one))}`, state: late ? 'stopped' : 'current' }
      : { title: 'Waiting for a second person', state: 'current' }
    return [asked, waits, ...(urgent ? [] : done)]
  }
  const yes = answer.as === 'Approved'
  const decided: PartnerStep = {
    title: `${answer.as} by ${answer.by === 'partner' ? partner : name(answer.by)}`,
    detail: yes ? undefined : [answer.note && `“${answer.note}”`, urgent ? `${undone[0]!.toUpperCase()}${undone.slice(1)}.` : 'Nothing has changed.'].filter(Boolean).join(' '),
    when: day(answer.on),
    state: yes ? 'done' : 'stopped',
  }
  // Terms wait for the partner's yes after the second person's.
  const after = done.map((step, index): PartnerStep => ({ ...step, state: step.state === 'stopped' ? 'stopped' : what === 'terms' && index === done.length - 1 && !accepted ? 'current' : 'done' }))
  return [asked, decided, ...(yes && !urgent ? after : [])]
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
export function themeSteps(theme: PartnerTheme, day: (key: string) => string, reader: Reader = 'partner', away = false): PartnerStep[] {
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
    { title: 'In the theme store', detail: at === 3 ? chooses(reader, away) : undefined, state: state(3), when: reached('Published') },
    ...(at === 4 && away ? [outOf('theme store', reader)] : []),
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
