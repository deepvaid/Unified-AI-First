// A partner's own company with Maropost: its details and what a payout needs, its team and what each role may do,
// its documents and the partner agreement. Pure, see model.ts.

import type { PartnerCompany } from './model.ts'
import { isAgency, isEmail, refersCustomers, sellsApps, siteHost } from './model.ts'
import type { OwnTerms } from './rates.ts'

/* ── Company details ── */

export interface CompanyDetails {
  legalName: string
  website: string
  email: string
  phone: string
  address: string
  city: string
  country: string
  /** Needed on every payout. */
  taxNumber: string
  /** The last four digits of the bank account Maropost pays into, '' while there is none. */
  bankEnding: string
  /** The day a payout stopped having what it needs, when it once had it. */
  missingSince?: string
}

const PAYOUT_PARTS: [Exclude<keyof CompanyDetails, 'missingSince'>, string][] = [['legalName', 'legal name'], ['address', 'address'], ['city', 'city'], ['country', 'country'], ['taxNumber', 'tax number'], ['bankEnding', 'bank account']]

/** What is missing before Maropost can pay, by name. */
export const payoutGaps = (details: CompanyDetails): string[] => PAYOUT_PARTS.filter(([key]) => !details[key].trim()).map(([, label]) => label)

/** Why Maropost cannot pay a partner now: "suspended, no tax number". */
export const whyHeld = (details: CompanyDetails, suspended?: boolean): string => [suspended && 'suspended', ...payoutGaps(details).map((part) => `no ${part}`)].filter(Boolean).join(', ')

/** Saves them, with the day something went missing: what was paid before it was paid. */
export const saveDetails = (before: CompanyDetails, next: CompanyDetails, today: string): CompanyDetails =>
  ({ ...next, missingSince: !payoutGaps(next).length ? undefined : payoutGaps(before).length ? before.missingSince : today })

export function detailsProblems(details: CompanyDetails): Partial<Record<keyof CompanyDetails, string>> {
  return {
    ...(!details.legalName.trim() && { legalName: 'Enter the company’s legal name.' }),
    ...(!siteHost(details.website) && { website: 'Enter a website, such as studio.com.' }),
    ...(!isEmail(details.email) && { email: 'Enter a full email address.' }),
    ...(details.bankEnding.trim() && !/^\d{4}$/.test(details.bankEnding.trim()) && { bankEnding: 'Only the last four digits.' }),
  }
}

/* ── Roles ── */

export const ROLE_ACTIONS = ['view', 'create', 'edit', 'delete', 'approve'] as const
export type RoleAction = (typeof ROLE_ACTIONS)[number]
export const ACTION_LABELS: Record<RoleAction, string> = { view: 'View', create: 'Create', edit: 'Edit', delete: 'Delete', approve: 'Approve' }

export interface RoleArea {
  id: string
  label: string
  /** Which companies have it; every company when absent. */
  shown?: (company: PartnerCompany) => boolean
  /** Not a page of today's portal. */
  isNew?: boolean
}

/** The parts of the portal a role opens. */
export const ROLE_AREAS: RoleArea[] = [
  { id: 'dashboard', label: 'Home' },
  { id: 'apps', label: 'My apps', shown: sellsApps, isNew: true },
  { id: 'themes', label: 'Themes', shown: sellsApps },
  { id: 'directory', label: 'Agency profile', shown: isAgency, isNew: true },
  { id: 'referrals', label: 'Referrals', shown: refersCustomers },
  { id: 'metrics', label: 'Earnings and figures', isNew: true },
  { id: 'sandbox', label: 'Sandbox accounts' },
  { id: 'team', label: 'Team' },
  { id: 'profile', label: 'Company details' },
  { id: 'documents', label: 'Documents' },
  { id: 'agreement', label: 'Agreement' },
  { id: 'activity', label: 'Activity' },
]
/** `todayOnly` leaves out what today's portal does not have. */
export const areasFor = (company: PartnerCompany, todayOnly = false): RoleArea[] =>
  ROLE_AREAS.filter((area) => (!area.shown || area.shown(company)) && !(todayOnly && area.isNew))

