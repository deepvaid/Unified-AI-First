// What the browser keeps of the partner portal, for all its sides: which partner is open, the record of each
// partner somebody changed, the tiers Maropost set, the apps the visiting store has, what was read in the bell and
// whether the review agent may approve an app. What nobody touched is not kept, so the sample data stays dated from today.
// Pure, see model.ts.

import { TRANSFER_MEANING } from './accounts.ts'
import type { PartnerApplication } from './applications.ts'
import type { Approval } from './approvals.ts'
import { COLLEAGUES } from './approvals.ts'
import { ACCESS_AREAS, APP_STATUSES } from './apps.ts'
import type { ProfileStatus } from './profile.ts'
import type { PartnerTier } from './model.ts'
import { PARTNER_TIERS } from './model.ts'
import type { TierChange } from './rates.ts'
import type { CompanyRecord } from './seedKit.ts'
import { PARTNER_COMPANIES } from './seeds.ts'
import { seedApprovals } from './seedsOffice.ts'
import { THEME_STATUSES } from './themes.ts'
import type { ThemeStatus } from './themes.ts'
import type { Installs } from './visitor.ts'

export const PORTAL_KEY = 'mp.partner-portal.v1'

export interface PortalBook {
  companyId: string
  changed: Record<string, CompanyRecord>
  /** By partner, where Maropost set another tier than the one it started with. */
  tiers: Record<string, PartnerTier>
  /** What happened at a company while the portal was used, by the ids of its activity, oldest first. */
  order?: Record<string, string[]>
  /** By partner, when Maropost set another tier. */
  tierChanges?: Record<string, TierChange[]>
  /** By partner, the month (yyyy-mm) its record was changed last. */
  changedIn?: Record<string, string>
  /** The visiting store's apps; null while they are the ones it started with. */
  installs: Installs | null
  agentApproves: boolean
  /** Who asked to become a partner; null while they are the ones it started with. */
  applications: PartnerApplication[] | null
  /** By partner, the notifications somebody read. */
  read?: Record<string, string[]>
  /** What one person at Maropost asked for and a second one decides; absent while they are the ones it started with. */
  approvals?: Approval[]
}

export const newBook = (): PortalBook => ({ companyId: PARTNER_COMPANIES[0]!.id, changed: {}, tiers: {}, installs: null, agentApproves: false, applications: null })

type Loose = Record<string, unknown>
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const isTexts = (value: unknown): boolean => Array.isArray(value) && value.every(isText)
const isListOf = (value: unknown, fits: (one: Loose) => boolean): boolean => Array.isArray(value) && value.every((one) => isObject(one) && fits(one))

const PROFILE_STATUSES: ProfileStatus[] = ['Draft', 'Pending approval', 'Changes requested', 'Approved', 'Published', 'Unpublished', 'Rejected']
const STAGES = ['Submitted', 'In talks', 'Won', 'Live', 'Not won']

/** What happened to an app, a theme or a profile: a day, where it stood, and a note when there is one. */
const areEvents = (value: unknown): boolean => isListOf(value, (event) => isText(event.date) && isText(event.status) && (event.note === undefined || isText(event.note)))
const isReviews = (value: unknown): boolean => isListOf(value, (one) => isText(one.id) && isText(one.store) && isText(one.date) && isText(one.text) && typeof one.rating === 'number')

const isApp = (app: Loose): boolean =>
  ['id', 'name', 'category', 'summary', 'description', 'supportEmail', 'docsUrl', 'privacyUrl'].every((key) => isText(app[key]))
  && (APP_STATUSES as readonly unknown[]).includes(app.status)
  && isObject(app.look) && isText(app.look.hue)
  && isTexts(app.features) && isTexts(app.pictures)
  && isListOf(app.plans, (plan) => isText(plan.id) && isText(plan.name) && typeof plan.price === 'number')
  && areEvents(app.events)
  && isListOf(app.requests, (request) => isText(request.id) && isText(request.text) && typeof request.done === 'boolean')
  && isTexts(app.seen)
  && isObject(app.access) && ACCESS_AREAS.every((area) => ['none', 'view', 'edit'].includes((app.access as Loose)[area.id] as string))
  && typeof app.keyVersion === 'number'
  && isObject(app.stores) && Object.values(app.stores).every((months) => Array.isArray(months) && months.every((count) => typeof count === 'number'))
  && isReviews(app.reviews)
  && (app.status === 'Frozen' ? isFrozen(app.frozen) : app.frozen === undefined)
  && (app.held === undefined || (isObject(app.held) && Object.values(app.held).every((count) => typeof count === 'number')))

const isWithheld = (value: unknown): boolean =>
  isObject(value) && isText(value.on) && isText(value.why) && isText(value.fix) && typeof value.stops === 'boolean'
  && (value.told === undefined || (isObject(value.told) && isText(value.told.on) && isText(value.told.note)))
const isFrozen = (value: unknown): boolean =>
  isObject(value) && ['Live', 'Approved'].includes(value.from as string) && isWithheld(value)

