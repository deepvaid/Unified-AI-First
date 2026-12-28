import { defineStore } from 'pinia'
import { computed, ref, toRaw, watch } from 'vue'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { CATALOGUE, GEAR_INDEXES } from '@/business/catalogue'
import { CONTACT_COUNT, contactFacts } from '@/business/contacts'
import { localDateKey } from '@/utils/localDate'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { usePlgStore } from '@/stores/usePlg'
import { browserStorage, keepInBrowser } from '@/stores/demoKeep'
import { slotAt } from '@/storefront/demoStorage'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { calendarDay } from '@/utils/displayDate'
import type { Segment, SegmentBuilderModel } from '@/segments/model'
import { canGetText, contactsInOwnSegment, whoFits, type OwnContact } from '@/segments/ownCount'
import { isSampleSegment, seedSegments } from '@/segments/seeds'
import { noteDeleted, readLastDeleted, readSegments, writeSegments } from '@/segments/storage'
import { isTagChanges, packIds, unpackIds, type TagChange } from '@/segments/tagChanges'

// ── Seeded random for deterministic mock data ──────────────────────────────────
function seededRandom(seed: number) {
  let s = seed
  return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646 }
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const ix = Math.floor(rng() * arr.length)
  return arr[ix] as T
}
function pickN<T>(arr: T[], n: number, rng: () => number): T[] {
  const shuffled = [...arr].sort(() => rng() - 0.5)
  return shuffled.slice(0, n)
}

// ── Types ──────────────────────────────────────────────────────────────────────
export interface ContactDetail {
  uid: string
  customFields: { label: string; value: string }[]
  lists: { name: string; type: 'email' | 'sms'; subscribed: boolean }[]
  brands: string[]
  erfm: { rfmGroup: string; engagementLevel: string }
  keywords: string[]
  doNotEmail: boolean
  doNotSms: boolean
  engagement: {
    email: { sends: number; opens: number; clicks: number; bounces: number; openRate: string; clickRate: string; bounceRate: string }
    tickets: { total: number; open: number; solved: number; onHold: number }
  }
  responseRate: { email: string; sms: string }
  idealResponseTime: string
  lifetimeValue: number
  avgLifetimeValue: number
  avgOrders: number
  campaigns: { id: number; name: string; type: 'email' | 'sms'; sentDate: string; statuses: string[] }[]
  orders: { id: string; date: string; total: number; items: number; status: string; paymentStatus: string; fulfillmentStatus: string }[]
  tickets: { id: number; subject: string; status: string; priority: string; date: string; assignee: string }[]
  abandonedCarts: { id: string; date: string; items: { name: string; qty: number; price: number }[]; total: number; recovered: boolean }[]
  timeline: { id: number; type: string; icon: string; color: string; title: string; date: string; statuses: string[] }[]
}

// ── Loyalty (in-store) ──────────────────────────────────────────────────────────
export type LoyaltyTier = 'member' | 'silver' | 'gold' | 'vip'

export const LOYALTY_TIER_LABELS: Record<LoyaltyTier, string> = {
  member: 'Member',
  silver: 'Silver',
  gold: 'Gold',
  vip: 'VIP',
}

/**
 * Present on contacts enrolled in the in-store loyalty programme. A shopper is
 * one contact whether they buy online or at a register — loyalty is an
 * attribute of that contact, not a separate customer record.
 */
export interface ContactLoyalty {
  tier: LoyaltyTier
  points: number
  visits: number
  homeLocationId: string
  memberSince: string
  notes?: string
}

// ── Contact record ──────────────────────────────────────────────────────────────
export interface Contact {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  company: string | null
  location: string
  status: string
  score: number
  tags: string[]
  revenue: string
  orders: number
  lastActive: string
  createdAt: string
  avatarUrl: string
  loyalty?: ContactLoyalty
  /** The account it was made in, when someone signed up for that account; absent on the demo company's. */
  accountId?: string
  // Set by the New Contact form; absent on seeded contacts.
  listId?: number
  optedInEmail?: boolean
  optedInSms?: boolean
  customFields?: Record<string, string | boolean>
  triggerJourneys?: boolean
  doNotEmail?: boolean
  doNotSms?: boolean
}

/** Contacts saved from the register, by account: enough of each to be read back as one. */
function isKeptContacts(value: unknown): value is Record<string, Contact[]> {
  return typeof value === 'object' && value !== null && Object.values(value).every((list) => Array.isArray(list)
    && list.every((c: Partial<Contact> | null) => !!c && typeof c.id === 'number' && typeof c.orders === 'number'
      && [c.firstName, c.lastName, c.email, c.phone, c.revenue, c.status].every((text) => typeof text === 'string') && Array.isArray(c.tags)
      && !!c.loyalty && typeof c.loyalty.points === 'number' && typeof c.loyalty.visits === 'number' && c.loyalty.tier in LOYALTY_TIER_LABELS))
}

/** Contacts a merchant added in an account they signed up for. */
function isOwnContacts(value: unknown): value is Contact[] {
  return Array.isArray(value) && value.every((c: Partial<Contact> | null) => !!c && typeof c.id === 'number' && typeof c.accountId === 'string'
    && [c.firstName, c.lastName, c.email, c.phone, c.revenue, c.status].every((text) => typeof text === 'string') && Array.isArray(c.tags))
}

// ── Segments ──────────────────────────────────────────────────────────────────
// The types and the sample segments live in src/segments/ (pure, node-tested).
export type { Segment, SegmentCriterion, SegmentMatchLogic, SegmentRule } from '@/segments/model'

