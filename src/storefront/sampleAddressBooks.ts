// The saved addresses of a store's sample account, for any store (MCB-12397). A trade
// buyer keeps many: its own premises and the customers it ships to straight from the
// store. A shopper keeps a few: home, work, family and friends. Either way there are
// enough for the checkout's search (SEARCH_FROM), and an address or two in a country
// the store doesn't deliver to. Torqline's buyer has a seed of its own
// (torqlineTradeAddressBook). Made the same way on every load: no randomness, only a
// sequence started from the account's email. Pure: `npm run test:storefront` runs it.

import type { SavedAddress } from './addressBook.ts'
import { HALLONVIK_TRADE_BUYER_EMAIL } from './hallonvikDemo.ts'
import { TORQLINE_TRADE_BUYER_EMAIL } from './torqlineDemo.ts'
import { VITAHEAL_TRADE_BUYER_EMAIL } from './vitahealDemo.ts'

export interface OwnerAddress {
  line1: string
  city: string
  region: string
  postalCode: string
  country: string
}

/** Whose address book it is. */
export interface AddressBookOwner {
  email: string
  /** A business buying on a business account, or a shopper buying for themselves. */
  kind: 'trade' | 'shopper'
  /** The person: "Hannah Whitfield". */
  name: string
  /** The business, for a business account. */
  company?: string
  /** The business address, or the shopper's home. */
  home: OwnerAddress
  /** A business account's billing address when it is not the business address. */
  billing?: OwnerAddress
}

/** The trade buyer each demo store is seeded with: the account a link or "Sign in" at checkout signs in. */
const SAMPLE_TRADE_BUYERS = [VITAHEAL_TRADE_BUYER_EMAIL, TORQLINE_TRADE_BUYER_EMAIL, HALLONVIK_TRADE_BUYER_EMAIL]
export function isSampleTradeBuyer(email: string): boolean {
  return SAMPLE_TRADE_BUYERS.includes(email.toLowerCase())
}

/** How many delivery addresses a sample trade buyer and a sample shopper keep. */
export const TRADE_BOOK_SIZE = 120
export const SHOPPER_BOOK_SIZE = 12

const CUSTOMERS = [
  'Harbor Café', 'Maple Street Pharmacy', 'Northgate Gym', 'Riverside Deli', 'Oak & Ivy Salon', 'Summit Wellness Studio',
  'Corner Market', 'Bluebird Bakery', 'Lakeside Hardware', 'Pine Hill Clinic', 'Greenway Grocers', 'Union Square Florist',
  'Copper Kettle Diner', 'Westside Pet Supply', 'Juniper Yoga', 'Old Mill Gift Shop',
]
const SITES = ['Receiving', 'Front desk', 'Stockroom', 'Back office', 'Loading dock']
const PEOPLE = [
  'Marcus Hill', 'Dana Price', 'Luis Ortega', 'Keisha Brown', 'Ryan Murphy', 'Priya Shah', 'Owen Fisher', 'Hannah Cole',
  'Derek Simmons', 'Maria Lopez', 'Tyler Grant', 'Aisha Johnson', 'Kevin Walsh', 'Laura Chen', 'Brian Foster', 'Sofia Ramirez',
]
const STREETS = ['Main Street', 'Oak Avenue', 'Maple Drive', 'Park Road', 'Cedar Lane', 'Elm Street', 'Lake Avenue', 'Hill Street', 'River Road', 'Market Street', 'Church Street', 'Mill Road']
const US_PLACES: [city: string, region: string, zip: string][] = [
  ['Seattle', 'WA', '98101'], ['Portland', 'OR', '97205'], ['Denver', 'CO', '80202'], ['Austin', 'TX', '78701'], ['Chicago', 'IL', '60601'],
  ['Columbus', 'OH', '43215'], ['Atlanta', 'GA', '30303'], ['Nashville', 'TN', '37203'], ['Boston', 'MA', '02108'], ['Brooklyn', 'NY', '11201'],
  ['Philadelphia', 'PA', '19103'], ['Minneapolis', 'MN', '55401'], ['Phoenix', 'AZ', '85004'], ['San Diego', 'CA', '92101'], ['Oakland', 'CA', '94612'],
  ['Raleigh', 'NC', '27601'], ['Madison', 'WI', '53703'], ['Salt Lake City', 'UT', '84101'], ['Kansas City', 'MO', '64105'], ['Richmond', 'VA', '23219'],
]
/** A country somewhere else, for the addresses the store can't deliver to or bill. */
const ABROAD: { country: string; city: string; region: string; postalCode: string; street: string }[] = [
  { country: 'Mexico', city: 'Monterrey', region: 'NL', postalCode: '64000', street: 'Avenida Constitución' },
  { country: 'Japan', city: 'Osaka', region: '', postalCode: '530-0001', street: 'Umeda' },
  { country: 'Brazil', city: 'São Paulo', region: 'SP', postalCode: '01310-100', street: 'Avenida Paulista' },
]

/** A small whole number from the email, so each account's book is its own and the same every time. */
function seedOf(email: string): number {
  let h = 7
  for (const ch of email.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) % 9973
  return h
}

