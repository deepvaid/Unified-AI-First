// The places Da Vinci can take someone to: every page of the side menu and of Settings,
// and a few views that have no menu entry of their own. Pure: no Vue, no Pinia, no `@/`
// imports, so `npm run test:davinci` runs it in Node.
//
// The pages come from the menus themselves (src/navigation/appMenu.ts,
// src/components/settings/settingsMenu.ts), so a page added to a menu is a place at once.
// What is written here is what a menu does not say: one sentence on what the page is for,
// and the words people use when they ask for it. A menu page without a note fails
// tests/davinci/places.test.ts, so this list cannot fall behind the menus.

import { buildNavGroups } from '../navigation/appMenu.ts'
import type { NavGroup, NavItem } from '../navigation/appMenu.ts'
import { SETTINGS_GROUPS } from '../components/settings/settingsMenu.ts'
import type { SubscriptionKey } from '../stores/useAccounts.ts'
import type { TourId } from '../tour/tour.ts'

/** The subscriptions a page needs, as the menus and the router name them: one, or any of several. */
export type Needs = SubscriptionKey | SubscriptionKey[]

/** Where a place is: a path of the app, or a named route with its query. */
export type PlaceTarget = string | { name: string; params?: Record<string, string>; query?: Record<string, string> }

export interface Place {
  /** Stable and readable: the trail in lower case, "analytics/profit". */
  id: string
  /** "Profit". */
  label: string
  /** "Analytics › Profit": where it sits in the menu, as the answer says it. */
  trail: string
  /** One sentence: what the page is for. */
  about: string
  /** What people call it, in lower case, beside its label. */
  words: readonly string[]
  /** Names that count only when they are all that is asked for: "take me to tax", and not "the tax day coupon". */
  alone?: string[]
  /** The page, for an account. */
  to: (accountId: string) => PlaceTarget
  /** The subscriptions the menu asks for; the router's own gate is checked as well. */
  needs?: Needs
  /** The guided tour this page belongs to. */
  tour?: TourId
  /** What Da Vinci says when it offers this place, in place of where it is and what it is for. */
  invite?: string
}

interface Note {
  about: string
  words?: readonly string[]
  tour?: TourId
  /** What to call the page when its menu title says little alone ("Overview", "Settings"). */
  label?: string
}