export const useContactsStore = defineStore('contacts', () => {
  // The people the shop knows: about 54,000, of whom exactly 45,231 are subscribed (who each one is,
  // and what they have bought, is worked out in src/business/contacts.ts). There used to be 62 here
  // beside lists that claimed 45,231 subscribers.
  const seedNow = Date.now()
  const dayKey = (daysAgo: number) => localDateKey(new Date(seedNow - daysAgo * 86_400_000))
  /** Goes up with every tag that is put on a contact or taken off. */
  const tagsTouched = ref(0)
  const contacts = ref<Contact[]>(contactFacts().map((fact): Contact => ({
    id: fact.id,
    firstName: fact.firstName,
    lastName: fact.lastName,
    email: fact.email,
    phone: fact.phone,
    company: fact.company,
    location: fact.location,
    status: fact.status,
    score: fact.score,
    tags: [...fact.tags],
    revenue: fact.revenue.toFixed(2),
    orders: fact.orders,
    lastActive: dayKey(fact.lastActiveDaysAgo),
    createdAt: dayKey(fact.createdDaysAgo),
    avatarUrl: `https://i.pravatar.cc/96?u=contact-${fact.id}`,
  })))

  /** In-store loyalty members, previously a separate POS customer list. */
  const LOYALTY_SEED: Array<{
    name: string
    email: string
    phone: string
    tier: LoyaltyTier
    points: number
    spend: number
    visits: number
    since: string
    homeLocationId: string
    notes?: string
  }> = [
    { name: 'Hannah Cole',   email: 'hannah.cole@example.com',   phone: '+61 412 882 014',   tier: 'gold',   points: 2840, spend: 2843.60, visits: 18, since: '2024-03-12', homeLocationId: 'loc-bondi',     notes: 'Prefers email receipts. Size M in outerwear.' },
    { name: "Liam O'Connor", email: 'liam.oconnor@example.com',  phone: '+61 400 233 871',   tier: 'vip',    points: 6120, spend: 6118.25, visits: 24, since: '2023-11-02', homeLocationId: 'loc-bondi' },
    { name: 'Mia Tan',       email: 'mia.tan@example.com',       phone: '+61 433 190 552',   tier: 'silver', points: 1290, spend: 1287.40, visits: 9,  since: '2024-08-21', homeLocationId: 'loc-bondi' },
    { name: 'Zoe Patel',     email: 'zoe.patel@example.com',     phone: '+61 421 077 309',   tier: 'member', points: 310,  spend: 312.40,  visits: 3,  since: '2025-04-09', homeLocationId: 'loc-bondi' },
    { name: 'Aria Singh',    email: 'aria.singh@example.com',    phone: '+61 402 615 488',   tier: 'gold',   points: 3470, spend: 3468.90, visits: 15, since: '2024-01-28', homeLocationId: 'loc-chadstone', notes: 'Loyalty birthday voucher pending (July).' },
    { name: 'Lucas Chen',    email: 'lucas.chen@example.com',    phone: '+61 415 904 226',   tier: 'member', points: 680,  spend: 684.20,  visits: 5,  since: '2025-01-17', homeLocationId: 'loc-chadstone', notes: 'Exchanged a field jacket, size M for L.' },
    { name: 'Ivy Nguyen',    email: 'ivy.nguyen@example.com',    phone: '+61 438 552 901',   tier: 'silver', points: 1540, spend: 1536.75, visits: 11, since: '2024-06-05', homeLocationId: 'loc-chadstone' },
    { name: 'Henry Adler',   email: 'henry.adler@example.com',   phone: '+1 (212) 555-0184', tier: 'vip',    points: 8930, spend: 8927.10, visits: 22, since: '2023-09-14', homeLocationId: 'loc-soho' },
    { name: 'Maya Diaz',     email: 'maya.diaz@example.com',     phone: '+1 (917) 555-0142', tier: 'gold',   points: 4210, spend: 4212.85, visits: 13, since: '2024-02-23', homeLocationId: 'loc-soho',      notes: 'Stylist appointments first Friday of the month.' },
    { name: 'Owen Castillo', email: 'owen.castillo@example.com', phone: '+1 (646) 555-0117', tier: 'member', points: 450,  spend: 446.00,  visits: 2,  since: '2025-09-30', homeLocationId: 'loc-soho',      notes: 'Refund processed on sneakers — sizing issue.' },
    { name: 'Olivia Tremblay', email: 'olivia.tremblay@example.ca', phone: '+1 (604) 555-0123', tier: 'gold', points: 2215, spend: 2214.60, visits: 12, since: '2024-05-18', homeLocationId: 'loc-robson', notes: 'Emails receipts only — no marketing.' },
    { name: 'Arjun Gill',      email: 'arjun.gill@example.ca',      phone: '+1 (778) 555-0167', tier: 'member', points: 420, spend: 418.90, visits: 4, since: '2025-07-02', homeLocationId: 'loc-robson' },
  ]

  contacts.value.push(
    ...LOYALTY_SEED.map((m, i): Contact => {
      const [firstName = m.name, ...rest] = m.name.split(' ')
      return {
        // After the generated contacts, whose ids run from 1.
        id: CONTACT_COUNT + 1 + i,
        firstName,
        lastName: rest.join(' '),
        email: m.email,
        phone: m.phone,
        company: null,
        location: '—',
        status: 'Subscribed',
        score: Math.min(100, 40 + Math.round(m.visits * 2.2)),
        tags: ['Loyalty'],
        revenue: m.spend.toFixed(2),
        orders: m.visits,
        lastActive: new Date().toISOString().split('T')[0]!,
        createdAt: m.since,
        avatarUrl: `https://i.pravatar.cc/96?u=loyalty-${i + 1}`,
        loyalty: {
          tier: m.tier,
          points: m.points,
          visits: m.visits,
          homeLocationId: m.homeLocationId,
          memberSince: m.since,
          notes: m.notes,
        },
      }
    }),
  )

  /** Contacts enrolled in the in-store loyalty programme. */
  const loyaltyContacts = computed(() => contacts.value.filter((c) => c.loyalty))

  /** Enrol a shopper at the register. */
  function addLoyaltyContact(payload: { name: string; email: string; phone: string; homeLocationId: string }): Contact {
    const [firstName = payload.name, ...rest] = payload.name.split(' ')
    const today = new Date().toISOString().split('T')[0]!
    const contact: Contact = {
      id: contacts.value.reduce((max, c) => Math.max(max, c.id), 0) + 1,
      firstName,
      lastName: rest.join(' '),
      email: payload.email,
      phone: payload.phone,
      company: null,
      location: '—',
      status: 'Subscribed',
      score: 40,
      tags: ['Loyalty'],
      revenue: '0.00',
      orders: 0,
      lastActive: today,
      createdAt: today,
      avatarUrl: `https://i.pravatar.cc/96?u=loyalty-new-${Date.now()}`,
      loyalty: { tier: 'member', points: 0, visits: 0, homeLocationId: payload.homeLocationId, memberSince: today },
    }
    contacts.value.unshift(contact)
    keepMember(contact)
    return contact
  }

  /** Credit a counter sale to a loyalty member: 1 point per dollar. */
  function recordLoyaltyPurchase(contactId: number, amount: number): void {
    const contact = contacts.value.find((c) => c.id === contactId)
    if (!contact?.loyalty) return
    contact.loyalty.points += Math.round(amount)
    contact.loyalty.visits += 1
    contact.orders += 1
    contact.revenue = (parseFloat(contact.revenue) + amount).toFixed(2)
    contact.lastActive = new Date().toISOString().split('T')[0]!
    contact.loyalty.tier = tierFor(parseFloat(contact.revenue))
    keepMember(contact)
  }

  const tierFor = (spend: number): LoyaltyTier => (spend >= 6000 ? 'vip' : spend >= 2500 ? 'gold' : spend >= 1000 ? 'silver' : 'member')

  /** Takes back what a refunded or voided counter sale gave a member: its points and spend. The visit was made. */
  function takeBackLoyalty(contactId: number, amount: number, points: number): void {
    const contact = contacts.value.find((c) => c.id === contactId)
    if (!contact?.loyalty) return
    contact.loyalty.points = Math.max(0, contact.loyalty.points - points)
    contact.revenue = Math.max(0, parseFloat(contact.revenue) - amount).toFixed(2)
    contact.loyalty.tier = tierFor(parseFloat(contact.revenue))
    keepMember(contact)
  }

  const accounts = useAccountsStore()

  // Register sales are kept per account (useCommerce), so the members they changed are too: one who
  // joined at the till, and the points, visits and spend of one who bought there.
  const copyOf = (contact: Contact): Contact => JSON.parse(JSON.stringify(contact)) as Contact
  const sampleMembers = contacts.value.filter((c) => c.loyalty).map(copyOf)
  const memberSlot = slotAt('mp.retail.customers.v1', browserStorage(), isKeptContacts)
  const keptMembers = ref<Record<string, Contact[]>>(memberSlot.load() ?? {})
  const membersHere = (): Contact[] => keptMembers.value[accounts.activeId] ?? []

  /** What each web store order added to its shopper's contact (recordStoreOrder). */
  const storeOrders = new Map<number, { contactId: number; total: number }>()
  /** A member with their store orders added, or taken out: those are counted again on each load, so they are never kept. */
  function withStoreOrders(contact: Contact, sign: 1 | -1): Contact {
    const theirs = [...storeOrders.values()].filter((o) => o.contactId === contact.id)
    if (!theirs.length) return contact
    const spend = theirs.reduce((sum, o) => sum + o.total, 0)
    return { ...contact, orders: contact.orders + sign * theirs.length, revenue: Math.max(0, parseFloat(contact.revenue) + sign * spend).toFixed(2) }
  }

  function keepMember(contact: Contact): void {
    const kept = { ...withStoreOrders(copyOf(contact), -1), tags: tagsBeforeToday(contact) }
    keptMembers.value = { ...keptMembers.value, [accounts.activeId]: [kept, ...membersHere().filter((c) => c.id !== contact.id)] }
  }

  function forgetMembers(ids: number[]): void {
    if (membersHere().some((c) => ids.includes(c.id))) keptMembers.value = { ...keptMembers.value, [accounts.activeId]: membersHere().filter((c) => !ids.includes(c.id)) }
  }

  // Tags put on many contacts at once (`tagContacts`), or taken off. The demo company's contacts are made again on every load:
  // what was changed today is put on them again.
  const today = () => localDateKey(new Date())
  const tagSlot = slotAt('mp.contacts.tag-changes.v1', browserStorage(), isTagChanges)
  const keptToday = (saved: TagChange[] | null) => (saved ?? []).filter(({ day }) => day === today())
  const tagChanges = ref<TagChange[]>(keptToday(tagSlot.load()))
  /** The tags the demo company's contacts came with: who is on its lists does not change with a tag put on or taken off. */
  const firstTags = new Map(toRaw(contacts.value).map(({ id, tags }) => [id, tags]))
  const tagsAtFirst = (contact: Pick<Contact, 'id' | 'tags'>): string[] => firstTags.get(contact.id) ?? contact.tags
  /** Without what was put on or taken off many at once today, which is done again on each load. */
  function tagsBeforeToday(contact: Contact): string[] {
    let tags = [...contact.tags]
    if (accounts.signedUp) return tags
    for (const { account, tag, on, who } of [...tagChanges.value].reverse()) {
      if (!account && unpackIds(who).includes(contact.id)) tags = on ? tags.filter((own) => own !== tag) : [...new Set([...tags, tag])]
    }
    return tags
  }
  function applyTags(changes: readonly TagChange[], forward = true): void {
    const demo = changes.filter(({ account }) => !account)
    if (!demo.length) return
    const byId = new Map(contacts.value.map((contact) => [contact.id, contact]))
    for (const { tag, on, who } of forward ? demo : [...demo].reverse()) {
      for (const id of unpackIds(who)) setTag(byId.get(id), tag, on === forward)
    }
  }
  function setTag(contact: Contact | undefined, tag: string, on: boolean): void {
    if (!contact || contact.tags.includes(tag) === on) return
    contact.tags = on ? [...contact.tags, tag] : contact.tags.filter((own) => own !== tag)
    tagsTouched.value++
  }
  /** How many contacts of the demo company have each tag. Read past the 54,000 contacts themselves, which nothing here has to follow one by one. */
  const tagCounts = computed(() => {
    void [tagsTouched.value, contacts.value.length]
    const counts = new Map<string, number>()
    for (const { tags, accountId } of toRaw(contacts.value)) if (!accountId) for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    return counts
  })
  applyTags(tagChanges.value)
  keepInBrowser(tagSlot, () => tagChanges.value, (saved) => {
    applyTags(tagChanges.value, false)
    tagChanges.value = keptToday(saved)
    applyTags(tagChanges.value)
  })

  /** The account's members as they were left: the samples, and those who joined at the till, newest first. */
  function showMembers(): void {
    const kept = new Map(membersHere().map((c) => [c.id, copyOf(c)]))
    const samples = sampleMembers.map((c) => kept.get(c.id) ?? copyOf(c))
    const joined = [...kept.values()].filter((c) => !sampleMembers.some((sample) => sample.id === c.id)).sort((x, y) => y.id - x.id)
    const counted = (members: Contact[]) => members.map((c) => withStoreOrders(c, 1))
    contacts.value = [...counted(joined), ...contacts.value.filter((c) => !c.loyalty), ...counted(samples)]
    applyTags(tagChanges.value)
  }
  if (membersHere().length) showMembers()
  // At once, before Maropay swaps the account's store orders: a contact they make then gets an id no member here has.
  watch(() => accounts.activeId, showMembers, { flush: 'sync' })
  keepInBrowser(memberSlot, () => keptMembers.value, (saved) => {
    keptMembers.value = saved ?? {}
    showMembers()
  })

  // The contacts a merchant added in an account of their own. What their store orders add is counted again on each load.
  const ownSlot = slotAt('mp.contacts.own.v1', browserStorage(), isOwnContacts)
  const keptOwn = ref<Contact[]>(ownSlot.load() ?? [])
  function showOwn(): void {
    const ids = new Set(keptOwn.value.map((c) => c.id))
    contacts.value = [...keptOwn.value.map((c) => withStoreOrders(copyOf(c), 1)), ...contacts.value.filter((c) => !ids.has(c.id))]
  }
  if (keptOwn.value.length) showOwn()
  keepInBrowser(ownSlot, () => keptOwn.value, (saved) => {
    const gone = new Set(keptOwn.value.map((c) => c.id))
    contacts.value = contacts.value.filter((c) => !gone.has(c.id))
    keptOwn.value = saved ?? []
    showOwn()
  })
  /** After a change to one of them. A shopper an order made is kept from their first change on. */
  function keepOwn(contact: Contact): void {
    if (!contact.accountId) return
    const kept = withStoreOrders(copyOf(contact), -1)
    if (keptOwn.value.some((c) => c.id === contact.id)) keptOwn.value = keptOwn.value.map((c) => (c.id === contact.id ? kept : c))
    else keptOwn.value = [kept, ...keptOwn.value]
    madeByOrder.delete(contact.id)
  }

  // ── The contacts of an account someone signed up for ─────────────────────────
  let records: ReturnType<typeof useAccountRecords> | undefined
  /** Asked for when it is needed: the orders' store reads this one. */
  const here = () => (records ??= useAccountRecords(() => accounts.activeId))

  /** Each with what is on record about them, for the segments. */
  const ownPeople = computed((): OwnContact[] => {
    const ordersOf = new Map<string, OwnContact['orders']>()
    for (const { customer, date, total } of here().orders.value) {
      const email = customer.email.toLowerCase()
      ordersOf.set(email, [...(ordersOf.get(email) ?? []), { date: date.slice(0, 10), total: parseFloat(total) }])
    }
    const listNames = new Map(useCdpEntitiesStore().lists.map((list) => [list.id, list.name]))
    return here().contacts.value.map((c) => {
      const list = c.listId === undefined ? undefined : listNames.get(c.listId)
      return {
        ...c,
        company: c.company ?? undefined,
        createdAt: c.createdAt.slice(0, 10),
        subscribed: c.status === 'Subscribed',
        orders: (c.email && ordersOf.get(c.email.toLowerCase())) || [],
        list: list === undefined ? undefined : { name: list, email: c.optedInEmail ?? !!c.email, sms: c.optedInSms ?? false },
      }
    })
  })

  const inSegment = (segment: Pick<Segment, 'matchLogic' | 'rules' | 'nextGen'>) => contactsInOwnSegment(segment, ownPeople.value, localDateKey(new Date()))
  /** How many contacts of the account on screen a segment holds, counted one by one: for an account someone signed up for. */
  const sizeHere = (segment: Pick<Segment, 'matchLogic' | 'rules' | 'nextGen'>): number => inSegment(segment).length
  /** Which ones, by their number. */
  const idsHere = (segment: Pick<Segment, 'matchLogic' | 'rules' | 'nextGen'>): number[] => (inSegment(segment) as Array<OwnContact & { id: number }>).map(({ id }) => id)
  /** Everyone who fits a description, subscribed or not: for a tag or a file. */
  const whoFitsHere = (model: SegmentBuilderModel): number[] => (whoFits(model, ownPeople.value, localDateKey(new Date())) as Array<OwnContact & { id: number }>).map(({ id }) => id)
  /** How many of them would get a text sent to this segment or list, by its name, or to all contacts. */
  function textsHere(audience: string): number {
    const segment = segmentRows.value.find((s) => s.name === audience)
    const people = segment ? inSegment(segment) : ownPeople.value.filter((c) => c.list?.name === audience || audience === 'All contacts')
    return people.filter(canGetText).length
  }

  // Kept in the browser per account, so an edit survives a reload; the samples on a first visit.
  // An account someone signed up for starts with none.
  const readHere = (): Segment[] => {
    const kept = readSegments(browserStorage(), accounts.activeId)
    return accounts.signedUp ? (kept ?? []).filter((segment) => !isSampleSegment(segment)) : kept ?? seedSegments()
  }
  const segmentRows = ref<Segment[]>(readHere())
  // Sync, so a segment made just after the switch is not saved beside the last account's.
  watch(() => accounts.activeId, () => { segmentRows.value = readHere() }, { flush: 'sync' })
  const keepSegments = () => writeSegments(browserStorage(), accounts.activeId, segmentRows.value)
  /** With so few contacts, a segment of such an account is counted as they come in. */
  const segments = computed((): Segment[] => (accounts.signedUp
    ? segmentRows.value.map((segment) => ({ ...segment, count: sizeHere(segment), lastCalc: localDateKey(new Date()) }))
    : segmentRows.value))

  const statusCount = (status: string) => contacts.value.filter((c) => c.status === status && !c.accountId).length

  const demoLists = ref([
    // Every subscribed contact, counted; its bounces and unsubscribes are the contacts in those states.
    { id: 1, name: 'Master Subscriber List', subscribers: statusCount('Subscribed'), bounced: statusCount('Bounced'), unsubscribed: statusCount('Unsubscribed'), type: 'General', created: '2023-01-15' },
    { id: 2, name: 'Newsletter Opt-in', subscribers: 18432, bounced: 342, unsubscribed: 891, type: 'Newsletter', created: '2023-02-01' },
    { id: 3, name: 'VIP Customer Circle', subscribers: 312, bounced: 4, unsubscribed: 12, type: 'Premium', created: '2023-06-15' },
    { id: 4, name: 'Product Announcement', subscribers: 32891, bounced: 892, unsubscribed: 1432, type: 'Transactional', created: '2023-03-10' },
    { id: 5, name: 'Black Friday 2025', subscribers: 28412, bounced: 412, unsubscribed: 2341, type: 'Campaign', created: '2025-10-01' },
    { id: 6, name: 'Abandoned Cart Recovery', subscribers: 4231, bounced: 89, unsubscribed: 341, type: 'Automation', created: '2023-08-20' },
    { id: 7, name: 'Re-engagement 2024', subscribers: 8912, bounced: 1232, unsubscribed: 3421, type: 'Campaign', created: '2024-01-10' },
    { id: 8, name: 'SMS Marketing List', subscribers: 7892, bounced: 34, unsubscribed: 123, type: 'SMS', created: '2024-03-01' },
  ])
  /** An account someone signed up for has the lists made in it. */
  const lists = computed((): typeof demoLists.value => {
    if (!accounts.signedUp) return demoLists.value
    return useCdpEntitiesStore().lists.map(({ id, name, type, created }) => {
      const on = here().contacts.value.filter((c) => c.listId === id)
      const being = (status: string) => on.filter((c) => c.status === status).length
      return { id, name, subscribers: being('Subscribed'), bounced: being('Bounced'), unsubscribed: being('Unsubscribed'), type, created }
    })
  })

  // ── Getters & Detail Generator ───────────────────────────────────────────────
  function getContactById(id: number) {
    return contacts.value.find(c => c.id === id)
  }

  const _detailCache = new Map<number, ContactDetail>()

  const uidOf = (rng: () => number) => `01J${Array.from({ length: 24 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(rng() * 36)]).join('')}`

  /** What is on record about a contact of an account someone signed up for: no sample history. */
  function ownDetail(contact: Contact): ContactDetail {
    const cdp = useCdpEntitiesStore()
    const list = cdp.lists.find((l) => l.id === contact.listId)
    const subscribed = contact.status === 'Subscribed'
    return {
      uid: uidOf(seededRandom(contact.id * 7919)),
      customFields: Object.entries(contact.customFields ?? {}).map(([name, value]) => ({
        label: cdp.fields.find((f) => f.name === name)?.displayName || name,
        value: typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value,
      })),
      lists: !list ? [] : [
        ...(contact.email ? [{ name: list.name, type: 'email' as const, subscribed: subscribed && contact.optedInEmail !== false }] : []),
        ...(contact.optedInSms ? [{ name: list.name, type: 'sms' as const, subscribed }] : []),
      ],
      brands: list?.brand ? [list.brand] : [],
      erfm: { rfmGroup: '', engagementLevel: '' },
      keywords: [],
      doNotEmail: contact.doNotEmail ?? false,
      doNotSms: contact.doNotSms ?? false,
      engagement: {
        email: { sends: 0, opens: 0, clicks: 0, bounces: 0, openRate: '', clickRate: '', bounceRate: '' },
        tickets: { total: 0, open: 0, solved: 0, onHold: 0 },
      },
      responseRate: { email: '', sms: '' },
      idealResponseTime: '',
      lifetimeValue: parseFloat(contact.revenue) || 0,
      avgLifetimeValue: 0,
      avgOrders: 0,
      campaigns: [],
      orders: [],
      tickets: [],
      abandonedCarts: [],
      timeline: [{ id: 1, type: 'contact_added', icon: 'user', color: 'secondary', title: 'Contact added', date: calendarDay(contact.createdAt), statuses: [] }],
    }
  }

  function getContactDetail(id: number): ContactDetail | undefined {
    const contact = getContactById(id)
    if (!contact) return undefined
    if (accounts.signedUp) return ownDetail(contact)
    if (_detailCache.has(id)) return _detailCache.get(id)!

    const rng = seededRandom(id * 7919)

    // Custom fields
    const customFields = [
      { label: 'Source', value: pick(['Organic', 'Google Ads', 'Facebook', 'Referral', 'Direct', 'Email'], rng) },
      { label: 'Gender', value: pick(['Male', 'Female', 'Not specified'], rng) },
      { label: 'Age Group', value: pick(['18-24', '25-34', '35-44', '45-54', '55+'], rng) },
    ]

    // Lists
    const emailLists = pickN(lists.value, Math.floor(rng() * 3) + 1, rng).map(l => ({
      name: l.name, type: 'email' as const, subscribed: contact.status === 'Subscribed'
    }))
    const smsLists = rng() > 0.5 ? [{ name: 'SMS Marketing List', type: 'sms' as const, subscribed: rng() > 0.3 }] : []
    const contactLists = [...emailLists, ...smsLists]

    // Brands
    const brandPool = ['Scooter Village', 'Village Workshop', 'Village Rewards', 'Village Outlet']
    const brands = rng() > 0.4 ? pickN(brandPool, Math.floor(rng() * 2) + 1, rng) : []

    // eRFM
    const rfmGroups = ['Champions', 'Loyal', 'Potential Loyalist', 'At Risk', 'Hibernating', 'Inactive']
    const engageLevels = ['Highly Engaged', 'Engaged', 'Moderately Engaged', 'Not Engaged']
    const erfm = { rfmGroup: pick(rfmGroups, rng), engagementLevel: pick(engageLevels, rng) }

    // Keywords
    const kwPool = ['discount', 'free shipping', 'new arrivals', 'sale', 'exclusive', 'limited', 'clearance', 'holiday']
    const keywords = rng() > 0.4 ? pickN(kwPool, Math.floor(rng() * 3) + 1, rng) : []

    // Engagement
    const sends = Math.floor(rng() * 400) + 50
    const opens = Math.floor(sends * (rng() * 0.4 + 0.05))
    const clicks = Math.floor(opens * (rng() * 0.3))
    const bounces = Math.floor(sends * rng() * 0.05)
    const ticketTotal = Math.floor(rng() * 12)
    const ticketOpen = Math.floor(rng() * Math.min(ticketTotal, 4))
    const ticketSolved = Math.floor((ticketTotal - ticketOpen) * 0.7)
    const ticketOnHold = ticketTotal - ticketOpen - ticketSolved

    const engagement = {
      email: {
        sends, opens, clicks, bounces,
        openRate: ((opens / sends) * 100).toFixed(1) + '%',
        clickRate: ((clicks / sends) * 100).toFixed(1) + '%',
        bounceRate: ((bounces / sends) * 100).toFixed(1) + '%',
      },
      tickets: { total: ticketTotal, open: ticketOpen, solved: ticketSolved, onHold: ticketOnHold },
    }

    const responseRate = {
      email: (rng() * 0.5 + 0.01).toFixed(2) + '%',
      sms: (rng() * 0.1).toFixed(1) + '%',
    }

    const hours = Math.floor(rng() * 12) + 1
    const mins = Math.floor(rng() * 60)
    const idealResponseTime = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${rng() > 0.5 ? 'AM' : 'PM'} EDT`

    const lifetimeValue = parseFloat(contact.revenue) || Math.floor(rng() * 3000)
    const avgLifetimeValue = 310
    const avgOrders = 8

    // Campaigns
    const campaignNames = [
      'Spring Sale Announcement', 'Weekly Newsletter', 'Abandoned Cart Reminder',
      'VIP Early Access', 'Product Launch', 'Holiday Special', 'Re-engagement',
      'Loyalty Reward', 'Flash Sale Alert', 'Welcome Series', 'Birthday Offer',
      'Back in Stock', 'End of Season Sale', 'Referral Program'
    ]
    const campaignCount = Math.floor(rng() * 8) + 3
    const campaignStatuses = ['Delivered', 'Opened', 'Clicked', 'Re-sent', 'Bounced']
    const campaigns = Array.from({ length: campaignCount }, (_, i) => {
      const daysAgo = Math.floor(rng() * 180) + 1
      const date = new Date(Date.now() - daysAgo * 86400000)
      const numStatuses = Math.floor(rng() * 3) + 1
      return {
        id: i + 1,
        name: pick(campaignNames, rng),
        type: rng() > 0.15 ? 'email' as const : 'sms' as const,
        sentDate: date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) + ' at ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        statuses: pickN(campaignStatuses, numStatuses, rng),
      }
    }).sort((a, b) => b.id - a.id)

    // Orders
    const orderStatuses = ['Completed', 'Processing', 'Pending', 'Cancelled']
    const payStatuses = ['Paid', 'Pending', 'Refunded']
    const fulfillStatuses = ['Fulfilled', 'Unfulfilled', 'Partial']
    const orderCount = contact.orders || Math.floor(rng() * 5)
    const orders = Array.from({ length: orderCount }, (_, i) => {
      const daysAgo = Math.floor(rng() * 365) + 1
      return {
        id: `#MP-${String(10000 + id * 100 + i).slice(-5)}`,
        date: new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }),
        total: parseFloat((rng() * 500 + 15).toFixed(2)),
        items: Math.floor(rng() * 5) + 1,
        status: pick(orderStatuses, rng),
        paymentStatus: pick(payStatuses, rng),
        fulfillmentStatus: pick(fulfillStatuses, rng),
      }
    })

    // Tickets
    const ticketSubjects = ['Order not received', 'Wrong item shipped', 'Refund request', 'Account access issue', 'Billing question', 'Product inquiry', 'Shipping delay', 'Return label needed']
    const ticketStatPick = ['Open', 'Solved', 'On Hold', 'Pending']
    const ticketPriorities = ['High', 'Medium', 'Low']
    const assignees = ['Sarah M.', 'James K.', 'Emily R.', 'David L.', 'Unassigned']
    const tickets = Array.from({ length: Math.min(ticketTotal, 5) }, (_, i) => {
      const daysAgo = Math.floor(rng() * 120) + 1
      return {
        id: 4000 + id * 10 + i,
        subject: pick(ticketSubjects, rng),
        status: pick(ticketStatPick, rng),
        priority: pick(ticketPriorities, rng),
        date: new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }),
        assignee: pick(assignees, rng),
      }
    })

    // Abandoned carts
    // What a shopper leaves in a cart is the shop's own gear, at its prices (src/business/catalogue.ts).
    const cartCount = Math.floor(rng() * 3)
    const abandonedCarts = Array.from({ length: cartCount }, (_, i) => {
      const daysAgo = Math.floor(rng() * 60) + 1
      const numItems = Math.floor(rng() * 3) + 1
      const items = Array.from({ length: numItems }, () => {
        const product = CATALOGUE[pick(GEAR_INDEXES, rng)]!
        return { name: product.name, qty: Math.floor(rng() * 2) + 1, price: product.price }
      })
      return {
        id: `CART-${String(5000 + id * 10 + i).slice(-5)}`,
        date: new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }),
        items,
        total: parseFloat(items.reduce((s, it) => s + it.price * it.qty, 0).toFixed(2)),
        recovered: rng() > 0.7,
      }
    })

    // Timeline
    const timelineTypes = [
      { type: 'email_sent', icon: 'mail', color: 'primary' },
      { type: 'email_opened', icon: 'mail-open', color: 'success' },
      { type: 'order_placed', icon: 'shopping-cart', color: 'warning' },
      { type: 'sms_sent', icon: 'message-circle', color: 'info' },
      { type: 'ticket_created', icon: 'headset', color: 'error' },
      { type: 'tag_added', icon: 'tag', color: 'secondary' },
    ]
    const timelineCount = Math.floor(rng() * 12) + 8
    const timeline = Array.from({ length: timelineCount }, (_, i) => {
      const tt = pick(timelineTypes, rng)
      const daysAgo = Math.floor(rng() * 180) + 1
      const d = new Date(Date.now() - daysAgo * 86400000)
      const titles: Record<string, string[]> = {
        email_sent: campaignNames,
        email_opened: campaignNames,
        order_placed: ['Order placed', 'New purchase'],
        sms_sent: ['SMS Campaign: Flash Sale', 'SMS: Order Update', 'SMS: Welcome'],
        ticket_created: ticketSubjects,
        tag_added: ['Tag "VIP" added', 'Tag "Loyal" added', 'Tag "Re-engagement" added'],
      }
      const actStatuses: Record<string, string[][]> = {
        email_sent: [['Delivered'], ['Delivered', 'Opened'], ['Delivered', 'Opened', 'Clicked']],
        email_opened: [['Opened'], ['Opened', 'Re-sent']],
        order_placed: [['Completed'], ['Processing'], ['Pending']],
        sms_sent: [['Delivered'], ['Delivered', 'Clicked']],
        ticket_created: [['Open'], ['Solved']],
        tag_added: [[]],
      }
      return {
        id: i + 1,
        type: tt.type,
        icon: tt.icon,
        color: tt.color,
        title: pick(titles[tt.type] ?? [''], rng),
        date: d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) + ' at ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        statuses: pick(actStatuses[tt.type] ?? [[]], rng),
      }
    }).sort((a, b) => b.id - a.id)

    // UID
    const uid = uidOf(rng)

    const detail: ContactDetail = {
      uid,
      customFields,
      lists: contactLists,
      brands,
      erfm,
      keywords,
      doNotEmail: false,
      doNotSms: false,
      engagement,
      responseRate,
      idealResponseTime,
      lifetimeValue,
      avgLifetimeValue,
      avgOrders,
      campaigns,
      orders,
      tickets,
      abandonedCarts,
      timeline,
    }

    _detailCache.set(id, detail)
    return detail
  }

  // ── Contact mutations ────────────────────────────────────────────────────────
  function addContact(input: {
    firstName?: string
    lastName?: string
    email?: string
    phone?: string
    company?: string
    tags?: string[]
    status?: string
    listId?: number
    optedInEmail?: boolean
    optedInSms?: boolean
    customFields?: Record<string, string | boolean>
    triggerJourneys?: boolean
  }, options: {
    /** False for a contact the app makes itself (an approved trade buyer's): that is not the merchant adding contacts. */
    onboarding?: boolean
    /** Whose it is, for one the app makes itself: the account of the store it came from, when someone signed up for that account. */
    accountId?: string
  } = {}): Contact {
    const byHand = options.onboarding !== false
    const accountId = byHand && usePlgStore().signedUp(accounts.activeId) ? accounts.activeId : options.accountId
    const id = contacts.value.reduce((max, c) => Math.max(max, c.id), 0) + 1
    const today = new Date().toISOString().slice(0, 10)
    const contact: Contact = {
      id,
      firstName: input.firstName ?? '',
      lastName: input.lastName ?? '',
      email: input.email ?? '',
      phone: input.phone ?? '',
      company: input.company || null,
      location: '—',
      status: input.status ?? 'Subscribed',
      score: 0,
      tags: input.tags ?? [],
      revenue: '0.00',
      orders: 0,
      lastActive: today,
      createdAt: today,
      avatarUrl: `https://i.pravatar.cc/96?u=contact-${id}`,
      listId: input.listId,
      optedInEmail: input.optedInEmail,
      optedInSms: input.optedInSms,
      customFields: input.customFields,
      triggerJourneys: input.triggerJourneys,
      ...(accountId ? { accountId } : {}),
    }
    contacts.value.unshift(contact)
    if (byHand && accountId) keptOwn.value = [copyOf(contact), ...keptOwn.value]
    if (byHand) useOnboardingStore().complete('add-contacts')
    return contact
  }

  function updateContact(id: number, patch: Partial<Omit<Contact, 'id'>>): void {
    const contact = contacts.value.find(c => c.id === id)
    if (!contact) return
    Object.assign(contact, patch)
    if (patch.tags) tagsTouched.value++
    if (contact.loyalty) keepMember(contact)
    keepOwn(contact)
  }

  // ── Shoppers of the web stores ───────────────────────────────────────────────
  // Contacts live for the tab, while a store's checkout orders are kept in the browser and made
  // again on each load (useCommerce createCheckoutOrder). So a shopper's contact follows their
  // orders: made with the first one, or found by email, and gone with the last when an account
  // switch or a reset takes the orders away. `storeOrders` (above) says what each one added.
  /** The contacts made here, each with the earliest order it has. */
  const madeByOrder = new Map<number, number>()

  /** `subscribed`: they ticked the checkout's news and offers box. Buying alone is not consent to marketing. */
  function recordStoreOrder(order: { id: number; date: string; total: string; city: string; accountId?: string; customer: { name: string; email: string } }, subscribed: boolean): void {
    const email = order.customer.email.trim()
    if (!email || storeOrders.has(order.id)) return
    let contact = contacts.value.find((c) => c.email.toLowerCase() === email.toLowerCase())
    if (!contact) {
      contact = getContactById(addContact({ email, status: subscribed ? 'Subscribed' : 'Unsubscribed' }, { onboarding: false, accountId: order.accountId }).id)!
      contact.lastActive = order.date
      madeByOrder.set(contact.id, Infinity)
    }
    // Whichever order comes first: the earliest says who the shopper is, and since when.
    if (order.id < (madeByOrder.get(contact.id) ?? 0)) {
      madeByOrder.set(contact.id, order.id)
      const [firstName = '', ...rest] = order.customer.name.trim().split(/\s+/)
      Object.assign(contact, { firstName, lastName: rest.join(' '), email, location: order.city, createdAt: order.date })
    }
    const total = parseFloat(order.total)
    Object.assign(contact, {
      orders: contact.orders + 1,
      revenue: (parseFloat(contact.revenue) + total).toFixed(2),
      ...(order.date > contact.lastActive ? { lastActive: order.date } : {}),
      ...(subscribed && contact.status === 'Unsubscribed' ? { status: 'Subscribed' } : {}),
    })
    _detailCache.delete(contact.id)
    storeOrders.set(order.id, { contactId: contact.id, total })
  }

  function forgetStoreOrder(orderId: number): void {
    const counted = storeOrders.get(orderId)
    if (!counted) return
    storeOrders.delete(orderId)
    const contact = getContactById(counted.contactId)
    if (!contact) return
    Object.assign(contact, { orders: contact.orders - 1, revenue: (parseFloat(contact.revenue) - counted.total).toFixed(2) })
    _detailCache.delete(contact.id)
    // A tag was put there by the merchant, or by a business account: that contact stays.
    if (contact.orders === 0 && !contact.tags.length && madeByOrder.delete(contact.id)) deleteContact(contact.id)
  }

  function deleteContact(id: number): void {
    const ix = contacts.value.findIndex(c => c.id === id)
    if (ix !== -1) contacts.value.splice(ix, 1)
    forgetKept([id])
  }

  function forgetKept(ids: number[]): void {
    forgetMembers(ids)
    if (keptOwn.value.some((c) => ids.includes(c.id))) keptOwn.value = keptOwn.value.filter((c) => !ids.includes(c.id))
  }

  /** Everyone an account brought in, once the account is gone. */
  function forgetAccount(accountId: string): void {
    deleteContacts(contacts.value.filter((c) => c.accountId === accountId).map((c) => c.id))
  }

  function deleteContacts(ids: number[]): void {
    contacts.value = contacts.value.filter(c => !ids.includes(c.id))
    forgetKept(ids)
  }

  function addContactTags(id: number, newTags: string[]): void {
    const contact = contacts.value.find(c => c.id === id)
    if (!contact) return
    for (const tag of newTags) if (tag) setTag(contact, tag, true)
    keepOwn(contact)
  }

  /** Puts a tag on these contacts, or takes it off. What it really changed, so that it can be taken back; null when nothing was. */
  function tagContacts(ids: readonly number[], tag: string, on: boolean, isNew = false): TagChange | null {
    const wanted = new Set(ids)
    const changed = contacts.value.filter((contact) => wanted.has(contact.id) && contact.tags.includes(tag) !== on)
    if (!changed.length) return null
    for (const contact of changed) {
      setTag(contact, tag, on)
      keepOwn(contact)
    }
    const change: TagChange = {
      id: `${Date.now().toString(36)}-${tagChanges.value.length}`, account: accounts.signedUp ? accounts.activeId : '', tag, on, day: today(),
      who: packIds(changed.map(({ id }) => id)), count: changed.length, ...(isNew ? { isNew: true as const } : {}),
    }
    tagChanges.value = [...keptToday(tagChanges.value), change]
    return change
  }
  /**
   * Takes such a change back, from the contacts it changed and no other: from how many. 'later' when the same tag was changed
   * the other way since, on some of them: that one has to be taken back first. 'gone' when it was taken back already, or its
   * day is over.
   */
  function takeBackTags(changeId: string): number | 'later' | 'gone' {
    const here = accounts.signedUp ? accounts.activeId : ''
    const at = tagChanges.value.findIndex(({ id, account }) => id === changeId && account === here)
    const change = tagChanges.value[at]
    if (!change) return 'gone'
    const wanted = new Set(unpackIds(change.who))
    if (tagChanges.value.slice(at + 1).some(({ account, tag, on, who }) => account === here && tag === change.tag && on !== change.on && unpackIds(who).some((id) => wanted.has(id)))) return 'later'
    const changed = contacts.value.filter(({ id, tags }) => wanted.has(id) && tags.includes(change.tag) === change.on)
    tagChanges.value = tagChanges.value.filter(({ id }) => id !== changeId)
    for (const contact of changed) {
      setTag(contact, change.tag, !change.on)
      keepOwn(contact)
    }
    return changed.length
  }
  /** Another name for a tag of the demo company, or none any more: its contacts follow, as those of an account of one's own do. */
  function renameTag(from: string, to?: string): void {
    for (const contact of toRaw(contacts.value)) {
      if (!contact.accountId && contact.tags.includes(from)) contact.tags = [...new Set(contact.tags.flatMap((tag) => (tag !== from ? [tag] : to ? [to] : [])))]
    }
    tagsTouched.value++
  }

  // ── Segment mutations ────────────────────────────────────────────────────────
  function addSegment(input: Omit<Segment, 'id' | 'lastCalc'>): Segment {
    const deleted = accounts.signedUp ? readLastDeleted(browserStorage(), accounts.activeId) : 0
    const id = segmentRows.value.reduce((max, s) => Math.max(max, s.id), deleted) + 1
    const segment: Segment = { ...input, id, lastCalc: new Date().toISOString().slice(0, 10) }
    segmentRows.value.unshift(segment)
    keepSegments()
    return segment
  }

  function updateSegment(id: number, patch: Partial<Omit<Segment, 'id'>>): void {
    const segment = segmentRows.value.find(s => s.id === id)
    if (!segment) return
    Object.assign(segment, patch)
    keepSegments()
  }

  function deleteSegment(id: number): void {
    const ix = segmentRows.value.findIndex(s => s.id === id)
    if (ix === -1) return
    segmentRows.value.splice(ix, 1)
    if (accounts.signedUp) noteDeleted(browserStorage(), accounts.activeId, id)
    keepSegments()
  }

  function recalcSegment(id: number): void {
    updateSegment(id, { lastCalc: new Date().toISOString().slice(0, 10) })
  }

  return {
    contacts,
    loyaltyContacts,
    addLoyaltyContact,
    recordLoyaltyPurchase,
    takeBackLoyalty,
    segments,
    sizeHere,
    idsHere,
    whoFitsHere,
    textsHere,
    lists,
    getContactById,
    getContactDetail,
    addContact,
    updateContact,
    recordStoreOrder,
    forgetStoreOrder,
    deleteContact,
    deleteContacts,
    forgetAccount,
    addContactTags,
    tagContacts,
    takeBackTags,
    tagChanges,
    tagCounts,
    tagsAtFirst,
    renameTag,
    addSegment,
    updateSegment,
    deleteSegment,
    recalcSegment,
  }
})
