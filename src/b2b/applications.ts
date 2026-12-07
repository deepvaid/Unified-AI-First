// Trade account applications: what one holds, what the applicant and the merchant
// can each do with it, and what each action changes. Pure rules: no Vue, no Pinia,
// no `@/` imports, so `npm run test:b2b` runs them in Node.
//
// A business applies on a store's storefront; the merchant approves it with a
// customer group, rejects it, or asks for more information. Every action returns a
// changed copy with a line added to its timeline, so the queue and the applicant's
// status page tell the same story. An action that does not apply returns the
// application it was given. There are no emails yet: the applicant reads the
// outcome on the store's account page.

import { placedOn } from '../storefront/shopperOrders.ts'
import { OPTIONAL_TRADE_FIELDS } from './settings.ts'
import type { OptionalTradeField, TradeSettings } from './settings.ts'

export type ApplicationStatus = 'Pending' | 'Info requested' | 'Approved' | 'Rejected' | 'Withdrawn'
export const APPLICATION_STATUSES: readonly ApplicationStatus[] = ['Pending', 'Info requested', 'Approved', 'Rejected', 'Withdrawn']

export type BusinessType = 'sole-trader' | 'company' | 'partnership' | 'other'
export const BUSINESS_TYPES: readonly { value: BusinessType; label: string }[] = [
  { value: 'sole-trader', label: 'Sole trader' },
  { value: 'company', label: 'Company' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'other', label: 'Other' },
]

export const REJECT_REASONS = ['Could not verify the business', 'Not a business we supply', 'Outside the area we deliver to', 'Incomplete application', 'Something else'] as const

/** Who did it: the business that applied, or the merchant in the admin. */
export type ApplicationActor = 'merchant' | 'applicant'

export interface TradeAddress {
  line1: string
  city: string
  /** State or province; empty where addresses have none. */
  region: string
  postalCode: string
  country: string
}

export interface ApplicationEvent {
  /** ISO date-time. */
  at: string
  actor: ApplicationActor
  /** Their name: the applicant's, or the merchant's who was signed in. */
  by: string
  text: string
}

/** A question the merchant asked, with the applicant's answer once there is one. */
export interface InfoRequest {
  question: string
  askedBy: string
  askedAt: string
  reply?: string
  repliedAt?: string
}

/** Staff only: the applicant never sees these. */
export interface InternalNote {
  text: string
  by: string
  at: string
}

/** What the apply form collects. */
export interface ApplicationInput {
  applicant: { email: string; firstName: string; lastName: string; phone: string }
  business: { legalName: string; tradingName: string; type: BusinessType; industry: string; website: string; taxId: string }
  /** The business address. */
  address: TradeAddress
  /** Absent: the same as the business address. */
  billingAddress?: TradeAddress
  shippingAddress?: TradeAddress
  /** As the applicant wrote it: "About $2,000". */
  expectedMonthlySpend?: string
  notes?: string
  termsAccepted: boolean
  /** Never required, and never ticked for them. */
  marketingConsent: boolean
}

export interface TradeApplication extends Omit<ApplicationInput, 'termsAccepted'> {
  id: string
  /** The store it was made on. */
  channelId: string
  /** The version of the store's terms the applicant accepted, and when. */
  termsVersion: string
  termsAcceptedAt: string
  status: ApplicationStatus
  submittedAt: string
  /** Who approved or rejected it, and when. */
  decision?: { by: string; at: string }
  /** The staff member looking at it. */
  reviewer?: string
  /** The customer group an approval gave. */
  customerGroup?: string
  /** What the merchant wrote to the buyer on approval. */
  approvalMessage?: string
  /** `message` is for the applicant; `reason` reaches them only when `shared`. */
  rejection?: { reason: string; message?: string; shared: boolean }
  /** Trade access taken back from an approved buyer. The status stays Approved, so the story stays readable. */
  revoked?: { by: string; at: string; reason?: string }
  /** Oldest first. */
  infoRequests: InfoRequest[]
  /** Oldest first. */
  internalNotes: InternalNote[]
  /** Newest first. */
  timeline: ApplicationEvent[]
}

export type ApplicationAction = 'approve' | 'reject' | 'requestInfo' | 'assign' | 'note' | 'reopen' | 'revoke' | 'reply' | 'withdraw'

/** Still waiting on someone: the merchant's decision, or the applicant's answer. */
export function isOpen(app: Pick<TradeApplication, 'status'>): boolean {
  return app.status === 'Pending' || app.status === 'Info requested'
}