/** `time` in UTC on the day `days` before `today`, counted in UTC from the day's own numbers, so no time zone moves it. */
function daysBefore(today: string, days: number, time: string): string {
  const [y = 1970, m = 1, d = 1] = today.slice(0, 10).split('-').map(Number)
  return `${new Date(Date.UTC(y, m - 1, d - days)).toISOString().slice(0, 10)}T${time}:00Z`
}

/** The first country of ABROAD that the store neither delivers to nor bills. */
function abroadFor(countries: readonly string[]): (typeof ABROAD)[number] {
  return ABROAD.find((a) => !countries.includes(a.country)) ?? ABROAD[0]!
}

/** Places near the owner: across the US for a US account, else streets of the owner's own town. */
function placesFor(home: OwnerAddress): [string, string, string][] {
  return home.country === 'United States' ? US_PLACES : [[home.city, home.region, home.postalCode]]
}

/**
 * The account's delivery addresses, as of `today` ("YYYY-MM-DD"): its own address
 * first (the default), then the rest. A few were used in the last two weeks, so the
 * picker has a Recent group, and one or two are abroad.
 */
export function sampleAddressBook(owner: AddressBookOwner, countries: readonly string[], today: string): SavedAddress[] {
  const s = seedOf(owner.email)
  const places = placesFor(owner.home)
  const abroad = abroadFor(countries)
  const trade = owner.kind === 'trade'
  const size = trade ? TRADE_BOOK_SIZE : SHOPPER_BOOK_SIZE
  const recent = new Map<number, string>(trade
    ? [[2, daysBefore(today, 2, '16:40')], [9, daysBefore(today, 4, '11:10')], [23, daysBefore(today, 7, '08:30')], [41, daysBefore(today, 11, '15:55')], [64, daysBefore(today, 13, '10:05')]]
    : [[2, daysBefore(today, 3, '18:20')], [5, daysBefore(today, 9, '12:45')]])
  const book: SavedAddress[] = [{
    id: 'addr-1',
    name: trade ? 'Receiving' : owner.name,
    ...(trade && owner.company ? { company: owner.company } : {}),
    ...owner.home,
    isDefault: true,
    lastUsedAt: daysBefore(today, 1, '14:20'),
  }]
  for (let i = 2; i <= size; i++) {
    // Every 50th of a trade book, and the last of a shopper's, is abroad.
    const away = trade ? i % 50 === 25 : i === size
    const [city, region, zip] = places[(s + i * 7) % places.length]!
    const number = 10 + ((s + i * 37) % 4800)
    const street = STREETS[(s + i * 3) % STREETS.length]!
    const person = PEOPLE[(s + i * 5) % PEOPLE.length]!
    book.push({
      id: `addr-${i}`,
      name: trade ? (i % 3 === 0 ? person : SITES[(s + i) % SITES.length]!) : i === 2 ? owner.name : person,
      ...(trade ? { company: CUSTOMERS[(s + i * 7) % CUSTOMERS.length]! } : i === 2 ? { company: 'Work' } : {}),
      line1: away ? `${abroad.street} ${100 + i}` : `${number} ${street}`,
      city: away ? abroad.city : city,
      region: away ? abroad.region : region,
      postalCode: away ? abroad.postalCode : zip,
      country: away ? abroad.country : owner.home.country,
      ...(recent.has(i) ? { lastUsedAt: recent.get(i) } : {}),
    })
  }
  return book
}

/**
 * Where the account's invoices can go, the default first. A trade buyer: its accounts
 * team, a PO box, and an office abroad that the store can't bill. A shopper: home and work.
 */
export function sampleBillingAddresses(owner: AddressBookOwner, countries: readonly string[]): SavedAddress[] {
  const main = owner.billing ?? owner.home
  if (owner.kind === 'shopper') {
    const work = sampleAddressBook(owner, countries, '2026-01-01')[1]!
    return [
      { id: 'bill-1', name: owner.name, ...owner.home, isDefault: true },
      { id: 'bill-2', name: owner.name, company: 'Work', line1: work.line1, city: work.city, region: work.region, postalCode: work.postalCode, country: work.country },
    ]
  }
  const abroad = abroadFor(countries)
  const company = owner.company ?? owner.name
  return [
    { id: 'bill-1', name: 'Accounts payable', company, ...main, isDefault: true },
    { id: 'bill-2', name: owner.name, company, line1: `PO Box ${1000 + (seedOf(owner.email) % 9000)}`, city: main.city, region: main.region, postalCode: main.postalCode, country: main.country },
    { id: 'bill-3', name: 'Accounts', company: `${company} (${abroad.country})`, line1: `${abroad.street} 405`, city: abroad.city, region: abroad.region, postalCode: abroad.postalCode, country: abroad.country },
  ]
}

/** What any other business buyer starts with: the address from their application, to deliver to and to bill. */
export function applicationAddressBook(owner: AddressBookOwner): { delivery: SavedAddress[]; billing: SavedAddress[] } {
  const own = { name: owner.name, ...(owner.company ? { company: owner.company } : {}), isDefault: true }
  return { delivery: [{ id: 'addr-1', ...own, ...owner.home }], billing: [{ id: 'bill-1', ...own, ...(owner.billing ?? owner.home) }] }
}