export interface PartnerRole {
  id: string
  name: string
  description: string
  /** "referrals.view", "themes.create". */
  can: string[]
}

/** Every other action needs to see the thing first; without seeing it, nothing else is left. */
export function setPermission(can: readonly string[], area: string, action: RoleAction, on: boolean): string[] {
  const own = `${area}.${action}`
  if (on) return [...new Set([...can, `${area}.view`, own])]
  return can.filter((one) => (action === 'view' ? !one.startsWith(`${area}.`) : one !== own))
}

/** What a role opens, in the order of the menu: "Themes, Sandbox accounts". */
export const roleOpens = (role: PartnerRole, company: PartnerCompany, todayOnly = false): string[] =>
  areasFor(company, todayOnly).filter((area) => role.can.includes(`${area.id}.view`)).map((area) => area.label)

export function roleProblems(role: Pick<PartnerRole, 'id' | 'name' | 'can'>, roles: readonly PartnerRole[]): Partial<Record<'name' | 'can', string>> {
  const name = role.name.trim().toLowerCase()
  return {
    ...(!name ? { name: 'Enter a name.' } : (name === 'super admin' || roles.some((one) => one.id !== role.id && one.name.toLowerCase() === name)) && { name: 'There is already a role with this name.' }),
    ...(!role.can.length && { can: 'Choose at least one thing this role can see.' }),
  }
}

/* ── Team ── */

export interface TeamMember {
  id: string
  name: string
  email: string
  /** Sees and does everything, roles included. */
  admin: boolean
  roles: string[]
  status: 'Active' | 'Invited'
  /** The day they joined or were invited. */
  since: string
  /** The day they were last here, '' for never. */
  seen: string
}

export type MemberForm = Pick<TeamMember, 'name' | 'email' | 'admin' | 'roles'>
export const blankMember = (): MemberForm => ({ name: '', email: '', admin: false, roles: [] })

export function memberProblems(form: MemberForm, team: readonly TeamMember[]): Partial<Record<keyof MemberForm, string>> {
  const email = form.email.trim().toLowerCase()
  return {
    ...(!form.name.trim() && { name: 'Enter a name.' }),
    ...(!isEmail(email) ? { email: 'Enter a full email address.' } : team.some((one) => one.email.toLowerCase() === email) && { email: 'This person is already in your team.' }),
    ...(!form.admin && !form.roles.length && { roles: 'Choose a role, or make them a super admin.' }),
  }
}

/** Somebody has to be able to let people in: the last super admin stays one. */
export const isLastAdmin = (team: readonly TeamMember[], id: string): boolean => {
  const admins = team.filter((one) => one.admin && one.status === 'Active')
  return admins.length === 1 && admins[0]!.id === id
}

/** "Super admin", or the names of the roles. */
export const rolesText = (member: Pick<TeamMember, 'admin' | 'roles'>, roles: readonly PartnerRole[]): string =>
  member.admin ? 'Super admin' : member.roles.map((id) => roles.find((role) => role.id === id)?.name).filter(Boolean).join(', ') || 'No role'

/* ── Documents ── */

export interface PartnerDocument {
  id: string
  name: string
  size: number
  added: string
  by: string
}

export const DOCUMENT_MAX = 10 * 1024 * 1024
export const documentProblem = (file: { name: string; size: number }): string =>
  !/\.(pdf|png|jpe?g|docx?)$/i.test(file.name) ? 'Add a PDF, a Word file or a picture.' : file.size > DOCUMENT_MAX ? 'The file is larger than 10 MB.' : ''

/* ── Agreement ── */