/** By trail. */
export const PLACE_NOTES: Record<string, Note> = {
  // ── Dashboards ───────────────────────────────────────────────────────────
  'Dashboards › Home': { label: 'Dashboard',  about: 'The Overview dashboard: revenue, orders and what needs attention, at a glance.', words: ['dashboard', 'the dashboard', 'home', 'overview dashboard', 'main dashboard'] },
  'Dashboards › Manage': { label: 'Dashboards',  about: 'Every dashboard you have: open one, make a new one, or change which is the home dashboard.', words: ['dashboards', 'manage dashboards', 'my dashboards', 'all dashboards'] },
  'Dashboards › Live': { label: 'Live view',  about: 'Live view: who is on the store right now and what is selling this minute.', words: ['live view', 'live dashboard', 'real time', 'realtime'] },

  // ── Analytics ────────────────────────────────────────────────────────────
  'Analytics › Monthly Totals': { about: 'Sales month by month, to compare one month with another.', words: ['monthly totals', 'monthly sales', 'sales by month', 'analytics'] },
  'Analytics › Sales by Order': { about: 'Sales listed order by order, with what each order came to.', words: ['sales by order', 'orders report', 'order report'] },
  'Analytics › Dispatched Orders': { about: 'The orders that have been sent out, and when.', words: ['dispatched orders', 'shipped orders report', 'dispatch report'] },
  'Analytics › Sales Summary': { about: 'Sales for a period: gross sales, discounts, returns and net sales, with where the orders came from.', words: ['sales summary', 'sales report', 'net sales', 'gross sales'] },
  'Analytics › Refunds': { about: 'What was refunded, why, which items came back, and who gave each refund.', words: ['refunds', 'refunds report', 'refund report', 'returns', 'returns report', 'refund reasons', 'faulty stock'] },
  'Analytics › Profit': { about: 'From revenue to net income, with every cost on its own line, for the business and for each sales channel and store.', words: ['profit', 'profit report', 'profit and loss', 'p&l', 'net income', 'margin', 'margins', 'profit by channel', 'profit by store', 'profitability', 'tax collected', 'tax report'], tour: 'profit' },
  'Analytics › eRFM Report': { about: 'Contacts grouped by how recently, how often and how much they engage and buy.', words: ['erfm', 'rfm', 'erfm report', 'rfm report'] },
  'Analytics › Campaign Reports': { about: 'How each email campaign did: sent, opened, clicked and what it earned.', words: ['campaign reports', 'campaign report', 'email reports', 'campaign results', 'campaign performance'] },
  'Analytics › Recurring Campaign Reports': { about: 'Results of the campaigns that send on a schedule.', words: ['recurring campaign reports', 'recurring reports'] },
  'Analytics › A/B Campaign Reports': { about: 'Results of A/B tests: which version of a campaign won.', words: ['a/b reports', 'ab reports', 'a/b campaign reports', 'ab test results', 'split test results'] },
  'Analytics › Test Campaign Reports': { about: 'Results of the test sends made before a campaign went out.', words: ['test campaign reports', 'test send reports'] },
  'Analytics › Website Reports': { about: 'Visits to the website: pages viewed, sessions and where visitors came from.', words: ['website reports', 'web reports', 'site traffic', 'website traffic', 'traffic report'] },
  'Analytics › Journey Reports': { about: 'How each journey is doing: who entered, where they are and who finished.', words: ['journey reports', 'journey report', 'automation reports'] },
  'Analytics › Custom Reports': { about: 'Reports you build yourself from the measures you choose.', words: ['custom reports', 'custom report', 'build a report', 'report builder'] },
  'Analytics › Transactional Email Reports': { about: 'Delivery and opens for transactional emails such as order confirmations.', words: ['transactional email reports', 'transactional reports'] },
  'Analytics › Log Inspector': { about: 'The record of what was sent to whom, to look up a single message.', words: ['log inspector', 'logs', 'send logs', 'message logs'] },

  // ── CDP ──────────────────────────────────────────────────────────────────
  'CDP › All Contacts': { about: 'Everyone in the account: search for a contact, open their profile, add or import more.', words: ['contacts', 'all contacts', 'customers', 'customer list', 'people', 'cdp'] },
  'CDP › Contact Lists': { about: 'The lists contacts belong to, which campaigns are sent to.', words: ['lists', 'contact lists', 'mailing lists', 'mailing list'] },
  'CDP › Segments': { about: 'Groups of contacts that match rules you set, kept up to date by themselves.', words: ['segments', 'segment list', 'audiences', 'my segments'] },
  'CDP › Contact Fields': { about: 'The fields a contact record holds, and where to add your own.', words: ['contact fields', 'custom fields', 'fields'] },
  'CDP › Contact Tags': { about: 'The tags used to label contacts.', words: ['contact tags'] },
  'CDP › Relational Tables': { about: 'Extra tables of data linked to contacts, such as purchases or bookings.', words: ['relational tables', 'data tables'] },
  'CDP › SQL Queries': { about: 'Saved SQL queries that pick contacts by anything in your data.', words: ['sql queries', 'sql', 'queries'] },
  'CDP › Secure Lists': { about: 'Lists whose contact details are kept hidden from users of the account.', words: ['secure lists'] },
  'CDP › Web Tracking': { about: 'The tracking script for your website, and what it has recorded.', words: ['web tracking', 'tracking script', 'tracking code'] },

  // ── Products ─────────────────────────────────────────────────────────────
  'Products › Product Recommendations': { about: 'The engines that pick which products to recommend, on the store and in emails.', words: ['product recommendations', 'recommendations', 'recommendation engines'] },
  'Products › Products': { about: 'The catalogue: every product with its price, stock and pictures. Add or edit one here.', words: ['products', 'catalogue', 'catalog', 'product list', 'my products', 'items'] },
  'Products › Collections': { about: 'Groups of products, as shoppers browse them on a store.', words: ['collections', 'product collections', 'categories'] },
  'Products › Size Charts': { about: 'The size charts a product page shows.', words: ['size charts', 'size chart', 'sizing'] },
  'Products › Inventory': { about: 'Stock on hand for every product, at each location.', words: ['inventory', 'stock', 'stock levels', 'stock on hand'] },
  'Products › Stocktakes': { about: 'Count stock at one location, review differences and update quantities on hand.', words: ['stocktake', 'stock take', 'stock count', 'cycle count', 'count inventory', 'physical inventory'] },
  'Products › Reservations': { about: 'Stock that is held for orders and not yet sent.', words: ['reservations', 'reserved stock', 'stock reservations'] },

  // ── Marketing ────────────────────────────────────────────────────────────
  'Marketing › Campaigns › Email Campaigns': { about: 'Every email campaign: drafts, scheduled and sent. Start a new one here.', words: ['campaigns', 'email campaigns', 'my campaigns', 'newsletters'] },
  'Marketing › Campaigns › SMS Campaigns': { about: 'Text message campaigns: drafts, scheduled and sent.', words: ['sms campaigns', 'sms', 'text campaigns', 'text messages'] },
  'Marketing › Campaigns › Transactional Email': { about: 'The emails sent by an event, such as an order confirmation or a password reset.', words: ['transactional email', 'transactional emails', 'transactional campaigns'] },
  'Marketing › Campaigns › Transactional SMS': { about: 'The text messages sent by an event, such as a delivery update.', words: ['transactional sms', 'transactional texts'] },
  'Marketing › Campaigns › Campaign Tags': { about: 'The tags used to label campaigns.', words: ['campaign tags'] },
  'Marketing › Acquisition › Acquisition Forms': { about: 'Sign-up forms and pop-ups that add contacts to a list.', words: ['forms', 'acquisition forms', 'sign-up forms', 'signup forms', 'pop-ups', 'popups'] },
  'Marketing › Acquisition › Landing Pages': { about: 'Stand-alone pages for an offer or a sign-up.', words: ['landing pages', 'landing page'] },
  'Marketing › Acquisition › Landing Page Templates': { about: 'Ready-made designs to start a landing page from.', words: ['landing page templates'] },
  'Marketing › Acquisition › Lead Ads': { about: 'Leads collected by ads on social networks, brought into your contacts.', words: ['lead ads', 'lead ad', 'facebook leads'] },
  'Marketing › Automation › Journeys': { about: 'Automated series of messages that start when something happens, such as a welcome series.', words: ['journeys', 'journey', 'automations', 'automation', 'drip campaigns', 'welcome series', 'abandoned carts', 'cart recovery'] },
  'Marketing › Automation › Data Journeys': { about: 'Journeys that move and update data instead of sending messages.', words: ['data journeys', 'data journey'] },
  'Marketing › Content': { about: 'Email designs, images and saved blocks to reuse in campaigns.', words: ['content', 'email content', 'email templates', 'templates', 'email designs', 'images'] },

  // ── Commerce ─────────────────────────────────────────────────────────────
  'Commerce › Sales Channels': { about: 'Every place the business sells: web stores, shops and marketplaces. Open a store to edit it.', words: ['sales channels', 'sales channel', 'channels', 'stores', 'my stores', 'web stores', 'online store', 'store builder'] },
  'Commerce › Orders › Sales Orders': { about: 'Every order from every channel: find one, open it, and see what still needs doing.', words: ['orders', 'sales orders', 'order list', 'my orders', 'all orders', 'returns', 'return requests'] },
  'Commerce › Orders › Draft Orders': { about: 'Orders you are putting together for a customer, not yet placed.', words: ['draft orders', 'drafts', 'draft order'] },
  'Commerce › Orders › Fulfillment': { about: 'Orders to pack and ship: pick a carrier, add tracking, mark as delivered.', words: ['fulfillment', 'fulfilment', 'fulfillments', 'shipping', 'shipments', 'pack and ship', 'to ship'] },
  'Commerce › Subscriptions › Subscribers': { about: 'Everyone on a subscription, with their next delivery and any renewal on hold or failed.', words: ['subscribers', 'subscriptions', 'subscription list', 'renewals'], tour: 'subscriptions' },
  'Commerce › Subscriptions › Plans': { label: 'Subscription plans',  about: 'The plans shoppers subscribe on: how often they deliver and what they save.', words: ['subscription plans', 'plans', 'subscription plan', 'subscriptions'], tour: 'subscriptions' },
  'Commerce › Subscriptions › Settings': { label: 'Subscription settings',  about: 'What subscribers may change themselves: skip, pause, quantity, address, cancel.', words: ['subscription settings', 'subscriber settings', 'self-service settings'], tour: 'subscriptions' },
  'Commerce › B2B › Invoices': { label: 'B2B invoices', about: 'See outstanding trade invoices and record payments on account.', words: ['invoices', 'trade invoices', 'company invoices', 'overdue invoices', 'b2b invoices', 'invoice payments'] },
  'Commerce › B2B › Companies': { about: 'The businesses you approved as trade customers, each with its buyers and the documents they sent.', words: ['companies', 'company accounts', 'business customers', 'approved businesses', 'trade customers'] },
  'Commerce › B2B › Business Applications': { about: 'Businesses that applied for a business account on a store: review, approve with a customer group, or reject.', words: ['business applications', 'business accounts', 'business account applications', 'wholesale applications', 'trade applications', 'trade accounts', 'trade account applications', 'b2b applications', 'wholesale', 'b2b'], tour: 'b2b' },
  'Commerce › B2B › Price Lists': { about: 'Prices for a group of customers, such as the trade discount the Wholesale group gets on a store.', words: ['price lists', 'price list', 'trade prices', 'wholesale prices', 'wholesale pricing', 'customer group pricing'], tour: 'b2b' },
  'Commerce › B2B › Quotes': { about: 'Prices companies asked for on a bigger order: answer with yours, and how long it stands.', words: ['quotes', 'quote requests', 'quote', 'rfq', 'b2b quotes', 'price requests'] },
  'Commerce › B2B › Emailed Orders': { about: 'Orders buyers sent by email, read for you to check before they are placed.', words: ['emailed orders', 'email orders', 'orders by email', 'order emails', 'purchase orders by email'] },
  'Commerce › B2B › Statements': { about: 'What each company owes, who is late and by how long, and a statement to send.', words: ['statements', 'statement', 'who owes me', 'late payers', 'aging report', 'receivables', 'overdue companies'] },
  'Commerce › B2B › B2B Settings': { about: 'Ways to pay for each customer group, the credit rule, payment reminders, accounting and your own fields.', words: ['b2b settings', 'ways to pay', 'payment reminders', 'credit limit rule', 'connect accounting', 'connect xero', 'b2b custom fields', 'custom fields', 'order fields', 'company fields'] },
  'Commerce › B2B › Product Access': { about: 'Products kept for some companies only, or the only products a company sees.', words: ['product access', 'private products', 'dealer only products', 'dealer-only products', 'hide products from shoppers', 'company catalog'] },
  'Commerce › Promotions › Promotions': { about: 'Discount codes and automatic offers for the stores.', words: ['promotions', 'coupons', 'discount codes', 'discounts', 'coupon codes', 'promo codes'] },
  'Commerce › Promotions › Custom Gift Cards': { about: 'Gift cards you issue yourself, for example as store credit.', words: ['custom gift cards', 'store credit'] },
  'Commerce › Promotions › Purchasable Gift Cards': { about: 'Gift cards shoppers can buy on a store.', words: ['gift cards', 'purchasable gift cards', 'gift card'] },

  // ── Retail ───────────────────────────────────────────────────────────────
  'Retail › Overview': { label: 'Retail',  about: 'The shops at a glance: today’s takings and what each store sold.', words: ['retail', 'retail overview', 'shops', 'point of sale overview'] },
  'Retail › Transactions': { label: 'Retail transactions',  about: 'Every sale rung up in a shop.', words: ['retail transactions', 'transactions', 'in-store sales', 'store sales', 'pos sales', 'pos transactions'] },
  'Retail › POS Preview': { about: 'The register as a cashier sees it, to try a sale.', words: ['pos', 'pos preview', 'point of sale', 'register', 'the till', 'cash register'] },
  'Retail › Stores': { label: 'Retail stores',  about: 'The physical shops, as sales channels.', words: ['physical stores', 'shop locations', 'retail stores', 'store locations', 'locations'] },

  // ── Maropay ──────────────────────────────────────────────────────────────
  'Maropay › Overview': { label: 'Maropay',  about: 'Payments at a glance: what was taken, what is on its way to the bank and what needs attention.', words: ['maropay', 'payments', 'payments overview'] },
  'Maropay › Transactions': { label: 'Maropay transactions',  about: 'Every payment taken through Maropay, with its status.', words: ['payment transactions', 'transactions', 'maropay transactions', 'card payments', 'payments list'] },
  'Maropay › Payouts': { about: 'The money paid out to your bank account, and when the next payout lands.', words: ['payouts', 'payout', 'bank payouts', 'deposits'] },
  'Maropay › Disputes': { about: 'Payments a customer has disputed with their bank, and what to send in reply.', words: ['disputes', 'chargebacks', 'chargeback', 'dispute'] },
  'Maropay › Settings': { label: 'Maropay settings',  about: 'Payment settings: the business details, the bank account and which stores take Maropay.', words: ['maropay settings', 'payment settings', 'payments settings'] },

  // ── Merchandise, Service, Da Vinci, Apps ─────────────────────────────────
  'Merchandise › Select sales channel': { label: 'Merchandise',  about: 'Search and merchandising for a store: synonyms, pinned results, redirects and recommendations.', words: ['merchandise', 'merchandising', 'merchandise cloud', 'site search', 'search rules', 'synonyms', 'pinned results'], tour: 'merchandising' },
  'Service › Tickets': { about: 'The service inbox: customer questions from every inbox, to answer and close.', words: ['tickets', 'service', 'support', 'helpdesk', 'help desk', 'inbox', 'service desk', 'customer service'] },
  'Da Vinci AI › Overview': { label: 'Da Vinci',  about: 'What Da Vinci can do across the platform, and where to start.', words: ['da vinci', 'da vinci overview', 'ai overview'] },
  'Da Vinci AI › Chatbots': { about: 'The chatbots that answer shoppers on a store: what they know and how they sound.', words: ['chatbots', 'chatbot', 'chat bot', 'store assistant'] },
  'Da Vinci AI › Ask Da Vinci': { about: 'Da Vinci as a full page: ask questions, build charts and keep your conversations.', words: ['ask da vinci', 'da vinci studio', 'copilot', 'da vinci chat'] },
  'Da Vinci AI › AI experience': { about: 'Da Vinci by voice: talk to it and it answers out loud.', words: ['ai experience', 'voice', 'talk to da vinci', 'voice assistant'] },
  Apps: { about: 'The app store: integrations and add-ons you can connect.', words: ['apps', 'app store', 'add-ons', 'addons'] },

  // ── Settings ─────────────────────────────────────────────────────────────
  'Settings › Profile & security': { about: 'Your name, your photo and how you sign in.', words: ['profile', 'my profile', 'my password', 'change my password', 'two-step sign-in', 'profile photo'] },
  'Settings › Preferences': { about: 'Your time zone, your language and which alerts you get.', words: ['preferences', 'my preferences', 'language', 'time zone', 'timezone', 'notification settings', 'notification preferences'] },
  'Settings › Account Defaults': { about: 'The account’s defaults: company details, sender name and address used when nothing else is set.', words: ['account defaults', 'account settings', 'company details', 'default sender', 'sender name', 'from name', 'from address'] },
  'Settings › Account & Billing': { about: 'Your plan, invoices and payment method.', words: ['billing', 'account and billing', 'invoices', 'my plan', 'subscription plan and billing', 'payment method', 'upgrade'] },
  'Settings › Users': { about: 'Who can sign in to this account: invite someone or change what they can do.', words: ['users', 'team', 'team members', 'teammate', 'teammates', 'invite a user', 'a new user', 'a colleague', 'user management'] },
  'Settings › Partner access': { about: 'The agencies and app makers who work in your account: answer a request, change what one can do, or end it.', words: ['partner access', 'agency access', 'give an agency access', 'let an agency in', 'access code', 'collaborator access', 'collaborators'] },
  'Settings › Roles & Permissions': { about: 'The roles users are given, and what each role may see and change.', words: ['roles', 'permissions', 'roles and permissions', 'access rights'] },
  'Settings › Audit Log': { about: 'A record of who changed what in the account, and when.', words: ['audit log', 'audit trail', 'activity log'] },
  'Settings › API keys': { about: 'The keys your own programs and partners use, and how to call the API.', words: ['api keys', 'api key', 'api'] },
  'Settings › HTTP Post URLs': { about: 'Webhooks: the addresses called when something happens in the account.', words: ['webhooks', 'webhook', 'http post url', 'http post urls'] },
  'Settings › DNS Setup': { about: 'The DNS records that let you send email from your own domain.', words: ['dns', 'dns setup', 'sending domain', 'domain setup', 'dkim', 'spf', 'domain authentication'] },
  'Settings › Integrations': { about: 'The tools that work with Maropost.', words: ['integrations', 'connections', 'connected services'] },
  'Settings › Background jobs': { about: 'What is scheduled or running right now, such as a campaign that has not been sent yet.', words: ['background jobs', 'process queue', 'running jobs', 'scheduled jobs'] },
  'Settings › Payment Account': { about: 'The payment account the stores are paid through.', words: ['payment account'] },
  'Settings › Inboxes': { about: 'The service inboxes customer messages arrive in.', words: ['inboxes', 'service inboxes', 'support inboxes'] },
  'Settings › Reply Templates': { about: 'Saved replies for service agents.', words: ['reply templates', 'saved replies', 'canned replies', 'macros'] },
  'Settings › Ticket Types': { about: 'The types a ticket can be given.', words: ['ticket types'] },
  'Settings › Tags': { label: 'Ticket tags',  about: 'The tags used to label service tickets.', words: ['ticket tags', 'service tags'] },
  'Settings › Agents': { about: 'The people who answer tickets, and which inboxes they work in.', words: ['agents', 'service agents', 'support agents'] },
  'Settings › AI Settings': { about: 'How Da Vinci may be used in this account.', words: ['ai settings', 'da vinci settings'] },
}

