// What takes two people at Maropost (MEI-581): freezing an app and putting it back, suspending a partner and making it active
// again (suspension.ts), and a partner's own terms (office.ts). One asks and says why, somebody else approves. What cannot
// wait is done when it is asked, and approved afterwards. Pure, see model.ts.

import { localDateKey, parseLocalDateKey } from '../utils/localDate.ts'
import type { PartnerApp } from './apps.ts'
import { moved, startApp, stopApp, storesText, storesWith } from './apps.ts'
import type { PartnerTier } from './model.ts'
import type { OwnTerms } from './rates.ts'

/** Who at Maropost does something: the visitor, or a made-up colleague. The visitor can also be Odile, to show both halves alone. */
export type Staff = 'you' | 'odile' | 'ansel'
export const COLLEAGUES: Record<Exclude<Staff, 'you'>, string> = { odile: 'Odile Farrow', ansel: 'Ansel Pryde' }
export type Acting = Exclude<Staff, 'ansel'>

export type ApprovalKind = 'freeze' | 'unfreeze' | 'suspend' | 'reactivate' | 'terms'
export interface Approval {
  id: string
  what: ApprovalKind
  /** The partner it is about, or the maker of the app. */
  companyId: string
  /** The app it is about; '' for the partner itself. */
  appId: string
  /** The terms a partner is to have; null for the standard ones again. */
  terms?: OwnTerms | null
  /** What it asked for itself, in its own words. */
  wish?: string
  /** What it had when they were decided on, and the version of the agreement they became. */
  was?: { tier: PartnerTier; own: OwnTerms | null }
  version?: number
  /** Why it is asked for. The partner reads it once its app is frozen, or itself suspended. */
  why: string
  /** What the partner has to change; '' where nothing is taken away. */
  fix: string
  /** It stops for the stores that have it, too; for a partner, everything it makes. */
  stops: boolean
  /** It could not wait: it was done when it was asked. */
  urgent: boolean
  by: Staff
  /** The day it was asked, as yyyy-mm-dd. */
  on: string
  /** A partner that no longer asks for other terms takes the request back with its wish. */
  answer?: { as: 'Approved' | 'Declined' | 'Withdrawn'; by: Staff | 'partner'; on: string; note: string }
}
export type ApprovalForm = Pick<Approval, 'why' | 'fix' | 'stops' | 'urgent'>
export const blankFreeze = (): ApprovalForm => ({ why: '', fix: '', stops: false, urgent: false })

export const freezeProblems = (form: ApprovalForm): Partial<Record<'why' | 'fix', string>> => ({
  ...(!form.why.trim() && { why: 'Say why. The partner reads it.' }),
  ...(!form.fix.trim() && { fix: 'Say what has to change. The partner reads it.' }),
})

const ASKS: Record<ApprovalKind, string> = { freeze: 'Freeze', unfreeze: 'Unfreeze', suspend: 'Suspend', reactivate: 'Reactivate', terms: 'Terms for' }
/** `name`: of the app, or of the partner. */
export const requestName = ({ what, terms }: Pick<Approval, 'what' | 'terms'>, name: string): string => `${terms === null ? 'Standard terms for' : ASKS[what]} ${name}`
export const approvalStatus = ({ answer }: Approval): string => answer?.as ?? 'Awaiting approval'
/** The day after: by then a second person looks at what could not wait. */
export function approveBy({ on }: Pick<Approval, 'on'>): string {
  const day = parseLocalDateKey(on)
  return localDateKey(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1))
}

/** What somebody reads whose form was still open when another person had decided. */
export const TOO_LATE = 'Somebody else was quicker, so nothing has changed.'

/** Whoever asked never approves it. */
export const mayAnswer = (one: Approval, who: Staff): boolean => !one.answer && one.by !== who
export const mayWithdraw = (one: Approval, who: Staff): boolean => !one.answer && one.by === who

/** What a request is about: one app, a partner's place with Maropost, or its terms. Only one is ever open on each. */
export const appTopic = (appId: string): string => `app ${appId}`
export const partnerTopic = (companyId: string): string => `partner ${companyId}`
export const termsTopic = (companyId: string): string => `terms ${companyId}`
export const topicOf = ({ what, appId, companyId }: Approval): string => (what === 'terms' ? termsTopic(companyId) : appId ? appTopic(appId) : partnerTopic(companyId))

export const openFor = (all: readonly Approval[], topic: string): Approval | undefined => all.find((one) => topicOf(one) === topic && !one.answer)
export const takesAway = ({ what }: Pick<Approval, 'what'>): boolean => what === 'freeze' || what === 'suspend'
/** What froze an app or suspended a partner. `all` is newest first. */
export const takenBy = (all: readonly Approval[], topic: string): Approval | undefined =>
  all.find((one) => topicOf(one) === topic && takesAway(one) && (one.answer ? one.answer.as === 'Approved' : one.urgent))
/** What a request to put it back is about: the one before it that took it away, also once that happened again. */
export const takenBefore = (all: readonly Approval[], one: Approval): Approval | undefined => takenBy(all.slice(all.findIndex(({ id }) => id === one.id) + 1), topicOf(one))
/** The last thing asked was to put it back, and a second person said no. */
export function declinedBack(all: readonly Approval[], topic: string): Approval | undefined {
  const last = all.find((one) => topicOf(one) === topic)
  return last && (last.what === 'unfreeze' || last.what === 'reactivate') && last.answer?.as === 'Declined' ? last : undefined
}

