// An agency's profile in the partner directory: its fields (MEI-514), the statuses it goes through
// (MEI-518) and which version the directory shows. Pure, see model.ts.

import type { TagColor } from '../service/model.ts'
import type { PartnerReview } from './model.ts'
import { TAKEN_BACK, isEmail, siteHost } from './model.ts'

/** Maropost approves, takes out of the directory and rejects; the agency writes, sends and takes back. Unpublished is a published profile that is `hidden`. */
export type ProfileStatus = 'Draft' | 'Pending approval' | 'Changes requested' | 'Approved' | 'Published' | 'Unpublished' | 'Rejected'

export const SERVICES = [
  'Store set-up',
  'Theme design',
  'Moving from another platform',
  'Custom integrations',
  'Email and SMS marketing',
  'Search and merchandising',
  'B2B stores',
  'Training',
  'Ongoing support',
]

export const MAROPOST_PRODUCTS = ['Commerce Cloud', 'Marketing Cloud', 'Merchandise Cloud', 'Retail Cloud', 'Service Cloud']

export const INDUSTRIES = [
  'Automotive',
  'Electronics',
  'Fashion and apparel',
  'Food and drink',
  'Health and beauty',
  'Home and garden',
  'Sports and outdoor',
  'Wholesale',
]

export const COUNTRIES = ['Australia', 'Canada', 'France', 'Germany', 'India', 'Ireland', 'New Zealand', 'Singapore', 'Sweden', 'United Kingdom', 'United States']

export const LANGUAGES = ['English', 'French', 'German', 'Hindi', 'Spanish', 'Swedish']

/** A store the agency built, shown on its page. */
export interface AgencyWork {
  store: string
  /** What the agency did for it, in a line. */
  what: string
  /** A drawing (appArt.ts) or a data URL. */
  picture: string
  hue: TagColor
}
export const WORK_MAX = 3

export interface ProfileFields {
  /** A data URL, or '' for the initials tile. */
  logo: string
  summary: string
  description: string
  website: string
  email: string
  phone: string
  services: string[]
  products: string[]
  industries: string[]
  countries: string[]
  languages: string[]
  /** What the agency's smaller projects cost, in dollars; 0 when it would rather not say. */
  projectsFrom: number
  work: AgencyWork[]
}

export interface ProfileEvent {
  date: string
  status: ProfileStatus
  note?: string
}

export interface AgencyProfile {
  status: ProfileStatus
  /** What the form holds. */
  fields: ProfileFields
  /** What the directory shows, which can be older than `fields`; null when it shows nothing. */
  listed: ProfileFields | null
  /** The day `listed` was approved. */
  listedOn: string
  /** Maropost has taken it out of the directory for now. */
  hidden: boolean
  /** What Maropost asked for, or why it was rejected. */
  note: string
  /** Newest first. */
  events: ProfileEvent[]
  reviews: PartnerReview[]
}

export const PROFILE_SUMMARY_MAX = 120

export const blankFields = (): ProfileFields => ({
  logo: '', summary: '', description: '', website: '', email: '', phone: '', services: [], products: [], industries: [], countries: [], languages: [], projectsFrom: 0, work: [],
})

export const newProfile = (): AgencyProfile => ({ status: 'Draft', fields: blankFields(), listed: null, listedOn: '', hidden: false, note: '', events: [], reviews: [] })

export interface ProfileGap {
  id: keyof ProfileFields
  label: string
}

/** What a profile needs before it can be sent for approval, in the order of the form. The logo, the phone, the price and the work are optional. */
export function profileGaps(fields: ProfileFields): ProfileGap[] {
  const gaps: (ProfileGap | false)[] = [
    !fields.summary.trim() && { id: 'summary', label: 'Write a one-line summary' },
    !fields.description.trim() && { id: 'description', label: 'Describe the agency' },
    !siteHost(fields.website) && { id: 'website', label: 'Add the website' },
    !isEmail(fields.email) && { id: 'email', label: 'Add a contact email' },
    !fields.services.length && { id: 'services', label: 'Choose the services you offer' },
    !fields.products.length && { id: 'products', label: 'Choose the Maropost products you work with' },
    !fields.industries.length && { id: 'industries', label: 'Choose the industries you know' },
    !fields.countries.length && { id: 'countries', label: 'Choose the countries you serve' },
    !fields.languages.length && { id: 'languages', label: 'Choose the languages you work in' },
  ]
  return gaps.filter((gap): gap is ProfileGap => !!gap)
}