/** Where Da Vinci makes a store with the merchant: what a request to open one is answered with. */
export const STORE_MAKER_PLACE = 'da-vinci/store-maker'

/** Views that have no menu entry of their own. */
const EXTRA_PLACES: readonly (Omit<Place, 'id'> & { id?: string })[] = [
  {
    label: 'Tax Categories', trail: 'Commerce › Products › Tax Categories',
    about: 'The tax categories your products are put in, such as clothing or food.',
    words: ['tax categories', 'tax category', 'tax settings'],
    alone: ['tax', 'taxes', 'sales tax', 'vat'],
    to: (accountId) => ({ name: 'ProductTaxCategory', params: { accountId } }),
    needs: 'commerce',
  },
  {
    label: 'Failed renewals', trail: 'Commerce › Subscriptions › Subscribers › Failed renewals',
    about: 'The subscriptions whose last renewal payment failed, with when each is tried again, so you can fix them.',
    words: ['failed renewals', 'failed renewal', 'failed payments', 'failed subscriptions', 'renewals that failed'],
    to: (accountId) => ({ name: 'Subscribers', params: { accountId }, query: { tab: 'failed' } }),
    needs: ['commerce', 'retail'], tour: 'subscriptions',
  },
  {
    label: 'Renewals on hold', trail: 'Commerce › Subscriptions › Subscribers › On hold',
    about: 'The subscriptions whose renewal waits because its product is out of stock or no longer sold.',
    words: ['renewals on hold', 'subscriptions on hold', 'held renewals', 'renewals waiting for stock'],
    to: (accountId) => ({ name: 'Subscribers', params: { accountId }, query: { tab: 'on-hold' } }),
    needs: ['commerce', 'retail'], tour: 'subscriptions',
  },
  {
    label: 'Marketplaces', trail: 'Commerce › Sales Channels › Marketplaces',
    about: 'Amazon, eBay and the other marketplaces you sell on, as sales channels: their listings, orders and sync.',
    words: ['marketplaces', 'marketplace', 'amazon', 'ebay', 'walmart', 'marketplace channels', 'marketplace maximizer'],
    to: (accountId) => ({ name: 'SalesChannels', params: { accountId }, query: { tab: 'marketplace' } }),
    needs: 'commerce', tour: 'marketplaces',
  },
  {
    label: 'Store maker', trail: 'Da Vinci › Store maker',
    about: 'Where Da Vinci makes a web store with you: say what you sell, shape the brand, set the prices, and open it.',
    words: ['store maker', 'make a store', 'my unfinished store', 'the store i started', 'the store we started'],
    to: (accountId) => ({ name: 'DaVinciStore', params: { accountId, briefId: '' } }),
    needs: 'commerce',
    invite: 'Let’s make it together. You say what you sell, and I draw the brand, set out your products and build the store. It opens to shoppers only when you say so.',
  },
  {
    label: 'Store settings', trail: 'Commerce › Sales Channels › Your store',
    about: 'Open a store to change its theme, pages, menus, shipping, payments and checkout.',
    words: [
      'my store', 'my shop', 'my online store', 'my web store', 'store settings', 'theme editor', 'theme builder', 'store theme', 'store themes', 'themes', 'checkout settings', 'checkout builder',
      'shipping settings', 'shipping methods', 'shipping method', 'shipping rates', 'shipping rate', 'shipping zones', 'set up shipping', 'set up free shipping', 'free shipping', 'delivery settings', 'store pages', 'store navigation', 'store menus', 'store payments', 'payment settings',
    ],
    to: (accountId) => ({ name: 'SalesChannels', params: { accountId }, query: { tab: 'web_store' } }),
    needs: 'commerce',
  },
  {
    label: 'Settings', trail: 'Account menu › All settings',
    about: 'Everything you can set, for yourself and for the account, in one list.',
    words: ['settings', 'all settings', 'general settings'],
    to: (accountId) => ({ name: 'Settings', params: { accountId } }),
  },
  {
    label: 'What’s new', trail: 'Help menu › What’s new',
    about: 'What changed lately, newest first, each with a link to see it.',
    words: ['what’s new', "what's new", 'whats new', 'change notes', 'changelog', 'release notes', 'latest changes'],
    to: (accountId) => ({ name: 'WhatsNew', params: { accountId } }),
  },
]