/** An approved buyer whose trade access was taken back. */
export function isRevoked(app: Pick<TradeApplication, 'status' | 'revoked'>): boolean {
  return app.status === 'Approved' && !!app.revoked
}

/** The status as a list or chip names it: a revoked approval reads "Revoked". */
export function statusLabel(app: Pick<TradeApplication, 'status' | 'revoked'>): ApplicationStatus | 'Revoked' {
  return isRevoked(app) ? 'Revoked' : app.status
}

/**
 * Whole days an open application has waited since it was sent, on `today`
 * ("YYYY-MM-DD"). Null once it is decided or withdrawn: nobody waits on it then.
 */
export function daysWaiting(app: Pick<TradeApplication, 'status' | 'submittedAt'>, today: string): number | null {
  if (!isOpen(app)) return null
  const day = (date: string): number => Date.parse(`${date.slice(0, 10)}T00:00:00Z`)
  return Math.max(0, Math.round((day(today) - day(app.submittedAt)) / 86_400_000))
}

export function applicantName(app: Pick<TradeApplication, 'applicant'>): string {
  return `${app.applicant.firstName} ${app.applicant.lastName}`.trim()
}

/** The name the business goes by: what it trades as, else its legal name. */
export function businessName(app: Pick<TradeApplication, 'business'>): string {
  return app.business.tradingName.trim() || app.business.legalName.trim()
}

/**
 * What the application's state lets each side do with it. One question at a time:
 * while the applicant has one to answer, the merchant cannot ask another.
 */
export function allowedActions(app: Pick<TradeApplication, 'status' | 'revoked'>, actor: ApplicationActor): ApplicationAction[] {
  if (actor === 'applicant') {
    if (app.status === 'Pending') return ['withdraw']
    return app.status === 'Info requested' ? ['reply', 'withdraw'] : []
  }
  if (app.status === 'Pending') return ['approve', 'reject', 'requestInfo', 'assign', 'note']
  if (app.status === 'Info requested') return ['approve', 'reject', 'assign', 'note']
  if (app.status === 'Approved' && !app.revoked) return ['revoke', 'note']
  return ['reopen', 'note']
}

const can = (app: TradeApplication, actor: ApplicationActor, action: ApplicationAction): boolean => allowedActions(app, actor).includes(action)

function withEvent(app: TradeApplication, changes: Partial<TradeApplication>, event: ApplicationEvent): TradeApplication {
  return { ...app, ...changes, timeline: [event, ...app.timeline] }
}

const copyAddress = (address: TradeAddress): TradeAddress => ({
  line1: address.line1.trim(), city: address.city.trim(), region: address.region.trim(), postalCode: address.postalCode.trim(), country: address.country.trim(),
})

// ── Applying ─────────────────────────────────────────────────────────────────

export type ApplicationField =
  | 'email' | 'firstName' | 'lastName' | 'legalName' | 'businessType' | 'addressLine1' | 'city' | 'postalCode' | 'country' | 'terms'
  | OptionalTradeField

const REQUIRED_MESSAGES: Record<OptionalTradeField, string> = {
  phone: 'Enter a phone number.',
  tradingName: 'Enter the name the business trades under.',
  industry: 'Tell us what kind of business it is.',
  website: 'Enter the business’s website.',
  taxId: 'Enter the business’s tax ID.',
}

/** What stops an application from being sent, by field. Empty when it can be. Marketing consent is never asked for. */
export function applicationErrors(input: ApplicationInput, settings: Pick<TradeSettings, 'requiredFields'>): Partial<Record<ApplicationField, string>> {
  const errors: Partial<Record<ApplicationField, string>> = {}
  const email = input.applicant.email.trim()
  if (!email) errors.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter an email address like name@example.com.'
  if (!input.applicant.firstName.trim()) errors.firstName = 'Enter your first name.'
  if (!input.applicant.lastName.trim()) errors.lastName = 'Enter your last name.'
  if (!input.business.legalName.trim()) errors.legalName = 'Enter the business’s legal name.'
  if (!BUSINESS_TYPES.some((type) => type.value === input.business.type)) errors.businessType = 'Choose the type of business.'
  if (!input.address.line1.trim()) errors.addressLine1 = 'Enter the business address.'
  if (!input.address.city.trim()) errors.city = 'Enter the city.'
  if (!input.address.postalCode.trim()) errors.postalCode = 'Enter the ZIP or postal code.'
  if (!input.address.country.trim()) errors.country = 'Choose the country.'
  const optional: Record<OptionalTradeField, string> = {
    phone: input.applicant.phone, tradingName: input.business.tradingName, industry: input.business.industry,
    website: input.business.website, taxId: input.business.taxId,
  }
  for (const field of OPTIONAL_TRADE_FIELDS) {
    if (settings.requiredFields.includes(field) && !optional[field].trim()) errors[field] = REQUIRED_MESSAGES[field]
  }
  if (!input.termsAccepted) errors.terms = 'Accept the trade terms to apply.'
  return errors
}

