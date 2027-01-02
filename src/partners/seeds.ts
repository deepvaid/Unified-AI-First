// The portal's sample partners: four made-up companies you can sign in as, one for each kind of partner and
// one that has just joined, with their apps, profile and referrals. Dated from today, so nothing looks
// abandoned. The partners that only fill the app store and the directory are in seedsOthers.ts.
// The stores in the reviews are this prototype's own demo stores. Pure, see model.ts.

import { localDateKey } from '../utils/localDate.ts'
import { freezeApp } from './approvals.ts'
import type { PartnerApp } from './apps.ts'
import { NO_ACCESS } from './apps.ts'
import type { PartnerCompany } from './model.ts'
import type { ProfileFields } from './profile.ts'
import { withLogo, withPicture } from './pictures.ts'
import { newProfile } from './profile.ts'
import type { CompanyRecord, CompanyWork } from './seedKit.ts'
import { seedKit } from './seedKit.ts'
import { seedApprovals, seedOffice } from './seedsOffice.ts'
import { suspend, tellPartnerFixed } from './suspension.ts'
import { OTHER_PARTNERS, otherRecord } from './seedsOthers.ts'

const withLogos = (companies: PartnerCompany[]): PartnerCompany[] => companies.map((one) => ({ ...one, look: { ...one.look, logo: `/partners/companies/${one.id}.svg` } }))

/** The ones the prototype signs in as. */
export const PARTNER_COMPANIES: PartnerCompany[] = withLogos([
  { id: 'quillmark', name: 'Quillmark Labs', types: ['app', 'agency'], tier: 'Premier', since: 2023, look: { hue: 'violet', initials: 'QL' } },
  { id: 'fennimoor', name: 'Fennimoor Studio', types: ['agency'], tier: 'Plus', since: 2024, look: { hue: 'orange', initials: 'FS' } },
  { id: 'pennant-rye', name: 'Pennant & Rye Advisory', types: ['advisor'], tier: 'Select', since: 2025, look: { hue: 'green', initials: 'PR' } },
  { id: 'dovetide', name: 'Dovetide Apps', types: ['app'], tier: 'Select', since: 2026, look: { hue: 'sky', initials: 'DA' } },
])

/** Every partner Maropost has, each with its logo (scripts/partner-pictures/). */
export const ALL_PARTNERS: PartnerCompany[] = [...PARTNER_COMPANIES, ...withLogos(OTHER_PARTNERS)]

/** What two people decided before, or one could not wait with, has happened already. */
export function seedRecord(companyId: string, today: Date): CompanyRecord {
  const [work, office] = [seedWork(companyId, today), seedOffice(companyId, today)]
  const first: CompanyRecord = { ...work, ...office, apps: work.apps.map((app) => ({ ...app, look: withLogo(app.id, app.look) })), themes: office.themes.map(withPicture) }
  const done = seedApprovals(today).filter((one) => one.companyId === companyId && (one.urgent || one.answer?.as === 'Approved'))
  const record = done.reduce((was, one): CompanyRecord => {
    const on = one.answer?.on ?? one.on
    return one.what === 'suspend' ? suspend(was, one, on) : one.what === 'freeze' ? { ...was, apps: was.apps.map((app) => (app.id === one.appId ? freezeApp(app, one, on) : app)) } : was
  }, first)
  const fixed = localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3))
  return companyId === 'stonecrop' ? tellPartnerFixed(record, 'We took both stores out.', fixed) : record
}