/** What a request means for the stores that have the app: what it will do while it waits, and what it does while it `holds`. `stopped`: everything its suspended partner makes is. */
export function forStores({ what, stops, answer }: Approval, app: PartnerApp, holds: boolean, stopped = false): string {
  const count = storesWith(app)
  if (!count) return 'None yet'
  const said = answer && !holds ? ''
    : stopped && (what === 'unfreeze' || !stops) ? 'It has stopped for them until its partner is active again.'
    : what === 'unfreeze' ? (app.frozen?.stops ? 'It will work for them again, and they will pay again.' : 'It will keep working for them.')
      : !stops ? `It ${holds ? 'keeps' : 'will keep'} working for them.`
        : holds ? 'It has stopped for them, and they do not pay until it is back.' : 'It will stop for them, and they will not pay until it is back.'
  return [storesText(count), said].filter(Boolean).join('. ')
}

export const canFreeze = ({ status }: Pick<PartnerApp, 'status'>): boolean => status === 'Live' || status === 'Approved'

/** What two people at Maropost took away, and why: an app's place in the store, or a partner's with Maropost (suspension.ts). */
export interface Withheld {
  /** The day, as yyyy-mm-dd. */
  on: string
  why: string
  fix: string
  /** It stopped for the stores that use it, too. */
  stops: boolean
  /** What the partner said when it was fixed, and the day. */
  told?: { on: string; note: string }
}
/** An app's time out of the store. */
export interface Frozen extends Withheld {
  /** Where it goes back to. */
  from: 'Live' | 'Approved'
}
export const withheld = ({ why, fix, stops }: ApprovalForm, today: string): Withheld => ({ on: today, why: why.trim(), fix: fix.trim(), stops })
/** The partner says it is fixed. */
export const toldFixed = <T extends Withheld>(one: T, note: string, today: string): T => ({ ...one, told: { on: today, note: note.trim() } })
/** It is not, and something still has to change. */
export function sentBack<T extends Withheld>(one: T, fix: string): T {
  const { told: _told, ...rest } = one
  return { ...(rest as T), fix: fix.trim() }
}

/** What the history of an app says of that time, to its partner and to Maropost alike. */
export const FROZE = 'Frozen by Maropost'
export const TOLD = 'Reported as fixed'
export const NOT_FIXED = 'Not fixed yet'
export const BACK: Record<Frozen['from'], string> = { Live: 'Back in the app store', Approved: 'Approved again' }
/** While its partner is suspended it is neither. */
export const UNFROZEN = 'No longer frozen'

/** Out of the app store, and stopped for the stores that have it where that was asked for. */
export const freezeApp = (app: PartnerApp, form: ApprovalForm, today: string): PartnerApp =>
  (canFreeze(app) ? { ...moved(form.stops ? stopApp(app) : app, 'Frozen', today, FROZE), frozen: { ...withheld(form, today), from: app.status as Frozen['from'] } } : app)

/** Back where it was, with the stores that had it. `partner`: its maker is suspended, so merchants do not see it, and it stays stopped with the rest. `months`: see startApp. */
export function unfreezeApp(app: PartnerApp, today: string, partner?: Pick<Withheld, 'stops'>, months = 0): PartnerApp {
  const { frozen, ...rest } = app
  return frozen ? moved(frozen.stops && !partner?.stops ? startApp(rest, months) : rest, frozen.from, today, partner ? UNFROZEN : BACK[frozen.from]) : app
}

/** The partner says it is fixed. Maropost looks, and two people put it back. */
export const tellFixed = (app: PartnerApp, note: string, today: string): PartnerApp =>
  app.frozen && !app.frozen.told && note.trim() ? { ...moved(app, 'Frozen', today, TOLD), frozen: toldFixed(app.frozen, note, today) } : app

/** Maropost looked, and something still has to change. One person is enough: nothing changes for stores. */
export const notFixed = (app: PartnerApp, fix: string, today: string): PartnerApp =>
  app.frozen?.told && fix.trim() ? { ...moved(app, 'Frozen', today, NOT_FIXED), frozen: sentBack(app.frozen, fix) } : app
/** What it means for the partner that its app is frozen. */
export function frozenMeans(app: PartnerApp): string {
  if (app.frozen!.from === 'Approved') return 'It cannot go live until it is fixed.'
  const count = storesWith(app)
  if (!count) return 'It is out of the app store.'
  const haveIt = `${storesText(count)} that ${count === 1 ? 'has' : 'have'} it`
  // Its maker is suspended, and everything of it has stopped.
  if (app.held && !app.frozen!.stops) return `It is out of the app store. It has stopped for the ${haveIt} until you are active again.`
  return app.frozen!.stops
    ? `It is out of the app store and has stopped for the ${haveIt}. They do not pay until it is back.`
    : `It is out of the app store. The ${haveIt} can still use it, and you earn as before.`
}
/** It went back to the partner once already. */
export const isNotFixed = ({ frozen, events }: Pick<PartnerApp, 'frozen' | 'events'>): boolean => !!frozen && events[0]?.note === NOT_FIXED
