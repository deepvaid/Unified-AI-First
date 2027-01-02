// Companies that ask to become a partner: what the form asks, and what an approved one starts with. The fields are
// the ones today's form has. Pure, see model.ts.

import type { TagColor } from '../service/model.ts'
import type { PartnerCompany, PartnerType } from './model.ts'
import { isEmail, siteHost, slugOf } from './model.ts'
import type { Staff } from './approvals.ts'
import { newProfile } from './profile.ts'
import type { OwnTerms } from './rates.ts'
import type { CompanyRecord } from './seedKit.ts'

export type ApplicationStatus = 'Waiting' | 'Approved' | 'Not accepted'

export interface ApplicationForm {
  types: PartnerType[]
  regions: string[]
  industries: string[]
  /** Who applies. */
  name: string
  email: string
  business: string
  country: string
  address: string
  city: string
  phone: string
  website: string
  terms: boolean
  /** The terms it would like instead of the standard ones, and why; null for the standard ones. */
  wish?: string | null
}

export interface PartnerApplication extends ApplicationForm {
  id: string
  /** The day it was sent, as yyyy-mm-dd. */
  applied: string
  status: ApplicationStatus
  /** Why it was not accepted, or is in with the standard terms after all: the applicant reads it. */
  note: string
  /** The day it was answered, as yyyy-mm-dd, and by whom: the review agent lets in what fits. */
  answered?: string
  answeredBy?: 'agent' | Staff
  /** The terms two people at Maropost gave it, for it to accept; null for the standard ones after all. */
  ownTerms?: OwnTerms | null
}

export const REGIONS = ['North America', 'Europe', 'Asia Pacific']
export const APPLICANT_INDUSTRIES = [
  'Retail', 'E-commerce', 'Technology', 'Professional services', 'Media and entertainment', 'Manufacturing', 'Automotive', 'Health care', 'Hospitality', 'Travel and tourism', 'Education',
  'Finance', 'Real estate', 'Non-profit', 'Other',
]
export const TYPE_MEANING: Record<PartnerType, string> = {
  advisor: 'Refer new customers and earn a commission',
  agency: 'Build and look after stores for your clients',
  app: 'Make apps and themes that stores can use',
}

/** The terms an applicant accepts. */
export const PARTNER_TERMS = 'https://maropost.com/legal/maropost-partner-agreement'

export const blankApplication = (): ApplicationForm =>
  ({ types: [], regions: [], industries: [], name: '', email: '', business: '', country: '', address: '', city: '', phone: '', website: '', terms: false, wish: null })

/** A name as it is compared: "Gable & Main", "Gable and Main" and "Gable-Main" are one. */
const plain = (name: string): string => slugOf(name).split('-').filter((word) => word !== 'and').join('')

/** `partners` and `applied` are the names of who is in, and of who waits for an answer. */
export function applicationProblems(form: ApplicationForm, partners: readonly string[], applied: readonly string[] = []): Partial<Record<keyof ApplicationForm, string>> {
  const name = plain(form.business)
  const has = (names: readonly string[]) => names.some((one) => plain(one) === name)
  return {
    ...(!form.types.length && { types: 'Choose at least one.' }),
    ...(!form.regions.length && { regions: 'Choose at least one region.' }),
    ...(!form.industries.length && { industries: 'Choose at least one industry.' }),
    ...(!form.name.trim() && { name: 'Enter your name.' }),
    ...(!isEmail(form.email) && { email: 'Enter a full email address.' }),
    ...(!name ? { business: 'Enter the business’s name.' }
      : has(partners) ? { business: 'This business is a partner already. A colleague there can invite you.' }
        : has(applied) && { business: 'This business has applied already. We write to the person who did.' }),
    ...(!form.country && { country: 'Choose a country.' }),
    ...(!form.address.trim() && { address: 'Enter the address.' }),
    ...(!form.city.trim() && { city: 'Enter the city.' }),
    ...(!siteHost(form.website) && { website: 'Enter a website, such as studio.com.' }),
    // Who asks for other terms accepts those, later.
    ...(typeof form.wish === 'string' ? !form.wish.trim() && { wish: 'Say what you would like to change, and why.' } : !form.terms && { terms: 'Choose one of the two.' }),
  }
}

/** `taken` are the IDs in use. One can be shorter than its company's name, so a new name can still meet it. */
export function newApplication(form: ApplicationForm, today: string, taken: readonly string[] = []): PartnerApplication {
  const slug = slugOf(form.business)
  let id = slug
  // It is a key in what the browser keeps, and every object has a "constructor".
  for (let count = 2; taken.includes(id) || id in {}; count++) id = `${slug}-${count}`
  return { ...form, business: form.business.trim(), name: form.name.trim(), email: form.email.trim(), wish: form.wish?.trim() || null, id, applied: today, status: 'Waiting', note: '' }
}

/** What the review agent looks at before a company is in. Whatever does not fit, a person looks at first. */
export interface ApplicationCheck {
  id: 'email' | 'name' | 'known' | 'applied'
  label: string
  passed: boolean
  detail: string
}
/** Words that many names have, so they do not say whose website it is. */
const GENERAL = [
  'the', 'and', 'for', 'com', 'inc', 'llc', 'ltd', 'limited', 'gmbh', 'group', 'company', 'studio', 'studios', 'shop', 'store', 'stores', 'digital', 'design', 'creative', 'agency', 'partner', 'partners', 'consulting', 'consultants', 'media', 'web',
  'app', 'apps', 'software', 'lab', 'labs', 'works', 'commerce', 'solutions', 'services', 'marketing', 'online', 'global', 'mail',
]
/** Websites where anybody has an address, by what stands before the first dot. */
const MAILBOXES = ['gmail', 'googlemail', 'outlook', 'hotmail', 'live', 'yahoo', 'icloud', 'aol', 'gmx', 'proton', 'protonmail', 'zoho', 'yandex']
/** The whole name is in the website, or a word of it that not many others have. */
function namedIn(site: string, business: string): boolean {
  const host = site.split('.').slice(0, -1).join('').replace(/-/g, '')
  const name = plain(business)
  if (MAILBOXES.includes(site.split('.')[0]!)) return false
  // "K2" could be in any address: it has to be how this one starts.
  return (name.length < 4 ? site.split(/[.-]/)[0] === name : host.includes(name)) || slugOf(business).split('-').some((word) => word.length > 2 && !GENERAL.includes(word) && host.includes(word))
}

