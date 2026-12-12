/**
 * Change notes: what changed in this prototype, as listed on the "What's new" page
 * (user menu › What's new).
 *
 * To add a note: one entry per change someone looking at the prototype would notice,
 * in plain words, at the top of the list (newest first). `to` says where the change
 * can be seen.
 */

export type ChangeArea = 'Commerce' | 'Storefront' | 'Subscriptions' | 'Themes' | 'Platform'

export interface ChangeNote {
  id: string
  /** The day of the change, as yyyy-mm-dd. */
  date: string
  title: string
  /** One or two plain sentences: what changed and why it matters to someone giving a demo. */
  body: string
  area: ChangeArea
  /** Where to see it. The page adds the current account, so a note never names one. */
  to?: { name: string; params?: Record<string, string>; query?: Record<string, string> }
}

export const CHANGE_NOTES: ChangeNote[] = [
  {
    id: 'b2b-companies-and-documents',
    date: '2026-12-12',
    title: 'B2B: documents with a trade application, an application number, and Companies',
    body: 'A business applying for a trade account now attaches the documents the store asks for (Vitaheal requires a resale certificate), gets an application number, and keeps a link to a page that always shows where the application stands. Your team sees the documents on the application and can ask for a new one, which the applicant sends with their answer. Approving an application now creates a company under Commerce › B2B › Companies, with the applicant as its first buyer. When someone else from the same business applies, the application says which company it matches and you approve them as another buyer of it, so one business stays one company. Open application TA-1006 on Vitaheal to try it. Trade applications this browser saved before today are not read again, so every store starts from its seeded ones.',
    area: 'Commerce',
    to: { name: 'Companies' },
  },
  {
    id: 'vitaheal-rich-rows',
    date: '2026-12-11',
    title: 'Vitaheal’s product details: icons, summaries, steps and plan cards',
    body: 'The rows under a Vitaheal product’s buy box are now one card, each row with an icon and a line on what it holds before it is opened. Inside, the serving is two figures over the supplement facts, other ingredients are chips, how to use it is numbered steps beside the product’s photo, the subscription row shows the product’s plans as cards, warnings sit in a panel and the FAQ opens question by question. A new Quality and testing row says what each badge on the product means. The photos stay in view beside them. It is the product page’s “Rows under the buy box” setting in the theme builder.',
    area: 'Storefront',
    to: { name: 'StorefrontProduct', params: { channelId: 'vitaheal-demo', handle: 'unwind-2001' } },
  },
  {
    id: 'vitaheal-home-storytelling',
    date: '2026-12-11',
    title: 'Vitaheal’s home page: a campaign countdown, the store’s figures and customer quotes',
    body: 'The home page now has the store’s promises scrolling under the banner, the Vitaheal promise as three numbered pillars, a band for the running campaign (Winter wellness week) with its code, a Copy button and the days, hours, minutes and seconds left, the store’s figures and three customers’ words. The countdown follows the campaign’s dates in the Campaigns tab and is hidden while no campaign runs.',
    area: 'Storefront',
    to: { name: 'StorefrontHome', params: { channelId: 'vitaheal-demo' } },
  },
  {
    id: 'vitaheal-product-storytelling',
    date: '2026-12-11',
    title: 'Vitaheal’s product pages tell the product’s story',
    body: 'Under the buy box each Vitaheal product now has the sections a supplement brand’s page has: the store’s promises scrolling past, the product explained beside its photo, three reasons to choose it, a card for each ingredient with its amount, Vitaheal beside a typical store brand and a typical gummy, the store’s figures, the product’s reviews and the store’s questions. Once Add to cart scrolls away, a bar at the foot of the window keeps it. Each is a section in the theme builder that can be moved, hidden or added to another store on the sections drawing.',
    area: 'Storefront',
    to: { name: 'StorefrontProduct', params: { channelId: 'vitaheal-demo', handle: 'unwind-2001' } },
  },
  {
    id: 'menu-order-and-b2b',
    date: '2026-12-09',
    title: 'B2B has its own place under Commerce, and the menu follows the product order',
    body: 'Commerce now has a B2B group with Wholesale Applications (it shows how many are waiting) and Price Lists, which were under CDP and Products. The products in the side menu run Commerce, Retail, Marketing, Service, Merchandise, Maropay, Da Vinci AI. Each group inside a menu now shows its name (Orders, Subscriptions, B2B, Promotions). Nothing else moved, and every link and tour opens the same pages as before.',
    area: 'Platform',
    to: { name: 'WholesaleApplications' },
  },
  {
    id: 'profit-cost-shares',
    date: '2026-12-09',
    title: 'Profit: each cost as its own share of revenue',
    body: 'Analytics › Profit › Overview and the dashboard’s Overview have a new card, “Where each dollar goes”: cost of goods, payment fees, marketplace fees, shipping and marketing for the month so far, each with its own bar and its share of net revenue, then what is left as contribution profit. It is a dashboard widget like the others, so it can be moved, removed and added again. Saved dashboard layouts start again once more.',
    area: 'Commerce',
    to: { name: 'ProfitReport' },
  },
  {
    id: 'live-view-map',
    date: '2026-12-09',
    title: 'Live View: the map draws again',
    body: 'The “Sessions by location” map showed “API key required” on every tile, because the map service it loaded from stopped serving them without a key. The map is now drawn from country outlines kept in the app, so it needs no outside service, and it follows light and dark.',
    area: 'Platform',
    to: { name: 'LiveView' },
  },
  {
    id: 'davinci-takes-you-there',
    date: '2026-12-09',
    title: 'Da Vinci takes you to a page when you ask',
    body: 'Ask Da Vinci in your own words, “take me to orders” or “where do I see profit by channel?”, and it says where the page is and offers a button that opens it, with Da Vinci docked beside the page. “Show me around” lists the four guided tours, and “how does B2B ordering work?” offers the one that covers it. A page the account’s plan does not include is named, not opened.',
    area: 'Platform',
    to: { name: 'DaVinciExperience' },
  },
  {
    id: 'profit-on-dashboard',
    date: '2026-12-09',
    title: 'Profit on the dashboard, and an Overview on the Profit report',
    body: 'The dashboard’s Overview now leads with profit for the month so far, against the same days last month: what needs attention, net revenue, gross margin, contribution profit and returning-customer revenue, then break-even against the month’s fixed costs, gross profit by category and a watch list (low stock, slow stock, refund rate, orders not sent, what ads bring). Analytics › Profit opens on the same view, with the statement on its own tab. They are ordinary dashboard widgets, so they can be moved, removed and added again. Saved dashboard layouts start again once.',
    area: 'Commerce',
    to: { name: 'Dashboard' },
  },
  {
    id: 'profit-statement-percentages',
    date: '2026-12-09',
    title: 'Profit statement: every line as a share of revenue',
    body: 'On Analytics › Profit › Statement each line now shows its amount and its share of net revenue, down to contribution profit and net income as margins. The sales channel and location table shows each cost’s share under its amount. The report also starts with sample operating costs ($67,000 a month) and a 25% tax rate already in, so net income and break-even show on a first visit; change or clear them in the costs card.',
    area: 'Commerce',
    to: { name: 'ProfitReport', query: { tab: 'statement' } },
  },
  {
    id: 'tours-profit-marketplaces-subscriptions',
    date: '2026-12-09',
    title: 'Guided tours for Profit, Marketplaces and Subscriptions',
    body: 'Three more tours work like the B2B one: add ?tour=profit, ?tour=marketplaces or ?tour=subscriptions to the link and Da Vinci offers it, then a card leads through five or six steps. Profit goes from the statement to net income, by sales channel and by location; Marketplaces fixes a rejected eBay listing and connects another marketplace; Subscriptions goes from the starter kit to a failed renewal and the shopper’s account page.',
    area: 'Platform',
    to: { name: 'DaVinciExperience', query: { tour: 'profit' } },
  },
  {
    id: 'first-screen-redesign',
    date: '2026-12-09',
    title: 'The first screen has a new look',
    body: 'The link’s first screen has a larger two-tone headline, one large name field, and the two ways in no longer look alike: Talk to Da Vinci is the solid blue card, Open Maropost the quiet one. As a name is typed, the line under the field says how Da Vinci will greet it. What it asks and how it behaves are unchanged.',
    area: 'Platform',
    to: { name: 'DaVinciExperience' },
  },
  {
    id: 'b2b-tour-link',
    date: '2026-12-09',
    title: 'A link that walks a visitor through B2B ordering',
    body: 'Add ?tour=b2b to the link (with &name= for a personal one) and Da Vinci greets the visitor, then a small card leads them through seven steps on the parts store: a business applies for a trade account, the team approves it, and it orders at trade prices with a PO number and bank transfer. They can leave the tour at any step.',
    area: 'Platform',
    to: { name: 'DaVinciExperience', query: { tour: 'b2b' } },
  },
  {
    id: 'torqline-trade-accounts',
    date: '2026-12-09',
    title: 'The parts store takes trade accounts, and Quick order finds a part number',
    body: 'Torqline Auto Parts (demo) now sells to repair shops and fleets: five seeded applications, 25% off for approved accounts, a $300 minimum and bank transfer. Quick order has a field that narrows the list to a part number or a name, on every store with trade accounts.',
    area: 'Storefront',
    to: { name: 'StorefrontHome', params: { channelId: 'torqline-demo' } },
  },
  {
    id: 'first-screen-name-required',
    date: '2026-12-09',
    title: 'The first screen needs a name, and Da Vinci says it',
    body: 'The link’s first screen now asks for a name before either way in, Talk to Da Vinci or Open Maropost, so every visitor is greeted by name. When the voice service is not answering, the browser’s own voice says the greeting, name included, in place of a recording without it.',
    area: 'Platform',
    to: { name: 'DaVinciExperience' },
  },
  {
    id: 'first-screen-two-ways-in',
    date: '2026-12-09',
    title: 'The link’s first screen offers Da Vinci or Maropost',
    body: 'The first screen of the link now asks how to start: Talk to Da Vinci, the AI agent (recommended), or Open Maropost, straight to the dashboard. The name is optional and is already filled in on a ?name= link, which now shows this screen too. It asks once per tab; Not you? asks again.',
    area: 'Platform',
    to: { name: 'DaVinciExperience' },
  },
  {
    id: 'profit-report',
    date: '2026-12-08',
    title: 'Profit: from revenue to net income, by sales channel and store',
    body: 'Analytics › Profit shows what the business sold and what it kept: cost of goods, payment and marketplace fees, shipping, marketing, contribution profit, then operating costs, tax and net income. Each line says whether it is from your data, estimated, entered or still needed. Switch to Sales channels or Locations to compare each one and open its own statement.',
    area: 'Commerce',
    to: { name: 'ProfitReport', query: { tab: 'statement' } },
  },
  {
    id: 'shareable-link-visitor-name',
    date: '2026-12-08',
    title: 'The link opens on Da Vinci and greets you by name',
    body: 'The prototype now opens on Da Vinci, which asks a first-time visitor what to call them and uses that name in its greeting, the user menu and the profile. Add ?name=Sarah to a link to greet someone without asking; Not you? changes the name. A "New here?" tip points at Go to dashboard, the way into the application.',
    area: 'Platform',
    to: { name: 'DaVinciExperience' },
  },
  {
    id: 'marketplace-sales-channels',
    date: '2026-12-08',
    title: 'Marketplaces are a sales channel type',
    body: 'Amazon and eBay now show under Sales Channels › Marketplaces, with their listings, orders, tracking, returns, cancellations and sync activity. Create sales channel › Marketplace (or Connect more marketplaces) walks through Marketplace Maximizer by CrescoData to connect Walmart, TikTok Shop, Temu and more.',
    area: 'Commerce',
    to: { name: 'SalesChannels', query: { tab: 'marketplace' } },
  },
  {
    id: 'light-canvas-dots',
    date: '2026-12-08',
    title: 'The dashboard’s date menu shows the real dates',
    body: 'Choosing a range in the dashboard’s date menu now fills in its start and end dates, and the menu reads back the dates it will show and compare with; typing a date makes it a custom range. Black Friday/Cyber Monday follows the calendar (Nov 27 – 30 this year). The menu is shorter, the Last 30 days button one size smaller, and Storybook’s stories sit on the app’s dotted page background.',
    area: 'Platform',
    to: { name: 'Dashboard' },
  },
  {
    id: 'future-maropost-links',
    date: '2026-12-08',
    title: 'Links point at future.maropost.com',
    body: 'The showcase reel, the theme deck and the QA reference now link to future.maropost.com, the prototype’s main address. The old address still opens the same prototype.',
    area: 'Platform',
  },
  {
    id: 'commerce-on-main-link',
    date: '2026-12-08',
    title: 'Trade accounts, the starter kit and the candy store are on the main link',
    body: 'Everything in the notes below now runs on the main link, together with Vitaheal’s sixteen products and its new look: supplement labels with stars and reviews, the Unwind Starter Kit that renews as refills, trade accounts and the Hallonvik Candy store. Demo stores saved in this browser are set up again once.',
    area: 'Platform',
    to: { name: 'StorefrontHome', params: { channelId: 'vitaheal-demo' } },
  },
  {
    id: 'store-pages-open-at-top',
    date: '2026-12-08',
    title: 'Store pages open at their top, and orders keep the address typed at checkout',
    body: 'Opening a product, the cart or the checkout on a store now starts at the top of the page, not where the last page was scrolled, and Back returns to where you were. A Vitaheal order shows the address the shopper typed at checkout, and the store no longer promises an email when an order ships: the account page shows its tracking number.',
    area: 'Storefront',
    to: { name: 'StorefrontHome', params: { channelId: 'vitaheal-demo' } },
  },
  {
    id: 'store-orders-without-reload',
    date: '2026-12-07',
    title: 'Orders placed on a store show in the admin straight away',
    body: 'An order placed on a demo store’s checkout now appears in Commerce › Orders in an admin tab that is already open, without reloading it, and Charge now on a subscription no longer clashes with it.',
    area: 'Commerce',
    to: { name: 'SalesOrders' },
  },
  {
    id: 'subscription-wording-and-prices',
    date: '2026-12-07',
    title: 'Subscription prices and promises match what is charged',
    body: 'Changing a subscriber’s plan now quotes the price of their own flavour or size, which is what they are charged. The Vitaheal store no longer promises cancelling at any time on the 3-month supply, or reminder emails before a charge, because the prototype does neither.',
    area: 'Subscriptions',
    to: { name: 'Subscribers' },
  },
  {
    id: 'list-rows-are-links',
    date: '2026-12-07',
    title: 'Linked rows in lists work with the keyboard',
    body: 'Rows that open another page, such as the notes on this page, activity lists and setup checklists, are real links again: they can be reached with Tab, opened in a new tab, and are read out as links.',
    area: 'Platform',
  },
  {
    id: 'candy-wholesale-store',
    date: '2026-12-07',
    title: 'A sixth demo store: Hallonvik, a candy wholesaler',
    body: 'Hallonvik Candy is a made-up Swedish candy maker built like a trade catalogue: anyone can browse its pick and mix tubs and cases of bagged candy, but prices and ordering appear only once a business is approved and signs in. Each product has a spec sheet with its GTIN, case pack, allergens, ingredients and nutrition; the collection pages filter by candy type, flavor and dietary needs, and an approved buyer orders by the case on Quick order. Its theme is in the theme library, under Food and drink.',
    area: 'Storefront',
    to: { name: 'StorefrontHome', params: { channelId: 'hallonvik-demo' } },
  },
  {
    id: 'themes-by-industry',
    date: '2026-12-07',
    title: 'The theme library can be filtered by industry',
    body: 'Each demo store theme is now tagged with the industry it suits: health and wellness, clothing, auto parts, home and furniture, outdoor, or food and drink. Tabs on a store’s Themes page show one industry at a time, and the store’s own theme stays in view while it can be restored.',
    area: 'Themes',
    to: { name: 'StoreThemes', params: { channelId: 'vitaheal-demo' } },
  },
  {
    id: 'trade-only-prices',
    date: '2026-12-07',
    title: 'A store can show prices to approved trade buyers only',
    body: 'On a store’s Trade accounts page, “Who can see prices and order” can be set to approved trade buyers only, for a store that sells wholesale only. Everyone else sees the products without prices or Add to cart and is asked to sign in or apply for a trade account; prices come back as soon as an approved buyer signs in. The new Hallonvik demo store sells this way; every other store shows prices to everyone until this is changed.',
    area: 'Commerce',
    to: { name: 'StoreTradeAccounts', params: { channelId: 'hallonvik-demo' } },
  },
  {
    id: 'subscriptions-for-bkm',
    date: '2026-12-07',
    title: 'Subscriptions: a starter kit that renews as refills, and a minimum number of deliveries',
    body: 'Vitaheal sells an Unwind starter kit that renews as refills, and its 3-month supply asks for three deliveries before a shopper can cancel. The merchant can swap the product, change the quantity or address, order now, see failed renewals with their reason, export the next 30 days of orders and choose what shoppers change themselves; shoppers manage their own subscription on their account page. Renewals are still charged by hand with Charge now, and no emails are sent.',
    area: 'Subscriptions',
    to: { name: 'Subscribers' },
  },
  {
    id: 'vitaheal-health-theme',
    date: '2026-12-07',
    title: 'The Vitaheal store has the health and supplements theme’s must-haves',
    body: 'Shoppers choose a flavour or size, read the supplement facts, other ingredients, how to use it, warnings and questions, and see star ratings and reviews. Quality badges lead to a Quality and testing page, and the store has a FAQ page and a subscribe-and-save explainer on its Subscription collection. The store’s chat assistant also answers what is in a product and how to take it, from the product’s own label.',
    area: 'Storefront',
    to: { name: 'StorefrontProduct', params: { channelId: 'vitaheal-demo', handle: 'unwind-2001' } },
  },
  {
    id: 'trade-accounts',
    date: '2026-12-06',
    title: 'Businesses can apply for a trade account',
    body: 'A business applies on a store’s storefront, your team approves it in CDP › Wholesale Applications, and trade prices switch on for that buyer. Emails to the applicant are in the product requirements but not built here: they read the outcome on their account page.',
    area: 'Commerce',
    to: { name: 'WholesaleApplications' },
  },
  {
    id: 'trade-ordering',
    date: '2026-12-06',
    title: 'Trade buyers can order in bulk and pay by bank transfer',
    body: 'An approved trade buyer has a quick order page, can order again from a past order, add a PO number and pay by bank transfer. This part goes beyond the current product requirements and is shown as a proposal.',
    area: 'Storefront',
    to: { name: 'StorefrontQuickOrder', params: { channelId: 'vitaheal-demo' } },
  },
  {
    id: 'change-notes-page',
    date: '2026-12-06',
    title: 'Changes to this prototype are now listed here',
    body: 'Each change you would notice in the prototype gets a short note on this page, newest first, so you can see what is new before a demo.',
    area: 'Platform',
  },
]
