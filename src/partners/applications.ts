// Companies that ask to become a partner: what the form asks, and what an approved one starts with. The fields are
// the ones today's form has. Pure, see model.ts.

import type { TagColor } from '../service/model.ts'
import type { PartnerCompany, PartnerType } from './model.ts'
import { isEmail, siteHost, slugOf } from './model.ts'
import { newProfile } from './profile.ts'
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
}

export interface PartnerApplication extends ApplicationForm {
  id: string
  /** The day it was sent, as yyyy-mm-dd. */
  applied: string
  status: ApplicationStatus
  /** Why it was not accepted: the applicant reads it. */
  note: string
  /** The day Maropost answered, as yyyy-mm-dd. */
  answered?: string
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
  ({ types: [], regions: [], industries: [], name: '', email: '', business: '', country: '', address: '', city: '', phone: '', website: '', terms: false })

export function applicationProblems(form: ApplicationForm, taken: readonly string[]): Partial<Record<keyof ApplicationForm, string>> {
  const slug = slugOf(form.business)
  return {
    ...(!form.types.length && { types: 'Choose at least one.' }),
    ...(!form.regions.length && { regions: 'Choose at least one region.' }),
    ...(!form.industries.length && { industries: 'Choose at least one industry.' }),
    ...(!form.name.trim() && { name: 'Enter your name.' }),
    ...(!isEmail(form.email) && { email: 'Enter a full email address.' }),
    ...(!slug ? { business: 'Enter the business’s name.' } : taken.some((name) => slugOf(name) === slug) && { business: 'This business is a partner or has applied already.' }),
    ...(!form.country && { country: 'Choose a country.' }),
    ...(!form.address.trim() && { address: 'Enter the address.' }),
    ...(!form.city.trim() && { city: 'Enter the city.' }),
    ...(!siteHost(form.website) && { website: 'Enter a website, such as studio.com.' }),
    ...(!form.terms && { terms: 'Accept the terms to apply.' }),
  }
}

/** `taken` are the IDs in use. One can be shorter than its company's name, so a new name can still meet it. */
export function newApplication(form: ApplicationForm, today: string, taken: readonly string[] = []): PartnerApplication {
  const slug = slugOf(form.business)
  let id = slug
  for (let count = 2; taken.includes(id); count++) id = `${slug}-${count}`
  return { ...form, business: form.business.trim(), name: form.name.trim(), email: form.email.trim(), id, applied: today, status: 'Waiting', note: '' }
}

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

/** What an approved applicant finds: its own details, itself as the first super admin, and an agreement to sign. */
export const applicantRecord = (application: PartnerApplication, joined = application.answered ?? application.applied): CompanyRecord => ({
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
  agreement: [{ version: 1, issued: joined, signedOn: '', signedBy: '' }],
})
