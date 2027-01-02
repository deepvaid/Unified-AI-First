// The other partners in the app store, the agency directory and Maropost's own lists: made-up companies nobody
// signs in as, so those pages look like a store and a directory rather than two rows. Pure, see model.ts.

import type { PartnerApp } from './apps.ts'
import { NO_ACCESS } from './apps.ts'
import type { PartnerCompany } from './model.ts'
import type { ProfileFields } from './profile.ts'
import type { CompanyWork } from './seedKit.ts'
import { seedKit } from './seedKit.ts'

export const OTHER_PARTNERS: PartnerCompany[] = [
  { id: 'larkfield', name: 'Larkfield Digital', types: ['agency'], tier: 'Platinum', since: 2020, look: { hue: 'blue', initials: 'LD' } },
  { id: 'wrenhollow', name: 'Wrenhollow', types: ['agency'], tier: 'Platinum', since: 2021, look: { hue: 'orange', initials: 'WH' } },
  { id: 'saltbriar', name: 'Saltbriar Commerce', types: ['agency'], tier: 'Platinum', since: 2021, look: { hue: 'sky', initials: 'SC' } },
  { id: 'brindle', name: 'Brindle Softworks', types: ['app'], tier: 'Platinum', since: 2021, look: { hue: 'red', initials: 'BS' } },
  { id: 'stonecrop', name: 'Stonecrop Studio', types: ['agency'], tier: 'Premier', since: 2022, look: { hue: 'green', initials: 'SS' } },
  { id: 'hollowmere', name: 'Hollowmere Apps', types: ['app'], tier: 'Premier', since: 2022, look: { hue: 'slate', initials: 'HA' } },
  { id: 'hearthside', name: 'Hearthside Digital', types: ['agency'], tier: 'Plus', since: 2023, look: { hue: 'amber', initials: 'HD' } },
  { id: 'mosswork', name: 'Mosswork Software', types: ['app'], tier: 'Plus', since: 2023, look: { hue: 'green', initials: 'MS' } },
  { id: 'ternbridge', name: 'Ternbridge', types: ['app', 'agency'], tier: 'Plus', since: 2024, look: { hue: 'sky', initials: 'TB' } },
  { id: 'cobble-quay', name: 'Cobble & Quay', types: ['agency'], tier: 'Select', since: 2026, look: { hue: 'violet', initials: 'CQ' } },
  { id: 'paper-lantern', name: 'Paper Lantern Works', types: ['agency', 'advisor'], tier: 'Select', since: 2025, look: { hue: 'orange', initials: 'PL' } },
  { id: 'merrowfield', name: 'Merrowfield Accountants', types: ['advisor'], tier: 'Plus', since: 2025, look: { hue: 'slate', initials: 'MA' } },
  { id: 'tansy-hart', name: 'Tansy Hart Coaching', types: ['advisor'], tier: 'Select', since: 2026, look: { hue: 'amber', initials: 'TH' } },
  { id: 'oxbow', name: 'Oxbow & Daughters', types: ['app'], tier: 'Select', since: 2025, look: { hue: 'blue', initials: 'OD' } },
]

/** An app whose usual parts are filled in from its maker's site. */
type Sketch = Pick<PartnerApp, 'id' | 'name' | 'category' | 'look' | 'summary' | 'description' | 'features' | 'pictures' | 'plans' | 'events'> & Partial<PartnerApp>
const app = (site: string, sketch: Sketch): PartnerApp => ({
  supportEmail: `help@${site}`,
  docsUrl: `https://${site}/set-up`,
  privacyUrl: `https://${site}/privacy`,
  requests: [],
  seen: [],
  keyVersion: 1,
  stores: {},
  reviews: [],
  status: sketch.events[0]!.status,
  ...sketch,
  access: { ...NO_ACCESS, ...sketch.access },
})

const agency = (site: string, fields: Omit<ProfileFields, 'logo' | 'website' | 'email' | 'phone' | 'projectsFrom' | 'work'> & Partial<ProfileFields>): ProfileFields =>
  ({ logo: '', website: `https://${site}`, email: `hello@${site}`, phone: '', projectsFrom: 0, work: [], ...fields })

