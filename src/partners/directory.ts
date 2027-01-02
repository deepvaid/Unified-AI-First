// The agency directory: which agencies a search and its filters show, in which order, and what each filter can
// still find. Only the version Maropost approved is used. Pure, see model.ts.

import type { PartnerCompany, PartnerTier } from './model.ts'
import { PARTNER_TIERS, slugOf, weightedRating } from './model.ts'
import type { AgencyProfile, AgencyWork, ProfileFields } from './profile.ts'
import { COUNTRIES, INDUSTRIES, LANGUAGES, SERVICES, inDirectory } from './profile.ts'

export interface AgencyEntry {
  company: PartnerCompany
  profile: AgencyProfile
}

/** An agency as the directory shows it. */
export interface ListedAgency extends AgencyEntry {
  fields: ProfileFields
}

/** What a shop owner knows for sure comes first. */
export const DIRECTORY_FILTERS = [
  { id: 'services', label: 'Service' },
  { id: 'countries', label: 'Country' },
  { id: 'industries', label: 'Industry' },
  { id: 'languages', label: 'Language' },
  { id: 'products', label: 'Maropost product' },
  { id: 'tiers', label: 'Partner tier' },
] as const
export type DirectoryFilter = (typeof DIRECTORY_FILTERS)[number]['id']

export type AgencySort = 'recommended' | 'rating' | 'price' | 'name'
export const AGENCY_SORTS: { value: AgencySort; title: string }[] = [
  { value: 'recommended', title: 'Highest tier' },
  { value: 'rating', title: 'Best rated' },
  { value: 'price', title: 'Lowest price' },
  { value: 'name', title: 'Name' },
]

/** The orders to choose from. With something typed, the first one puts whoever meets most of it first. */
export const agencySorts = (text: string): { value: AgencySort; title: string }[] =>
  AGENCY_SORTS.map((one) => (one.value === 'recommended' && text.trim() ? { ...one, title: 'Best match' } : one))

/** Who comes first, in words. Price and name speak for themselves; a 4.8 above a 5.0 does not. */
export function orderNote({ sort, text }: Pick<AgencyQuery, 'sort' | 'text'>): string {
  if (sort === 'rating') return 'By rating and number of reviews.'
  if (sort !== 'recommended') return ''
  return text.trim() ? 'Best match first, then tier, then rating and number of reviews.' : 'Highest tier first, then rating and number of reviews. Maropost sets the tier.'
}

/** The store an agency is shown with in the list: one that says something good about it, in its own words, before one that does not. */
export function workToShow({ fields, profile }: ListedAgency): { work: AgencyWork; said: string } | undefined {
  const shown = fields.work.map((work) => ({ work, said: profile.reviews.find((review) => review.store === work.store && review.rating >= 4)?.text ?? '' }))
  return shown.find(({ said }) => said) ?? shown[0]
}

/** What a tier is, for somebody who only sees its name. */
export const TIER_NOTE = 'Set by Maropost. Platinum is the highest, then Premier, Plus and Select.'

export interface AgencyQuery {
  text: string
  chosen: Record<DirectoryFilter, string[]>
  sort: AgencySort
}

export const noChoice = (): Record<DirectoryFilter, string[]> => ({ services: [], products: [], industries: [], countries: [], languages: [], tiers: [] })

export const listedAgencies = (all: readonly AgencyEntry[]): ListedAgency[] =>
  all.filter(({ company, profile }) => inDirectory(profile) && !company.suspended).map((entry) => ({ ...entry, fields: entry.profile.listed! }))

const valuesOf = (agency: ListedAgency, filter: DirectoryFilter): string[] => (filter === 'tiers' ? [agency.company.tier] : agency.fields[filter])

/** Any of the values chosen in one filter, and something in every filter used. */
const fits = (agency: ListedAgency, chosen: AgencyQuery['chosen'], except?: DirectoryFilter): boolean =>
  DIRECTORY_FILTERS.every(({ id }) => id === except || !chosen[id].length || chosen[id].some((value) => valuesOf(agency, id).includes(value)))

const wordsOf = (text: string): string[] => text.toLowerCase().split(/\s+/).filter(Boolean)

