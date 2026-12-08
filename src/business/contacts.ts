// The people Scooter Village knows: one contact per index, worked out from the index alone, so the
// same person is the same on every load and a single contact can be built without the other 53,999.
// The store (useContacts) turns each fact into a contact (dates from days ago, avatar, detail).
//
// The app used to hold 62 contacts beside lists that claimed 45,231 subscribers. The count here is
// the profile's, and exactly BUSINESS.subscribers of them are subscribed.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/business/).

import { BUSINESS } from './profile.ts'
import { webOrderFacts } from './orders.ts'
import { seeded } from './random.ts'

export type ContactStatus = 'Subscribed' | 'Unsubscribed' | 'Bounced' | 'Spam'

export interface ContactFact {
  /** 1 upward. */
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  company: string | null
  location: string
  status: ContactStatus
  /** Engagement score, 0–99. */
  score: number
  tags: string[]
  /** Lifetime orders and spend in dollars; most contacts have signed up but not bought. */
  orders: number
  revenue: number
  /** Days since the contact was created, and since they last opened, clicked or bought. */
  createdDaysAgo: number
  lastActiveDaysAgo: number
}

const FIRST_NAMES = [
  'James', 'Sofia', 'Liam', 'Emma', 'Noah', 'Olivia', 'Ethan', 'Ava', 'Mason', 'Isabella', 'Logan', 'Mia', 'Lucas', 'Charlotte', 'Aiden', 'Amelia',
  'Jackson', 'Harper', 'Sebastian', 'Evelyn', 'Mateo', 'Abigail', 'Jack', 'Emily', 'Owen', 'Ella', 'Theodore', 'Scarlett', 'Henry', 'Grace', 'Daniel', 'Chloe',
  'Samuel', 'Zoe', 'Leo', 'Nora', 'Julian', 'Lily', 'Ezra', 'Hannah', 'Isaac', 'Aria', 'Caleb', 'Layla', 'Nathan', 'Riley', 'Eli', 'Stella',
  'Aaron', 'Maya', 'Miles', 'Violet', 'Adrian', 'Naomi', 'Dylan', 'Elena', 'Gabriel', 'Ruby', 'Marcus', 'Alice', 'Victor', 'Clara', 'Omar', 'Priya',
  'Diego', 'Leah', 'Kai', 'Sadie', 'Felix', 'Ivy', 'Jonah', 'Anna', 'Rafael', 'Mila', 'Hugo', 'Tessa', 'Andre', 'Camila', 'Wesley', 'Jade',
  'Malik', 'Freya', 'Tobias', 'Lucia', 'Simon', 'Nina', 'Peter', 'Rosa', 'Kenji', 'Amara', 'Callum', 'Bianca', 'Ravi', 'Thea', 'Jorge', 'Willa',
]
const LAST_NAMES = [
  'Anderson', 'Thompson', 'Martinez', 'Johnson', 'Williams', 'Brown', 'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor', 'Jackson', 'White', 'Harris', 'Martin', 'Garcia',
  'Robinson', 'Clark', 'Lewis', 'Lee', 'Walker', 'Hall', 'Allen', 'Young', 'Hernandez', 'King', 'Wright', 'Lopez', 'Hill', 'Scott', 'Green', 'Adams',
  'Baker', 'Gonzalez', 'Nelson', 'Carter', 'Mitchell', 'Perez', 'Roberts', 'Turner', 'Phillips', 'Campbell', 'Parker', 'Evans', 'Edwards', 'Collins', 'Stewart', 'Sanchez',
  'Morris', 'Rogers', 'Reed', 'Cook', 'Morgan', 'Bell', 'Murphy', 'Bailey', 'Rivera', 'Cooper', 'Richardson', 'Cox', 'Howard', 'Ward', 'Torres', 'Peterson',
  'Gray', 'Ramirez', 'James', 'Watson', 'Brooks', 'Kelly', 'Sanders', 'Price', 'Bennett', 'Wood', 'Barnes', 'Ross', 'Henderson', 'Coleman', 'Jenkins', 'Perry',
  'Powell', 'Long', 'Patterson', 'Hughes', 'Flores', 'Washington', 'Butler', 'Simmons', 'Foster', 'Bryant', 'Alexander', 'Russell', 'Griffin', 'Diaz', 'Hayes', 'Myers',
  'Ford', 'Hamilton', 'Graham', 'Sullivan', 'Wallace', 'Woods', 'Cole', 'West', 'Jordan', 'Owens', 'Reynolds', 'Fisher', 'Ellis', 'Harrison', 'Gibson', 'Patel',
  'Nguyen', 'Kim', 'Chen', 'Singh', 'Khan', 'Tran', 'Shah', 'Park',
]
/** Where a contact's mail goes: mostly the big free providers, as a shop's customers' does. */
const DOMAINS: readonly [domain: string, share: number][] = [
  ['gmail.com', 0.46], ['yahoo.com', 0.14], ['outlook.com', 0.12], ['icloud.com', 0.1], ['hotmail.com', 0.08], ['aol.com', 0.04], ['proton.me', 0.03], ['comcast.net', 0.03],
]
const CITIES = [
  'San Francisco, CA', 'New York, NY', 'Austin, TX', 'Chicago, IL', 'Seattle, WA', 'Miami, FL', 'Boston, MA', 'Denver, CO', 'Los Angeles, CA', 'Phoenix, AZ',
  'Portland, OR', 'Atlanta, GA', 'San Diego, CA', 'Minneapolis, MN', 'Washington, DC', 'Philadelphia, PA', 'Nashville, TN', 'Salt Lake City, UT', 'Oakland, CA', 'Brooklyn, NY',
]
const COMPANIES = ['Brightside Couriers', 'Harbor Coffee Co.', 'Pedal Post Delivery', 'Citywide Property Group', 'Greenline Tours', 'Campus Housing Office']
const TAG_SETS: readonly string[][] = [['VIP', 'Loyal'], ['Newsletter'], ['Sale Buyer'], ['Referral'], ['High Value'], [], ['Re-engagement'], ['Commuter'], ['Churned'], ['New'], [], ['E-Bike Owner']]