const same = (a: ProfileFields, b: ProfileFields): boolean => JSON.stringify(a) === JSON.stringify(b)

/** Whether merchants find the agency in the directory. */
export const inDirectory = (profile: AgencyProfile): boolean => !!profile.listed && !profile.hidden

/** The form holds something the directory does not show. */
export const hasNewVersion = (profile: AgencyProfile): boolean => !profile.listed || !same(profile.fields, profile.listed)

/** The status to show, and what it means for the directory. A listed profile with a newer draft is still published. Of a
 *  suspended agency the directory shows nothing, so the line does not speak of it. */
export function profileState(profile: AgencyProfile, day: (key: string) => string, suspended = false): { status: ProfileStatus; line: string } {
  const { status, listedOn } = profile
  const shown = inDirectory(profile)
  const older = shown && !suspended ? `. The directory still shows the version from ${day(listedOn)}` : ''
  switch (status) {
    case 'Published': return shown ? { status, line: `${suspended ? '' : 'In the partner directory. '}Last approved ${day(listedOn)}` } : { status: 'Unpublished', line: 'Maropost has taken it out of the partner directory for now' }
    case 'Draft': return shown ? { status: 'Published', line: 'You have changes that are not in the directory yet' } : { status, line: 'Only you can see it. Send it for approval to join the partner directory' }
    case 'Pending approval': return { status, line: `Maropost is reading it${older}` }
    case 'Changes requested': return { status, line: `Maropost asked for changes${older}` }
    case 'Approved': return { status, line: 'Approved. Maropost puts it in the directory next' }
    case 'Unpublished': return { status, line: 'Not shown in the partner directory at the moment' }
    case 'Rejected': return { status, line: `Maropost did not accept it${older}` }
  }
}

/** With Maropost, a profile waits: take it back to change it. */
export const profileLocked = (profile: AgencyProfile): boolean => profile.status === 'Pending approval'

/** Saves the form. A change to a profile Maropost has decided on starts a new draft; the listed version stays up. */
export function saveProfile(profile: AgencyProfile, fields: ProfileFields): AgencyProfile {
  if (profileLocked(profile)) return profile
  const next = { ...profile, fields }
  if (profile.listed && same(fields, profile.listed)) return { ...next, status: 'Published', note: '' }
  return { ...next, status: profile.status === 'Changes requested' ? 'Changes requested' : 'Draft' }
}

/** Maropost's last word on it, while its note stands: what it asked for, or that it said no. */
export const lastAnswer = (profile: AgencyProfile): ProfileStatus | undefined =>
  profile.note ? profile.events.find((event) => event.status === 'Changes requested' || event.status === 'Rejected')?.status : undefined

export const canSubmitProfile = (profile: AgencyProfile): boolean =>
  (profile.status === 'Draft' || profile.status === 'Changes requested') && hasNewVersion(profile) && !profileGaps(profile.fields).length

export const submitProfile = (profile: AgencyProfile, today: string): AgencyProfile =>
  canSubmitProfile(profile)
    ? { ...profile, status: 'Pending approval', events: [{ date: today, status: 'Pending approval', note: 'Sent for approval' }, ...profile.events] }
    : profile

export const withdrawProfile = (profile: AgencyProfile, today: string): AgencyProfile =>
  profileLocked(profile)
    ? {
        ...profile,
        status: lastAnswer(profile) === 'Changes requested' ? 'Changes requested' : 'Draft',
        events: [{ date: today, status: 'Draft', note: TAKEN_BACK }, ...profile.events],
      }
    : profile