/** "Analytics › Profit" → "analytics/profit". */
const idOf = (trail: string): string => trail.toLowerCase().replace(/’/g, '').split(' › ').map((part) => part.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).join('/')

/** The menu's pages with their trails: a sub-group adds its title to the trail. */
function menuPages(groups: NavGroup[]): { trail: string; label: string; route: string; needs?: Needs }[] {
  return groups.flatMap((group) => {
    if (!group.items.length) return group.singleRoute ? [{ trail: group.title, label: group.title, route: group.singleRoute, needs: group.requires }] : []
    return group.items.flatMap((entry) => {
      const leaves: { item: NavItem; trail: string }[] = 'isSubGroup' in entry
        ? entry.items.map((item) => ({ item, trail: `${group.title} › ${entry.title} › ${item.title}` }))
        : [{ item: entry, trail: `${group.title} › ${entry.title}` }]
      return leaves.map(({ item, trail }) => ({ trail, label: item.title, route: item.route, needs: item.requires ?? group.requires }))
    })
  })
}

const ACCOUNT = '{account}'

/** The trails of every menu page, Settings included: what must have a note. */
export function menuTrails(): string[] {
  return [
    ...menuPages(buildNavGroups(ACCOUNT, 0)).map((page) => page.trail),
    ...SETTINGS_GROUPS.flatMap((group) => group.items.map((item) => `Settings › ${item.label}`)),
  ]
}