/** Every word is somewhere in the agency's name or profile. */
function speaksOf({ company, fields }: ListedAgency, text: string): boolean {
  const said = [company.name, fields.summary, fields.description, ...fields.services, ...fields.industries, ...fields.countries, ...fields.work.map((one) => one.store)].join(' ').toLowerCase()
  return wordsOf(text).every((word) => said.includes(word))
}
/** What was typed is its name, or the start of one: "hea" and "paper lan". */
const isNamed = ({ company }: ListedAgency, text: string): boolean =>
  wordsOf(text).every((word) => wordsOf(company.name).some((part) => part.startsWith(word)))

/** What people write for a service, an industry or a country, beside its own name. */
const SAID: Record<string, RegExp> = {
  'Store set-up': /\b(set[ -]?up|(new|first|online) (store|shop)|launch|open (a|an|our|my) )/i,
  'Theme design': /\b(re-?design\w*|design\w*|themes?|new look)\b/i,
  'Moving from another platform': /\b(mov(e|es|ing)|migrat\w+|switch(ing)?|shopify|magento|woo ?commerce|big ?commerce)\b/i,
  'Custom integrations': /\b(integrat\w+|connect\w*|erp|apis?|custom apps?)\b/i,
  'Email and SMS marketing': /\b(e-?mails?|sms|texts|newsletters?|marketing)\b/i,
  'Search and merchandising': /\b(search|merchandis\w+)\b/i,
  'B2B stores': /\b(b2b|wholesale|trade)\b/i,
  Training: /\b(train\w*|teach\w*|lessons?)\b/i,
  'Ongoing support': /\b(support|maintenance|maintain|look after)\b/i,
  Automotive: /\b(cars?|auto parts?|automotive)\b/i,
  Electronics: /\b(electronics?|gadgets?)\b/i,
  'Fashion and apparel': /\b(fashion|clothes|clothing|apparel|shoes?)\b/i,
  'Food and drink': /\b(food|drinks?|wines?|coffee|bakery)\b/i,
  'Health and beauty': /\b(health|beauty|cosmetics|supplements?|wellness)\b/i,
  'Home and garden': /\b(home goods|homeware|furniture|garden|interiors?)\b/i,
  'Sports and outdoor': /\b(sports?|outdoors?|bikes?|surf)\b/i,
  Wholesale: /\bwholesale\b/i,
  'United Kingdom': /\b(united kingdom|uk|britain|england|scotland|wales)\b/i,
  // "us" is a word of its own, so only capitals count.
  'United States': /\b([Uu]nited [Ss]tates|USA?|usa|[Aa]merica)\b/,
}
const NEED_FILTERS = [['services', SERVICES], ['industries', INDUSTRIES], ['countries', COUNTRIES], ['languages', LANGUAGES]] as const

export interface Need {
  filter: (typeof NEED_FILTERS)[number][0]
  value: string
}

/** What a sentence asks for: "a redesign for a fashion shop in Canada" is a service, an industry and a country. */
export const needsIn = (text: string): Need[] =>
  NEED_FILTERS.flatMap(([filter, values]) => values.filter((value) => (SAID[value] ?? new RegExp(`\\b${value}\\b`, 'i')).test(text)).map((value) => ({ filter, value })))

const has = (agency: ListedAgency, need: Need): boolean => agency.fields[need.filter].includes(need.value)

/** Fits a sentence: works in the country and the language it names, and does something it asks for. `needs` is what the sentence asks for. */
function answers(agency: ListedAgency, text: string, needs: readonly Need[]): boolean {
  const asked = (filter: Need['filter']) => needs.filter((need) => need.filter === filter)
  // Before anything else: "US" is in "business" too.
  if (![...asked('countries'), ...asked('languages')].every((need) => has(agency, need))) return false
  if (speaksOf(agency, text)) return true
  const services = asked('services')
  return (services.length ? services : needs).some((need) => has(agency, need))
}

/** What of a sentence an agency meets, to say why it is in the list. */
export const fitsNeeds = (agency: ListedAgency, text: string): string[] => needsIn(text).filter((need) => has(agency, need)).map((need) => need.value)