/**
 * The 30 shoppers who placed the store's 60 original orders (the first order of the day `d` days ago
 * is by shopper d % 30). They are the first 30 contacts, so an order, its ticket and its contact are
 * one person. Sofia Thompson, Liam Martinez and Emma Johnson have support tickets under these names.
 */
export const FIRST_SHOPPERS: readonly (readonly [first: string, last: string])[] = [
  ['James', 'Anderson'], ['Sofia', 'Thompson'], ['Liam', 'Martinez'], ['Emma', 'Johnson'], ['Noah', 'Williams'], ['Olivia', 'Brown'],
  ['Ethan', 'Davis'], ['Ava', 'Miller'], ['Mason', 'Wilson'], ['Isabella', 'Moore'], ['Logan', 'Taylor'], ['Mia', 'Jackson'],
  ['Lucas', 'White'], ['Charlotte', 'Harris'], ['Aiden', 'Martin'], ['Amelia', 'Garcia'], ['Jackson', 'Thompson'], ['Harper', 'Robinson'],
  ['Sebastian', 'Clark'], ['Evelyn', 'Lewis'], ['Mateo', 'Lee'], ['Abigail', 'Walker'], ['Jack', 'Hall'], ['Emily', 'Allen'],
  ['Owen', 'Young'], ['Ella', 'Hernandez'], ['Theodore', 'King'], ['Scarlett', 'Wright'], ['Henry', 'Lopez'], ['Grace', 'Hill'],
]

/**
 * The contacts the app had before there were 54,000 of them, in the places they have always been
 * (contact 1 is still James Anderson), then the three support-desk customers who were on no list.
 */
const KNOWN_PEOPLE: readonly (readonly [first: string, last: string, email?: string])[] = [
  ...FIRST_SHOPPERS,
  ['Alexander', 'Green'], ['Chloe', 'Adams'], ['Benjamin', 'Baker'], ['Zoe', 'Gonzalez'], ['William', 'Nelson'], ['Penelope', 'Carter'],
  ['Daniel', 'Mitchell'], ['Lily', 'Perez'], ['Michael', 'Roberts'], ['Victoria', 'Turner'], ['David', 'Phillips'], ['Aurora', 'Campbell'],
  ['Joseph', 'Parker'], ['Nora', 'Evans'], ['Samuel', 'Edwards'], ['Hannah', 'Collins'], ['Carter', 'Stewart'], ['Stella', 'Sanchez'],
  ['Ryan', 'Morris'], ['Leah', 'Rogers'],
  ['Rohan', 'Bhatia', 'rohan.bhatia@example.com'], ['Laura', 'Anderson', 'laura.anderson@example.com'], ['Abhinav', 'Marla', 'abhinav.marla@example.com'],
]

/** Of the contacts who are not subscribed: these many unsubscribed, these many bounced, the rest complained. */
const UNSUBSCRIBED = 6900
/** The "Bounced Emails" segment counts 1,243; this is those contacts. */
const BOUNCED = 1243