/** Every place, in menu order, then the extra views. */
export const PLACES: readonly Place[] = [
  ...menuPages(buildNavGroups(ACCOUNT, 0)).map(({ trail, label, route, needs }): Place => ({
    id: idOf(trail),
    label: PLACE_NOTES[trail]?.label ?? label,
    trail,
    about: PLACE_NOTES[trail]?.about ?? '',
    words: PLACE_NOTES[trail]?.words ?? [],
    to: (accountId) => route.split(ACCOUNT).join(accountId),
    // The menu lists these two for a plan with Da Vinci, but they open in every account, as the app bar's own menu does.
    needs: /\/da-vinci\/(?:copilot|experience)$/.test(route) ? undefined : needs,
    tour: PLACE_NOTES[trail]?.tour,
  })),
  ...SETTINGS_GROUPS.flatMap((group) => group.items.map((item): Place => {
    const trail = `Settings › ${item.label}`
    return {
      id: idOf(trail), label: PLACE_NOTES[trail]?.label ?? item.label, trail,
      about: PLACE_NOTES[trail]?.about ?? '', words: PLACE_NOTES[trail]?.words ?? [],
      to: (accountId) => ({ name: item.routeName, params: { accountId } }),
      tour: PLACE_NOTES[trail]?.tour,
    }
  })),
  ...EXTRA_PLACES.map((place): Place => ({ ...place, id: idOf(place.trail) })),
]