/** The application a sent form starts. The caller checks `applicationErrors` and `applyProblem` first. */
export function submit(input: ApplicationInput, start: { id: string; channelId: string; termsVersion: string; now: string }): TradeApplication {
  const { termsAccepted: _, ...rest } = input
  const applicant = {
    email: input.applicant.email.trim(), firstName: input.applicant.firstName.trim(),
    lastName: input.applicant.lastName.trim(), phone: input.applicant.phone.trim(),
  }
  return {
    ...rest,
    id: start.id,
    channelId: start.channelId,
    applicant,
    business: {
      legalName: input.business.legalName.trim(), tradingName: input.business.tradingName.trim(), type: input.business.type,
      industry: input.business.industry.trim(), website: input.business.website.trim(), taxId: input.business.taxId.trim(),
    },
    address: copyAddress(input.address),
    ...(input.billingAddress ? { billingAddress: copyAddress(input.billingAddress) } : {}),
    ...(input.shippingAddress ? { shippingAddress: copyAddress(input.shippingAddress) } : {}),
    termsVersion: start.termsVersion,
    termsAcceptedAt: start.now,
    status: 'Pending',
    submittedAt: start.now,
    infoRequests: [],
    internalNotes: [],
    timeline: [{ at: start.now, actor: 'applicant', by: `${applicant.firstName} ${applicant.lastName}`.trim(), text: 'Applied for a trade account' }],
  }
}

// ── The merchant's actions ───────────────────────────────────────────────────
// `by` is the name of the merchant who was signed in; `now` an ISO date-time.

/** Approves it: the buyer gets `group`, and with it the prices of any price list that targets the group. */
export function approve(app: TradeApplication, decision: { group: string; note?: string; message?: string }, by: string, now: string): TradeApplication {
  const group = decision.group.trim()
  if (!can(app, 'merchant', 'approve') || !group) return app
  const note = decision.note?.trim()
  const message = decision.message?.trim()
  return withEvent(app, {
    status: 'Approved',
    customerGroup: group,
    decision: { by, at: now },
    ...(message ? { approvalMessage: message } : {}),
    ...(note ? { internalNotes: [...app.internalNotes, { text: note, by, at: now }] } : {}),
  }, { at: now, actor: 'merchant', by, text: `Approved. Customer group: ${group}` })
}

/** Rejects it. The reason is for the record; the applicant reads it only when `shareReason`. */
export function reject(app: TradeApplication, decision: { reason: string; message?: string; shareReason: boolean }, by: string, now: string): TradeApplication {
  const reason = decision.reason.trim()
  if (!can(app, 'merchant', 'reject') || !reason) return app
  const message = decision.message?.trim()
  return withEvent(app, {
    status: 'Rejected',
    decision: { by, at: now },
    rejection: { reason, shared: decision.shareReason, ...(message ? { message } : {}) },
  }, { at: now, actor: 'merchant', by, text: `Rejected. Reason: ${reason}${decision.shareReason ? '' : ' (not shared with the applicant)'}` })
}

/** Asks the applicant a question; the application waits on their answer. */
export function requestInfo(app: TradeApplication, question: string, by: string, now: string): TradeApplication {
  const asked = question.trim()
  if (!can(app, 'merchant', 'requestInfo') || !asked) return app
  return withEvent(app, { status: 'Info requested', infoRequests: [...app.infoRequests, { question: asked, askedBy: by, askedAt: now }] }, {
    at: now, actor: 'merchant', by, text: `Asked for more information: ${asked}`,
  })
}

/** Puts a rejected or withdrawn application, or a revoked approval, back in the queue. What was decided stays in the timeline. */
export function reopen(app: TradeApplication, by: string, now: string): TradeApplication {
  if (!can(app, 'merchant', 'reopen')) return app
  const { decision: _d, rejection: _r, revoked: _v, customerGroup: _g, approvalMessage: _m, ...rest } = app
  return withEvent(rest, { status: 'Pending' }, { at: now, actor: 'merchant', by, text: 'Reopened for review' })
}