const isFields = (value: unknown): boolean =>
  isObject(value)
  && ['logo', 'summary', 'description', 'website', 'email', 'phone'].every((key) => isText(value[key]))
  && ['services', 'products', 'industries', 'countries', 'languages'].every((key) => isTexts(value[key]))
  && typeof value.projectsFrom === 'number' && isListOf(value.work, (one) => ['store', 'what', 'picture', 'hue'].every((key) => isText(one[key])))

const isProfile = (value: unknown): boolean =>
  isObject(value)
  && PROFILE_STATUSES.includes(value.status as ProfileStatus)
  && isFields(value.fields) && (value.listed === null || isFields(value.listed))
  && isText(value.listedOn) && isText(value.note) && typeof value.hidden === 'boolean'
  && areEvents(value.events)
  && isReviews(value.reviews)

const isReferral = (referral: Loose): boolean =>
  ['id', 'company', 'website', 'contact', 'email', 'note', 'via'].every((key) => isText(referral[key]))
  && isTexts(referral.products) && STAGES.includes(referral.stage as string)
  && isObject(referral.dates) && isText(referral.dates[referral.stage as string]) && Object.values(referral.dates).every(isText)
  && typeof referral.monthly === 'number'

const areTexts = (value: Loose, keys: readonly string[]): boolean => keys.every((key) => isText(value[key]))

const isTheme = (theme: Loose): boolean =>
  areTexts(theme, ['id', 'name', 'industry', 'summary', 'picture', 'live', 'note']) && THEME_STATUSES.includes(theme.status as ThemeStatus)
  && isObject(theme.look) && isText(theme.look.hue) && typeof theme.stores === 'number'
  && isListOf(theme.versions, (one) => areTexts(one, ['version', 'notes', 'sent']) && isObject(one.file) && isText(one.file.name) && typeof one.file.size === 'number') && (theme.versions as unknown[]).length > 0
  && areEvents(theme.events)

/** Terms of a partner's own, or null for the standard ones. */
const areTerms = (value: unknown): boolean =>
  value === null || (isObject(value) && [value.commission, value.share].every((rate) => rate === undefined || (typeof rate === 'number' && rate >= 0 && rate <= 1)) && (value.months === undefined || value.months === null || typeof value.months === 'number'))

/** Where it stands with Maropost: nothing of it while there is nothing to say. */
const isStanding = ({ suspended, paused, log, wish }: Loose): boolean =>
  (suspended === undefined || isWithheld(suspended))
  && (paused === undefined || isListOf(paused, (one) => areTexts(one, ['from', 'until'])))
  && (log === undefined || isListOf(log, (one) => areTexts(one, ['date', 'note'])))
  && (wish === undefined || (isObject(wish) && areTexts(wish, ['on', 'text']) && (wish.answer === undefined || (isObject(wish.answer) && areTexts(wish.answer, ['on', 'note'])))))

/** The partner's own company: details, team, papers, themes, accounts and links. */
const isOffice = (value: Loose): boolean =>
  isListOf(value.themes, isTheme)
  && (value.soldEarlier === undefined || typeof value.soldEarlier === 'number')
  && isListOf(value.accounts, (one) => areTexts(one, ['id', 'name', 'country', 'status', 'created']) && isObject(one.transfer) && areTexts(one.transfer, ['to', 'on']) && (one.transfer.status as string) in TRANSFER_MEANING)
  && isListOf(value.campaigns, (one) => areTexts(one, ['name', 'created']))
  && isObject(value.details) && areTexts(value.details, ['legalName', 'website', 'email', 'phone', 'address', 'city', 'country', 'taxNumber', 'bankEnding']) && (value.details.missingSince === undefined || isText(value.details.missingSince))
  && isListOf(value.team, (one) => areTexts(one, ['id', 'name', 'email', 'status', 'since', 'seen']) && isTexts(one.roles) && typeof one.admin === 'boolean')
  && isListOf(value.roles, (one) => areTexts(one, ['id', 'name', 'description']) && isTexts(one.can))
  && isListOf(value.documents, (one) => areTexts(one, ['id', 'name', 'added', 'by']) && typeof one.size === 'number')
  && isListOf(value.agreement, (one) => areTexts(one, ['issued', 'signedOn', 'signedBy']) && typeof one.version === 'number' && (one.terms === undefined || areTerms(one.terms)))

const isRecord = (value: unknown): boolean =>
  isObject(value) && isListOf(value.apps, isApp) && (value.profile === null || isProfile(value.profile)) && isListOf(value.referrals, isReferral) && isEarlier(value.earlier) && isOffice(value) && isStanding(value)

const isTier = (value: unknown): boolean => (PARTNER_TIERS as readonly unknown[]).includes(value)
const STAFF = ['you', ...Object.keys(COLLEAGUES)]
const isApplication = (one: Loose): boolean =>
  areTexts(one, ['id', 'name', 'email', 'business', 'country', 'address', 'city', 'phone', 'website', 'applied', 'note'])
  && ['Waiting', 'Approved', 'Not accepted'].includes(one.status as string)
  && isTexts(one.types) && isTexts(one.regions) && isTexts(one.industries) && (one.answered === undefined || isText(one.answered))
  && (one.wish === undefined || one.wish === null || isText(one.wish)) && (one.ownTerms === undefined || areTerms(one.ownTerms)) && (one.answeredBy === undefined || [...STAFF, 'agent'].includes(one.answeredBy as string))