export function placeById(id: string): Place | undefined {
  return PLACES.find((place) => place.id === id)
}

// ── Finding the place a request means ────────────────────────────────────────

const plain = (text: string): string => ` ${text.toLowerCase().replace(/[’']/g, '’').replace(/[^a-z0-9&/’ -]+/g, ' ').replace(/\s+/g, ' ').trim()} `

/** One letter more, less, changed or two swapped: "setings" for "settings". Short words are too alike for it. */
function nearly(a: string, b: string): boolean {
  if (a === b) return true
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++
  const restA = a.slice(i), restB = b.slice(i)
  return restA.slice(1) === restB || restA === restB.slice(1) || restA.slice(1) === restB.slice(1) || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
}
const one = (word: string): string => (word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word)
const LEAD = /^.*?\b(?:to|too|into|open|find|where(?:’s| is| are))\b/
const AROUND = new Set(['the', 'my', 'our', 'a', 'an', 'please', 'page', 'screen', 'section', 'tab', 'up', 'now'])
/** What is asked for, all of it, is the name, give or take a plural or a slip of the keyboard. */
function isRoughly(request: string, name: string): boolean {
  const said = request.replace(LEAD, '').trim().split(' ').filter((word) => !AROUND.has(word)).map(one)
  const wanted = name.trim().split(' ').map(one)
  return said.length === wanted.length && wanted.every((word, i) => nearly(said[i]!, word))
}