/** What an agency is put in order by. */
interface Ranked {
  agency: ListedAgency
  /** How much of what was asked it meets. Its name counts for more than all the rest. */
  met: number
  tier: number
  rating: number
  reviews: number
}
/** At exactly 4.0 the number of reviews changes nothing in the rating, so it is asked for by itself too. */
const byRating = (a: Ranked, b: Ranked): number => b.rating - a.rating || b.reviews - a.reviews
const ORDER: Record<AgencySort, (a: Ranked, b: Ranked) => number> = {
  recommended: (a, b) => b.met - a.met || b.tier - a.tier || byRating(a, b),
  price: (a, b) => (a.agency.fields.projectsFrom || Infinity) - (b.agency.fields.projectsFrom || Infinity),
  rating: byRating,
  name: () => 0,
}

/** The sentence is read once and each agency is measured once, so that thousands of them are no slower to put in order than they have to be. */
export function findAgencies(all: readonly AgencyEntry[], query: AgencyQuery): ListedAgency[] {
  const needs = needsIn(query.text)
  const met = (agency: ListedAgency) => needs.filter((need) => has(agency, need)).length + (isNamed(agency, query.text) ? needs.length + 1 : 0)
  return listedAgencies(all)
    .filter((agency) => fits(agency, query.chosen) && answers(agency, query.text, needs))
    .map((agency): Ranked => ({ agency, met: met(agency), tier: PARTNER_TIERS.indexOf(agency.company.tier), rating: weightedRating(agency.profile.reviews), reviews: agency.profile.reviews.length }))
    .sort((a, b) => ORDER[query.sort](a, b) || a.agency.company.name.localeCompare(b.agency.company.name))
    .map(({ agency }) => agency)
}

/** Where an agency stands in the whole list, from 1; 0 when merchants do not see it. */
export const placeOf = (all: readonly AgencyEntry[], companyId: string): number =>
  findAgencies(all, { text: '', chosen: noChoice(), sort: 'recommended' }).findIndex(({ company }) => company.id === companyId) + 1

/** How many agencies stand on one page of the directory. */
export const AGENCIES_A_PAGE = 20
export interface AgencyGroup {
  /** The tier they share, and how many share it on every page together; absent where tier does not come first. */
  tier?: { name: PartnerTier; count: number }
  agencies: ListedAgency[]
}
/** One page of what was found, under its tiers while nothing is asked and the highest comes first. */
export function agencyPage(found: readonly ListedAgency[], { sort, text }: Pick<AgencyQuery, 'sort' | 'text'>, page: number): AgencyGroup[] {
  const shown = found.slice((page - 1) * AGENCIES_A_PAGE, page * AGENCIES_A_PAGE)
  if (sort !== 'recommended' || text.trim()) return [{ agencies: shown }]
  const at = (name: PartnerTier, of: readonly ListedAgency[]) => of.filter(({ company }) => company.tier === name)
  return [...PARTNER_TIERS].reverse().map((name) => ({ tier: { name, count: at(name, found).length }, agencies: at(name, shown) })).filter(({ agencies }) => agencies.length)
}

/**
 * The values a filter offers, with how many agencies each would show beside what the other filters ask for. A
 * value nobody has is left out, unless it is chosen: it must be possible to take it back.
 */
export function filterChoices(all: readonly AgencyEntry[], query: AgencyQuery, filter: DirectoryFilter): { value: string; count: number }[] {
  const needs = needsIn(query.text)
  const open = listedAgencies(all).filter((agency) => fits(agency, query.chosen, filter) && answers(agency, query.text, needs))
  const counts = new Map<string, number>(query.chosen[filter].map((value) => [value, 0]))
  for (const agency of open) for (const value of valuesOf(agency, filter)) counts.set(value, (counts.get(value) ?? 0) + 1)
  const order = filter === 'tiers' ? [...PARTNER_TIERS].reverse() : null
  return [...counts].map(([value, count]) => ({ value, count }))
    .sort((a, b) => (order ? order.indexOf(a.value as (typeof PARTNER_TIERS)[number]) - order.indexOf(b.value as (typeof PARTNER_TIERS)[number]) : a.value.localeCompare(b.value)))
}

export const agencyAt = (all: readonly AgencyEntry[], slug: string): ListedAgency | undefined => listedAgencies(all).find(({ company }) => slugOf(company.name) === slug)