function seedWork(companyId: string, today: Date): CompanyWork {
  const others = otherRecord(companyId, today)
  if (others) return others
  const { ago, review, events, referral, listed: inDirectory } = seedKit(companyId, today)

  if (companyId === 'quillmark') {
    const support = { supportEmail: 'help@quillmark.example', privacyUrl: 'https://quillmark.example/privacy' }
    const apps: PartnerApp[] = [
      {
        ...support,
        id: '1042',
        name: 'Slotwise Delivery',
        category: 'Shipping and delivery',
        look: { hue: 'blue', icon: 'calendar-clock' },
        summary: 'Let shoppers pick a delivery day and time at checkout',
        description: 'Slotwise adds a delivery calendar to your checkout. You set the days you deliver, how many orders fit in each slot and how much notice you need. Shoppers see only the slots that are still free, and the one they choose is printed on the packing slip.',
        features: ['A delivery calendar at checkout', 'A limit on orders for each slot', 'Cut-off times and days off', 'The chosen slot on every packing slip'],
        pictures: ['art:calendar', 'art:list'],
        plans: [
          { id: 'starter', name: 'Starter', price: 19, includes: 'One location, up to 300 orders a month' },
          { id: 'growth', name: 'Growth', price: 49, includes: 'Every location, any number of orders' },
        ],
        docsUrl: 'https://quillmark.example/slotwise/set-up',
        access: { ...NO_ACCESS, products: 'view', orders: 'edit', storefront: 'edit' },
        status: 'Live',
        events: events([441, 'Draft', 'App added'], [425, 'Submitted', 'Sent for review'], [424, 'In review'], [421, 'Approved'], [420, 'Live', 'Listed in the app store']),
        requests: [],
        seen: [],
        keyVersion: 1,
        stores: {
          starter: [52, 58, 63, 70, 76, 83, 88, 95, 101, 107, 113, 118],
          growth: [11, 13, 14, 17, 19, 22, 25, 28, 31, 35, 38, 41],
        },
        reviews: [
          review('Lumos Home', 5, 6, 'Large furniture needs a day someone is home. Missed deliveries have nearly stopped since we added this.'),
          review('Hallonvik Candy', 3, 11, 'Works well, but I could not find how to close a single day. I had to ask support.'),
          review('Aurora Outdoor', 5, 24, 'Set up in an afternoon. The slot on the packing slip saves our warehouse a lot of questions.', 'Thank you! Slots on picking lists are next.'),
          review('Daybloom', 4, 39, 'Good app. I would like different slots for each country.', 'Slots by country are on our list for spring.'),
          review('Northfold', 5, 63, 'Shoppers use it more than we expected, and we get fewer “where is my order” emails.'),
          review('Vitaheal', 5, 92, 'Does one thing and does it well.'),
          review('Torqline Auto Parts', 4, 128, 'Handy for heavy parts. Support answered the same day.', 'Glad it helps. Thanks for the kind words.'),
        ],
      },
      {
        ...support,
        id: '1043',
        name: 'Giftwell Notes',
        category: 'Orders and returns',
        look: { hue: 'violet', icon: 'gift' },
        summary: 'Gift messages and wrapping, added in the cart',
        description: 'Giftwell lets a shopper add a message and gift wrapping to any item in the cart. The message goes on a printed card with the order, and wrapping can be free or cost what you choose. Prices are left off the packing slip of a gift.',
        features: ['A message for each item', 'Wrapping, free or at your price', 'Printed gift cards', 'Packing slips without prices'],
        pictures: ['art:note', 'art:settings'],
        plans: [
          { id: 'free', name: 'Free', price: 0, includes: 'Messages on up to 20 orders a month' },
          { id: 'plus', name: 'Plus', price: 9, includes: 'Messages and wrapping on every order' },
        ],
        docsUrl: 'https://quillmark.example/giftwell/set-up',
        access: { ...NO_ACCESS, orders: 'edit', storefront: 'edit' },
        status: 'Live',
        events: events([232, 'Draft', 'App added'], [210, 'Submitted', 'Sent for review'], [209, 'In review'], [206, 'Approved'], [205, 'Live', 'Listed in the app store']),
        requests: [],
        seen: [],
        keyVersion: 1,
        stores: {
          free: [0, 0, 0, 0, 0, 24, 61, 98, 132, 167, 198, 226],
          plus: [0, 0, 0, 0, 0, 6, 17, 33, 48, 66, 81, 96],
        },
        reviews: [
          review('Hallonvik Candy', 5, 9, 'December without it would have been chaos. The printed cards look lovely.'),
          review('Lumos Home', 2, 15, 'The message was cut off on the printed card when it was longer than three lines.'),
          review('Daybloom', 5, 33, 'Simple and free to start with. We moved to Plus after two weeks.'),
          review('Northfold', 4, 71, 'Nice app. Wrapping by collection would make it perfect.', 'Good idea, thank you. We are looking into it.'),
          review('Aurora Outdoor', 5, 110, 'Exactly what we needed for the holidays.'),
        ],
      },
      {
        ...support,
        id: '1044',
        name: 'Packline Labels',
        category: 'Shipping and delivery',
        look: { hue: 'orange', icon: 'printer' },
        summary: 'Print a day’s shipping labels in one go',
        description: 'Packline gathers the orders that are ready to ship and prints their labels in the order you pack them. It works with the label printers most warehouses already have, and marks each order as shipped once its label is printed.',
        features: ['Labels for a whole day at once', 'Sorted by shelf or by carrier', 'Marks orders as shipped'],
        pictures: ['art:label', 'art:list'],
        plans: [{ id: 'standard', name: 'Standard', price: 29, includes: 'Any number of labels, two printers' }],
        docsUrl: 'https://quillmark.example/packline/set-up',
        access: { ...NO_ACCESS, orders: 'edit', inventory: 'view' },
        status: 'Approved',
        events: events([48, 'Draft', 'App added'], [6, 'Submitted', 'Sent for review'], [5, 'In review'], [2, 'Approved', 'Tested in a sandbox store. Ready for the app store.']),
        requests: [],
        seen: [],
        keyVersion: 1,
        stores: {},
        reviews: [],
      },
      {
        ...support,
        id: '1045',
        name: 'Tallyback Returns',
        category: 'Orders and returns',
        look: { hue: 'green', icon: 'undo-2' },
        summary: 'A returns page where shoppers start a return themselves',
        description: 'Tallyback gives your store a returns page. A shopper finds the order, says what is coming back and why, and gets a label. You decide what can be returned, for how long, and whether the money goes back to the card or to store credit.',
        features: ['A returns page in your store’s look', 'Return labels by email', 'Refund or store credit', 'A list of why things come back'],
        pictures: ['art:list', 'art:chart'],
        plans: [
          { id: 'basic', name: 'Basic', price: 15, includes: 'Up to 50 returns a month' },
          { id: 'pro', name: 'Pro', price: 39, includes: 'Any number of returns, store credit' },
        ],
        docsUrl: 'https://quillmark.example/tallyback/set-up',
        access: { ...NO_ACCESS, products: 'view', orders: 'edit', customers: 'view' },
        status: 'In review',
        events: events([31, 'Draft', 'App added'], [3, 'Submitted', 'Sent for review'], [2, 'In review', 'A person is testing it in a sandbox store']),
        requests: [],
        seen: [],
        keyVersion: 2,
        stores: {},
        reviews: [],
      },
      {
        ...support,
        id: '1046',
        name: 'Fitline Sizes',
        category: 'Product pages',
        look: { hue: 'amber', icon: 'ruler' },
        summary: 'Size advice on product pages, from your own size charts',
        description: 'Fitline asks a shopper two short questions and suggests a size from the chart you already have. It learns from returns: when a size keeps coming back as too small, it says so on the product page.',
        features: ['Two questions, one suggested size', 'Uses your own size charts', 'Warns when an item runs small'],
        pictures: ['art:sizes', 'art:list'],
        plans: [{ id: 'standard', name: 'Standard', price: 25, includes: 'Any number of products' }],
        docsUrl: 'https://quillmark.example/fitline/set-up',
        access: { ...NO_ACCESS, products: 'view', orders: 'view', customers: 'view', storefront: 'edit' },
        status: 'Changes requested',
        events: events([40, 'Draft', 'App added'], [5, 'Submitted', 'Sent for review'], [4, 'In review'], [1, 'Changes requested', 'Two things to change before it can go live']),
        requests: [
          { id: 'request-1', text: 'The listing says it learns from returns. Say in the privacy policy how long you keep that order data.', done: false },
          { id: 'request-2', text: 'The size window cannot be closed with the keyboard. Add an Escape key and a close button.', done: false },
        ],
        seen: ['edit', 'personal'],
        keyVersion: 1,
        stores: {},
        reviews: [],
      },
      {
        id: '1047',
        name: 'Shelfnote Alerts',
        category: 'Inventory',
        look: { hue: 'sky', icon: 'bell-ring' },
        summary: 'An email when a product is about to run out',
        description: '',
        features: ['A daily email with what is running low'],
        pictures: [],
        plans: [],
        supportEmail: 'help@quillmark.example',
        docsUrl: '',
        privacyUrl: 'https://quillmark.example/privacy',
        access: { ...NO_ACCESS, products: 'view', inventory: 'view' },
        status: 'Draft',
        events: events([5, 'Draft', 'App added']),
        requests: [],
        seen: [],
        keyVersion: 1,
        stores: {},
        reviews: [],
      },
    ]
    const listed: ProfileFields = {
      logo: '',
      summary: 'Stores with more moving parts than most: delivery slots, returns and custom apps',
      description: 'We are nine people who build online stores for shops with something unusual about them: bulky goods, made-to-order products, or a warehouse that works its own way. We plan the store with you, build it, and stay on to look after it. When an app is missing, we write it.',
      website: 'https://quillmark.example',
      email: 'hello@quillmark.example',
      phone: '+1 416 555 0142',
      services: ['Store set-up', 'Moving from another platform', 'Custom integrations', 'Ongoing support'],
      products: ['Commerce Cloud', 'Marketing Cloud', 'Merchandise Cloud'],
      industries: ['Home and garden', 'Fashion and apparel', 'Food and drink'],
      countries: ['Canada', 'United States'],
      languages: ['English', 'French'],
      projectsFrom: 4000,
      work: [
        { store: 'Harbour Lane Books', what: '14,000 titles moved over a weekend', picture: '/partners/stores/harbour-lane-books.jpg', hue: 'sky' },
        { store: 'Pine & Paddle Outfitters', what: 'A calendar to rent canoes and tents', picture: '/partners/stores/pine-paddle-outfitters.jpg', hue: 'green' },
        { store: 'Copper Kettle Kitchen', what: 'Search that finds what people mean', picture: '/partners/stores/copper-kettle-kitchen.jpg', hue: 'orange' },
      ],
    }
    return {
      soldEarlier: 2_930,
      apps,
      profile: inDirectory(listed, 47, [
          review('Harbour Lane Books', 5, 20, 'They moved 14,000 titles over a weekend and we opened on Monday as if nothing had happened.', 'It was a pleasure. Enjoy the new store!'),
          review('Pine & Paddle Outfitters', 5, 58, 'Clear about cost and time from the first call. The rental calendar they built is the best part of our store.'),
          review('Old Mill Hardware', 4, 96, 'Good work and good people. The first weeks were busy and replies took a day or two.', 'Fair point. You now have a named contact who answers the same day.'),
          review('Copper Kettle Kitchen', 5, 12, 'Search finds what people mean now. Sales from search went up in the first month.'),
      ]),
      earlier: { customers: 44, monthly: 27236 },
      referrals: [
        referral(1009, 'Harbour Lane Books', 'harbourlanebooks.example', 'Maya Osei', ['Commerce Cloud', 'Marketing Cloud'], 1249, { Submitted: 298, 'In talks': 290, Won: 262, Live: 231 }),
        referral(1011, 'Old Mill Hardware', 'oldmillhardware.example', 'Tom Verbeek', ['Commerce Cloud'], 749, { Submitted: 241, 'In talks': 233, Won: 204, Live: 171 }),
        referral(1014, 'Pine & Paddle Outfitters', 'pineandpaddle.example', 'Ingrid Dahl', ['Commerce Cloud', 'Retail Cloud'], 2199, { Submitted: 190, 'In talks': 181, Won: 150, Live: 112 }),
        referral(1016, 'Bluebird Baby', 'bluebirdbaby.example', 'Priya Nair', ['Marketing Cloud'], 0, { Submitted: 160, 'In talks': 149, 'Not won': 121 }),
        referral(1018, 'Copper Kettle Kitchen', 'copperkettle.example', 'Luis Romero', ['Commerce Cloud', 'Merchandise Cloud'], 999, { Submitted: 122, 'In talks': 114, Won: 82, Live: 47 }, '', 'delivery-guide'),
        referral(1020, 'Juniper Row Florist', 'juniperrow.example', 'Hannah Weiss', ['Marketing Cloud'], 749, { Submitted: 58, 'In talks': 51, Won: 19 }, '', 'autumn-webinar'),
        referral(1022, 'Northgate Cycles', 'northgatecycles.example', 'Sam Achterberg', ['Commerce Cloud', 'Retail Cloud'], 0, { Submitted: 27, 'In talks': 18 }, 'Two shops and a workshop. They want one stock list for all of it before spring.'),
        referral(1023, 'Saltmarsh Surf', 'saltmarshsurf.example', 'Jo Whitlock', ['Commerce Cloud'], 0, { Submitted: 16, 'In talks': 9 }, 'Moving from a platform that is closing down in March.'),
        referral(1024, 'Fable & Fern Toys', 'fableandfern.example', 'Amara Bello', ['Marketing Cloud', 'Service Cloud'], 0, { Submitted: 3 }, 'Asked us about email and a shared inbox for support.', 'autumn-webinar'),
      ].reverse(),
    }
  }

  if (companyId === 'fennimoor') {
    return {
      apps: [],
      profile: {
        ...newProfile(),
        status: 'Changes requested',
        note: 'Add two or three sentences about how you work with a new client, and take the phone number out of the description.',
        fields: {
          logo: '',
          summary: 'Theme design for food and drink brands',
          description: 'We design stores for food and drink brands. Call us on 555 0117.',
          website: 'https://fennimoor.example',
          email: 'studio@fennimoor.example',
          phone: '+44 20 7946 0117',
          services: ['Theme design', 'Store set-up'],
          products: ['Commerce Cloud'],
          industries: ['Food and drink'],
          countries: ['Ireland', 'United Kingdom'],
          languages: ['English'],
          projectsFrom: 0,
          work: [],
        },
        events: [
          { date: ago(2), status: 'Changes requested', note: 'Maropost asked for changes' },
          { date: ago(5), status: 'Pending approval', note: 'Sent for approval' },
        ],
      },
      earlier: { customers: 6, monthly: 3894 },
      referrals: [
        referral(2003, 'Marrow & Thyme Deli', 'marrowandthyme.example', 'Nell Prior', ['Commerce Cloud'], 749, { Submitted: 143, 'In talks': 131, Won: 104, Live: 70 }),
        referral(2005, 'Little Orchard Cider', 'littleorchard.example', 'Owen Pike', ['Commerce Cloud', 'Marketing Cloud'], 1249, { Submitted: 74, 'In talks': 66, Won: 28 }, '', 'spring-tasting'),
        referral(2006, 'Tern Street Bakery', 'ternstreet.example', 'Asha Rao', ['Marketing Cloud'], 0, { Submitted: 12, 'In talks': 5 }),
      ].reverse(),
    }
  }

  if (companyId === 'pennant-rye') {
    return {
      apps: [],
      profile: null,
      referrals: [
        referral(3001, 'Granite Peak Supply', 'granitepeak.example', 'Dana Holt', ['Commerce Cloud'], 1249, { Submitted: 119, 'In talks': 108, Won: 77, Live: 39 }),
        referral(3002, 'Fieldhouse Uniforms', 'fieldhouse.example', 'Marc Lind', ['Commerce Cloud', 'Service Cloud'], 0, { Submitted: 45, 'In talks': 33, 'Not won': 14 }),
        referral(3004, 'Willow Bay Skincare', 'willowbay.example', 'Rosa Quint', ['Marketing Cloud'], 0, { Submitted: 8 }),
      ].reverse(),
    }
  }

  // Dovetide has just joined: nothing yet.
  return { apps: [], profile: null, referrals: [] }
}