/** How well a request names a place: the longest of its names found whole in the request, in words. */
function nameScore(request: string, place: Place, holds: (request: string, name: string) => boolean): number {
  let best = 0
  for (const name of [place.label, ...place.words, ...(place.alone ?? [])]) {
    const phrase = plain(name)
    if (place.alone?.includes(name) ? !isRoughly(request, phrase) : !holds(request, phrase)) continue
    // A longer name is a surer match; the page's own label wins a tie with a nickname.
    const score = phrase.trim().split(' ').length * 10 + (name === place.label ? 1 : 0)
    if (score > best) best = score
  }
  return best
}

/**
 * The places a request names, best first: one when it is clear, two when the two best
 * are as good as each other ("subscriptions": Subscribers, or Plans), none when it names
 * no place. Never more than two: three buttons is a menu, not an answer.
 */
export function matchPlaces(text: string, places: readonly Place[] = PLACES): Place[] {
  const request = plain(text)
  const score = (holds: (request: string, name: string) => boolean) => places
    .map((place, order) => ({ place, order, score: nameScore(request, place, holds) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
  // As it is written first; roughly only when that finds nothing.
  const exact = score((said, name) => said.includes(name))
  const scored = exact.length ? exact : score(isRoughly)
  if (!scored.length) return []
  const [first, second] = scored
  return second && second.score === first!.score ? [first!.place, second.place] : [first!.place]
}

/**
 * The places of a request that may list several: "orders, campaigns and tickets" are three pages, not the one
 * with the longest name. Each part has to name a page by itself, so "terms and conditions" stays one.
 */
export function placesAsked(text: string, places: readonly Place[] = PLACES): Place[] {
  const parts = text.split(/\s*,\s*(?:and\s+)?|\s+(?:and|plus)\s+(?:then\s+)?(?:to\s+)?/i).filter((part) => part.trim())
  const found = parts.length > 1 && parts.length <= 4 ? parts.map((part) => matchPlaces(part, places)) : []
  if (!found.length || found.some((places) => !places.length)) return matchPlaces(text, places)
  return [...new Set(found.map(([first]) => first!))]
}