/** A step that visits every index once before repeating, so neighbours in the list do not look alike. */
const SCATTER = 7919

/** How many contacts there are. */
export const CONTACT_COUNT = BUSINESS.contacts

/**
 * The contact at `index` (0 to CONTACT_COUNT − 1). Exactly BUSINESS.subscribers are Subscribed: the
 * Master Subscriber List is those contacts, counted, not a figure typed beside them.
 */
export function contactFact(index: number): ContactFact {
  // Every index maps to a different slot; the slot decides the name and the status.
  const slot = (index * SCATTER) % CONTACT_COUNT
  const next = seeded(index * 104729 + 17)
  const firstName = FIRST_NAMES[slot % FIRST_NAMES.length]!
  const lastName = LAST_NAMES[Math.floor(slot / FIRST_NAMES.length) % LAST_NAMES.length]!
  // The same name comes round again after every FIRST × LAST slots; a number keeps the address unique.
  const again = Math.floor(slot / (FIRST_NAMES.length * LAST_NAMES.length))

  let share = next()
  let domain = DOMAINS[0]![0]
  for (const [name, weight] of DOMAINS) {
    domain = name
    share -= weight
    if (share <= 0) break
  }

  const status: ContactStatus = slot < BUSINESS.subscribers ? 'Subscribed'
    : slot < BUSINESS.subscribers + UNSUBSCRIBED ? 'Unsubscribed'
      : slot < BUSINESS.subscribers + UNSUBSCRIBED + BOUNCED ? 'Bounced' : 'Spam'

  // More people joined recently than long ago: about four years of history, densest near today.
  // (The power puts about 2,300 of them in the last 30 days, the size of "New Signups - 30 Days".)
  const createdDaysAgo = Math.floor(1460 * next() ** 1.238)
  const active = status === 'Subscribed' ? next() ** 2 : 0.4 + next() * 0.6
  const lastActiveDaysAgo = Math.min(createdDaysAgo, Math.floor(createdDaysAgo * active))

  // A little over a third have bought; a subscriber is likelier to have.
  const buyer = next() < (status === 'Subscribed' ? 0.42 : 0.12)
  const orders = buyer ? 1 + Math.floor(next() ** 2.4 * 14) : 0
  const revenue = buyer ? Math.round(orders * (60 + next() * 260) * 100) / 100 : 0

  const known = KNOWN_PEOPLE[index]
  return {
    id: index + 1,
    firstName: known?.[0] ?? firstName,
    lastName: known?.[1] ?? lastName,
    // A known person's address is the one their orders and tickets carry.
    email: known ? (known[2] ?? `${known[0]}.${known[1]}@email.com`.toLowerCase()) : `${firstName}.${lastName}${again ? again + 1 : ''}@${domain}`.toLowerCase(),
    phone: `+1 (${200 + Math.floor(next() * 780)}) ${200 + Math.floor(next() * 780)}-${String(1000 + Math.floor(next() * 9000))}`,
    company: next() < 0.1 ? COMPANIES[Math.floor(next() * COMPANIES.length)]! : null,
    location: CITIES[Math.floor(next() * CITIES.length)]!,
    status,
    score: status === 'Subscribed' ? 20 + Math.floor(next() * 80) : Math.floor(next() * 35),
    tags: TAG_SETS[Math.floor(next() * TAG_SETS.length)]!,
    orders,
    revenue,
    createdDaysAgo,
    lastActiveDaysAgo,
  }
}

/**
 * Every contact, with what their web orders of the last 60 days add to the history above: someone who
 * ordered last week has at least that order, was active that day, and was a contact before it.
 * Built once: about 54,000 small objects.
 */
let built: ContactFact[] | null = null
export function contactFacts(): readonly ContactFact[] {
  if (built) return built
  const all = Array.from({ length: CONTACT_COUNT }, (_, index) => contactFact(index))
  for (const order of webOrderFacts()) {
    // The 60 original orders are by the first shoppers (and three by Rohan and one by Laura, by name
    // in the store); the rest carry the contact who placed them.
    const contact = all[order.customer ?? order.daysAgo % FIRST_SHOPPERS.length]
    if (!contact) continue
    contact.orders += 1
    contact.revenue = Math.round((contact.revenue + order.total) * 100) / 100
    contact.lastActiveDaysAgo = Math.min(contact.lastActiveDaysAgo, order.daysAgo)
    contact.createdDaysAgo = Math.max(contact.createdDaysAgo, order.daysAgo)
  }
  built = all
  return built
}
