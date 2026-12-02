// The people Scooter Village knows: one contact per index, worked out from the index alone, so the
// same person is the same on every load and a single contact can be built without the other 53,999.
// The store (useContacts) turns each fact into a contact (dates from days ago, avatar, detail).
//
// The app used to hold 62 contacts beside lists that claimed 45,231 subscribers. The count here is
// the profile's, and exactly BUSINESS.subscribers of them are subscribed.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/business/).

import { BUSINESS } from './profile.ts'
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
    : slot < BUSINESS.subscribers + 5300 ? 'Unsubscribed'
      : slot < BUSINESS.subscribers + 7500 ? 'Bounced' : 'Spam'

  // More people joined recently than long ago: about four years of history, densest near today.
  const createdDaysAgo = Math.floor(1460 * next() ** 1.15)
  const active = status === 'Subscribed' ? next() ** 2 : 0.4 + next() * 0.6
  const lastActiveDaysAgo = Math.min(createdDaysAgo, Math.floor(createdDaysAgo * active))

  // A little over a third have bought; a subscriber is likelier to have.
  const buyer = next() < (status === 'Subscribed' ? 0.42 : 0.12)
  const orders = buyer ? 1 + Math.floor(next() ** 2.4 * 14) : 0
  const revenue = buyer ? Math.round(orders * (60 + next() * 260) * 100) / 100 : 0

  return {
    id: index + 1,
    firstName,
    lastName,
    email: `${firstName}.${lastName}${again ? again + 1 : ''}@${domain}`.toLowerCase(),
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

/** Every contact. Built once: about 54,000 small objects. */
let built: ContactFact[] | null = null
export function contactFacts(): readonly ContactFact[] {
  built ??= Array.from({ length: CONTACT_COUNT }, (_, index) => contactFact(index))
  return built
}