/** `partners` are the websites of the partners there are, `applied` the ones somebody applied with before who is not in. */
export function applicationChecks({ email, website, business }: Pick<ApplicationForm, 'email' | 'website' | 'business'>, partners: readonly string[], applied: readonly string[] = []): ApplicationCheck[] {
  const site = siteHost(website)
  const mail = email.trim().toLowerCase().split('@').pop() ?? ''
  const check = (id: ApplicationCheck['id'], label: string, passed: boolean, [fits, not]: [string, string]): ApplicationCheck => ({ id, label, passed, detail: passed ? fits : not })
  return [
    check('email', 'The email address belongs to the website', mail === site || mail.endsWith(`.${site}`), [email.trim(), `${email.trim()} is not at ${site}`]),
    check('name', 'The website fits the business’s name', namedIn(site, business), [site, `${business.trim()} is not in ${site}`]),
    partners.includes(site) || !applied.includes(site)
      ? check('known', 'The business is not a partner yet', !partners.includes(site), ['No partner has this website', `A partner has ${site} already`])
      : check('applied', 'The business has not applied before', false, ['', `Somebody applied with ${site} before`]),
  ]
}
const REASONS: Record<ApplicationCheck['id'], string> = { email: 'Email address is not at the website', name: 'Website does not fit the name', known: 'A partner has this website', applied: 'Applied before with this website' }
/** What does not fit, as the partner team reads it. */
export const problemOf = ({ id }: Pick<ApplicationCheck, 'id'>): string => REASONS[id]
/** Everything a person looks at in an application; nothing when the agent let it in. */
export const thingsToLookAt = ({ wish, answeredBy }: Pick<PartnerApplication, 'wish' | 'answeredBy'>, checks: readonly ApplicationCheck[]): string[] =>
  (answeredBy === 'agent' ? [] : [...checks.filter((one) => !one.passed).map(problemOf), ...(wish ? ['Asks for other terms'] : [])])
/** The same for the applicant, in a sentence. */
export function whyWaits({ email, website, business }: Pick<ApplicationForm, 'email' | 'website' | 'business'>, checks: readonly ApplicationCheck[]): string {
  const site = siteHost(website)
  const SAYS: Record<ApplicationCheck['id'], string> = {
    email: `${email.trim()} is not an address at ${site}, so a person looks at it first.`,
    name: `We did not find the name ${business.trim()} in ${site}, so a person looks at it first.`,
    known: `A partner has the website ${site} already, so a person looks at it first. If you work there, a colleague can invite you.`,
    applied: `Somebody applied with the website ${site} before, so a person looks at it first.`,
  }
  const failed = checks.find((one) => !one.passed)
  return failed ? SAYS[failed.id] : ''
}
/** It is in at once: nothing for a person to look at, and nothing to agree on. */
export const joinsAtOnce = ({ wish }: Pick<ApplicationForm, 'wish'>, checks: readonly ApplicationCheck[]): boolean => !wish && checks.every((one) => one.passed)

const HUES: TagColor[] = ['sky', 'green', 'violet', 'orange', 'blue', 'amber', 'red', 'slate']
const initials = (name: string): string => name.split(/\s+/).filter((word) => /^[\p{L}\d]/u.test(word)).slice(0, 2).map((word) => word[0]!.toUpperCase()).join('')

/** An approved applicant as a partner: it starts at the first tier. */
export const applicantCompany = (application: PartnerApplication): PartnerCompany => ({
  id: application.id,
  name: application.business,
  types: application.types,
  tier: 'Select',
  since: Number(application.applied.slice(0, 4)),
  look: { hue: HUES[application.business.length % HUES.length]!, initials: initials(application.business) },
})

/** What an approved applicant finds: its own details, itself as the first super admin, and the agreement it accepted when it applied, or the terms of its own to accept. */
export const applicantRecord = (application: PartnerApplication, joined = application.answered ?? application.applied): CompanyRecord => ({
  // It asked for other terms and is in with the standard ones: it reads why.
  ...(application.wish && application.ownTerms === null && application.note && { wish: { on: application.applied, text: application.wish, answer: { on: joined, note: application.note } } }),
  apps: [],
  profile: application.types.includes('agency') ? newProfile() : null,
  referrals: [],
  themes: [],
  accounts: [],
  campaigns: [],
  details: {
    legalName: application.business, website: application.website, email: application.email, phone: application.phone, address: application.address, city: application.city, country: application.country,
    taxNumber: '', bankEnding: '',
  },
  team: [{ id: 'm1', name: application.name, email: application.email, admin: true, roles: [], status: 'Active', since: joined, seen: joined }],
  roles: [],
  documents: [],
  agreement: [application.ownTerms === undefined ? { version: 1, issued: application.applied, signedOn: application.applied, signedBy: application.name } : { version: 1, issued: joined, signedOn: '', signedBy: '', terms: application.ownTerms }],
})