/** Takes trade access back from an approved buyer. The application and its history stay. */
export function revoke(app: TradeApplication, reason: string, by: string, now: string): TradeApplication {
  if (!can(app, 'merchant', 'revoke')) return app
  const why = reason.trim()
  return withEvent(app, { revoked: { by, at: now, ...(why ? { reason: why } : {}) } }, {
    at: now, actor: 'merchant', by, text: why ? `Trade access revoked. Reason: ${why}` : 'Trade access revoked',
  })
}

/** Gives the application to a reviewer; an empty name takes it from whoever had it. */
export function assign(app: TradeApplication, reviewer: string, by: string, now: string): TradeApplication {
  const name = reviewer.trim()
  if (!can(app, 'merchant', 'assign') || name === (app.reviewer ?? '')) return app
  const { reviewer: _, ...rest } = app
  return withEvent(name ? { ...app, reviewer: name } : rest, {}, { at: now, actor: 'merchant', by, text: name ? `Assigned to ${name}` : 'Unassigned' })
}

/** Adds a note only staff see. */
export function addNote(app: TradeApplication, text: string, by: string, now: string): TradeApplication {
  const note = text.trim()
  if (!note) return app
  return withEvent(app, { internalNotes: [...app.internalNotes, { text: note, by, at: now }] }, { at: now, actor: 'merchant', by, text: 'Added an internal note' })
}

// ── The applicant's actions ──────────────────────────────────────────────────

/** Answers the merchant's latest question; the application goes back to the merchant. */
export function reply(app: TradeApplication, text: string, now: string): TradeApplication {
  const answer = text.trim()
  const at = app.infoRequests.map((request) => request.reply === undefined).lastIndexOf(true)
  if (!can(app, 'applicant', 'reply') || !answer || at < 0) return app
  const infoRequests = app.infoRequests.map((request, i) => (i === at ? { ...request, reply: answer, repliedAt: now } : request))
  return withEvent(app, { status: 'Pending', infoRequests }, { at: now, actor: 'applicant', by: applicantName(app), text: `Replied: ${answer}` })
}

export function withdraw(app: TradeApplication, now: string): TradeApplication {
  if (!can(app, 'applicant', 'withdraw')) return app
  return withEvent(app, { status: 'Withdrawn' }, { at: now, actor: 'applicant', by: applicantName(app), text: 'Withdrew the application' })
}

/** What the applicant may read of a rejection: the merchant's message, and the reason only when it was shared. Null unless rejected. */
export function rejectionForApplicant(app: Pick<TradeApplication, 'status' | 'rejection'>): { reason: string | null; message: string | null } | null {
  if (app.status !== 'Rejected' || !app.rejection) return null
  return { reason: app.rejection.shared ? app.rejection.reason : null, message: app.rejection.message ?? null }
}

// ── Who is a trade buyer, and who may apply ──────────────────────────────────

const emailKey = (email: string | null | undefined): string => email?.trim().toLowerCase() ?? ''