export interface AgreementVersion {
  /** Counted as the partner sees them: 1, 2, 3. */
  version: number
  issued: string
  /** '' until it is signed. */
  signedOn: string
  signedBy: string
  /** The partner's own terms; null goes back to the standard ones. A version without them leaves them as they are. */
  terms?: OwnTerms | null
}

/** The version waiting for a signature, if any. */
export const agreementToSign = (versions: readonly AgreementVersion[]): AgreementVersion | undefined => versions.find((one) => !one.signedOn)

/** Until a first agreement is signed, a partner looks around but sends nothing. A newer version waiting does not stop anything. */
export const agreementSigned = (versions: readonly AgreementVersion[]): boolean => versions.some((one) => !!one.signedOn)

export const signAgreement = (versions: readonly AgreementVersion[], name: string, today: string): AgreementVersion[] =>
  name.trim() ? versions.map((one) => (one.signedOn ? one : { ...one, signedOn: today, signedBy: name.trim() })) : [...versions]

/** New terms that wait for its signature. The standard ones are new to who had others, not to who signs for the first time. */
export function newTerms(versions: readonly AgreementVersion[]): AgreementVersion | undefined {
  const waiting = agreementToSign(versions)
  return waiting?.terms || (waiting?.terms === null && agreementSigned(versions)) ? waiting : undefined
}

const withoutOffer = (versions: readonly AgreementVersion[]): AgreementVersion[] => versions.filter((one) => one.signedOn || one.terms === undefined)
/** Terms that wait for a signature, taken back: what was signed goes on. A partner that never signed has the standard ones to sign. */
export const takeOfferBack = (versions: readonly AgreementVersion[], today: string): AgreementVersion[] => (agreementSigned(versions) ? withoutOffer(versions) : offerTerms(versions, null, today))
/** The number the next version gets. None is used twice, also not one that was replaced or taken back (`used`): who read and ticked a version signs that one. */
export const nextVersion = (versions: readonly AgreementVersion[], used: readonly number[] = []): number => Math.max(0, ...versions.map((one) => one.version), ...used) + 1
/** Terms of its own for a partner to read and accept, or null for the standard ones again. They take the place of ones that still wait. */
export const offerTerms = (versions: readonly AgreementVersion[], terms: OwnTerms | null, today: string, version = nextVersion(versions)): AgreementVersion[] =>
  [{ version, issued: today, signedOn: '', signedBy: '', terms }, ...withoutOffer(versions)]

/** The terms of its own that count in a month (yyyy-mm): from the one they were accepted in. None while the standard ones do. */
export const ownTermsIn = (versions: readonly AgreementVersion[], month: string): OwnTerms | null =>
  versions.find((one) => one.terms !== undefined && one.signedOn && one.signedOn.slice(0, 7) <= month)?.terms ?? null

/** Since when a partner has the terms of its own that count now: the day it signed them. */
export const ownTermsSince = (versions: readonly AgreementVersion[]): string => {
  const last = versions.find((one) => one.terms !== undefined && one.signedOn)
  return last?.terms ? last.signedOn : ''
}
/** What became of terms two people gave a partner: signed, still to sign, or neither, and why. */
export function offerAfter(versions: readonly AgreementVersion[], version = 0): { signed?: string; lost?: 'replaced' | 'taken back' } {
  const now = versions.find((one) => one.version === version)
  if (now) return now.signedOn ? { signed: now.signedOn } : {}
  return { lost: versions.some((one) => one.version > version && one.terms !== undefined) ? 'replaced' : 'taken back' }
}
/** What a version is beside its number: "with its own terms". */
export const versionSays = ({ terms }: AgreementVersion, whose = 'its'): string => (terms === undefined ? '' : terms ? `with ${whose} own terms` : 'with the standard terms')

/** What a partner would like its terms to be, and why. */
export interface TermsWish {
  on: string
  text: string
  /** Maropost said no. */
  answer?: { on: string; note: string }
}