const isApproval = (one: Loose): boolean =>
  areTexts(one, ['id', 'companyId', 'appId', 'why', 'fix', 'on']) && ['freeze', 'unfreeze', 'suspend', 'reactivate', 'terms'].includes(one.what as string) && (one.what === 'terms' ? areTerms(one.terms) : one.terms === undefined)
  && (one.wish === undefined || isText(one.wish)) && (one.version === undefined || typeof one.version === 'number') && (one.was === undefined || (isObject(one.was) && isTier(one.was.tier) && areTerms(one.was.own))) && typeof one.stops === 'boolean' && typeof one.urgent === 'boolean' && STAFF.includes(one.by as string)
  && (one.answer === undefined || (isObject(one.answer) && ['Approved', 'Declined', 'Withdrawn'].includes(one.answer.as as string) && [...STAFF, 'partner'].includes(one.answer.by as string) && areTexts(one.answer, ['on', 'note'])))

const isEarlier = (value: unknown): boolean => value === undefined || (isObject(value) && typeof value.customers === 'number' && typeof value.monthly === 'number')

/** Whether a kept value can be used. A hand-edited or older one is left alone, and the sample data shows. */
export const isPortalBook = (value: unknown): value is PortalBook =>
  isObject(value)
  && (value.applications === null || isListOf(value.applications, isApplication))
  && [...PARTNER_COMPANIES, ...((value.applications ?? []) as PartnerApplication[]).filter((one) => one.status === 'Approved')].some((one) => one.id === value.companyId)
  && isObject(value.changed) && Object.values(value.changed).every(isRecord)
  && isObject(value.tiers) && Object.values(value.tiers).every(isTier)
  && (value.tierChanges === undefined || (isObject(value.tierChanges) && Object.values(value.tierChanges).every((list) => isListOf(list, (one) => isText(one.month) && isTier(one.before)))))
  && (value.changedIn === undefined || (isObject(value.changedIn) && Object.values(value.changedIn).every(isText)))
  && (value.installs === null || (isObject(value.installs) && Object.values(value.installs).every((one) => isObject(one) && isText(one.planId) && isText(one.since))))
  && typeof value.agentApproves === 'boolean'
  && (value.approvals === undefined || isListOf(value.approvals, isApproval))
  && (value.read === undefined || (isObject(value.read) && Object.values(value.read).every(isTexts)))
  && (value.order === undefined || (isObject(value.order) && Object.values(value.order).every(isTexts)))

/** What an earlier version of the prototype wrote, as this one says it. */
function asNow(book: PortalBook): PortalBook {
  const { changed, approvals } = book
  // The sample request for new terms was for a partner whose portal cannot be opened, so nobody could sign them.
  // Later it offered 15%, which has been worse than the standard since that is the same at every tier.
  const old = approvals?.find((one) => one.id === 'a6' && (one.companyId === 'hollowmere' || one.terms?.share === 0.15) && !one.answer)
  const sample = old && !approvals!.some((one) => one !== old && one.companyId === 'dovetide' && one.what === 'terms') ? seedApprovals(new Date()).find((one) => one.id === 'a6') : undefined
  return {
    ...book,
    // The directory had two names.
    changed: Object.fromEntries(Object.entries(changed).map(([id, record]) => [id, !record.profile ? record
      : { ...record, profile: { ...record.profile, events: record.profile.events.map((event) => (event.note ? { ...event, note: event.note.replace('partner directory', 'agency directory') } : event)) } }])),
    ...(approvals && { approvals: sample ? approvals.map((one) => (one === old ? { ...sample, on: one.on } : one)) : approvals }),
  }
}

/** A kept book as it can be used. A record, a tier, an application or a request that does not fit is left out, and shows as it was at first; everything else somebody did stays. */
export function usableBook(value: unknown): PortalBook | null {
  if (isPortalBook(value)) return asNow(value)
  if (!isObject(value) || !isObject(value.changed)) return null
  const fitting = (all: unknown, fits: (one: unknown) => boolean) => (isObject(all) ? Object.fromEntries(Object.entries(all).filter(([, one]) => fits(one))) : {})
  const those = (all: unknown, fits: (one: Loose) => boolean) => (Array.isArray(all) ? all.filter((one) => isObject(one) && fits(one)) : undefined)
  const book = {
    ...value, changed: fitting(value.changed, isRecord), tiers: fitting(value.tiers, isTier),
    applications: those(value.applications, isApplication) ?? null, approvals: those(value.approvals, isApproval),
  }
  // The partner that was open may be one that is not in.
  const first = { ...book, companyId: PARTNER_COMPANIES[0]!.id }
  return isPortalBook(book) ? asNow(book) : isPortalBook(first) ? asNow(first) : null
}