/** One email's applications on a store, newest first. None without an email. */
export function applicationsOf(apps: readonly TradeApplication[], channelId: string, email: string | null | undefined): TradeApplication[] {
  const wanted = emailKey(email)
  if (!wanted) return []
  return apps
    .filter((app) => app.channelId === channelId && emailKey(app.applicant.email) === wanted)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

/**
 * Another of the same email's applications on the store that still stands: one in
 * review, or a trade account. While there is one, `app` is not reopened: one open
 * application or trade account per email and store, as for applying.
 */
export function standingApplication(app: TradeApplication, apps: readonly TradeApplication[]): TradeApplication | undefined {
  return applicationsOf(apps, app.channelId, app.applicant.email)
    .find((other) => other.id !== app.id && (isOpen(other) || (other.status === 'Approved' && !other.revoked)))
}

/** The approved application that makes this email a trade buyer on the store; undefined once access is revoked. */
export function tradeBuyer(apps: readonly TradeApplication[], channelId: string, email: string | null | undefined): TradeApplication | undefined {
  return applicationsOf(apps, channelId, email).find((app) => app.status === 'Approved' && !app.revoked)
}

/**
 * The first day ("YYYY-MM-DD") someone the store turned down, or took access from,
 * may apply again. Null when only staff can reopen it, or it was never turned down.
 */
export function reapplyFrom(app: Pick<TradeApplication, 'status' | 'decision' | 'revoked'>, settings: Pick<TradeSettings, 'reapply'>): string | null {
  const closedAt = app.revoked?.at ?? (app.status === 'Rejected' ? app.decision?.at : undefined)
  if (!closedAt || settings.reapply.when === 'staff') return null
  const [year = 1970, month = 1, day = 1] = closedAt.slice(0, 10).split('-').map(Number)
  const wait = settings.reapply.when === 'after-days' ? Math.max(0, Math.floor(settings.reapply.days)) : 0
  return new Date(Date.UTC(year, month - 1, day + wait)).toISOString().slice(0, 10)
}

/** Whether whoever made this application may send a new one on `today` ("YYYY-MM-DD"): the store's re-apply policy. */
export function canReapply(app: Pick<TradeApplication, 'status' | 'decision' | 'revoked'>, settings: Pick<TradeSettings, 'reapply'>, today: string): boolean {
  if (app.status === 'Withdrawn') return true
  const from = reapplyFrom(app, settings)
  return from !== null && today.slice(0, 10) >= from
}

/**
 * Why this email cannot apply on the store today, or null when it can. One open
 * application per email and store; an approved buyer has nothing to apply for.
 */
export function applyProblem(
  apps: readonly TradeApplication[], settings: Pick<TradeSettings, 'enabled' | 'reapply'>, channelId: string, email: string, today: string,
): string | null {
  if (!settings.enabled) return 'This store isn’t taking trade account applications.'
  const own = applicationsOf(apps, channelId, email)
  if (own.some(isOpen)) return 'This email address already has an application in review.'
  if (own.some((app) => app.status === 'Approved' && !app.revoked)) return 'This email address already has a trade account.'
  const last = own[0]
  if (!last || canReapply(last, settings, today)) return null
  const from = reapplyFrom(last, settings)
  return from ? `You can apply again from ${placedOn(from)}.` : 'Your last application was closed. Contact the store to have it looked at again.'
}

// ── For the reviewer ─────────────────────────────────────────────────────────

export type DuplicateMatch = 'email' | 'taxId' | 'businessName'

export interface DuplicateHint {
  application: TradeApplication
  /** What it shares with the application being reviewed. */
  matches: DuplicateMatch[]
}

const lettersAndDigits = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '')

/** The names a business is known by, written one way: "Green Pantry, LLC" and "green pantry llc" are the same. */
const namesOf = (app: TradeApplication): string[] => [app.business.legalName, app.business.tradingName].map(lettersAndDigits).filter(Boolean)

/**
 * The store's other applications that look like the same business: the same email,
 * tax ID or business name. Newest first. A hint, not a verdict: the reviewer decides.
 */
export function duplicateHints(app: TradeApplication, others: readonly TradeApplication[]): DuplicateHint[] {
  const email = emailKey(app.applicant.email)
  const taxId = lettersAndDigits(app.business.taxId)
  const names = namesOf(app)
  return others
    .filter((other) => other.id !== app.id && other.channelId === app.channelId)
    .map((other): DuplicateHint => {
      const matches: DuplicateMatch[] = []
      if (email && emailKey(other.applicant.email) === email) matches.push('email')
      if (taxId && lettersAndDigits(other.business.taxId) === taxId) matches.push('taxId')
      if (namesOf(other).some((name) => names.includes(name))) matches.push('businessName')
      return { application: other, matches }
    })
    .filter((hint) => hint.matches.length > 0)
    .sort((a, b) => b.application.submittedAt.localeCompare(a.application.submittedAt))
}

// ── Saved data ───────────────────────────────────────────────────────────────

/** Saved applications are only read back when they still look like applications. */
export function isApplicationList(value: unknown): value is TradeApplication[] {
  return Array.isArray(value) && value.every((app: Partial<TradeApplication> | null) =>
    !!app && typeof app.id === 'string' && typeof app.channelId === 'string' && typeof app.applicant?.email === 'string'
    && typeof app.business?.legalName === 'string' && typeof app.address?.line1 === 'string'
    && typeof app.status === 'string' && APPLICATION_STATUSES.includes(app.status) && typeof app.submittedAt === 'string'
    && Array.isArray(app.infoRequests) && Array.isArray(app.internalNotes) && Array.isArray(app.timeline))
}