export function otherRecord(companyId: string, today: Date): CompanyWork | null {
  const { ago, review, events, live, grow, referral, listed } = seedKit(companyId, today)

  switch (companyId) {
    // Who only makes the introduction: an accountant, and a coach for people who open a first shop.
    case 'merrowfield': return {
      apps: [],
      profile: null,
      referrals: [
        referral(4201, 'Bracken & Bay Gardens', 'brackenandbay.example', 'Ivo Marsh', ['Commerce Cloud', 'Retail Cloud'], 890, { Submitted: 262, 'In talks': 251, Won: 221, Live: 190 }),
        referral(4206, 'Pocket & Plume Toys', 'pocketandplume.example', 'Saira Anand', ['Commerce Cloud'], 649, { Submitted: 171, 'In talks': 160, Won: 133, Live: 101 }),
        referral(4209, 'Saffron Street Spices', 'saffronstreet.example', 'Leon Abadi', ['Commerce Cloud', 'Marketing Cloud'], 480, { Submitted: 96, 'In talks': 88, Won: 49, Live: 21 }),
        referral(4212, 'Quarry Road Climbing', 'quarryroad.example', 'Petra Voss', ['Retail Cloud'], 0, { Submitted: 61, 'In talks': 54, 'Not won': 30 }),
        referral(4215, 'Ellery Optical', 'elleryoptical.example', 'Tom Ellery', ['Commerce Cloud'], 0, { Submitted: 19, 'In talks': 12 }, 'They move from a till that is twelve years old.'),
        referral(4217, 'Thistle & Tweed Tailors', 'thistleandtweed.example', 'Mairi Rennie', ['Commerce Cloud'], 0, { Submitted: 4 }),
      ].reverse(),
    }
    case 'tansy-hart': return {
      apps: [],
      profile: null,
      referrals: [
        referral(4301, 'Lowtide Surf School', 'lowtidesurf.example', 'Caio Brandt', ['Commerce Cloud'], 349, { Submitted: 140, 'In talks': 131, Won: 104, Live: 66 }),
        referral(4304, 'Mulberry Lane Bakery', 'mulberrylane.example', 'Nell Pryor', ['Commerce Cloud'], 0, { Submitted: 72, 'Not won': 58 }),
        referral(4307, 'Fern & Forge Jewellery', 'fernandforge.example', 'Ada Lindqvist', ['Commerce Cloud', 'Marketing Cloud'], 0, { Submitted: 33, 'In talks': 25 }),
      ].reverse(),
    }

    // The one whose apps have sold for more than a million, since last summer. It had another app before these two.
    case 'brindle': return {
      profile: null,
      referrals: [],
      soldEarlier: 868_000,
      apps: [
        app('brindle.example', {
          id: '1011',
          name: 'Punchcard Club',
          category: 'Reviews and loyalty',
          look: { hue: 'red', icon: 'stamp' },
          summary: 'Points and rewards that bring shoppers back',
          description: 'Punchcard gives every shopper a card. Orders add points, points become money off, and the shopper sees how close the next reward is in the cart. You choose what earns points and what they are worth.',
          features: ['Points for orders, birthdays and reviews', 'Rewards shown in the cart', 'Levels for your best customers', 'A report of what points cost and bring in'],
          pictures: ['art:card', 'art:settings'],
          plans: [
            { id: 'standard', name: 'Standard', price: 24, includes: 'Up to 1,000 members' },
            { id: 'plus', name: 'Plus', price: 59, includes: 'Any number of members, customer levels' },
          ],
          access: { ...NO_ACCESS, orders: 'edit', customers: 'view', storefront: 'edit' },
          events: live(1210, 3),
          stores: { standard: grow(388, 512), plus: grow(96, 171) },
          reviews: [
            review('Daybloom', 5, 12, 'One in three orders now comes from a member. Easy to explain to customers, too.'),
            review('Northfold', 5, 40, 'We tried two others first. This is the only one our team did not need training for.', 'That made our day. Thank you!'),
            review('Torqline Auto Parts', 4, 77, 'Works well. I would like points by product type.', 'You can do that since October: Settings, Earning rules.'),
            review('Aurora Outdoor', 5, 151, 'The levels are a hit with our regulars.'),
          ],
        }),
        app('brindle.example', {
          id: '1012',
          name: 'Starling Reviews',
          category: 'Reviews and loyalty',
          look: { hue: 'amber', icon: 'message-circle-heart' },
          summary: 'Ask for a review after each order and show it on the product',
          description: 'Starling writes to shoppers a few days after their order arrives and asks how it was. Reviews and photos show on the product page, with stars in your lists and in search results.',
          features: ['Requests by email or text', 'Photos from shoppers', 'Stars on product pages and in lists'],
          pictures: ['art:stars', 'art:list'],
          plans: [
            { id: 'free', name: 'Free', price: 0, includes: 'Up to 50 requests a month' },
            { id: 'pro', name: 'Pro', price: 15, includes: 'Any number of requests, photos and texts' },
          ],
          access: { ...NO_ACCESS, products: 'view', orders: 'view', customers: 'view', storefront: 'edit' },
          events: live(640, 2),
          stores: { free: grow(210, 604), pro: grow(74, 238) },
          reviews: [
            review('Lumos Home', 5, 18, 'Photos of our lamps in real living rooms sell better than ours do.'),
            review('Hallonvik Candy', 4, 52, 'Does what it says. The emails could look more like our store.', 'You can now set your logo and colours under Look.'),
            review('Vitaheal', 5, 104, 'Reviews came in from the first week.'),
          ],
        }),
      ],
    }

    case 'hollowmere': return {
      soldEarlier: 1_320,
      profile: null,
      referrals: [],
      apps: [
        app('hollowmere.example', {
          id: '1018',
          name: 'Parcelwatch Tracking',
          category: 'Shipping and delivery',
          look: { hue: 'slate', icon: 'package-search' },
          summary: 'A tracking page in your store’s own look',
          description: 'Parcelwatch follows every parcel with the carriers you already use and shows shoppers where it is, on your own site. It writes to them when a parcel is late, before they write to you.',
          features: ['One tracking page for every carrier', 'A message when a parcel is late', 'A list of parcels that need attention'],
          pictures: ['art:route', 'art:list'],
          plans: [
            { id: 'free', name: 'Free', price: 0, includes: 'Up to 50 parcels a month' },
            { id: 'pro', name: 'Pro', price: 12, includes: 'Any number of parcels, messages when one is late' },
          ],
          access: { ...NO_ACCESS, orders: 'view', storefront: 'edit' },
          events: live(498, 4),
          stores: { free: grow(160, 377), pro: grow(41, 129) },
          reviews: [
            review('Torqline Auto Parts', 5, 21, 'Half the “where is my order” calls are gone.'),
            review('Lumos Home', 4, 66, 'Good. Freight carriers were missing at first, support added ours in a week.'),
            review('Aurora Outdoor', 5, 118, 'The late list is the first thing we open every morning.'),
          ],
        }),
        app('hollowmere.example', {
          id: '1026',
          name: 'Stocktide Forecast',
          category: 'Inventory',
          look: { hue: 'sky', icon: 'waves' },
          summary: 'Know what to reorder, how much and when',
          description: 'Stocktide looks at what you sold, the time of year and how long your suppliers take. Each Monday it lists what to order that week, how many, and what happens if you wait.',
          features: ['A list to order from every Monday', 'Learns your busy seasons', 'Supplier lead times'],
          pictures: ['art:chart', 'art:list'],
          plans: [{ id: 'standard', name: 'Standard', price: 35, includes: 'Any number of products and locations' }],
          access: { ...NO_ACCESS, products: 'view', orders: 'view', inventory: 'view' },
          events: live(233, 3),
          stores: { standard: [0, 0, 0, 0, 6, 15, 23, 34, 41, 52, 63, 71] },
          reviews: [
            review('Northfold', 5, 29, 'We were guessing winter coats every year. Not this one.'),
            review('Daybloom', 4, 83, 'Useful from the second month, once it had enough sales to go on.'),
          ],
        }),
        app('hollowmere.example', {
          id: '1040',
          name: 'Cartwheel Upsells',
          category: 'Marketing',
          look: { hue: 'orange', icon: 'shopping-basket' },
          summary: 'One well-chosen offer in the cart',
          description: 'Cartwheel shows a shopper one more thing that goes with what is in the cart, at a price you set. It learns which offers are taken and stops showing the ones nobody wants.',
          features: ['One offer at a time', 'Rules by product or collection', 'Stops offers that do not work'],
          pictures: ['art:settings', 'art:list'],
          plans: [{ id: 'standard', name: 'Standard', price: 19, includes: 'Any number of offers' }],
          access: { ...NO_ACCESS, products: 'view', storefront: 'edit' },
          events: events([20, 'Draft', 'App added'], [2, 'Submitted', 'Sent for review']),
        }),
      ],
    }

    case 'mosswork': return {
      soldEarlier: 21_840,
      profile: null,
      referrals: [],
      apps: [
        app('mosswork.example', {
          id: '1021',
          name: 'Ledgerline Sync',
          category: 'Accounting and reporting',
          look: { hue: 'green', icon: 'book-open-check' },
          summary: 'Sales, refunds and fees in your books every night',
          description: 'Ledgerline sends each day’s sales, refunds, fees and tax to your accounting program overnight, one tidy entry a day. When something does not add up it tells you which order to look at.',
          features: ['One entry a day, not one an order', 'Tax and fees kept apart', 'Points at the order that does not match'],
          pictures: ['art:list', 'art:chart'],
          plans: [
            { id: 'standard', name: 'Standard', price: 19, includes: 'One store' },
            { id: 'plus', name: 'Plus', price: 39, includes: 'Up to five stores, several currencies' },
          ],
          access: { ...NO_ACCESS, products: 'view', orders: 'view' },
          events: live(702, 5),
          stores: { standard: grow(131, 226), plus: grow(22, 58) },
          reviews: [
            review('Vitaheal', 5, 16, 'Month end went from two days to a morning.'),
            review('Hallonvik Candy', 5, 69, 'Two currencies, one set of books. Finally.'),
            review('Northfold', 4, 140, 'Setting up the accounts took some reading. After that, nothing to do.', 'We have since added a guided set-up. Thanks for the push.'),
          ],
        }),
      ],
    }

    case 'ternbridge': return {
      soldEarlier: 1_150,
      referrals: [
        referral(4002, 'Beacon Hill Stationers', 'beaconhillstationers.example', 'Ella Moss', ['Commerce Cloud'], 749, { Submitted: 171, 'In talks': 160, Won: 128, Live: 90 }),
        referral(4004, 'Tidewater Tackle', 'tidewatertackle.example', 'Ben Osborne', ['Commerce Cloud', 'Marketing Cloud'], 0, { Submitted: 21, 'In talks': 11 }),
      ].reverse(),
      profile: listed(agency('ternbridge.example', {
        summary: 'Small, quick team for service pages, chat and custom apps',
        description: 'Four developers and a designer. We are at our best when something has to talk to something else: a help desk, a stock system, a till. We also make our own apps, so we know the platform from the inside.',
        services: ['Custom integrations', 'Store set-up', 'Ongoing support'],
        products: ['Commerce Cloud', 'Service Cloud'],
        industries: ['Electronics', 'Automotive'],
        countries: ['United Kingdom', 'Ireland'],
        languages: ['English'],
        projectsFrom: 3000,
        work: [
          { store: 'Beacon Hill Stationers', what: 'A till that talks to the online store', picture: '/partners/stores/beacon-hill-stationers.jpg', hue: 'sky' },
        ],
      }), 160, [
        review('Beacon Hill Stationers', 5, 61, 'They connected our till in a week. Two others had told us it could not be done.'),
        review('Torqline Auto Parts', 4, 122, 'Strong technically. Design is not their main thing, and they say so.'),
      ]),
      apps: [
        app('ternbridge.example', {
          id: '1030',
          name: 'Askwell Chat',
          category: 'Customer service',
          look: { hue: 'violet', icon: 'messages-square' },
          summary: 'A chat that knows the order the shopper is asking about',
          description: 'Askwell puts a chat on your store and shows your team the shopper’s last orders beside it. Common questions get an answer at once, and everything else goes to a person with the whole story.',
          features: ['The shopper’s orders beside the chat', 'Answers to common questions at once', 'Office hours and messages for later'],
          pictures: ['art:chat', 'art:list'],
          plans: [{ id: 'standard', name: 'Standard', price: 29, includes: 'Up to five people on your team' }],
          access: { ...NO_ACCESS, orders: 'view', customers: 'view', storefront: 'edit' },
          events: live(371, 4),
          stores: { standard: grow(28, 87) },
          reviews: [
            review('Aurora Outdoor', 5, 26, 'No more asking for the order number.'),
            review('Lumos Home', 3, 58, 'Good chat, but it was slow on phones for a while.', 'You are right, it was. The version from November is three times faster.'),
            review('Daybloom', 5, 97, 'Our small team answers more people in less time.'),
          ],
        }),
        app('ternbridge.example', {
          id: '1035',
          name: 'Bundlewright',
          category: 'Product pages',
          look: { hue: 'blue', icon: 'boxes' },
          summary: 'Sell things together, with stock that stays right',
          description: 'Bundlewright lets you sell several products as one, at one price. Each sale takes the parts out of stock, so a bundle is never sold when one of its parts has run out.',
          features: ['Fixed bundles and pick-your-own', 'Stock taken from each part', 'A saving shown on the page'],
          pictures: ['art:bundle', 'art:settings'],
          plans: [
            { id: 'free', name: 'Free', price: 0, includes: 'Up to three bundles' },
            { id: 'pro', name: 'Pro', price: 15, includes: 'Any number of bundles' },
          ],
          access: { ...NO_ACCESS, products: 'edit', inventory: 'edit', storefront: 'edit' },
          events: live(118, 5),
          stores: { free: [0, 0, 0, 0, 0, 0, 0, 0, 31, 74, 112, 158], pro: [0, 0, 0, 0, 0, 0, 0, 0, 9, 22, 37, 54] },
          reviews: [
            review('Vitaheal', 5, 19, 'Starter kits took ten minutes to set up and the stock is right.'),
            review('Hallonvik Candy', 4, 45, 'Pick-your-own is great for gift boxes. More than ten choices gets crowded.'),
          ],
        }),
        app('ternbridge.example', {
          id: '1041',
          name: 'Palette Swatches',
          category: 'Product pages',
          look: { hue: 'red', icon: 'palette' },
          summary: 'Colour swatches made from your own product photos',
          description: 'Palette reads the colours in your product photos and turns them into swatches on the product page. Shoppers press a colour and see that photo. Names can be yours, and near-identical colours are put together.',
          features: ['Swatches from your photos', 'Your own colour names', 'Similar colours put together'],
          pictures: ['art:sizes', 'art:settings'],
          plans: [{ id: 'standard', name: 'Standard', price: 9, includes: 'Any number of products' }],
          access: { ...NO_ACCESS, products: 'edit', storefront: 'edit' },
          events: events([27, 'Draft', 'App added'], [8, 'Submitted', 'Sent for review'], [5, 'In review', 'A person is testing it in a sandbox store']),
        }),
      ],
    }

    case 'oxbow': return {
      profile: null,
      referrals: [],
      apps: [
        app('oxbow.example', {
          id: '1037',
          name: 'Winback Letters',
          category: 'Marketing',
          look: { hue: 'violet', icon: 'mail-open' },
          summary: 'A kind letter to customers who have gone quiet',
          description: 'Winback finds customers who used to buy and have stopped, and sends them one well-written letter: what is new since they last came, and a reason to come back. One letter, not ten.',
          features: ['Finds who has gone quiet', 'One letter each, in your voice', 'Shows who came back and what they bought'],
          pictures: ['art:mail', 'art:chart'],
          plans: [
            { id: 'free', name: 'Free', price: 0, includes: 'Up to 100 letters a month' },
            { id: 'pro', name: 'Pro', price: 18, includes: 'Up to 5,000 letters a month' },
          ],
          access: { ...NO_ACCESS, orders: 'view', contacts: 'view' },
          events: live(74, 6),
          stores: { free: [0, 0, 0, 0, 0, 0, 0, 0, 0, 18, 47, 83], pro: [0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 13, 26] },
          reviews: [
            review('Daybloom', 5, 22, 'Eleven customers came back in the first month. The letters do not read like a robot wrote them.'),
            review('Torqline Auto Parts', 4, 41, 'Nice idea, well made. I would like to see the letter before each send.'),
          ],
        }),
        app('oxbow.example', {
          id: '1048',
          name: 'Till Talk Surveys',
          category: 'Accounting and reporting',
          look: { hue: 'green', icon: 'clipboard-list' },
          summary: 'One question after checkout, answered in a tap',
          description: 'Till Talk asks one question on the thank-you page, such as where a shopper heard of you, and puts the answers beside your orders. No names, no emails: only the answer and what was bought.',
          features: ['One question, one tap', 'Answers beside your orders', 'No personal data'],
          pictures: ['art:chat', 'art:chart'],
          plans: [{ id: 'free', name: 'Free', price: 0, includes: 'One question at a time' }],
          access: { ...NO_ACCESS, orders: 'view' },
          events: events([9, 'Draft', 'App added'], [1, 'Submitted', 'Sent for review']),
        }),
      ],
    }

    case 'larkfield': return {
      apps: [],
      earlier: { customers: 49, monthly: 41035 },
      referrals: [
        referral(5001, 'Ashgrove Interiors', 'ashgroveinteriors.example', 'Carla Nunes', ['Commerce Cloud', 'Merchandise Cloud'], 2199, { Submitted: 320, 'In talks': 311, Won: 271, Live: 219 }),
        referral(5004, 'Bristlecone Bikes', 'bristleconebikes.example', 'Theo Grant', ['Commerce Cloud', 'Marketing Cloud'], 1249, { Submitted: 214, 'In talks': 205, Won: 177, Live: 133 }),
        referral(5006, 'Merrow Swimwear', 'merrowswim.example', 'Lena Fox', ['Commerce Cloud'], 0, { Submitted: 131, 'In talks': 119, 'Not won': 88 }),
        referral(5009, 'Cinder Peak Coffee', 'cinderpeak.example', 'Marcus Bell', ['Commerce Cloud', 'Marketing Cloud'], 1249, { Submitted: 83, 'In talks': 76, Won: 41 }),
        referral(5011, 'Plumtree Paper Co', 'plumtreepaper.example', 'Ivy Chen', ['Marketing Cloud'], 0, { Submitted: 6 }),
      ].reverse(),
      profile: listed(agency('larkfield.example', {
        summary: 'Large moves and redesigns for stores that cannot afford a bad week',
        description: 'Larkfield moves established stores to Maropost: tens of thousands of products, years of orders, and every old address still working on the day. A team of thirty in two time zones, with one person who knows your store by name.',
        phone: '+1 212 555 0136',
        services: ['Moving from another platform', 'Theme design', 'Store set-up', 'Search and merchandising', 'Ongoing support', 'Training'],
        products: ['Commerce Cloud', 'Marketing Cloud', 'Merchandise Cloud', 'Service Cloud'],
        industries: ['Home and garden', 'Fashion and apparel', 'Sports and outdoor', 'Health and beauty'],
        countries: ['Canada', 'United States'],
        languages: ['English', 'Spanish'],
        projectsFrom: 15000,
        work: [
          { store: 'Ashgrove Interiors', what: '38,000 products moved, and every old link still works', picture: '/partners/stores/ashgrove-interiors.jpg', hue: 'amber' },
          { store: 'Bristlecone Bikes', what: 'A new store with a page to book the workshop', picture: '/partners/stores/bristlecone-bikes.jpg', hue: 'red' },
          { store: 'Lumos Home', what: 'A redesign that paid for itself by spring', picture: '/partners/stores/lumos-home.jpg', hue: 'slate' },
        ],
      }), 412, [
        review('Ashgrove Interiors', 5, 34, '38,000 products and not one broken link. Worth every penny.'),
        review('Bristlecone Bikes', 5, 88, 'We always knew what would happen next and when.'),
        review('Aurora Outdoor', 4, 145, 'Excellent work. Not the cheapest, and they tell you so on the first call.', 'Honesty saves everyone time. Thank you for trusting us.'),
        review('Lumos Home', 5, 201, 'The redesign paid for itself by spring.'),
      ]),
    }

    case 'wrenhollow': return {
      apps: [],
      earlier: { customers: 53, monthly: 38690 },
      referrals: [
        referral(9001, 'Birkdal Ceramics', 'birkdalceramics.example', 'Freja Lund', ['Commerce Cloud', 'Merchandise Cloud'], 999, { Submitted: 147, 'In talks': 139, Won: 105, Live: 62 }),
        referral(9002, 'Tallskär Outdoor', 'tallskaroutdoor.example', 'Signe Tornmark', ['Commerce Cloud'], 0, { Submitted: 19, 'In talks': 12 }),
      ].reverse(),
      profile: listed(agency('wrenhollow.example', {
        summary: 'Stores for makers who sell to shops and to shoppers',
        description: 'Half of our clients sell to other businesses, so we build stores with trade prices, case packs and quick orders beside the store everybody sees. We work in Swedish and English, and look after a store for as long as it is open.',
        services: ['B2B stores', 'Theme design', 'Search and merchandising', 'Ongoing support'],
        products: ['Commerce Cloud', 'Merchandise Cloud'],
        industries: ['Food and drink', 'Home and garden', 'Wholesale'],
        countries: ['Sweden'],
        languages: ['English', 'Swedish'],
        projectsFrom: 8000,
        work: [
          { store: 'Hallonvik Candy', what: 'A store only shops can buy from', picture: '/partners/stores/hallonvik-candy.jpg', hue: 'red' },
          { store: 'Birkdal Ceramics', what: 'One store for shops, one for shoppers', picture: '/partners/stores/birkdal-ceramics.jpg', hue: 'sky' },
        ],
      }), 305, [
        review('Hallonvik Candy', 5, 38, 'Our shops order by the case now, at eleven at night if they like.'),
        review('Birkdal Ceramics', 5, 41, 'They understood wholesale before we had finished explaining it.'),
      ]),
    }

    case 'saltbriar': return {
      apps: [],
      earlier: { customers: 58, monthly: 33118 },
      referrals: [
        referral(9101, 'Savons Mirevoix', 'savonsmirevoix.example', 'Camille Aubry', ['Commerce Cloud', 'Marketing Cloud'], 1249, { Submitted: 202, 'In talks': 194, Won: 158, Live: 117 }),
        referral(9103, 'Biscuits Armelou', 'biscuitsarmelou.example', 'Hugo Ferrand', ['Commerce Cloud'], 749, { Submitted: 171, 'In talks': 163, Won: 133, Live: 96 }),
        referral(9104, 'Atelier Rocbrune', 'atelierrocbrune.example', 'Lise Marchal', ['Marketing Cloud'], 0, { Submitted: 4 }),
      ].reverse(),
      profile: listed(agency('saltbriar.example', {
        summary: 'Stores and emails for soap makers, bakers and weavers',
        description: 'We build stores for small makers in France, and we stay to look after them. Payments, taxes and delivery are right from the first day, and the emails read as if a person wrote them, because one did.',
        services: ['Store set-up', 'Email and SMS marketing', 'Custom integrations', 'Training'],
        products: ['Commerce Cloud', 'Marketing Cloud'],
        industries: ['Food and drink', 'Health and beauty', 'Home and garden'],
        countries: ['France'],
        languages: ['English', 'French'],
        projectsFrom: 3500,
        work: [
          { store: 'Savons Mirevoix', what: 'Refills that arrive before the bottle is empty', picture: '/partners/stores/savons-mirevoix.jpg', hue: 'green' },
          { store: 'Biscuits Armelou', what: 'Gift boxes with a note in each', picture: '/partners/stores/biscuits-armelou.jpg', hue: 'amber' },
        ],
      }), 268, [
        review('Savons Mirevoix', 5, 29, 'One in three customers now buys refills. That was their idea, not ours.'),
        review('Biscuits Armelou', 4, 74, 'Good work and good prices. The tax set-up took a second try.', 'True, and it has held since. Thank you for your patience.'),
        review('Vitaheal', 5, 137, 'Our emails finally sound like us.'),
      ]),
    }

    case 'stonecrop': return {
      apps: [],
      earlier: { customers: 21, monthly: 13629 },
      referrals: [
        referral(6001, 'Fenwick & Moor', 'fenwickandmoor.example', 'Grace Lowe', ['Commerce Cloud'], 999, { Submitted: 188, 'In talks': 179, Won: 141, Live: 99 }),
        referral(6003, 'Kiln Lane Pottery', 'kilnlane.example', 'Isaac Hart', ['Commerce Cloud'], 749, { Submitted: 65, 'In talks': 57, Won: 24 }),
        referral(6005, 'Old Quarter Wines', 'oldquarterwines.example', 'Sofia Lang', ['Commerce Cloud', 'Marketing Cloud'], 0, { Submitted: 14, 'In talks': 4 }),
      ].reverse(),
      profile: listed(agency('stonecrop.example', {
        summary: 'Quiet, careful theme design for makers and small brands',
        description: 'We design themes for people who make things: potters, tailors, wine merchants. We start with your product on a table, not with a template. Most stores take us six weeks, and we show you something every Friday.',
        phone: '+44 20 7946 0158',
        services: ['Theme design', 'Store set-up', 'Training'],
        products: ['Commerce Cloud', 'Marketing Cloud'],
        industries: ['Home and garden', 'Food and drink', 'Fashion and apparel'],
        countries: ['Germany', 'Ireland', 'United Kingdom'],
        languages: ['English', 'German'],
        projectsFrom: 6000,
        work: [
          { store: 'Fenwick & Moor', what: 'A store that feels like walking into the shop', picture: '/partners/stores/fenwick-moor.jpg', hue: 'slate' },
          { store: 'Kiln Lane Pottery', what: 'Big pictures of small pots', picture: '/partners/stores/kiln-lane-pottery.jpg', hue: 'orange' },
          { store: 'Northfold', what: 'A lookbook for each season', picture: '/partners/stores/northfold.jpg', hue: 'green' },
        ],
      }), 233, [
        review('Fenwick & Moor', 5, 47, 'The store finally feels like walking into our shop.'),
        review('Northfold', 5, 109, 'Something to look at every Friday, as promised.'),
        review('Kiln Lane Pottery', 4, 13, 'Beautiful work. Six weeks became eight, partly our fault.'),
      ]),
    }

    case 'hearthside': {
      const before = agency('hearthside.example', {
        summary: 'Email and stores that work together',
        description: 'We look after the whole path from the first email to the second order. Most of our clients come for one campaign and stay for the store.',
        phone: '+61 2 5550 0173',
        services: ['Email and SMS marketing', 'Store set-up'],
        products: ['Commerce Cloud', 'Marketing Cloud'],
        industries: ['Health and beauty', 'Food and drink'],
        countries: ['Australia', 'New Zealand'],
        languages: ['English'],
        projectsFrom: 2500,
        work: [
          { store: 'Vitaheal', what: 'Emails that bring customers back', picture: '/partners/stores/vitaheal.jpg', hue: 'green' },
          { store: 'Wattle & Wren', what: 'A first store and a letter every week', picture: '/partners/stores/wattle-wren.jpg', hue: 'amber' },
        ],
      })
      const profile = listed(before, 191, [
        review('Vitaheal', 5, 53, 'Our emails sell now. They used to only announce.'),
        review('Daybloom', 4, 130, 'Clear reports, friendly people, a different time zone to get used to.'),
      ])
      return {
        apps: [],
        earlier: { customers: 6, monthly: 3294 },
        referrals: [
          referral(7001, 'Wattle & Wren', 'wattleandwren.example', 'Zoe Hall', ['Marketing Cloud'], 499, { Submitted: 156, 'In talks': 149, Won: 120, Live: 104 }),
          referral(7002, 'Southerly Surf Co', 'southerlysurf.example', 'Jack Reid', ['Commerce Cloud', 'Marketing Cloud'], 0, { Submitted: 5 }),
        ].reverse(),
        // A new version waits for Maropost while the approved one stays in the directory.
        profile: {
          ...profile,
          status: 'Pending approval',
          fields: { ...before, summary: 'Email, texts and stores that work together', services: ['Email and SMS marketing', 'Store set-up', 'B2B stores'], industries: ['Health and beauty', 'Food and drink', 'Wholesale'] },
          events: [{ date: ago(2), status: 'Pending approval', note: 'Sent for approval' }, ...profile.events],
        },
      }
    }

    case 'cobble-quay': return {
      apps: [],
      referrals: [],
      profile: {
        ...listed(agency('cobblequay.example', {
          summary: 'Stores for French and German brands that sell across the border',
          description: 'One store, two languages, prices and delivery that make sense on both sides. We translate with people, not machines, and we know what a customer in Lyon expects and what one in Hamburg does.',
          services: ['Store set-up', 'Moving from another platform', 'Training'],
          products: ['Commerce Cloud'],
          industries: ['Fashion and apparel', 'Food and drink'],
          countries: ['France', 'Germany'],
          languages: ['French', 'German', 'English'],
          projectsFrom: 5000,
        }), 1, []),
        status: 'Pending approval',
        listed: null,
        listedOn: '',
        events: [{ date: ago(1), status: 'Pending approval', note: 'Sent for approval' }],
      },
    }

    case 'paper-lantern': return {
      apps: [],
      referrals: [
        referral(8001, 'Marigold Lane Sarees', 'marigoldlane.example', 'Anika Shah', ['Commerce Cloud'], 499, { Submitted: 97, 'In talks': 90, Won: 62, Live: 30 }),
      ],
      profile: listed(agency('paperlantern.example', {
        summary: 'First stores for shops that have never sold online',
        description: 'We help shops open their first online store and teach the people in it to run it themselves. Two weeks of lessons are part of every project.',
        services: ['Store set-up', 'Training', 'Theme design'],
        products: ['Commerce Cloud', 'Retail Cloud'],
        industries: ['Fashion and apparel', 'Electronics'],
        countries: ['India', 'Singapore'],
        languages: ['English', 'Hindi'],
        projectsFrom: 900,
        work: [
          { store: 'Marigold Lane Sarees', what: 'A first store, run by the family', picture: '/partners/stores/marigold-lane-sarees.jpg', hue: 'violet' },
        ],
      }), 88, [
        review('Marigold Lane Sarees', 5, 17, 'My mother runs the store now. She is 61 and had never used a computer for work.'),
      ]),
    }

    default: return null
  }
}
