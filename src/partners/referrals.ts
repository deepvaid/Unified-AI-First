// The customers a partner sends to Maropost, and how far each one has got. Partners see the stage and
// the day it changed, never the deal's notes or price. Pure, see model.ts.

import { isEmail, siteHost } from './model.ts'

/** In order. A referral that does not become a customer ends at Not won, from any stage before Won. */
export const REFERRAL_STAGES = ['Submitted', 'In talks', 'Won', 'Live'] as const
export type ReferralStage = (typeof REFERRAL_STAGES)[number] | 'Not won'

export const STAGE_MEANING: Record<ReferralStage, string> = {
  Submitted: 'Maropost has it and will contact the customer.',
  'In talks': 'Our sales team is talking to the customer.',
  Won: 'The customer signed. Set-up is under way.',
  Live: 'The customer is up and running.',
  'Not won': 'The customer did not go ahead.',
}

export interface Referral {
  id: string
  company: string
  website: string
  contact: string
  email: string
  /** The Maropost products the customer is interested in. */
  products: string[]
  /** What the partner told Maropost. */
  note: string
  /** How it got here: '' when the partner sent it, LINK for the partner's own link, else the campaign's name. */
  via: string
  stage: ReferralStage
  /** The day it reached each stage, as yyyy-mm-dd. */
  dates: Partial<Record<ReferralStage, string>>
  /** What the customer pays Maropost a month, 0 until it is won. Only the commission worked out from it is shown. */
  monthly: number
}

export type ReferralForm = Pick<Referral, 'company' | 'website' | 'contact' | 'email' | 'products' | 'note'>

/** A customer who came through the partner's link without a campaign. */
export const LINK = 'Referral link'

/** A link of its own for one place it is shared, so the partner sees what works. */
export interface Campaign {
  name: string
  created: string
}

/** The name goes into an address. */
export const campaignProblem = (name: string, campaigns: readonly Campaign[]): string =>
  !name.trim() ? 'Enter a name.'
    : !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name.trim()) ? 'Use lowercase letters, numbers and hyphens, such as spring-webinar.'
      : campaigns.some((one) => one.name === name.trim()) ? 'You already have a link with this name.' : ''

/** The path of the page a partner's link opens. */
export const referralPath = (code: string, campaign = ''): string => `/get-started?ref=${code}${campaign ? `&campaign=${campaign}` : ''}`

/** What a visitor of that page tells Maropost. */
export interface LeadForm {
  name: string
  email: string
  phone: string
  company: string
  website: string
  size: string
  needs: string
}
export const COMPANY_SIZES = ['1–10 people', '11–50 people', '51–200 people', '201–1,000 people', 'More than 1,000 people']
export const blankLead = (): LeadForm => ({ name: '', email: '', phone: '', company: '', website: '', size: '', needs: '' })

export function leadProblems(form: LeadForm): Partial<Record<keyof LeadForm, string>> {
  return {
    ...(!form.name.trim() && { name: 'Enter your name.' }),
    ...(!isEmail(form.email) && { email: 'Enter a full email address.' }),
    ...(!form.company.trim() && { company: 'Enter your company’s name.' }),
    ...(!siteHost(form.website) && { website: 'Enter your website, such as shop.com.' }),
    ...(!form.size && { size: 'Choose a size.' }),
  }
}

export const blankReferral = (): ReferralForm => ({ company: '', website: '', contact: '', email: '', products: [], note: '' })

export const isOpen = (referral: Referral): boolean => referral.stage === 'Submitted' || referral.stage === 'In talks'
/** Customers a partner brought before this portal: how many are still with Maropost, and what they pay a month together. */
export interface Earlier {
  customers: number
  monthly: number
}

export const isCustomer = (referral: Referral): boolean => referral.stage === 'Won' || referral.stage === 'Live'
/** The customers a partner brought that are with Maropost now: an agency's tier follows them. */
export const activeCustomers = ({ referrals, earlier }: { referrals: readonly Referral[]; earlier?: Earlier }): number =>
  referrals.filter(isCustomer).length + (earlier?.customers ?? 0)

/** The day it reached the stage it is at. */
export const stageDate = (referral: Referral): string => referral.dates[referral.stage] ?? ''

/** The referral that already names this website, however it is typed. One that was not won can be sent again. */
export function sameCustomer(referrals: readonly Referral[], website: string): Referral | undefined {
  const host = siteHost(website)
  return host ? referrals.find((referral) => referral.stage !== 'Not won' && siteHost(referral.website) === host) : undefined
}

/** What each field of the form still needs. */
export function referralProblems(form: ReferralForm, referrals: readonly Referral[]): Partial<Record<keyof ReferralForm, string>> {
  const problems: Partial<Record<keyof ReferralForm, string>> = {}
  if (!form.company.trim()) problems.company = 'Enter the company’s name.'
  const twin = sameCustomer(referrals, form.website)
  if (!siteHost(form.website)) problems.website = 'Enter the company’s website, such as shop.com.'
  else if (twin) problems.website = `You already referred this customer: ${twin.company}, ${twin.stage.toLowerCase()}.`
  if (!form.contact.trim()) problems.contact = 'Enter the name of someone we can talk to.'
  if (!isEmail(form.email)) problems.email = 'Enter a full email address.'
  if (!form.products.length) problems.products = 'Choose at least one product.'
  return problems
}

/** A visitor's answers as a referral of the partner whose link they followed. */
export const leadToReferral = (id: string, form: LeadForm, via: string, today: string): Referral => ({
  ...newReferral(id, { company: form.company, website: form.website, contact: form.name, email: form.email, products: [], note: [form.size, form.needs, form.phone].map((part) => part.trim().replace(/\.$/, '')).filter(Boolean).join('. ') }, today),
  via,
})

export const newReferral = (id: string, form: ReferralForm, today: string): Referral => ({
  id,
  company: form.company.trim(),
  website: siteHost(form.website),
  contact: form.contact.trim(),
  email: form.email.trim(),
  products: [...form.products],
  note: form.note.trim(),
  via: '',
  stage: 'Submitted',
  dates: { Submitted: today },
  monthly: 0,
})

/** The next number after the ones there are: "R-1025". */
export const nextReferralId = (referrals: readonly Referral[]): string =>
  `R-${Math.max(1000, ...referrals.map((referral) => Number(referral.id.replace(/\D/g, '')))) + 1}`
