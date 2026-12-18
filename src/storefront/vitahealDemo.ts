// The "Vitaheal (demo)" store: everything seeded for sales channel `vitaheal-demo`.
//
// Vitaheal is a fictional brand. It stands in for BKM Health, the first reference
// brand for Commerce Cloud (docs/store-builder/bkm-build-prompt.md, section 6), so
// sales people can show the store to any prospect. This file holds the store's data
// in one place; each Pinia store spreads its part into its own seed:
//
//   useSalesChannels    VITAHEAL_CHANNEL
//   useCommerce         vitahealProducts(), vitahealSubscriptionOrders()
//   useProductExtras    VITAHEAL_COLLECTIONS
//   useStoreThemes      VITAHEAL_THEME_STYLES, VITAHEAL_THEME_TEMPLATES
//   useStoreContent     VITAHEAL_CONTENT, VITAHEAL_BLOG_SEO
//   useStoreNavigation  VITAHEAL_MENUS
//   useStorefront       VITAHEAL_CHROME
//   useSubscriptions    VITAHEAL_PLANS, vitahealSubscriptions()
//   useTradeAccounts    VITAHEAL_TRADE_SETTINGS, vitahealTradeApplications()
//   useChatbot          VITAHEAL_CHATBOT, VITAHEAL_CONVERSATIONS
//   useStoreCampaigns   vitahealCampaigns()
//   useMerchandising    VITAHEAL_MERCHANDISING
//
// src/storefront/demoStores/vitaheal.ts wraps all of it as the store's blueprint,
// which is how the stores read it once they seed per store.
//
// The catalogue has the shape of BKM's (variants, prices, collections), which
// is what the requirements test. The brand, product and flavour names are made up,
// the copy is written for this prototype, and the pictures are free-licence stock
// photos kept in public/storefront/vitaheal (credits in its CREDITS.md), never BKM's.
//
// Since the feedback round (2026-11-24) the store carries the health-store features
// first built for Daybloom: a mega menu in the header, a strip of promises on the home
// page, a table of facts on every product with rows under its description, a line
// under each collection's title, and the product page's Purchase options block. Its two
// plans, its prices and its brand are as they were.
//
// Since the second feedback round (2026-11-25) it is drawn on the Lumos look: the sections
// drawing, Inter with uppercase headings, boxed product cards, a hero with a badge and
// three figures, a carousel of goals, the promises as cards, a search field in the header
// and the newsletter as a footer column. It keeps its own navy, badges and wordmark, and
// everything above: the mega menu, the plans and Purchase options, the facts, the
// promises and the collection lines. Its products, plans and copy did not change.
//
// Since the third round (Akhilesh, 2026-11-25) it is a Swedish brand's US store: it sells in
// US dollars, its kronor prices became US price points (399 kr is $39.99, 279 kr is $27.99),
// free shipping starts at $50, and its checkout, subscribers and delivery are American. It is
// still made in Sweden, by Vitaheal AB in Stockholm.
//
// Since the fast-track work (2026-12-07, merged with the feedback rounds on 2026-12-08) its
// products carry a supplement's label where they have one (a facts panel, other ingredients,
// directions, warnings and questions), stars, three reviews and claim badges; the rest show
// their facts as a table. It sells an Unwind starter kit, only on the 3-month supply, that
// renews as refills (two refills, hidden from the storefront, are what renewals send); the
// 3-month supply asks for three deliveries before a shopper can cancel; and businesses can
// apply for a trade account. Shipping is free on every order, as the checkout charges none
// (the copy said "free shipping over $50", a threshold the checkout never had).
//
// Everything a visitor can see or click must read like a real store: no internal
// wording, no link to a missing page, and never BKM's name (the test checks that).
// SKUs and weights are placeholders. It imports only types and the pure rule modules,
// so Node can run it: `npm run test:storefront` checks it against the reference tables.
//
// Since the health and supplements theme (2026-12-07) each product also carries what a
// supplement's page shows (src/storefront/productContent.ts): its facts panel, other
// ingredients, directions, warnings, a few questions, the store's claim badges that
// apply, a rating and three reviews. The facts are made up for these made-up products.
// The claims are generic words, never a real certifier's name or mark, and the reviews
// talk about taste, routine and delivery only, never what a product does for anyone's health.
//
// Since subscriptions for BKM (2026-12-07) the store also has BKM's subscription shape: an
// Unwind starter kit sold only on the 3-month supply, which renews as three refill bags, Clear
// Focus renewing as refill pouches, two refills hidden from the storefront, and three orders
// before a shopper can cancel the 3-month supply. Every page, plan and chatbot line that used to
// promise cancelling at any time says so. A few subscribers' orders are seeded too, so Commerce
// lists first orders and renewals before anyone checks out.

import type { KitComponent, Order, OrderLineItem, Product, ProductVariant } from '../stores/useCommerce.ts'
import type { ThemeStyles } from '../stores/themeBuilderData.ts'
import type { SalesChannel } from '../stores/useSalesChannels.ts'
import type { ContentEntry, BlogSeoSettings } from '../stores/useStoreContent.ts'
import type { StoreMenu } from '../stores/useStoreNavigation.ts'
import type { StorefrontChrome } from '../stores/useStorefront.ts'
import type { ChatbotConfig, ChatbotConversation } from '../stores/useChatbot.ts'
import { money, toDecimal } from '../maropay/money.ts'
import { linePlan, nextChargeDate, planForProduct, pricePerDelivery, renewalStep } from '../subscriptions/plans.ts'
import type { PurchaseOptionSetting, SubscriptionPlan } from '../subscriptions/plans.ts'
import { recordFailure, renewalLine } from '../subscriptions/contracts.ts'
import type { ContractEvent, ContractOrder, ContractStatus, FailureReason, SubscriptionContract } from '../subscriptions/contracts.ts'
import { approve, reject, requestInfo, sampleDocument, submit } from '../b2b/applications.ts'
import type { ApplicationInput, TradeApplication } from '../b2b/applications.ts'
import { WHOLESALE_GROUP } from '../b2b/settings.ts'
import type { TradeSettings } from '../b2b/settings.ts'
import type { StoreCampaign } from './campaigns.ts'
import type { PageRedirect, RecommendationEngine, SearchPin, Synonym } from '../stores/useMerchandising.ts'
import { createBlock, createSection } from './themeSections.ts'
import type { TemplateType, ThemeSection } from './themeSections.ts'
import { productHandle } from './handles.ts'
import type { ClaimBadge, FaqEntry, ProductBenefit, ProductRating, ProductReview, ProductStory, SupplementFacts } from './productContent.ts'

export const VITAHEAL_CHANNEL_ID = 'vitaheal-demo'
export const VITAHEAL_CHANNEL_NAME = 'Vitaheal (demo)'

export const VITAHEAL_CHANNEL: SalesChannel = {
  id: VITAHEAL_CHANNEL_ID,
  accountId: '2000290',
  name: VITAHEAL_CHANNEL_NAME,
  storeNumber: 12,
  type: 'web_store',
  provider: 'maropost_store_builder',
  status: 'connected',
  health: 'healthy',
  description: 'Swedish supplements brand selling in the US. Most orders are subscriptions, and prices are in US dollars.',
  connectedClouds: ['commerce', 'store_builder'],
  createdAt: '2026-11-16T09:00:00Z',
  updatedAt: '2026-11-16T09:00:00Z',
  lastActivityAt: '2026-11-16T09:00:00Z',
  webStore: {
    domain: '2000290-12.uat.maropost.store',
    storeBuilderEnabled: true,
    published: true,
    merchandiseConnected: false,
    currency: 'USD',
    demo: true,
  },
}

/**
 * What the store's own page in the admin says about the store, where other web
 * stores show one placeholder company and dollar figures. The company and its
 * details are made up, like the brand.
 */
export const VITAHEAL_ADMIN = {
  /** Revenue of the last 30 days, in the store's currency. */
  revenue: '$184.5K',
  themeName: 'Vitaheal 2.0',
  business: [
    { label: 'Legal name', value: 'Vitaheal AB' },
    { label: 'Business type', value: 'Limited company (aktiebolag)' },
    { label: 'Reg. number', value: '559999-0000' },
    { label: 'Phone', value: '+46 8 465 004 12' },
    { label: 'Public email', value: 'hello@vitaheal.example' },
    { label: 'Support email', value: 'hello@vitaheal.example' },
    { label: 'Website', value: '2000290-12.uat.maropost.store' },
    { label: 'Street', value: 'Hantverkargatan 8' },
    { label: 'City / region', value: '112 21 Stockholm' },
    { label: 'Country', value: 'Sweden' },
  ],
} as const

// ── Theme ────────────────────────────────────────────────────────────────────

/**
 * Vitaheal's navy and badge colours on the Lumos look: Inter throughout with medium-weight
 * uppercase headings, uppercase navy buttons with corners of 4, white cards of radius 8
 * with a soft shadow on a near-white surface, and a pale navy tint behind the goal
 * carousel. A 1328px page with 56px gutters, a 64px hero headline and 32px section
 * titles. Drawn with the sections drawing.
 *
 * Contrast (WCAG 2.1, checked in tests/storefront/vitahealDemo.test.ts): text on the page
 * 16.5:1, on the surface 15.8:1, on the tint 15.0:1; muted text on the page 5.8:1, on the
 * surface 5.5:1, on the tint 5.3:1; white on the navy button 16.0:1, on its hover 12.6:1;
 * the navy as text on the tint 14.5:1; white on the violet sale badge 4.9:1, and the violet
 * as a price on a white card 4.9:1; near-black on the lime badge 16.9:1. Form fields are
 * edged in a mid grey, 3.2:1 on the page and on a card (WCAG 2.1 asks 3:1 of a field's
 * edge); the hairlines between rows and around cards stay the paler divider.
 */
export const VITAHEAL_THEME_STYLES: ThemeStyles = {
  brandColor: '#0a2240',
  accentColor: '#0a2240',
  background: '#ffffff',
  textColor: '#1b1f27',
  headingFont: 'Inter',
  bodyFont: 'Inter',
  cornerRadius: 4,
  buttonStyle: 'solid',
  saleBadgeColor: '#6d52ff',
  customBadgeColor: '#e4ff52',
  soldOutBadgeColor: '#000000',
  drawing: 'sections',
  // Read by the sections drawing only.
  buttonColor: '#0a2240',
  surfaceColor: '#f8fafc',
  mutedColor: '#5f6672',
  dividerColor: '#e5e8ee',
  headingCase: 'Uppercase',
  headingWeight: 500,
  cardColor: '#ffffff',
  cardRadius: 8,
  cardShadow: 'Soft',
  buttonBorderColor: '#0a2240',
  buttonHoverColor: '#16335c',
  buttonCase: 'Uppercase',
  tintColor: '#f1f4f9',
  measure: 1328,
  gutter: 56,
  heroTitleSize: 64,
  sectionTitleSize: 32,
  controlBorderColor: '#8c919b',
}

/** Where the store's photos live, as the browser asks for them (the files are in public/). */
export const VITAHEAL_PHOTO_DIR = '/storefront/vitaheal'

/** The photos the theme's home page uses. Product photos are named on each product. */
export const VITAHEAL_PHOTOS = {
  hero: `${VITAHEAL_PHOTO_DIR}/hero.jpg`,
  storyUnwind: `${VITAHEAL_PHOTO_DIR}/story-unwind.jpg`,
  storyFocus: `${VITAHEAL_PHOTO_DIR}/story-focus.jpg`,
  tileSleep: `${VITAHEAL_PHOTO_DIR}/tile-sleep.jpg`,
  tileSport: `${VITAHEAL_PHOTO_DIR}/tile-sport.jpg`,
  tileLongevity: `${VITAHEAL_PHOTO_DIR}/tile-longevity.jpg`,
  tileHydrate: `${VITAHEAL_PHOTO_DIR}/tile-hydrate.jpg`,
  tileImmunity: `${VITAHEAL_PHOTO_DIR}/tile-immunity.jpg`,
} as const

// ── Catalogue ────────────────────────────────────────────────────────────────

export const VITAHEAL_COLLECTION_NAMES = ['Subscription', 'Sport', 'Longevity', 'Sleep', 'Hydrate', 'Immunity'] as const
type VitahealCollection = (typeof VITAHEAL_COLLECTION_NAMES)[number]

interface VariantSeed {
  title: string
  sku: string
  /** US dollars. */
  price: number
  compareAt?: number
  weightKg: number
  stock: number
}

/** The claims a Vitaheal product may carry, by id. */
type VitahealBadge = 'vegan' | 'third-party-tested' | 'made-in-sweden' | 'no-added-sugar'

/**
 * The store's claim badges, in the order they are shown. Each links to its section of
 * the Quality and testing page (`/page/quality`), which says what the claim means.
 * Generic words only: no certifier's name or mark.
 */
export const VITAHEAL_CLAIM_BADGES: (ClaimBadge & { id: VitahealBadge })[] = [
  // Each note is the quality page's own words for the claim, shortened to a line (the product page's Quality and testing row).
  { id: 'vegan', label: 'Vegan', href: '/page/quality#vegan', note: 'Nothing from animals, capsules included.' },
  { id: 'third-party-tested', label: 'Third-party tested', href: '/page/quality#third-party-tested', note: 'An independent laboratory tests a sample of every batch for what the label says, heavy metals and microbes.' },
  { id: 'made-in-sweden', label: 'Made in Sweden', href: '/page/quality#made-in-sweden', note: 'Blended, filled and packed in Sweden, then shipped from our US warehouse.' },
  { id: 'no-added-sugar', label: 'No added sugar', href: '/page/quality#no-added-sugar', note: 'No sugar or syrup added; where it tastes sweet, it is sweetened with stevia leaf extract.' },
]

/** The statement a US store prints under a supplement's facts and in its footer (21 CFR 101.93). */
export const VITAHEAL_DISCLAIMER = 'These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.'

/** What every supplement's label warns: the daily serving, who asks a doctor first, children. */
const SUPPLEMENT_WARNINGS = 'Do not take more than the recommended daily serving. A food supplement is not a substitute for a varied, balanced diet and a healthy lifestyle.\n\nAsk your doctor before use if you are pregnant, nursing, taking medication or have a medical condition. Not for children under 18.\n\nKeep out of reach of children. Store in a cool, dry place with the lid closed.'

/** The warning a US label must carry on a product with iron in it (21 CFR 101.17(e)). */
const IRON_WARNING = 'WARNING: Accidental overdose of iron-containing products is a leading cause of fatal poisoning in children under 6. Keep this product out of reach of children. In case of accidental overdose, call a doctor or poison control center immediately.'

const NO_DAILY_VALUE = '† Daily Value not established.'
const CALORIE_DIET = 'Percent Daily Values are based on a 2,000 calorie diet.'

/** Balance and its refill bag are one product, so they share their facts and questions. */
const BALANCE_FACTS: SupplementFacts = {
  servingSize: '1 scoop (7 g)',
  servingsPerContainer: '30',
  rows: [
    { ingredient: 'Vitamin D3 (as cholecalciferol from lichen)', amount: '20 mcg', dailyValue: '100%' },
    { ingredient: 'Vitamin B6 (as pyridoxal 5′-phosphate)', amount: '2 mg', dailyValue: '118%' },
    { ingredient: 'Folate (as L-methylfolate)', amount: '400 mcg DFE', dailyValue: '100%' },
    { ingredient: 'Iron (as iron bisglycinate)', amount: '9 mg', dailyValue: '50%' },
    { ingredient: 'Magnesium (as magnesium citrate)', amount: '100 mg', dailyValue: '24%' },
  ],
  footnote: CALORIE_DIET,
}
const BALANCE_FAQ: FaqEntry[] = [
  { question: 'What does Balance taste like?', answer: 'A light peach flavor, sweetened with stevia leaf extract. It has no added sugar.' },
  { question: 'What is the difference between Balance and Balance Refill?', answer: 'They hold the same 30 servings. Balance comes in a can; the refill is a bag you pour into the can you already have.' },
  { question: 'Is Balance vegan?', answer: 'Yes. Its vitamin D3 comes from lichen, and nothing in it comes from animals.' },
]

/** Unwind, its starter kit and its refill hold the same powder, so they share its label. */
const UNWIND_FACTS: SupplementFacts = {
  servingSize: '1 scoop (6 g)',
  servingsPerContainer: '30',
  rows: [
    { ingredient: 'Magnesium (as magnesium bisglycinate)', amount: '200 mg', dailyValue: '48%' },
    { ingredient: 'Glycine', amount: '3 g', dailyValue: '†' },
    { ingredient: 'L-theanine', amount: '200 mg', dailyValue: '†' },
    { ingredient: 'Lemon balm leaf extract', amount: '150 mg', dailyValue: '†' },
  ],
  footnote: NO_DAILY_VALUE,
}
const UNWIND_INGREDIENTS = 'Natural raspberry flavor, citric acid, stevia leaf extract.'

/** Clear Focus and its refill hold the same capsules. */
const CLEAR_FOCUS_FACTS: SupplementFacts = {
  servingSize: '2 capsules',
  servingsPerContainer: '30',
  rows: [
    { ingredient: 'Vitamin B6 (as pyridoxal 5′-phosphate)', amount: '2 mg', dailyValue: '118%' },
    { ingredient: 'Vitamin B12 (as methylcobalamin)', amount: '25 mcg', dailyValue: '1,042%' },
    { ingredient: 'L-tyrosine', amount: '500 mg', dailyValue: '†' },
    { ingredient: 'Citicoline', amount: '250 mg', dailyValue: '†' },
    { ingredient: 'Rhodiola root extract', amount: '200 mg', dailyValue: '†' },
  ],
  footnote: NO_DAILY_VALUE,
}
const CLEAR_FOCUS_INGREDIENTS = 'Vegetable capsule (hypromellose), rice flour.'

// Subscriptions for BKM (2026-12-07): a starter kit sold only on the 3-month supply, and two
// refills the shopper never sees, which renewals send instead (VITAHEAL_PLANS' renewal rules).
const UNWIND_ID = 2001
const CLEAR_FOCUS_ID = 2002
/** One can and two refill bags of Unwind: three months to start, then refills. */
export const VITAHEAL_STARTER_KIT_ID = 2017
/** The refill bag the kit's renewals send. Hidden from the storefront. */
export const VITAHEAL_UNWIND_REFILL_ID = 2018
/** The refill pouch Clear Focus on the 3-month supply renews as. Hidden, and out of stock: the seeded failed renewal waits on it. */
export const VITAHEAL_CLEAR_FOCUS_REFILL_ID = 2019

/** A seeded variant's id on the home channel: the product's id times ten, plus its place from 1. */
const variantIdOf = (productId: number, index: number): number => productId * 10 + index + 1

interface ProductSeed {
  id: number
  name: string
  subtitle: string
  description: string
  /** Its two photos are `<photo>-1.jpg` (the pack) and `<photo>-2.jpg` in VITAHEAL_PHOTO_DIR. */
  photo: string
  /** The option the variants differ by; absent for a single-variant product. */
  option?: string
  variants: VariantSeed[]
  /** What the product is for first: the product page's breadcrumb uses the first one. */
  collections: VitahealCollection[]
  /** Sold only on a plan (the starter kit). Absent: once or on a plan. */
  purchaseOption?: PurchaseOptionSetting
  /** Never shown on the storefront: a refill that only renewals send. */
  hidden?: boolean
  /** A kit's parts: another seeded product, in one of its variants (by title) when it has a choice. */
  components?: { productId: number; variant?: string; qty: number }[]
  /** Its facts panel; absent for Nasal Strips, which is not a supplement. */
  facts?: SupplementFacts
  /** The label's "Other ingredients" line; absent with the facts. */
  ingredients?: string
  directions?: string
  warnings?: string
  faq?: FaqEntry[]
  badges?: VitahealBadge[]
  rating?: ProductRating
  /** Three, newest first: taste, routine and delivery, never what it does for anyone's health. */
  reviews?: ProductReview[]
  /** Without a facts panel: the product's facts as a table of label and value (its page's "Product facts" row). */
  specs?: [label: string, value: string][]
}

const FREE_FROM = 'Gluten, lactose, soy and added sugar'

/**
 * Each product's story and three benefits, for its page's "explained" section and
 * benefit pillars (2026-12-11, after the Flawless › Heal preset), by the product's
 * photo name: the starter kit and Unwind's refill tell Unwind's, Clear Focus Refill
 * Clear Focus's, and Balance Refill Balance's. Facts about the formula and the routine,
 * and only the health claims the product's own description already makes.
 */
const STORYTELLING: Record<string, { story: ProductStory; benefits: ProductBenefit[] }> = {
  unwind: {
    story: { title: 'A warm cup, an hour before bed', body: 'Unwind is a raspberry drink mix you stir into warm water as part of your evening. Each scoop holds magnesium bisglycinate, glycine, L-theanine and lemon balm, with no melatonin and no caffeine, sweetened with stevia rather than sugar.' },
    benefits: [
      { icon: 'moon', title: 'An evening ritual', text: 'One scoop in warm water, about an hour before bed.' },
      { icon: 'leaf', title: 'Nothing hidden', text: 'No melatonin, no caffeine and no added sugar.' },
      { icon: 'recycle', title: 'Refill, don’t rebuy', text: 'Buy the can once, then refill it from the bag.' },
    ],
  },
  'clear-focus': {
    story: { title: 'Two capsules with breakfast', body: 'Clear Focus pairs vitamins B6 and B12 with L-tyrosine, citicoline and rhodiola root, in a small vegetable capsule. There is no caffeine in it, so it sits beside your morning coffee rather than adding to it.' },
    benefits: [
      { icon: 'clock', title: 'Part of breakfast', text: 'Two small capsules with water, once a day.' },
      { icon: 'coffee', title: 'No caffeine', text: 'Nothing in it to add to the coffee you already drink.' },
      { icon: 'recycle', title: 'Refill pouch', text: 'Top up the jar from a paper pouch that costs less.' },
    ],
  },
  'daily-nad': {
    story: { title: 'One capsule, every morning', body: 'Daily NAD+ is built around 300 mg of nicotinamide riboside, an NAD+ precursor, with riboflavin and trans-resveratrol in a plant cellulose capsule. A jar holds a month of mornings; the 3-month supply brings three at a time.' },
    benefits: [
      { icon: 'sun', title: 'One each morning', text: 'With water, with or without food.' },
      { icon: 'flask-conical', title: '300 mg per capsule', text: 'Of nicotinamide riboside, an NAD+ precursor.' },
      { icon: 'leaf', title: 'A plant capsule', text: 'Made from cellulose: nothing in it comes from animals.' },
    ],
  },
  'nasal-strips': {
    story: { title: 'Nothing to swallow', body: 'Each strip sits across the bridge of the nose and gently lifts it open as it straightens. There is no medication and no latex in it: thirty strips in a box, for nights and for training.' },
    benefits: [
      { icon: 'wind', title: 'Drug-free', text: 'No medication and no latex, just a flexible band.' },
      { icon: 'moon', title: 'For nights', text: 'Wear one for up to 12 hours, then peel it off slowly.' },
      { icon: 'dumbbell', title: 'For training', text: 'One size for adults, on before a run or a ride.' },
    ],
  },
  electrolytes: {
    story: { title: 'One stick, half a liter of water', body: 'Vitaheal Electrolytes puts sodium, potassium and magnesium in a single stick, with vitamin C and no added sugar. Mix it into 16 fl oz of water before, during or after training, in Lemon & Ginger or Wild Berries.' },
    benefits: [
      { icon: 'droplets', title: 'Three electrolytes', text: 'Sodium, potassium and magnesium in every stick.' },
      { icon: 'leaf', title: 'No added sugar', text: 'Vegan, and sweetened without sugar.' },
      { icon: 'package', title: 'Made to carry', text: 'One stick a bottle, for the gym bag or the trail.' },
    ],
  },
  collagen: {
    story: { title: 'One scoop, any drink', body: 'Collagen+ is hydrolyzed collagen peptides with vitamin C, in an unflavoured powder. It dissolves in hot and cold drinks, so it goes into your coffee, a smoothie or a glass of water.' },
    benefits: [
      { icon: 'coffee', title: 'In your coffee', text: 'Unflavoured, it dissolves in hot and cold drinks.' },
      { icon: 'flask-conical', title: '9 g of protein', text: 'In every scoop, from collagen peptides.' },
      { icon: 'sparkles', title: 'With vitamin C', text: '80 mg in every scoop.' },
    ],
  },
  balance: {
    story: { title: 'One scoop, any time of day', body: 'Balance is a daily blend made for women: vitamin D3 from lichen, vitamin B6, folate, iron and magnesium, in a light peach drink. Stir it into a glass of water whenever suits you.' },
    benefits: [
      { icon: 'heart', title: 'Made for women', text: 'Folate, iron and vitamin D3 in one daily scoop.' },
      { icon: 'sun', title: 'Any time of day', text: 'One scoop in a glass of water, whenever suits you.' },
      { icon: 'recycle', title: 'A refill bag', text: 'Pour it into the can you already have.' },
    ],
  },
  'plant-protein': {
    story: { title: '21 g of protein after training', body: 'Plant Protein is pea and rice protein with a smooth chocolate taste. Shake one scoop with water or oat milk after training; the refill bag fits the can and costs less.' },
    benefits: [
      { icon: 'dumbbell', title: '21 g a scoop', text: 'From pea and rice protein isolate.' },
      { icon: 'leaf', title: 'Plant-based', text: 'Vegan, and free from gluten, lactose and soy.' },
      { icon: 'recycle', title: 'A refill bag', text: 'It fits the can and costs less.' },
    ],
  },
  'daily-greens': {
    story: { title: 'A green scoop each morning', body: 'Daily Greens brings spirulina, chlorella, spinach and apple fibre together in one scoop, with vitamin C. Stir it into water or a smoothie each morning.' },
    benefits: [
      { icon: 'sprout', title: 'Four greens', text: 'Spirulina, chlorella, spinach and apple fibre.' },
      { icon: 'sun', title: 'Every morning', text: 'One scoop in water or a smoothie.' },
      { icon: 'recycle', title: 'A refill bag', text: 'It fits the can and costs less.' },
    ],
  },
  'vitamin-d3': {
    story: { title: 'For the months the sun stays low', body: 'Vitamin D3 from lichen with vitamin K2 as MK-7, in one small capsule with olive oil. Vitamin D contributes to the normal function of the immune system. One capsule a day with a meal.' },
    benefits: [
      { icon: 'sun', title: '1,000 IU of D3', text: 'From lichen, so it is vegan.' },
      { icon: 'shield-check', title: 'With K2', text: '75 mcg of vitamin K2 as MK-7.' },
      { icon: 'package', title: '90 capsules', text: 'Three months in one bottle, at one a day.' },
    ],
  },
  'omega-3': {
    story: { title: 'Omega-3 from algae, not fish', body: 'Our omega-3 comes from algae oil, so it is vegan and has no fishy aftertaste. Two softgels give 400 mg of DHA and 200 mg of EPA. DHA and EPA contribute to the normal function of the heart.' },
    benefits: [
      { icon: 'leaf', title: 'From algae', text: 'Vegan, with no fishy aftertaste.' },
      { icon: 'heart', title: 'DHA and EPA', text: '400 mg DHA and 200 mg EPA in two softgels.' },
      { icon: 'clock', title: 'With a meal', text: 'Two softgels a day, with food.' },
    ],
  },
  magnesium: {
    story: { title: 'A gentle form, in the evening', body: 'Magnesium bisglycinate is a gentle form of magnesium, in two small capsules. Magnesium contributes to normal muscle function and to the reduction of tiredness and fatigue. Take them after training or before bed.' },
    benefits: [
      { icon: 'moon', title: 'In the evening', text: 'Two capsules after training or before bed.' },
      { icon: 'leaf', title: 'A gentle form', text: 'Magnesium bisglycinate, 200 mg a serving.' },
      { icon: 'package', title: 'Small capsules', text: 'Easy to swallow, two a serving.' },
    ],
  },
  creatine: {
    story: { title: '3 g, every day', body: 'Pure creatine monohydrate, unflavoured, 3 g in every scoop. Creatine increases physical performance in short bursts of high-intensity exercise. Stir it into any drink, at any time of day.' },
    benefits: [
      { icon: 'dumbbell', title: 'For short, hard efforts', text: '3 g of creatine monohydrate a day.' },
      { icon: 'coffee', title: 'Any drink', text: 'Unflavoured: water, juice or a shake.' },
      { icon: 'recycle', title: 'A refill bag', text: 'It fits the can and costs less.' },
    ],
  },
  'vitamin-c-zinc': {
    story: { title: 'One capsule through the cold months', body: '500 mg of vitamin C and 10 mg of zinc as zinc bisglycinate, in one capsule. Both contribute to the normal function of the immune system. Take one each morning.' },
    benefits: [
      { icon: 'shield-check', title: 'C and zinc', text: '500 mg vitamin C and 10 mg zinc.' },
      { icon: 'sun', title: 'Each morning', text: 'One capsule with a glass of water.' },
      { icon: 'leaf', title: 'A vegan capsule', text: 'Nothing in it comes from animals.' },
    ],
  },
  'daily-multi': {
    story: { title: 'One tablet with breakfast', body: 'Daily Multi covers everyday vitamins and minerals in one tablet: vitamins C and D and zinc for the immune system, with folate, vitamin B12 and iodine. Take one with breakfast.' },
    benefits: [
      { icon: 'sun', title: 'With breakfast', text: 'One tablet and a glass of water.' },
      { icon: 'sparkles', title: 'Six essentials', text: 'Vitamins C, D3 and B12, folate, iodine and zinc.' },
      { icon: 'leaf', title: 'Vegan', text: 'Vitamin D3 from lichen: nothing from animals.' },
    ],
  },
}
/** A refill or kit tells its product's story. */
const STORY_OF: Record<string, string> = { 'balance-refill': 'balance' }

/** In the order the "All" collection lists them. */
const PRODUCT_SEEDS: ProductSeed[] = [
  {
    id: UNWIND_ID,
    name: 'Unwind',
    subtitle: 'Sleep and calm',
    description: 'An evening drink mix for winding down. Stir one scoop into warm water about an hour before bed. Covered by our 30-day money-back guarantee.',
    photo: 'unwind',
    option: 'Format',
    variants: [
      { title: 'Can', sku: 'VTH-UNW-CAN', price: 41.99, weightKg: 0.32, stock: 140 },
      { title: 'Bag', sku: 'VTH-UNW-BAG', price: 39.99, weightKg: 0.28, stock: 96 },
    ],
    collections: ['Sleep', 'Subscription'],
    facts: UNWIND_FACTS,
    ingredients: UNWIND_INGREDIENTS,
    directions: 'Stir one scoop into a cup (8 fl oz) of warm water about an hour before bed. One serving a day.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'What does Unwind taste like?', answer: 'A mild raspberry, lightly sweetened with stevia. Most people drink it warm, but it mixes into cold water too.' },
      { question: 'Is there melatonin or caffeine in it?', answer: 'No. Everything in Unwind is listed under Supplement facts and Other ingredients.' },
      { question: 'What is the difference between the can and the bag?', answer: 'They hold the same 30 servings. Buy the can once, then refill it from the bag, which costs a little less.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.7, count: 312 },
    reviews: [
      { author: 'Rachel M.', rating: 5, date: '2026-11-09', title: 'A nice evening habit', text: 'I make a cup after dinner while I tidy the kitchen. The raspberry is gentle and not too sweet, and it dissolves without lumps.' },
      { author: 'Daniel K.', rating: 5, date: '2026-10-27', title: 'The refill bag is clever', text: 'Bought the can first and now get the bag on subscription. It pours straight into the can with no mess.' },
      { author: 'Anita S.', rating: 4, date: '2026-10-12', title: 'Good taste, fast delivery', text: 'Arrived in four days and well packed. I like it warm; cold, it tastes a bit flat to me.' },
    ],
  },
  {
    id: CLEAR_FOCUS_ID,
    name: 'Clear Focus',
    subtitle: 'Focus and steady energy',
    description: 'A daily capsule for long working days and hard training blocks. Take two with breakfast.',
    photo: 'clear-focus',
    option: 'Format',
    variants: [
      { title: 'Original', sku: 'VTH-FOC-ORG', price: 40.99, weightKg: 0.12, stock: 120 },
      { title: 'Refill', sku: 'VTH-FOC-REF', price: 38.99, weightKg: 0.1, stock: 88 },
    ],
    collections: ['Sport', 'Subscription'],
    facts: CLEAR_FOCUS_FACTS,
    ingredients: CLEAR_FOCUS_INGREDIENTS,
    directions: 'Take two capsules with breakfast and a glass of water.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'Does Clear Focus contain caffeine?', answer: 'No. There is no caffeine in it.' },
      { question: 'Can I open the capsules?', answer: 'Yes. You can open a capsule and stir the powder into a cold drink. It tastes slightly bitter.' },
      { question: 'What is a refill?', answer: 'The same 60 capsules in a paper pouch, to pour into the jar you already have. It costs a little less.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.6, count: 187 },
    reviews: [
      { author: 'Tom H.', rating: 5, date: '2026-11-14', title: 'Easy to fit into my morning', text: 'Two capsules with breakfast and that is it. They are small and easy to swallow.' },
      { author: 'Jenna L.', rating: 4, date: '2026-10-30', title: 'Refills make sense', text: 'I keep the jar on my desk and top it up from the refill pouch. I wish the pouch were resealable.' },
      { author: 'Chris D.', rating: 5, date: '2026-10-08', title: 'Arrived quickly', text: 'Ordered on a Monday and it was here on Thursday. I can see my next three deliveries on my account page.' },
    ],
  },
  {
    id: 2003,
    name: 'Daily NAD+',
    subtitle: 'Longevity and cellular energy',
    description: 'Our longevity formula, built around an NAD+ precursor. One capsule each morning.',
    photo: 'daily-nad',
    option: 'Format',
    variants: [
      { title: 'Original', sku: 'VTH-NAD-ORG', price: 66.99, weightKg: 0.11, stock: 74 },
      { title: 'Refill', sku: 'VTH-NAD-REF', price: 64.99, weightKg: 0.09, stock: 60 },
    ],
    collections: ['Longevity', 'Subscription'],
    facts: {
      servingSize: '1 capsule',
      servingsPerContainer: '30',
      rows: [
        { ingredient: 'Riboflavin (vitamin B2)', amount: '1.3 mg', dailyValue: '100%' },
        { ingredient: 'Nicotinamide riboside chloride', amount: '300 mg', dailyValue: '†' },
        { ingredient: 'Trans-resveratrol', amount: '150 mg', dailyValue: '†' },
      ],
      footnote: NO_DAILY_VALUE,
    },
    ingredients: 'Vegetable capsule (hypromellose), microcrystalline cellulose.',
    directions: 'Take one capsule each morning with water, with or without food.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'How long does one jar last?', answer: 'A jar holds 30 capsules: a month at one a day. The 3-month supply brings three at a time.' },
      { question: 'Is Daily NAD+ vegan?', answer: 'Yes. The capsule is made from plant cellulose, and nothing in it comes from animals.' },
      { question: 'What is a refill?', answer: 'The same 30 capsules in a paper pouch, to pour into the jar you already have. It costs a little less.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.5, count: 96 },
    reviews: [
      { author: 'Laura B.', rating: 5, date: '2026-11-02', title: 'One capsule, done', text: 'Easy routine: one with my morning coffee. The jar looks nice enough to leave out on the counter.' },
      { author: 'Mike P.', rating: 4, date: '2026-10-21', title: 'Good, if pricey', text: 'The capsules are small and have no taste or smell. The subscription brings the price down, which helps.' },
      { author: 'Helen W.', rating: 5, date: '2026-09-29', title: 'Smooth subscription', text: 'I skipped a delivery from my account page without writing to anyone. The parcel always comes on time.' },
    ],
  },
  {
    id: 2004,
    name: 'Nasal Strips',
    subtitle: 'Easier breathing, day or night',
    description: 'Drug-free strips that gently open the nose. Thirty in a box, for sleep and for training.',
    photo: 'nasal-strips',
    variants: [{ title: 'Default', sku: 'VTH-NSL-30', price: 19.99, weightKg: 0.04, stock: 210 }],
    collections: ['Sleep', 'Sport'],
    // Not a supplement, so no facts panel: its facts as a table ("Product facts").
    specs: [
      ['In the box', '30 strips'],
      ['Size', 'One size, for adults'],
      ['Made of', 'A flexible band with a skin-friendly adhesive'],
      ['How to use it', 'Place one strip across the bridge of a clean, dry nose. Remove it within 12 hours.'],
      ['Free from', 'Latex and medication'],
      ['Made in', 'Sweden'],
    ],
    directions: 'Wash and dry your nose. Peel the strip off its backing, place it across the bridge of your nose just above the flare of the nostrils, and press the ends down gently. Wear one for up to 12 hours, then peel it off slowly, or loosen it with warm water first.',
    warnings: 'For external use only. Do not use on sunburned, broken or irritated skin. Take the strip off and stop using them if your skin becomes red or itchy.\n\nKeep out of reach of children.',
    faq: [
      { question: 'How many strips are in a box?', answer: 'Thirty: one for each night or training session.' },
      { question: 'Will the strip pull on my skin?', answer: 'It is made to come off cleanly. If it feels firm, wet it with warm water and peel it off slowly.' },
      { question: 'Can I wear one while I train?', answer: 'Yes. Put it on before you warm up. Sweat can loosen it, so press the ends down again if they lift.' },
    ],
    badges: ['made-in-sweden'],
    rating: { average: 4.4, count: 143 },
    reviews: [
      { author: 'Sam G.', rating: 5, date: '2026-11-11', title: 'Stays on all night', text: 'I put one on before bed and it was still in place in the morning. It comes off without pulling.' },
      { author: 'Olga N.', rating: 4, date: '2026-10-18', title: 'Handy for training', text: 'I keep a few in my gym bag. They lift a little when I sweat a lot, so I press them down again.' },
      { author: 'Kevin R.', rating: 4, date: '2026-09-30', title: 'Fair price', text: 'Thirty in a box lasts me a month. Delivery was quick and the box fit in the mailbox.' },
    ],
  },
  {
    id: 2005,
    name: 'Vitaheal Electrolytes',
    subtitle: 'Daily hydration, no added sugar',
    description: 'Sodium, potassium and magnesium in a single stick. Mix with half a litre of water before, during or after training.',
    photo: 'electrolytes',
    option: 'Flavour',
    variants: [
      { title: 'Lemon & Ginger', sku: 'VTH-ELE-LEM', price: 27.99, weightKg: 0.18, stock: 180 },
      { title: 'Wild Berries', sku: 'VTH-ELE-BER', price: 27.99, weightKg: 0.18, stock: 164 },
      { title: 'Starter Pack (both flavours)', sku: 'VTH-ELE-STA', price: 49.99, compareAt: 55.98, weightKg: 0.36, stock: 52 },
    ],
    collections: ['Hydrate', 'Sport', 'Subscription'],
    facts: {
      servingSize: '1 stick (5 g)',
      servingsPerContainer: '30 per box',
      rows: [
        { ingredient: 'Vitamin C (as ascorbic acid)', amount: '60 mg', dailyValue: '67%' },
        { ingredient: 'Magnesium (as magnesium citrate)', amount: '60 mg', dailyValue: '14%' },
        { ingredient: 'Sodium (as sodium citrate and sea salt)', amount: '500 mg', dailyValue: '22%' },
        { ingredient: 'Potassium (as potassium citrate)', amount: '200 mg', dailyValue: '4%' },
      ],
      footnote: CALORIE_DIET,
    },
    ingredients: 'Citric acid, natural flavors, stevia leaf extract. Wild Berries also has beet juice powder for color.',
    directions: 'Mix one stick into 16 fl oz (about half a liter) of water and drink it before, during or after training. Up to two sticks a day.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'What is in the Starter Pack?', answer: 'One box of each flavor, Lemon & Ginger and Wild Berries: 60 sticks in all, for less than the two boxes cost on their own.' },
      { question: 'Is there sugar in it?', answer: 'No. It has no added sugar and is sweetened with stevia leaf extract.' },
      { question: 'Can I drink it on a rest day?', answer: 'Yes. Mix it with water whenever you like, up to two sticks a day.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.8, count: 421 },
    reviews: [
      { author: 'Ben A.', rating: 5, date: '2026-11-16', title: 'Lemon & Ginger is great', text: 'Fresh and not too salty. One stick dissolves in a bottle of water in a few seconds.' },
      { author: 'Grace F.', rating: 5, date: '2026-11-01', title: 'The Starter Pack was the right call', text: 'I could not decide on a flavor, so I got both. Now Wild Berries is on my monthly subscription.' },
      { author: 'Luis C.', rating: 4, date: '2026-10-19', title: 'Easy to carry', text: 'The sticks fit in a running belt. I would like a bigger box.' },
    ],
  },
  {
    id: 2006,
    name: 'Collagen+',
    subtitle: 'Skin, hair and joints',
    description: 'Collagen with vitamin C in an unflavoured powder. One scoop a day, in coffee, a smoothie or water.',
    photo: 'collagen',
    option: 'Format',
    variants: [
      { title: 'Original', sku: 'VTH-COL-ORG', price: 42.99, weightKg: 0.3, stock: 110 },
      { title: 'Refill', sku: 'VTH-COL-REF', price: 40.99, weightKg: 0.27, stock: 82 },
    ],
    collections: ['Longevity', 'Subscription'],
    facts: {
      servingSize: '1 scoop (10 g)',
      servingsPerContainer: '30',
      rows: [
        { ingredient: 'Calories', amount: '35' },
        { ingredient: 'Protein', amount: '9 g', dailyValue: '18%' },
        { ingredient: 'Vitamin C (as ascorbic acid)', amount: '80 mg', dailyValue: '89%' },
        { ingredient: 'Hydrolyzed collagen peptides (bovine)', amount: '9.9 g', dailyValue: '†' },
      ],
      footnote: `${CALORIE_DIET} ${NO_DAILY_VALUE}`,
    },
    ingredients: 'None. Collagen+ is unflavored and has no sweetener.',
    directions: 'Stir one scoop into coffee, a smoothie or water once a day. It dissolves in hot and cold drinks.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'Is Collagen+ vegan?', answer: 'No. The collagen comes from cattle, so it does not carry the Vegan badge. Our other powders and capsules are vegan.' },
      { question: 'Will it change the taste of my coffee?', answer: 'Hardly. It is unflavored and dissolves fully. Some people notice a slightly fuller texture.' },
      { question: 'What is a refill?', answer: 'The same 30 scoops in a bag, to pour into the can you already have. It costs a little less.' },
    ],
    badges: ['third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.6, count: 238 },
    reviews: [
      { author: 'Megan J.', rating: 5, date: '2026-11-13', title: 'Disappears in coffee', text: 'No taste at all in my morning coffee, and no clumps if I stir it in before the milk.' },
      { author: 'Paul V.', rating: 4, date: '2026-10-25', title: 'Good value on subscription', text: 'The 3-month supply is the best price per pack. The scoop is a bit small for the can.' },
      { author: 'Nora E.', rating: 5, date: '2026-10-03', title: 'Neat refill system', text: 'The refill bag pours cleanly into the can. Delivery took five days.' },
    ],
  },
  {
    id: 2007,
    name: 'Balance Refill',
    subtitle: 'Made for women',
    description: 'The refill bag for Balance. Pour it into the can you already own.',
    photo: 'balance-refill',
    variants: [{ title: 'Default', sku: 'VTH-BAL-REF', price: 41.99, weightKg: 0.26, stock: 68 }],
    collections: ['Longevity'],
    facts: BALANCE_FACTS,
    ingredients: 'Natural peach flavor, citric acid, beet juice powder for color, stevia leaf extract.',
    directions: 'Pour the bag into your Balance can. Then stir one scoop into a glass of water once a day, at any time of day.',
    warnings: `${SUPPLEMENT_WARNINGS}\n\n${IRON_WARNING}`,
    faq: BALANCE_FAQ,
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.8, count: 72 },
    reviews: [
      { author: 'Amy K.', rating: 5, date: '2026-11-15', title: 'Easy to pour', text: 'The bag has a wide opening, so it pours into the can without spilling.' },
      { author: 'Tina M.', rating: 5, date: '2026-10-28', title: 'Less to throw away', text: 'I only bought the can once. The empty bag folds flat.' },
      { author: 'Rosa D.', rating: 4, date: '2026-10-10', title: 'Same as the can', text: 'Same peach flavor as the can, of course. Shipping was free with the rest of my order.' },
    ],
  },
  {
    id: 2008,
    name: 'Balance',
    subtitle: 'Made for women',
    description: 'A daily blend for steady energy through the month. One scoop in water, any time of day.',
    photo: 'balance',
    variants: [{ title: 'Default', sku: 'VTH-BAL-CAN', price: 41.99, weightKg: 0.3, stock: 90 }],
    collections: ['Longevity'],
    facts: BALANCE_FACTS,
    ingredients: 'Natural peach flavor, citric acid, beet juice powder for color, stevia leaf extract.',
    directions: 'Stir one scoop into a glass of water once a day, at any time of day.',
    warnings: `${SUPPLEMENT_WARNINGS}\n\n${IRON_WARNING}`,
    faq: BALANCE_FAQ,
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.7, count: 164 },
    reviews: [
      { author: 'Claire T.', rating: 5, date: '2026-11-07', title: 'Like peach iced tea', text: 'I mix it with cold water in the afternoon. Light and not too sweet.' },
      { author: 'Sara V.', rating: 5, date: '2026-10-22', title: 'A sturdy can', text: 'The lid seals well and the can looks good on my shelf.' },
      { author: 'Julia R.', rating: 4, date: '2026-10-05', title: 'Arrived on time', text: 'It came in three days. I would like a smaller size to try first.' },
    ],
  },
  // Added after Rubbecca's second review (25 Nov 2026): general supplements, and powders sold in a
  // can or a cheaper refill bag. The three powders are on the plans; the capsules are bought once.
  {
    id: 2009,
    name: 'Plant Protein',
    subtitle: 'Protein for muscle and recovery',
    description: 'Pea and rice protein with a smooth chocolate taste, 21 g in every scoop. Shake it with water or oat milk after training. The refill bag fits the can and costs less.',
    photo: 'plant-protein',
    option: 'Format',
    variants: [
      { title: 'Can', sku: 'VTH-PRO-CAN', price: 39.99, weightKg: 1, stock: 84 },
      { title: 'Refill bag', sku: 'VTH-PRO-REF', price: 36.99, weightKg: 0.93, stock: 120 },
    ],
    collections: ['Sport', 'Subscription'],
    specs: [
      ['Serving size', '1 scoop (30 g)'],
      ['Servings per pack', '30'],
      ['Protein', '21 g'],
      ['Pea and rice protein isolate', '26 g'],
      ['Sugars', '1 g'],
      ['Other ingredients', 'Cocoa, natural flavour, sweetener (steviol glycosides)'],
      ['How to take it', 'Shake 1 scoop with 300 ml of water or oat milk after training.'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '1 scoop (30 g)',
      servingsPerContainer: '30',
      rows: [
        { ingredient: 'Calories', amount: '110' },
        { ingredient: 'Total Fat', amount: '2 g', dailyValue: '3%' },
        { ingredient: 'Total Carbohydrate', amount: '3 g', dailyValue: '1%' },
        { ingredient: 'Total Sugars', amount: '1 g' },
        { ingredient: 'Protein', amount: '21 g', dailyValue: '42%' },
        { ingredient: 'Pea and rice protein isolate', amount: '26 g', dailyValue: '†' },
      ],
      footnote: `${CALORIE_DIET} ${NO_DAILY_VALUE}`,
    },
    ingredients: 'Cocoa, natural flavor, stevia leaf extract.',
    directions: 'Shake one scoop with 10 fl oz (about 300 ml) of water or oat milk after training. One serving a day.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'What does Plant Protein taste like?', answer: 'Smooth chocolate, from cocoa and a little stevia. It tastes lighter with water and creamier with oat milk.' },
      { question: 'Is Plant Protein vegan?', answer: 'Yes. The protein comes from peas and rice, and nothing in it comes from animals.' },
      { question: 'What is a refill bag?', answer: 'The same 30 scoops in a bag, to pour into the can you already have. It costs a little less than the can.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.5, count: 276 },
    reviews: [
      { author: 'Marcus T.', rating: 5, date: '2026-11-11', title: 'Not chalky at all', text: 'Shakes up smooth with oat milk and tastes like a light chocolate drink. Nothing gritty is left at the bottom of the bottle.' },
      { author: 'Priya S.', rating: 4, date: '2026-10-24', title: 'Good taste, big can', text: 'I like the cocoa flavor with water after the gym. The can takes up a lot of cupboard space, so next time I am getting the refill bag.' },
      { author: 'Dylan R.', rating: 5, date: '2026-09-26', title: 'Fair price on a plan', text: 'The refill bag on a monthly plan is the best price I have found for a plant protein. Every delivery has come on time.' },
    ],
  },
  {
    id: 2010,
    name: 'Daily Greens',
    subtitle: 'Greens and fibre in one scoop',
    description: 'Spirulina, chlorella, spinach and apple fibre in one green scoop. Mix it into water or a smoothie each morning. The refill bag fits the can and costs less.',
    photo: 'daily-greens',
    option: 'Format',
    variants: [
      { title: 'Can', sku: 'VTH-GRN-CAN', price: 44.99, weightKg: 0.28, stock: 76 },
      { title: 'Refill bag', sku: 'VTH-GRN-REF', price: 42.99, weightKg: 0.24, stock: 92 },
    ],
    collections: ['Longevity', 'Subscription'],
    specs: [
      ['Serving size', '1 scoop (7 g)'],
      ['Servings per pack', '30'],
      ['Spirulina', '2 g'],
      ['Chlorella', '1.5 g'],
      ['Apple fibre', '1.5 g'],
      ['Spinach', '1 g'],
      ['Vitamin C', '40 mg (50% NRV)'],
      ['Other ingredients', 'Natural apple flavour, sweetener (steviol glycosides)'],
      ['How to take it', 'Stir 1 scoop into water or a smoothie once a day.'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '1 scoop (7 g)',
      servingsPerContainer: '30',
      rows: [
        { ingredient: 'Calories', amount: '20' },
        { ingredient: 'Total Carbohydrate', amount: '3 g', dailyValue: '1%' },
        { ingredient: 'Dietary Fiber', amount: '1 g', dailyValue: '4%' },
        { ingredient: 'Protein', amount: '2 g', dailyValue: '4%' },
        { ingredient: 'Vitamin C (as ascorbic acid)', amount: '40 mg', dailyValue: '44%' },
        { ingredient: 'Spirulina (whole plant powder)', amount: '2 g', dailyValue: '†' },
        { ingredient: 'Chlorella (broken cell wall powder)', amount: '1.5 g', dailyValue: '†' },
        { ingredient: 'Apple fiber', amount: '1.5 g', dailyValue: '†' },
        { ingredient: 'Spinach leaf powder', amount: '1 g', dailyValue: '†' },
      ],
      footnote: `${CALORIE_DIET} ${NO_DAILY_VALUE}`,
    },
    ingredients: 'Natural apple flavor, stevia leaf extract.',
    directions: 'Stir one scoop into a glass (8 fl oz) of water or a smoothie each morning. One serving a day.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'What does Daily Greens taste like?', answer: 'Green apple, with a light grassy note from the greens. It tastes mildest in a smoothie or in very cold water.' },
      { question: 'Is Daily Greens vegan?', answer: 'Yes. Spirulina and chlorella are algae, and nothing in it comes from animals.' },
      { question: 'What is a refill bag?', answer: 'The same 30 scoops in a bag, to pour into the can you already have. It costs a little less.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.3, count: 158 },
    reviews: [
      { author: 'Erin W.', rating: 4, date: '2026-11-06', title: 'Tastier than I expected', text: 'The apple flavor covers most of the grassy taste. Blended with banana and oat milk, I cannot taste the greens at all.' },
      { author: 'Hugo M.', rating: 5, date: '2026-10-16', title: 'Part of my morning', text: 'One scoop into a big glass of cold water while the coffee brews. The lid snaps shut properly, so the powder stays dry.' },
      { author: 'Fiona C.', rating: 4, date: '2026-09-21', title: 'Stir it twice', text: 'Mixes well, but some powder settles if the glass stands for a while. Delivery was quick and the refill bag pours neatly into the can.' },
    ],
  },
  {
    id: 2011,
    name: 'Vitamin D3 + K2',
    subtitle: 'For the dark months',
    description: 'Vitamin D3 with K2 in one small capsule, for the months when the winter sun stays low. Vitamin D contributes to the normal function of the immune system. One capsule a day with a meal.',
    photo: 'vitamin-d3',
    variants: [{ title: 'Default', sku: 'VTH-VD3-90', price: 19.99, weightKg: 0.06, stock: 230 }],
    collections: ['Immunity'],
    specs: [
      ['Serving size', '1 capsule'],
      ['Servings per pack', '90'],
      ['Vitamin D3 (cholecalciferol)', '25 µg (500% NRV)'],
      ['Vitamin K2 (as MK-7)', '75 µg (100% NRV)'],
      ['Other ingredients', 'Olive oil, vegetable capsule (hypromellose)'],
      ['How to take it', 'Take 1 capsule a day with a meal.'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '1 capsule',
      servingsPerContainer: '90',
      rows: [
        { ingredient: 'Calories', amount: '5' },
        { ingredient: 'Total Fat', amount: '0.5 g', dailyValue: '1%' },
        { ingredient: 'Vitamin D3 (as cholecalciferol from lichen)', amount: '25 mcg (1,000 IU)', dailyValue: '125%' },
        { ingredient: 'Vitamin K2 (as menaquinone-7)', amount: '75 mcg', dailyValue: '63%' },
      ],
      footnote: CALORIE_DIET,
    },
    ingredients: 'Olive oil, vegetable capsule (hypromellose).',
    directions: 'Take one capsule a day with a meal.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'How long does a jar last?', answer: 'A jar holds 90 capsules: three months at one a day.' },
      { question: 'Is Vitamin D3 + K2 vegan?', answer: 'Yes. The vitamin D3 comes from lichen, the K2 is made by fermentation, and the capsule is plant cellulose.' },
      { question: 'Why is there olive oil in it?', answer: 'Vitamins D and K dissolve in oil, so each capsule holds them in a drop of olive oil. You will not taste it.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.8, count: 389 },
    reviews: [
      { author: 'Karen O.', rating: 5, date: '2026-11-15', title: 'Tiny capsules', text: 'Easy to swallow with breakfast, and no aftertaste. Ninety in a jar means I only reorder a few times a year.' },
      { author: 'Victor A.', rating: 5, date: '2026-10-29', title: 'Great price', text: 'Under twenty dollars for three months is hard to beat. The parcel arrived in three days.' },
      { author: 'Linda H.', rating: 4, date: '2026-10-07', title: 'Simple routine', text: 'I keep the jar next to the salt and pepper so I remember it at dinner. The print on the label is a little small to read.' },
    ],
  },
  {
    id: 2012,
    name: 'Omega-3',
    subtitle: 'Heart and brain, from algae',
    description: 'Plant-based omega-3 from algae oil: vegan, with no fishy aftertaste. DHA and EPA contribute to the normal function of the heart. Two softgels a day with food.',
    photo: 'omega-3',
    variants: [{ title: 'Default', sku: 'VTH-OMG-60', price: 32.99, weightKg: 0.1, stock: 150 }],
    collections: ['Longevity'],
    specs: [
      ['Serving size', '2 softgels'],
      ['Servings per pack', '30'],
      ['Algae oil', '1,000 mg'],
      ['DHA', '400 mg'],
      ['EPA', '200 mg'],
      ['Vitamin E', '6 mg (50% NRV)'],
      ['Other ingredients', 'Softgel (modified starch, glycerol, carrageenan), sunflower lecithin'],
      ['How to take it', 'Take 2 softgels a day with food.'],
      ['Suitable for', 'Vegans'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '2 softgels',
      servingsPerContainer: '30',
      rows: [
        { ingredient: 'Calories', amount: '10' },
        { ingredient: 'Total Fat', amount: '1 g', dailyValue: '1%' },
        { ingredient: 'Vitamin E (as d-alpha tocopherol from sunflower)', amount: '6 mg', dailyValue: '40%' },
        { ingredient: 'Algae oil', amount: '1,000 mg', dailyValue: '†' },
        { ingredient: 'DHA (docosahexaenoic acid)', amount: '400 mg', dailyValue: '†' },
        { ingredient: 'EPA (eicosapentaenoic acid)', amount: '200 mg', dailyValue: '†' },
      ],
      footnote: `${CALORIE_DIET} ${NO_DAILY_VALUE}`,
    },
    ingredients: 'Softgel (modified starch, glycerin, carrageenan), sunflower lecithin.',
    directions: 'Take two softgels a day with food and a glass of water.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'Does it taste of fish?', answer: 'No. The oil comes from algae, not fish, so there is no fishy aftertaste.' },
      { question: 'Is Omega-3 vegan?', answer: 'Yes. The oil comes from algae, and the softgel is made from plant starch rather than gelatin.' },
      { question: 'How long does a jar last?', answer: 'A jar holds 60 softgels: a month at two a day.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.6, count: 205 },
    reviews: [
      { author: 'Simon E.', rating: 5, date: '2026-11-03', title: 'No fishy aftertaste', text: 'I switched from fish oil because of the taste. These have none at all, and the softgels do not stick together in the jar.' },
      { author: 'Hannah G.', rating: 4, date: '2026-10-20', title: 'Large but smooth', text: 'The softgels are on the big side, but the coating makes them easy to swallow with a glass of water.' },
      { author: 'Ravi P.', rating: 5, date: '2026-09-17', title: 'Glad it is plant-based', text: 'Hard to find a vegan omega-3 at this price. It shipped the next day and came well packed.' },
    ],
  },
  {
    id: 2013,
    name: 'Magnesium',
    subtitle: 'Muscles and less tiredness',
    description: 'Magnesium bisglycinate, a gentle form, in two small capsules. Magnesium contributes to normal muscle function and to the reduction of tiredness and fatigue. Take them in the evening, after training or before bed.',
    photo: 'magnesium',
    variants: [{ title: 'Default', sku: 'VTH-MAG-120', price: 22.99, weightKg: 0.12, stock: 175 }],
    collections: ['Sleep', 'Sport'],
    specs: [
      ['Serving size', '2 capsules'],
      ['Servings per pack', '60'],
      ['Magnesium (as bisglycinate)', '200 mg (53% NRV)'],
      ['Other ingredients', 'Vegetable capsule (hypromellose), rice flour'],
      ['How to take it', 'Take 2 capsules in the evening, with water.'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '2 capsules',
      servingsPerContainer: '60',
      rows: [
        { ingredient: 'Calories', amount: '5' },
        { ingredient: 'Magnesium (as magnesium bisglycinate)', amount: '200 mg', dailyValue: '48%' },
        { ingredient: 'Glycine (from magnesium bisglycinate)', amount: '1.2 g', dailyValue: '†' },
      ],
      footnote: `${CALORIE_DIET} ${NO_DAILY_VALUE}`,
    },
    ingredients: 'Vegetable capsule (hypromellose), rice flour.',
    directions: 'Take two capsules in the evening with a glass of water, after training or before bed.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'How long does a jar last?', answer: 'A jar holds 120 capsules: two months at two a day.' },
      { question: 'Is Magnesium vegan?', answer: 'Yes. The capsule is made from plant cellulose, and nothing in it comes from animals.' },
      { question: 'What is magnesium bisglycinate?', answer: 'Magnesium bound to glycine, an amino acid. Two capsules hold 200 mg of magnesium, as Supplement facts shows.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.7, count: 254 },
    reviews: [
      { author: 'Diane F.', rating: 5, date: '2026-11-12', title: 'Small and easy to swallow', text: 'Two capsules with a glass of water after dinner. No taste, and the jar lasts two months.' },
      { author: 'Oscar L.', rating: 4, date: '2026-10-26', title: 'Good value', text: 'A fair price for 120 capsules. I would like a refill pouch, like the powders have.' },
      { author: 'Beth S.', rating: 5, date: '2026-09-24', title: 'Easy evening habit', text: 'I keep the jar by the kettle and take two with my evening tea. The order arrived in four days.' },
    ],
  },
  {
    id: 2014,
    name: 'Creatine',
    subtitle: 'Strength for short, hard efforts',
    description: 'Pure creatine monohydrate, unflavoured, 3 g in every scoop. Creatine increases physical performance in short bursts of high-intensity exercise. Stir it into any drink, every day. The refill bag fits the can and costs less.',
    photo: 'creatine',
    option: 'Format',
    variants: [
      { title: 'Can', sku: 'VTH-CRE-CAN', price: 29.99, weightKg: 0.14, stock: 98 },
      { title: 'Refill bag', sku: 'VTH-CRE-REF', price: 27.99, weightKg: 0.1, stock: 140 },
    ],
    collections: ['Sport', 'Subscription'],
    specs: [
      ['Serving size', '1 scoop (3 g)'],
      ['Servings per pack', '30'],
      ['Creatine monohydrate', '3 g'],
      ['Other ingredients', 'None'],
      ['How to take it', 'Stir 1 scoop into water, juice or a shake once a day.'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '1 scoop (3 g)',
      servingsPerContainer: '30',
      rows: [
        { ingredient: 'Calories', amount: '0' },
        { ingredient: 'Creatine monohydrate', amount: '3 g', dailyValue: '†' },
        { ingredient: 'Creatine (from creatine monohydrate)', amount: '2.6 g', dailyValue: '†' },
      ],
      footnote: `${CALORIE_DIET} ${NO_DAILY_VALUE}`,
    },
    ingredients: 'None. Creatine is unflavored and has no sweetener.',
    directions: 'Stir one scoop into a glass of water, juice or a shake once a day, at any time of day.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'Does Creatine have a taste?', answer: 'Hardly. It is unflavored and has no sweetener. In plain water it can taste faintly chalky, so many people stir it into juice or a shake.' },
      { question: 'Is Creatine vegan?', answer: 'Yes. Our creatine is made in a lab, not from meat or fish, and nothing in it comes from animals.' },
      { question: 'What is a refill bag?', answer: 'The same 30 scoops in a bag, to pour into the can you already have. It costs a little less than the can.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.7, count: 198 },
    reviews: [
      { author: 'Jake W.', rating: 5, date: '2026-11-16', title: 'Mixes into anything', text: 'I stir it into my morning juice and cannot taste it. One level scoop is one serving, so there is no guessing.' },
      { author: 'Maria G.', rating: 4, date: '2026-10-31', title: 'A little gritty in water', text: 'Fine in a shake, slightly gritty in plain water unless I stir for a while. The refill bag is a good price.' },
      { author: 'Theo B.', rating: 5, date: '2026-10-04', title: 'Small can, easy to carry', text: 'The can fits in my gym bag. I get the refill bag on a monthly plan and each one has arrived on time.' },
    ],
  },
  {
    id: 2015,
    name: 'Vitamin C + Zinc',
    subtitle: 'Immune support through winter',
    description: 'Vitamin C and zinc in one capsule. Both contribute to the normal function of the immune system. Take one each morning through the cold months.',
    photo: 'vitamin-c-zinc',
    variants: [{ title: 'Default', sku: 'VTH-VCZ-60', price: 17.99, weightKg: 0.07, stock: 190 }],
    collections: ['Immunity'],
    specs: [
      ['Serving size', '1 capsule'],
      ['Servings per pack', '60'],
      ['Vitamin C', '500 mg (625% NRV)'],
      ['Zinc (as bisglycinate)', '10 mg (100% NRV)'],
      ['Other ingredients', 'Vegetable capsule (hypromellose), rice flour'],
      ['How to take it', 'Take 1 capsule each morning with water.'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '1 capsule',
      servingsPerContainer: '60',
      rows: [
        { ingredient: 'Vitamin C (as ascorbic acid)', amount: '500 mg', dailyValue: '556%' },
        { ingredient: 'Zinc (as zinc bisglycinate)', amount: '10 mg', dailyValue: '91%' },
        { ingredient: 'Glycine (from zinc bisglycinate)', amount: '23 mg', dailyValue: '†' },
      ],
      footnote: NO_DAILY_VALUE,
    },
    ingredients: 'Vegetable capsule (hypromellose), rice flour.',
    directions: 'Take one capsule each morning with a glass of water.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'How long does a jar last?', answer: 'A jar holds 60 capsules: two months at one a day.' },
      { question: 'Is Vitamin C + Zinc vegan?', answer: 'Yes. The capsule is made from plant cellulose, and nothing in it comes from animals.' },
      { question: 'Can I open the capsule?', answer: 'Yes. Open it and stir the powder into juice or water. It tastes sour, a little like lemon.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.6, count: 219 },
    reviews: [
      { author: 'Zoe P.', rating: 5, date: '2026-11-14', title: 'Small price, small capsule', text: 'Under eighteen dollars for two months. The capsules go down easily with my morning water.' },
      { author: 'Felix N.', rating: 4, date: '2026-10-28', title: 'Jar could be smaller', text: 'The capsules rattle around in a big jar. Otherwise easy: one each morning before I leave the house.' },
      { author: 'Mona A.', rating: 5, date: '2026-10-01', title: 'Arrived well packed', text: 'It came in four days with a seal under the lid. I ordered it with Daily Greens and both came in one box.' },
    ],
  },
  {
    id: 2016,
    name: 'Daily Multi',
    subtitle: 'Everyday vitamins and minerals',
    description: 'Everyday vitamins and minerals in one tablet, to cover the gaps on busy days, with vitamins C and D and zinc for the immune system. One with breakfast.',
    photo: 'daily-multi',
    variants: [{ title: 'Default', sku: 'VTH-MUL-60', price: 24.99, weightKg: 0.09, stock: 160 }],
    collections: ['Immunity'],
    specs: [
      ['Serving size', '1 tablet'],
      ['Servings per pack', '60'],
      ['Vitamin D3', '10 µg (200% NRV)'],
      ['Vitamin C', '80 mg (100% NRV)'],
      ['Vitamin B12', '2.5 µg (100% NRV)'],
      ['Folate', '200 µg (100% NRV)'],
      ['Zinc', '10 mg (100% NRV)'],
      ['Iodine', '150 µg (100% NRV)'],
      ['Other ingredients', 'Bulking agent (cellulose), anti-caking agent (magnesium salts of fatty acids)'],
      ['How to take it', 'Take 1 tablet with breakfast.'],
      ['Free from', FREE_FROM],
      ['Made in', 'Sweden'],
    ],
    facts: {
      servingSize: '1 tablet',
      servingsPerContainer: '60',
      rows: [
        { ingredient: 'Vitamin C (as ascorbic acid)', amount: '80 mg', dailyValue: '89%' },
        { ingredient: 'Vitamin D3 (as cholecalciferol from lichen)', amount: '10 mcg (400 IU)', dailyValue: '50%' },
        { ingredient: 'Folate', amount: '340 mcg DFE (200 mcg folic acid)', dailyValue: '85%' },
        { ingredient: 'Vitamin B12 (as methylcobalamin)', amount: '2.5 mcg', dailyValue: '104%' },
        { ingredient: 'Iodine (as potassium iodide)', amount: '150 mcg', dailyValue: '100%' },
        { ingredient: 'Zinc (as zinc citrate)', amount: '10 mg', dailyValue: '91%' },
      ],
      footnote: CALORIE_DIET,
    },
    ingredients: 'Cellulose, magnesium stearate (from vegetable oil).',
    directions: 'Take one tablet with breakfast and a glass of water.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'How long does a jar last?', answer: 'A jar holds 60 tablets: two months at one a day.' },
      { question: 'Is there iron in Daily Multi?', answer: 'No. Everything in it is listed under Supplement facts and Other ingredients, and iron is not one of them.' },
      { question: 'Is Daily Multi vegan?', answer: 'Yes. Its vitamin D3 comes from lichen and its magnesium stearate from vegetable oil. Nothing in it comes from animals.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.5, count: 176 },
    reviews: [
      { author: 'Ella J.', rating: 5, date: '2026-11-10', title: 'One tablet and done', text: 'Easy to remember with breakfast. The tablet is a little long, but it goes down with one sip of water.' },
      { author: 'Noah K.', rating: 4, date: '2026-10-23', title: 'Slight vitamin smell', text: 'The jar smells a bit like vitamins when you open it, which I expected. Two months for the price is good value.' },
      { author: 'Iris D.', rating: 5, date: '2026-09-19', title: 'Quick delivery', text: 'Ordered on a Sunday and it was in my mailbox on Wednesday. Packed with paper, no plastic filler.' },
    ],
  },
  // The Unwind starter kit and the two refills its renewals send (2026-12-07): ids after the sixteen.
  {
    id: VITAHEAL_STARTER_KIT_ID,
    name: 'Unwind Starter Kit',
    subtitle: 'A can and two refills to start',
    description: 'One can of Unwind and two refill bags: three months of evenings to start with. Sold on the 3-month supply only. After the kit, each delivery is three refill bags for the can you already have.',
    photo: 'unwind',
    variants: [{ title: 'Default', sku: 'VTH-UNW-KIT', price: 99.99, weightKg: 0.88, stock: 60 }],
    collections: ['Sleep', 'Subscription'],
    purchaseOption: 'subscription',
    components: [{ productId: UNWIND_ID, variant: 'Can', qty: 1 }, { productId: VITAHEAL_UNWIND_REFILL_ID, qty: 2 }],
    facts: UNWIND_FACTS,
    ingredients: UNWIND_INGREDIENTS,
    directions: 'Start with the can. When it is empty, pour in one of the refill bags. Stir one scoop into a cup (8 fl oz) of warm water about an hour before bed. One serving a day.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'What is in the starter kit?', answer: 'One can of Unwind and two refill bags, 90 servings in all: three months at one serving a day.' },
      { question: 'What comes after the kit?', answer: 'Every 3 months we send three refill bags, at the 3-month supply’s price. You keep using the can from the kit.' },
      { question: 'Can I buy the kit without subscribing?', answer: 'No. The kit is only sold on the 3-month supply. To try Unwind once, buy a can or a bag on its own.' },
      { question: 'When can I cancel?', answer: 'Any time after your third delivery, from your account page. You can skip a delivery or pause before then.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.8, count: 64 },
    reviews: [
      { author: 'Megan T.', rating: 5, date: '2026-11-12', title: 'Everything in one box', text: 'The can and both bags came in one parcel. The first refill was easy to pour in.' },
      { author: 'Owen P.', rating: 5, date: '2026-10-30', title: 'Simple to set up', text: 'I picked the kit once and the refill bags now arrive every three months. My account page shows when the next one comes.' },
      { author: 'Lena F.', rating: 4, date: '2026-10-14', title: 'Good value', text: 'Cheaper than buying the can and the bags one by one. I wish the box were a little smaller.' },
    ],
  },
  {
    id: VITAHEAL_UNWIND_REFILL_ID,
    name: 'Unwind Refill',
    subtitle: 'Sleep and calm',
    description: 'The refill bag for the Unwind can. After the starter kit, subscribers get three every 3 months.',
    photo: 'unwind',
    variants: [{ title: 'Default', sku: 'VTH-UNW-RFL', price: 39.99, weightKg: 0.28, stock: 240 }],
    collections: [],
    hidden: true,
    facts: UNWIND_FACTS,
    ingredients: UNWIND_INGREDIENTS,
    directions: 'Pour the bag into your Unwind can. Then stir one scoop into a cup (8 fl oz) of warm water about an hour before bed. One serving a day.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'Do I need the can?', answer: 'Yes. The bag refills the can from your starter kit.' },
      { question: 'How many servings are in a bag?', answer: '30, as in a can: a month at one serving a day.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden', 'no-added-sugar'],
    rating: { average: 4.7, count: 41 },
    reviews: [
      { author: 'Peter L.', rating: 5, date: '2026-11-10', title: 'Pours cleanly', text: 'The bag tips straight into the can without spilling powder on the counter.' },
      { author: 'Sofia R.', rating: 5, date: '2026-10-27', title: 'Arrives before I run out', text: 'Three bags turn up every three months, a few days before the last one is empty.' },
      { author: 'James W.', rating: 4, date: '2026-10-09', title: 'Less packaging', text: 'The bags fold flat once empty. The tear notch could be easier to find.' },
    ],
  },
  {
    id: VITAHEAL_CLEAR_FOCUS_REFILL_ID,
    name: 'Clear Focus Refill',
    subtitle: 'Focus and steady energy',
    description: 'The refill pouch for the Clear Focus jar. On the 3-month supply, the deliveries after the first are three pouches.',
    photo: 'clear-focus',
    variants: [{ title: 'Default', sku: 'VTH-FOC-RFL', price: 38.99, weightKg: 0.1, stock: 0 }],
    collections: [],
    hidden: true,
    facts: CLEAR_FOCUS_FACTS,
    ingredients: CLEAR_FOCUS_INGREDIENTS,
    directions: 'Pour the pouch into your Clear Focus jar. Then take two capsules with breakfast and a glass of water.',
    warnings: SUPPLEMENT_WARNINGS,
    faq: [
      { question: 'Do I need the jar?', answer: 'Yes. The pouch refills the jar from your first delivery.' },
      { question: 'How many capsules are in a pouch?', answer: '60: a month at two a day.' },
    ],
    badges: ['vegan', 'third-party-tested', 'made-in-sweden'],
    rating: { average: 4.6, count: 37 },
    reviews: [
      { author: 'Nina B.', rating: 5, date: '2026-11-08', title: 'Easy top-up', text: 'The pouch empties into the jar in seconds. Same small capsules as before.' },
      { author: 'Adam C.', rating: 4, date: '2026-10-22', title: 'Right amount', text: 'Three pouches every three months is the right amount for me. Delivery took four days.' },
      { author: 'Ruth M.', rating: 5, date: '2026-10-02', title: 'No more jars', text: 'I keep the one jar on my desk and just refill it. Much less to recycle.' },
    ],
  },
]

function handleOf(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

function toVariant(seed: ProductSeed, v: VariantSeed, index: number): ProductVariant {
  return {
    id: variantIdOf(seed.id, index),
    title: v.title,
    sku: v.sku,
    manageInventory: true,
    allowBackorder: false,
    costPrice: (v.price * 0.32).toFixed(2),
    price: v.price.toFixed(2),
    ...(v.compareAt ? { compareAtPrice: v.compareAt.toFixed(2) } : {}),
    weight: v.weightKg.toFixed(2),
    stock: { 'Oxford Warehouse': v.stock },
  }
}

/** A kit's part as the product keeps it: the part's name (with its variant's title) and its price and stock then. */
function kitPart(part: NonNullable<ProductSeed['components']>[number]): KitComponent {
  const seed = PRODUCT_SEEDS.find((p) => p.id === part.productId)!
  const variant = part.variant ? seed.variants.find((v) => v.title === part.variant)! : seed.variants[0]!
  return {
    productId: seed.id,
    name: part.variant ? `${seed.name} ${part.variant}` : seed.name,
    sku: variant.sku,
    qty: part.qty,
    price: variant.price.toFixed(2),
    inStock: variant.stock,
  }
}

/** A product's story and benefits (STORYTELLING), copied, by its photo name. */
function storytellingOf(seed: ProductSeed): { story?: ProductStory; benefits?: ProductBenefit[] } {
  const told = STORYTELLING[STORY_OF[seed.photo] ?? seed.photo]
  return told ? { story: { ...told.story }, benefits: told.benefits.map((benefit) => ({ ...benefit })) } : {}
}

/**
 * The sixteen products, the Unwind starter kit (sold only on a plan) and two refills
 * hidden from the storefront, which renewals send, assigned to this store only. `status`
 * is left to useCommerce, which derives it from the stock like every other product's.
 */
export function vitahealProducts(): Omit<Product, 'status'>[] {
  return PRODUCT_SEEDS.map((seed) => {
    const lowest = seed.variants.reduce((min, v) => (v.price < min.price ? v : min))
    const multi = seed.variants.length > 1
    return {
      id: seed.id,
      name: seed.name,
      sku: lowest.sku,
      price: lowest.price.toFixed(2),
      compareAtPrice: lowest.compareAt ? lowest.compareAt.toFixed(2) : '',
      inventory: seed.variants.reduce((total, v) => total + v.stock, 0),
      category: 'Beauty & Health',
      vendor: 'Vitaheal',
      images: 2,
      variants: seed.variants.length,
      type: 'product',
      publishStatus: 'Published',
      collections: [...seed.collections],
      salesChannelNames: [VITAHEAL_CHANNEL_NAME],
      productType: 'Physical',
      channelIds: [VITAHEAL_CHANNEL_ID],
      imageUrls: [`${VITAHEAL_PHOTO_DIR}/${seed.photo}-1.jpg`, `${VITAHEAL_PHOTO_DIR}/${seed.photo}-2.jpg`],
      detail: {
        subtitle: seed.subtitle,
        url: handleOf(seed.name),
        description: seed.description,
        hasVariants: multi,
        options: multi && seed.option ? [{ name: seed.option, values: seed.variants.map((v) => v.title) }] : [],
        variantsList: seed.variants.map((v, i) => toVariant(seed, v, i)),
        taxCategory: 'Standard',
        material: '',
        brand: 'Vitaheal',
        tag: 'Supplements',
        collection: seed.collections[0] ?? '',
        categories: ['Beauty & Health'],
        width: '',
        length: '',
        height: '',
        weight: lowest.weightKg.toFixed(2),
        midCode: '',
        hsCode: '2106.90',
        countryOfOrigin: 'Sweden',
        discountable: true,
        salesChannels: [VITAHEAL_CHANNEL_NAME],
        seo: {
          title: `${seed.name} | Vitaheal`,
          metaDescription: `${seed.subtitle}. ${seed.description}`,
          urlHandle: handleOf(seed.name),
          ogTitle: seed.name,
          ogDescription: seed.subtitle,
        },
        ...(seed.facts ? { supplementFacts: { ...seed.facts, rows: seed.facts.rows.map((row) => ({ ...row })) } } : {}),
        ...(seed.ingredients ? { ingredients: seed.ingredients } : {}),
        ...(seed.directions ? { directions: seed.directions } : {}),
        ...(seed.warnings ? { warnings: seed.warnings } : {}),
        ...(seed.faq ? { faq: seed.faq.map((entry) => ({ ...entry })) } : {}),
        ...(seed.badges ? { claimBadges: [...seed.badges] } : {}),
        // Without a facts panel, the product's facts: its page's "Product facts" row shows them as a table.
        ...(seed.specs ? { specs: seed.specs.map(([label, value]) => ({ label, value })) } : {}),
        ...storytellingOf(seed),
      },
      ...(seed.components ? { components: seed.components.map(kitPart) } : {}),
      ...(seed.purchaseOption ? { purchaseOption: seed.purchaseOption } : {}),
      ...(seed.hidden ? { hiddenFromStorefront: true } : {}),
      ...(seed.rating ? { rating: { ...seed.rating } } : {}),
      ...(seed.reviews ? { reviews: seed.reviews.map((review) => ({ ...review })) } : {}),
    }
  })
}

/** What each collection page says under its title: what it is for, in one line. */
const COLLECTION_DESCRIPTIONS: Record<VitahealCollection, string> = {
  Subscription: 'Save 20% to 30% on every delivery. Skip or pause anytime.',
  Sport: 'For training days: focus, hydration and easier breathing.',
  Longevity: 'For the long run: cellular energy, skin and joints, and daily balance.',
  Sleep: 'Wind down in the evening, sleep deeply and wake up ready.',
  Hydrate: 'Electrolytes for training, heat and long days.',
  Immunity: 'Vitamins C and D and zinc, for the dark winter months.',
}

/** The collections as the admin lists them. On the storefront a collection is its name on the products. */
export const VITAHEAL_COLLECTIONS: { title: VitahealCollection; productCount: number; description: string }[] = VITAHEAL_COLLECTION_NAMES.map((title) => ({
  title,
  productCount: PRODUCT_SEEDS.filter((p) => p.collections.includes(title)).length,
  description: COLLECTION_DESCRIPTIONS[title],
}))

// ── Subscription plans ───────────────────────────────────────────────────────

/** The products sold on a plan: the ones in the Subscription collection. */
const SUBSCRIPTION_PRODUCT_IDS = PRODUCT_SEEDS.filter((p) => p.collections.includes('Subscription')).map((p) => p.id)

/**
 * The reference store's two plans: a prepaid 3-month supply (preselected) and a monthly delivery.
 * Since subscriptions for BKM (2026-12-07) the 3-month supply carries BKM's rules: the Unwind
 * starter kit, which holds a whole delivery, renews as three Unwind refill bags; Clear Focus renews
 * as three refill pouches; and a shopper takes three orders on it before they can cancel. The kit
 * holds three months, so the monthly subscription does not sell it.
 */
export const VITAHEAL_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-3-month',
    channelId: VITAHEAL_CHANNEL_ID,
    name: '3-month supply',
    intervalCount: 3,
    intervalUnit: 'month',
    unitsPerDelivery: 3,
    discountPct: 30,
    freeShipping: true,
    benefits: ['Our best price per pack', 'Cancel any time after your third delivery'],
    productIds: [...SUBSCRIPTION_PRODUCT_IDS],
    isDefault: true,
    status: 'Active',
    renewals: [
      {
        sourceProductId: VITAHEAL_STARTER_KIT_ID,
        firstUnits: 1,
        renewsAs: { productId: VITAHEAL_UNWIND_REFILL_ID, variantId: variantIdOf(VITAHEAL_UNWIND_REFILL_ID, 0), qty: 3 },
      },
      { sourceProductId: CLEAR_FOCUS_ID, renewsAs: { productId: VITAHEAL_CLEAR_FOCUS_REFILL_ID, qty: 3 } },
    ],
    minOrders: 3,
  },
  {
    id: 'plan-monthly',
    channelId: VITAHEAL_CHANNEL_ID,
    name: 'Monthly subscription',
    intervalCount: 1,
    intervalUnit: 'month',
    unitsPerDelivery: 1,
    discountPct: 20,
    freeShipping: true,
    benefits: ['A fresh pack every month', 'Skip or cancel anytime'],
    productIds: SUBSCRIPTION_PRODUCT_IDS.filter((id) => id !== VITAHEAL_STARTER_KIT_ID),
    isDefault: false,
    status: 'Active',
  },
]

// ── Subscribers ──────────────────────────────────────────────────────────────
// Nine made-up subscribers, so Commerce › Subscriptions › Subscribers has something
// to show before the first purchase. Their dates count back from the day the store
// is opened, so "next charge" is always ahead and a failed renewal is always recent.
// Among them: one on the starter kit after its first order (renewing as refills),
// one past the 3-month supply's third order (so they may cancel), a declined card,
// and a renewal held because the refill it ships is out of stock. Two of them have
// their orders in Commerce (vitahealSubscriptionOrders), so Sales › Orders lists
// subscription orders of both kinds before anyone checks out.

interface SubscriberSeed {
  name: string
  email: string
  street: string
  postalCode: string
  city: string
  /** The state, as US addresses write it ('MN'). */
  region: string
  productId: number
  /** The variant they chose, by title. Absent: the product's lowest-priced one. */
  variant?: string
  planId: string
  /** Days before today that the subscription started. */
  startedDaysAgo: number
  status: ContractStatus
  card: string
  cancelReason?: string
  /** Why the last renewal was not charged, for a 'Payment failed' one. */
  failure?: FailureReason
  /** Their first order and renewals are orders in Commerce. */
  withOrders?: true
}

const SUBSCRIBER_SEEDS: SubscriberSeed[] = [
  { name: 'Emma Collins', email: 'emma.collins@example.com', street: '418 Maple Avenue', postalCode: '55401', city: 'Minneapolis', region: 'MN', productId: UNWIND_ID, planId: 'plan-3-month', startedDaysAgo: 200, status: 'Active', card: 'Visa •••• 4242', withOrders: true },
  { name: 'Jacob Turner', email: 'jacob.turner@example.com', street: '2210 Pecan Street', postalCode: '78701', city: 'Austin', region: 'TX', productId: 2005, planId: 'plan-monthly', startedDaysAgo: 75, status: 'Active', card: 'Mastercard •••• 5454' },
  { name: 'Olivia Bennett', email: 'olivia.bennett@example.com', street: '75 Beacon Street', postalCode: '02108', city: 'Boston', region: 'MA', productId: CLEAR_FOCUS_ID, planId: 'plan-monthly', startedDaysAgo: 140, status: 'Active', card: 'Visa •••• 1881' },
  { name: 'Ethan Brooks', email: 'ethan.brooks@example.com', street: '1630 Pine Street', postalCode: '98101', city: 'Seattle', region: 'WA', productId: 2003, planId: 'plan-3-month', startedDaysAgo: 310, status: 'Active', card: 'Amex •••• 0005' },
  { name: 'Sophie Hayes', email: 'sophie.hayes@example.com', street: '309 Peachtree Lane', postalCode: '30303', city: 'Atlanta', region: 'GA', productId: 2006, planId: 'plan-monthly', startedDaysAgo: 110, status: 'Paused', card: 'Visa •••• 7720' },
  { name: 'Noah Patel', email: 'noah.patel@example.com', street: '88 Lakeshore Drive', postalCode: '60601', city: 'Chicago', region: 'IL', productId: 2005, planId: 'plan-3-month', startedDaysAgo: 185, status: 'Payment failed', failure: 'payment', card: 'Mastercard •••• 3102' },
  { name: 'Lily Carter', email: 'lily.carter@example.com', street: '12 Ocean Avenue', postalCode: '92101', city: 'San Diego', region: 'CA', productId: UNWIND_ID, planId: 'plan-monthly', startedDaysAgo: 95, status: 'Cancelled', card: 'Visa •••• 6009', cancelReason: 'Too expensive' },
  { name: 'Henry Walsh', email: 'henry.walsh@example.com', street: '540 Elm Street', postalCode: '05401', city: 'Burlington', region: 'VT', productId: VITAHEAL_STARTER_KIT_ID, planId: 'plan-3-month', startedDaysAgo: 30, status: 'Active', card: 'Visa •••• 4242', withOrders: true },
  { name: 'Maya Reyes', email: 'maya.reyes@example.com', street: '2245 Larimer Street', postalCode: '80205', city: 'Denver', region: 'CO', productId: CLEAR_FOCUS_ID, variant: 'Original', planId: 'plan-3-month', startedDaysAgo: 100, status: 'Payment failed', failure: 'out_of_stock', card: 'Visa •••• 9031' },
]

/**
 * Where the seeded subscription orders' ids and numbers start: clear of the generated web
 * orders (ids under 100000, numbers from #10000), the registers (100000-) and checkouts
 * (900001-, #20001-).
 */
const VITAHEAL_ORDER_ID_BASE = 700_000
const VITAHEAL_ORDER_NUMBER_BASE = 40_000

function daysBefore(today: string, days: number): string {
  const [year = 1970, month = 1, day = 1] = today.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10)
}

/** The store's seeded subscribers, as of `today` ("YYYY-MM-DD"). */
export function vitahealSubscriptions(today: string): SubscriptionContract[] {
  const products = vitahealProducts()
  let ordersSoFar = 0
  const nextOrder = (): ContractOrder => {
    ordersSoFar += 1
    return { id: VITAHEAL_ORDER_ID_BASE + ordersSoFar, number: `#${VITAHEAL_ORDER_NUMBER_BASE + ordersSoFar}` }
  }
  return SUBSCRIBER_SEEDS.map((seed, index): SubscriptionContract => {
    const product = PRODUCT_SEEDS.find((p) => p.id === seed.productId)!
    // As the plan sells this product: the starter kit is one unit of a delivery.
    const plan = planForProduct(VITAHEAL_PLANS.find((p) => p.id === seed.planId)!, product.id)
    const lowest = product.variants.reduce((min, v) => (v.price < min.price ? v : min))
    const variant = seed.variant ? product.variants.find((v) => v.title === seed.variant)! : lowest
    const startedOn = daysBefore(today, seed.startedDaysAgo)

    // A paused or cancelled subscription stopped being charged on the day it was paused or cancelled.
    const stoppedOn = seed.status === 'Paused' ? daysBefore(today, 6) : seed.status === 'Cancelled' ? daysBefore(today, 12) : null

    // Every charge date that came due while it was running; the first one still ahead is the next charge.
    const due: string[] = []
    let next = nextChargeDate(startedOn, plan)
    while (next <= today) {
      if (!stoppedOn || next <= stoppedOn) due.push(next)
      next = nextChargeDate(next, plan)
    }
    // A failed renewal is the latest charge that came due and was not taken.
    const failed = seed.status === 'Payment failed' ? due.pop() : undefined

    const placed = (): Pick<ContractEvent, 'order'> => (seed.withOrders ? { order: nextOrder() } : {})
    const history: ContractEvent[] = [
      { date: startedOn, text: 'Subscription started', actor: 'customer', kind: 'start', ...placed() },
      ...due.map((date): ContractEvent => ({ date, text: `Renewal charged to ${seed.card}`, actor: 'merchant', kind: 'renewal', ...placed() })),
    ]
    if (stoppedOn && seed.status === 'Paused') history.push({ date: stoppedOn, text: 'Paused. Nothing is charged or sent until it is resumed', actor: 'customer' })
    if (stoppedOn && seed.status === 'Cancelled') history.push({ date: stoppedOn, text: `Cancelled. Reason: ${seed.cancelReason}`, actor: 'customer' })

    const contract: SubscriptionContract = {
      id: `sub-${1001 + index}`,
      number: `S-${1001 + index}`,
      channelId: VITAHEAL_CHANNEL_ID,
      customer: {
        name: seed.name,
        email: seed.email,
        address: { line1: seed.street, city: seed.city, region: seed.region, postalCode: seed.postalCode, country: 'United States' },
      },
      productId: product.id,
      product: product.name,
      sku: variant.sku,
      ...(seed.variant ? { variantId: variantIdOf(product.id, product.variants.indexOf(variant)), variantTitle: variant.title } : {}),
      qty: 1,
      plan: linePlan(plan, renewalStep(plan, product.id, products, 'USD')),
      price: toDecimal(pricePerDelivery(money(Math.round(variant.price * 100), 'USD'), plan)),
      currency: 'USD',
      paymentMethod: seed.card,
      methodId: 'card',
      status: failed ? 'Active' : seed.status,
      startedOn,
      nextChargeOn: seed.status === 'Cancelled' ? null : failed ?? next,
      ...(seed.cancelReason ? { cancelReason: seed.cancelReason } : {}),
      history: history.reverse(),
    }
    if (!failed) return contract
    // Tried on the day it came due, then again as the retry schedule says, up to today.
    let held = recordFailure(contract, seed.failure ?? 'payment', failed, 'merchant')
    while (held.failure?.nextRetryOn && held.failure.nextRetryOn <= today) held = recordFailure(held, seed.failure ?? 'payment', held.failure.nextRetryOn, 'merchant')
    return held
  })
}

/**
 * The orders behind the seeded subscribers who have them (SubscriberSeed.withOrders),
 * as of `today`: each first order tagged Subscription, each renewal Subscription and
 * Renewal, all delivered. Their ids and numbers are the ones on the subscriptions'
 * history, so an order and its subscription find each other.
 */
export function vitahealSubscriptionOrders(today: string): Order[] {
  const products = vitahealProducts()
  return vitahealSubscriptions(today).flatMap((contract) => contract.history
    .filter((event) => event.order)
    .reverse()
    .map((event): Order => {
      const renewal = event.kind === 'renewal'
      const { line: { plan, productId, ...line } } = renewal
        ? renewalLine(contract, products)
        : {
          line: {
            productId: contract.productId, product: contract.product, sku: contract.sku, qty: contract.qty, price: contract.price,
            ...(contract.variantId !== undefined ? { variantId: contract.variantId } : {}),
            ...(contract.variantTitle ? { variantTitle: contract.variantTitle } : {}),
            plan: { ...contract.plan, ...(contract.plan.renewsAs ? { renewsAs: { ...contract.plan.renewsAs } } : {}) },
          },
        }
      const order = event.order!
      const total = toDecimal(money(Math.round(Number(line.price) * 100) * line.qty, 'USD'))
      const address = contract.customer.address!
      const [first = '', last = ''] = contract.customer.name.split(' ')
      const tracking = `1Z${800000000 + order.id * 7919}`
      const lineItem: OrderLineItem = { ...line, status: 'Shipped', coupon: null, discountPct: 0, plan, ...(productId !== null ? { productId } : {}) }
      return {
        id: order.id,
        orderNumber: order.number,
        customer: { name: contract.customer.name, email: contract.customer.email, avatar: `${first[0] ?? ''}${last[0] ?? ''}` },
        city: `${address.city}, ${address.region}`,
        itemCount: line.qty,
        subtotal: total,
        shipping: '0.00',
        total,
        status: 'Completed',
        fulfillmentStatus: 'Shipped',
        paymentStatus: 'Paid',
        paymentMethod: contract.paymentMethod,
        paymentReference: `pay_${order.id}`,
        paymentCapturedAt: event.date,
        trackingNumber: tracking,
        courier: 'UPS',
        date: event.date,
        lineItems: [lineItem],
        notes: null,
        tags: renewal ? ['Subscription', 'Renewal'] : ['Subscription'],
        salesChannel: VITAHEAL_CHANNEL_NAME,
        currency: 'USD',
        region: address.region,
        country: address.country,
        phone: '—',
        shippingAddress: { name: contract.customer.name, ...address },
        billingAddress: { name: contract.customer.name, ...address },
        fulfillmentStage: 'Shipped',
        fulfilledFromLocation: 'Oxford Warehouse',
        timeline: [
          { id: 1, kind: 'event', text: `Order placed via ${VITAHEAL_CHANNEL_NAME}`, date: event.date },
          { id: 2, kind: 'event', text: `Payment of $${total} captured (${contract.paymentMethod})`, date: event.date },
          { id: 3, kind: 'event', text: `Shipped via UPS — tracking ${tracking}`, date: event.date },
        ],
        channelType: 'web_store',
        channelId: VITAHEAL_CHANNEL_ID,
      }
    }))
}

// ── Trade accounts ───────────────────────────────────────────────────────────
// Vitaheal also sells to gyms, clinics, pharmacies and shops. A business applies on
// the storefront; once approved it is in the Wholesale customer group and pays 30%
// less (its price list is built in demoStores/vitaheal.ts, which knows the store it
// is installed in). Six made-up applications: three waiting (one from a second
// clinic of the business already approved), one waiting on the applicant, one
// approved and one rejected. Each sent its resale certificate, which the store
// requires. The rules are in src/b2b/.

export const VITAHEAL_TRADE_SETTINGS: TradeSettings = {
  enabled: true,
  // A shop for everyone that also sells to trade: every shopper sees prices.
  access: 'everyone',
  defaultGroup: WHOLESALE_GROUP,
  requiredFields: ['phone', 'taxId'],
  terms: {
    version: '2026-12',
    text: 'Trade accounts are for businesses that resell Vitaheal products or use them with their own clients. Trade prices apply to orders placed while signed in to an approved account. Orders ship once payment has arrived. Products are resold in their original packaging, at a price you choose. We may close a trade account that is no longer used for a business.',
  },
  notify: true,
  reapply: { when: 'after-days', days: 30 },
  minOrder: 250,
  bankTransfer: true,
  documents: { 'resale-certificate': 'required', 'business-licence': 'off' },
  reviewDays: 2,
}

/** What the Wholesale group gets off, as the store's trade price list has it. */
export const VITAHEAL_TRADE_DISCOUNT_PCT = 30

/** The approved trade buyer. Never the checkout's sample shopper: every test payment signs the tab in as that one. */
export const VITAHEAL_TRADE_BUYER_EMAIL = 'hannah.whitfield@example.com'

/** Who at Vitaheal reviewed the seeded applications. */
const TRADE_REVIEWER = 'Maja Lindqvist'

const TRADE_APPLICANTS: Record<'gym' | 'pharmacy' | 'shop' | 'clinic' | 'spa' | 'clinicBoulder', ApplicationInput> = {
  gym: {
    applicant: { email: 'marcus.reed@example.com', firstName: 'Marcus', lastName: 'Reed', phone: '+1 512 555 0142' },
    business: { legalName: 'Riverbend Strength & Conditioning LLC', tradingName: 'Riverbend Strength', type: 'company', industry: 'Gym or fitness studio', website: 'https://riverbendstrength.example', taxId: '74-5550142' },
    address: { line1: '1200 East 6th Street', city: 'Austin', region: 'TX', postalCode: '78702', country: 'United States' },
    expectedMonthlySpend: 'About $1,500',
    notes: 'We run a 400-member gym and want to stock Electrolytes and Clear Focus at the front desk.',
    termsAccepted: true,
    marketingConsent: true,
  },
  pharmacy: {
    applicant: { email: 'priya.nair@example.com', firstName: 'Priya', lastName: 'Nair', phone: '+1 617 555 0178' },
    business: { legalName: 'Harlow Family Pharmacy Inc.', tradingName: 'Harlow Pharmacy', type: 'company', industry: 'Pharmacy', website: 'https://harlowpharmacy.example', taxId: '04-5550178' },
    address: { line1: '41 Harlow Street', city: 'Boston', region: 'MA', postalCode: '02118', country: 'United States' },
    expectedMonthlySpend: 'About $3,000',
    notes: 'Two pharmacies. We would like Nasal Strips and Daily NAD+ on the counter.',
    termsAccepted: true,
    marketingConsent: false,
  },
  shop: {
    applicant: { email: 'daniel.okafor@example.com', firstName: 'Daniel', lastName: 'Okafor', phone: '+1 503 555 0119' },
    business: { legalName: 'Green Pantry Natural Foods', tradingName: 'Green Pantry', type: 'sole-trader', industry: 'Health-food shop', website: '', taxId: '93-5550119' },
    address: { line1: '2217 Alberta Street', city: 'Portland', region: 'OR', postalCode: '97211', country: 'United States' },
    expectedMonthlySpend: 'About $600',
    termsAccepted: true,
    marketingConsent: true,
  },
  clinic: {
    applicant: { email: VITAHEAL_TRADE_BUYER_EMAIL, firstName: 'Hannah', lastName: 'Whitfield', phone: '+1 303 555 0164' },
    business: { legalName: 'Front Range Sports Medicine PLLC', tradingName: 'Front Range Sports Medicine', type: 'company', industry: 'Clinic', website: 'https://frontrangesportsmed.example', taxId: '84-5550164' },
    address: { line1: '1550 Wewatta Street, Suite 300', city: 'Denver', region: 'CO', postalCode: '80202', country: 'United States' },
    expectedMonthlySpend: 'About $2,000',
    notes: 'We recommend Collagen+ and Electrolytes to patients in rehab and would like to sell them at the clinic.',
    termsAccepted: true,
    marketingConsent: true,
  },
  spa: {
    applicant: { email: 'sofia.marchetti@example.com', firstName: 'Sofia', lastName: 'Marchetti', phone: '+1 802 555 0131' },
    business: { legalName: 'Alder House Hotel & Spa LLC', tradingName: 'The Spa at Alder House', type: 'company', industry: 'Hotel or spa', website: 'https://alderhouse.example', taxId: '03-5550131' },
    address: { line1: '9 Mountain Road', city: 'Stowe', region: 'VT', postalCode: '05672', country: 'United States' },
    expectedMonthlySpend: 'About $800',
    termsAccepted: true,
    marketingConsent: false,
  },
  // A second buyer at the clinic that is already approved: the same business and tax ID, another person and address.
  clinicBoulder: {
    applicant: { email: 'graham.ellery@example.com', firstName: 'Graham', lastName: 'Ellery', phone: '+1 720 555 0187' },
    business: { legalName: 'Front Range Sports Medicine PLLC', tradingName: 'Front Range Sports Medicine', type: 'company', industry: 'Clinic', website: 'https://frontrangesportsmed.example', taxId: '84-5550164' },
    address: { line1: '2030 Pearl Street', city: 'Boulder', region: 'CO', postalCode: '80302', country: 'United States' },
    expectedMonthlySpend: 'About $900',
    notes: 'I manage our Boulder clinic. Hannah Whitfield orders for Denver; I would order for Boulder.',
    termsAccepted: true,
    marketingConsent: false,
  },
}

/** The resale certificate each applicant sent: the file's name and its size in bytes. */
const TRADE_CERTIFICATES: Record<keyof typeof TRADE_APPLICANTS, [name: string, size: number]> = {
  gym: ['riverbend-resale-certificate.pdf', 412_300],
  pharmacy: ['Harlow Pharmacy MA resale cert.pdf', 688_100],
  shop: ['green-pantry-resale.pdf', 254_900],
  clinic: ['FRSM-Colorado-sales-tax-license.pdf', 531_700],
  spa: ['alder-house-certificate.pdf', 377_400],
  clinicBoulder: ['FRSM-Colorado-sales-tax-license.pdf', 531_700],
}

/**
 * The store's seeded trade account applications, as of `today` ("YYYY-MM-DD"),
 * newest first: three waiting (the third is from another clinic of the approved
 * business), one waiting on the applicant, one approved, one rejected without
 * sharing why. Each is made with the rules themselves, so its timeline reads as if
 * it had happened.
 */
export function vitahealTradeApplications(today: string): TradeApplication[] {
  const at = (daysAgo: number, time: string): string => `${daysBefore(today, daysAgo)}T${time}:00Z`
  const applied = (n: number, who: keyof typeof TRADE_APPLICANTS, daysAgo: number, time: string): TradeApplication => {
    const id = `ta-${1000 + n}`
    const documents = [sampleDocument(id, 'resale-certificate', ...TRADE_CERTIFICATES[who], at(daysAgo, time))]
    return submit({ ...TRADE_APPLICANTS[who], documents }, { id, number: 1000 + n, channelId: VITAHEAL_CHANNEL_ID, termsVersion: VITAHEAL_TRADE_SETTINGS.terms.version, now: at(daysAgo, time) })
  }
  return [
    applied(1, 'gym', 1, '15:42'),
    applied(2, 'pharmacy', 3, '10:05'),
    applied(6, 'clinicBoulder', 4, '09:20'),
    requestInfo(applied(3, 'shop', 6, '18:20'), 'Thanks for applying. Do you sell online as well as in the shop? If you do, please send us the web address.', TRADE_REVIEWER, at(5, '09:30')),
    approve(applied(4, 'clinic', 24, '11:15'), {
      group: WHOLESALE_GROUP,
      message: 'Welcome to Vitaheal trade. Your trade prices show as soon as you sign in.',
      note: 'Clinic checked against the state register.',
    }, TRADE_REVIEWER, at(22, '08:50')),
    reject(applied(5, 'spa', 15, '13:10'), {
      reason: 'Could not verify the business',
      message: 'Thank you for applying. We can’t offer you a trade account at the moment.',
      shareReason: false,
    }, TRADE_REVIEWER, at(13, '16:05')),
  ]
}

// ── Campaigns ────────────────────────────────────────────────────────────────
// One running, one to come and one over, so the store editor's Campaigns page
// shows every state and the storefront has an offer to show. Like the
// subscribers, their dates count from the day the store is opened.

/** The store's seeded campaigns, as of `today` ("YYYY-MM-DD"). */
export function vitahealCampaigns(today: string): StoreCampaign[] {
  const day = (fromToday: number): string => daysBefore(today, -fromToday)
  const stamp = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  return [
    {
      id: 'camp-vitaheal-winter',
      channelId: VITAHEAL_CHANNEL_ID,
      name: 'Winter wellness week',
      targets: [],
      startDate: day(-3), startTime: '08:00', endDate: day(11), endTime: '23:59',
      updatedAt: stamp(day(-3)),
      offer: { message: 'Winter wellness week: 15% off everything with code WINTER15', code: 'WINTER15', discountPct: 15 },
      orders: 37,
      revenue: 214_800,
    },
    {
      id: 'camp-vitaheal-sleep',
      channelId: VITAHEAL_CHANNEL_ID,
      name: 'New year, better sleep',
      targets: ['Sleep'],
      startDate: day(40), startTime: '08:00', endDate: day(54), endTime: '23:59',
      updatedAt: stamp(day(-1)),
      offer: { message: 'Sleep better this year: 20% off the Sleep range with code SLEEP20', code: 'SLEEP20', discountPct: 20 },
      orders: 0,
      revenue: 0,
    },
    {
      id: 'camp-vitaheal-black-week',
      channelId: VITAHEAL_CHANNEL_ID,
      name: 'Black week',
      targets: [],
      startDate: day(-30), startTime: '00:00', endDate: day(-23), endTime: '23:59',
      updatedAt: stamp(day(-23)),
      offer: { message: 'Black week: 25% off everything with code BLACK25', code: 'BLACK25', discountPct: 25 },
      orders: 112,
      revenue: 593_600,
    },
  ]
}

// ── Merchandising ────────────────────────────────────────────────────────────
// The store's search rules and recommendation engines (Merchandising, once the
// store is connected). Each one changes something a shopper can see: what a
// search finds (src/storefront/search.ts) or the row under a product.

const STORE_URL = `https://${VITAHEAL_CHANNEL.webStore!.domain}`
const MERCH_UPDATED = 'Nov 16, 2026'

export const VITAHEAL_MERCHANDISING: {
  synonyms: Synonym[]
  redirects: PageRedirect[]
  searchPins: SearchPin[]
  engines: RecommendationEngine[]
} = {
  synonyms: [
    { id: 'vh-syn-tired', channelId: VITAHEAL_CHANNEL_ID, status: 'active', type: 'one_way', queries: ['tired', 'fatigue', 'exhausted'], leadsTo: ['energy', 'focus'], updatedAt: MERCH_UPDATED },
    { id: 'vh-syn-insomnia', channelId: VITAHEAL_CHANNEL_ID, status: 'active', type: 'one_way', queries: ['insomnia', 'jet lag', 'restless'], leadsTo: ['sleep'], updatedAt: MERCH_UPDATED },
    { id: 'vh-syn-ageing', channelId: VITAHEAL_CHANNEL_ID, status: 'active', type: 'one_way', queries: ['ageing', 'aging', 'anti-ageing'], leadsTo: ['longevity'], updatedAt: MERCH_UPDATED },
    { id: 'vh-syn-hydration', channelId: VITAHEAL_CHANNEL_ID, status: 'active', type: 'two_way', queries: ['hydration', 'electrolytes', 'rehydrate'], leadsTo: [], updatedAt: MERCH_UPDATED },
    { id: 'vh-syn-immune', channelId: VITAHEAL_CHANNEL_ID, status: 'active', type: 'one_way', queries: ['immune', 'cold', 'flu', 'winter'], leadsTo: ['immunity'], updatedAt: MERCH_UPDATED },
  ],
  redirects: [
    { id: 'vh-red-returns', channelId: VITAHEAL_CHANNEL_ID, queries: ['returns', 'refund', 'return policy'], leadsTo: `${STORE_URL}/policies/refund-policy`, updatedAt: MERCH_UPDATED },
    { id: 'vh-red-guarantee', channelId: VITAHEAL_CHANNEL_ID, queries: ['guarantee', 'money back'], leadsTo: `${STORE_URL}/page/money-back-guarantee`, updatedAt: MERCH_UPDATED },
  ],
  searchPins: [
    // Unwind is the store's best seller, so it leads a search for sleep.
    { id: 'vh-pin-sleep', channelId: VITAHEAL_CHANNEL_ID, query: 'sleep', pinnedProductIds: ['2001'], updatedAt: MERCH_UPDATED },
    // Electrolytes does not say "energy" anywhere: the pin is why it is found.
    { id: 'vh-pin-energy', channelId: VITAHEAL_CHANNEL_ID, query: 'energy', pinnedProductIds: ['2005'], updatedAt: MERCH_UPDATED },
  ],
  engines: [
    { id: 'vh-engine-goes-with', channelId: VITAHEAL_CHANNEL_ID, name: 'Goes well with', page: 'product', type: 'frequently_purchased_together', status: 'active', minProducts: 2, maxProducts: 4, fallbacks: ['Popular products'], updatedAt: `${MERCH_UPDATED} at 10:15 AM` },
    // Switched off: turn it on, and the first one off, and the row under a product changes to the newest products.
    { id: 'vh-engine-new-in', channelId: VITAHEAL_CHANNEL_ID, name: 'New in', page: 'product', type: 'newest_products', status: 'inactive', minProducts: 2, maxProducts: 4, fallbacks: ['Popular products'], updatedAt: `${MERCH_UPDATED} at 10:20 AM` },
  ],
}

// ── Chatbot ──────────────────────────────────────────────────────────────────
// The assistant on the store's pages (Service › Chatbots in the admin, and the
// store's own Chatbot page). What it knows about the store is written here in
// short answers, each agreeing with the page it names. Orders, subscriptions and
// products it reads live (src/chatbot/storeAssistant.ts).

/** What differs from a new chatbot's settings. */
export const VITAHEAL_CHATBOT: Partial<ChatbotConfig> = {
  storeName: 'Vitaheal',
  storeType: 'Health & wellness',
  brandName: 'Vitaheal assistant',
  brandSubtitle: 'Orders, subscriptions and product advice',
  primaryColor: '#0a2240',
  position: 'right',
  launcherText: 'Need help?',
  launcherTextEnabled: true,
  welcomeMessage: 'Hi! I’m the Vitaheal assistant. I can look up your order or subscription, or help you find the right product. What can I do for you?',
  preChatEnabled: false,
  quickPrompts: [
    { id: 1, text: 'Where is my order?', enabled: true },
    { id: 2, text: 'When is my next delivery?', enabled: true },
    { id: 3, text: 'Help me sleep better', enabled: true },
    { id: 4, text: 'What helps with focus?', enabled: true },
    { id: 5, text: 'What is your return policy?', enabled: true },
  ],
  knowledgeSources: [
    {
      id: 1, name: 'Store policies', icon: 'file-text', items: 4, meta: 'Added 16 Nov 2026', status: 'Active', enabled: true,
      entries: [
        { title: 'Returns and refunds', url: '/policies/refund-policy', text: 'You can return unopened products within 14 days of delivery for a full refund. Write to us first and we will send a return label. We refund to your original payment method within 5 business days of receiving the return.' },
        { title: 'Money-back guarantee on Unwind', url: '/page/money-back-guarantee', text: 'If Unwind is not right for you, tell us within 30 days of delivery and we will refund your first can or bag. The guarantee covers your first order of Unwind, once per household.' },
        { title: 'Privacy and your data', url: '/policies/privacy-policy', text: 'We keep only what we need to deliver your order and look after your subscription: your name, address, email and order history. Your card details go straight to our payment provider and never reach us.' },
        { title: 'Prices and payment', url: '/policies/terms-of-service', text: 'Prices are in US dollars. You can pay by card, Apple Pay or Google Pay.' },
      ],
    },
    {
      id: 2, name: 'Help pages', icon: 'globe', items: 5, meta: 'Added 16 Nov 2026', status: 'Active', enabled: true,
      entries: [
        { title: 'Delivery times and shipping cost', url: '/page/contact', text: 'Orders placed before 2 pm ET on a weekday leave our warehouse the same day. Delivery takes 3 to 7 business days, and shipping is free on every order.' },
        { title: 'Which countries we ship to', url: '/policies/terms-of-service', text: 'We ship to the United States, Canada, the United Kingdom, Australia and New Zealand. Duties and taxes may apply outside the US.' },
        { title: 'How subscriptions work', url: '/page/about', text: 'A subscription sends your product at the interval you choose and saves 20% to 30% on every delivery. You can skip a delivery or pause at any time from your account page, before the next charge date. You can cancel the monthly subscription at any time, and the 3-month supply after your third delivery.' },
        { title: 'Contact and opening hours', url: '/page/contact', text: 'Write to hello@vitaheal.example and we answer within one business day. We are here Monday to Friday, 9 am to 5 pm ET.' },
        { title: 'Where our products are made and tested', url: '/page/about', text: 'Everything is blended and packed in Sweden, and every batch is tested before it ships. Refills come in bags, so one can lasts for years.' },
      ],
    },
  ],
}

/** Earlier chats, so the admin's Conversations page has this store's own history. */
export const VITAHEAL_CONVERSATIONS: Omit<ChatbotConversation, 'id' | 'chatbotId'>[] = [
  {
    visitor: 'emma.collins@example.com', startedAt: 'Today, 8:12 AM', topic: 'Subscription', resolved: true,
    messages: [
      { from: 'shopper', text: 'When is my next delivery?', time: '8:12 AM' },
      { from: 'bot', text: 'Your Unwind subscription is active on the 3-month supply. The next delivery date is below, and you can skip it right here if you have enough at home.', time: '8:12 AM' },
      { from: 'shopper', text: 'No, that is fine. Thanks!', time: '8:13 AM' },
      { from: 'bot', text: 'You’re welcome. Is there anything else I can help with?', time: '8:13 AM' },
    ],
  },
  {
    visitor: 'Guest visitor', startedAt: 'Yesterday, 9:47 PM', topic: 'Product advice', resolved: true,
    messages: [
      { from: 'shopper', text: 'I keep waking up at night. What do you recommend?', time: '9:47 PM' },
      { from: 'bot', text: 'For better sleep, these are the ones we make for it: Unwind and Nasal Strips.', time: '9:47 PM' },
      { from: 'shopper', text: 'Is Unwind covered by the guarantee?', time: '9:48 PM' },
      { from: 'bot', text: 'If Unwind is not right for you, tell us within 30 days of delivery and we will refund your first can or bag.', time: '9:48 PM' },
    ],
  },
  {
    visitor: 'Guest visitor', startedAt: 'Yesterday, 2:05 PM', topic: 'Delivery', resolved: true,
    messages: [
      { from: 'shopper', text: 'Do you ship to Canada?', time: '2:05 PM' },
      { from: 'bot', text: 'We ship to the United States, Canada, the United Kingdom, Australia and New Zealand. Duties and taxes may apply outside the US.', time: '2:05 PM' },
    ],
  },
  {
    visitor: 'Guest visitor', startedAt: 'Mon, 11:30 AM', topic: 'Health question', resolved: false,
    messages: [
      { from: 'shopper', text: 'Can I take Clear Focus with my blood pressure medication?', time: '11:30 AM' },
      { from: 'bot', text: 'I can’t give medical advice. Please check with your doctor or pharmacist before starting a supplement.', time: '11:30 AM' },
    ],
  },
]

// ── Storefront header and footer ─────────────────────────────────────────────

const COLLECTION_LINKS = [
  { label: 'Sleep', href: '/collections/sleep' },
  { label: 'Sport', href: '/collections/sport' },
  { label: 'Longevity', href: '/collections/longevity' },
  { label: 'Hydrate', href: '/collections/hydrate' },
  { label: 'Immunity', href: '/collections/immunity' },
]

const SUBSCRIPTION_LINK = { label: 'Subscription', href: '/collections/subscription' }

/** The header's menu: "Shop" and "About" open a panel of links (the mega menu), "Subscription" goes straight to its collection. */
const NAV: StorefrontChrome['nav'] = [
  {
    label: 'Shop',
    href: '/collections/all',
    menu: {
      columns: [
        { heading: 'Shop by goal', links: COLLECTION_LINKS },
        { heading: 'More ways to shop', links: [{ label: 'All products', href: '/collections/all' }, { label: 'Subscribe and save', href: SUBSCRIPTION_LINK.href }] },
      ],
      feature: {
        image: VITAHEAL_PHOTOS.storyUnwind,
        heading: 'Subscribe and save 20% to 30%',
        text: 'A fresh pack every month, or a 3-month supply. Skip or pause anytime.',
        link: { label: 'See subscriptions', href: SUBSCRIPTION_LINK.href },
      },
    },
  },
  SUBSCRIPTION_LINK,
  {
    label: 'About',
    href: '/page/about',
    menu: {
      columns: [
        { heading: 'About Vitaheal', links: [{ label: 'Our story', href: '/page/about' }, { label: 'Ambassadors', href: '/page/ambassadors' }] },
        {
          heading: 'Help',
          links: [
            { label: 'Contact', href: '/page/contact' },
            { label: 'Money-back guarantee', href: '/page/money-back-guarantee' },
            { label: 'Refund policy', href: '/policies/refund-policy' },
          ],
        },
      ],
    },
  },
]

export const VITAHEAL_CHROME: StorefrontChrome = {
  // Drawn in capitals by the theme's heading case; the tab title and the logo link's name read "Vitaheal".
  wordmark: 'Vitaheal',
  wordmarkIcon: null,
  announcementAboveHeader: true,
  // No wishlist: the store has no wishlist page, and a demo must not hit a 404. The account
  // icon opens the shopper's subscriptions (/account). The search field shows only once the
  // store is connected to Merchandise Cloud (it starts unconnected), so it never finds nothing.
  headerTools: ['account'],
  headerSearch: 'field',
  accountHref: '/account',
  social: [],
  searchPlaceholder: 'Search supplements',
  nav: NAV,
  // On a phone "Shop" and "About" open in place, then the account and the cart.
  mobileNav: [
    ...NAV,
    { label: 'My subscription', href: '/account' },
    { label: 'Cart', href: '/cart-page' },
  ],
  // The sections footer draws column headings as plain text, so "All products" is a link of its own.
  footerColumns: [
    {
      heading: { label: 'Shop', href: '/collections/all' },
      items: [{ label: 'All products', href: '/collections/all' }, ...COLLECTION_LINKS, { label: 'Subscription', href: '/collections/subscription' }],
    },
    {
      heading: { label: 'About Vitaheal', href: '/page/about' },
      items: [
        { label: 'Our story', href: '/page/about' },
        { label: 'Ambassadors', href: '/page/ambassadors' },
        { label: 'Contact', href: '/page/contact' },
      ],
    },
    {
      heading: { label: 'Help', href: '/page/contact' },
      items: [
        { label: 'My subscription', href: '/account' },
        { label: 'FAQ', href: '/page/faq' },
        { label: 'Quality and testing', href: '/page/quality' },
        { label: 'Money-back guarantee', href: '/page/money-back-guarantee' },
        { label: 'Refund policy', href: '/policies/refund-policy' },
        { label: 'Subscription terms', href: '/policies/subscription-terms' },
      ],
    },
  ],
  // The About page's own heading.
  tagline: 'Made in Sweden, for every day',
  newsletterColumn: true,
  newsletter: {
    heading: 'Get the Vitaheal letter',
    placeholder: 'Email address',
    consent: [
      'I agree to the ',
      { label: 'terms of service', href: '/policies/terms-of-service' },
      ' and the ',
      { label: 'privacy policy', href: '/policies/privacy-policy' },
      '.',
    ],
    button: 'Sign up',
    busy: 'Signing up...',
    success: 'Thank you. You are on the list.',
  },
  // The legal pages, in the footer's bottom row beside the copyright.
  bottomLinks: [
    { label: 'Privacy policy', href: '/policies/privacy-policy' },
    { label: 'Terms of service', href: '/policies/terms-of-service' },
    { label: 'Cookies', href: '/page/cookies' },
  ],
  copyright: '© 2026 Vitaheal (demo store). Made in Sweden.',
  claimBadges: VITAHEAL_CLAIM_BADGES.map((badge) => ({ ...badge })),
  disclaimer: VITAHEAL_DISCLAIMER,
}

// ── Navigation menus (store editor › Navigation) ─────────────────────────────
// The main menu lists the header's three links; the links inside the "Shop" and
// "About" panels are the theme's (the store's Navigation page does not edit them yet).
// The footer menu lists the About and Help columns, then the legal links in the bottom row.

const MENU_DATE = 'Nov 16, 2026'

export const VITAHEAL_MENUS: StoreMenu[] = [
  {
    id: 'menu-vitaheal-main',
    channelId: VITAHEAL_CHANNEL_ID,
    name: 'Main menu',
    handle: 'main-menu',
    status: 'Active',
    updatedAt: MENU_DATE,
    items: VITAHEAL_CHROME.nav.map((link, i) => ({ id: `mi-vitaheal-main-${i + 1}`, title: link.label, linkType: 'url' as const, target: link.href })),
  },
  {
    id: 'menu-vitaheal-footer',
    channelId: VITAHEAL_CHANNEL_ID,
    name: 'Footer menu',
    handle: 'footer-menu',
    status: 'Active',
    updatedAt: MENU_DATE,
    items: [...VITAHEAL_CHROME.footerColumns.slice(1).flatMap((column) => column.items), ...VITAHEAL_CHROME.bottomLinks!]
      .map((link, i) => ({ id: `mi-vitaheal-footer-${i + 1}`, title: link.label, linkType: 'url' as const, target: link.href })),
  },
]

// ── Pages, policies and blog posts ───────────────────────────────────────────

function entry(kind: ContentEntry['kind'], handle: string, title: string, body: string, seoDescription: string): ContentEntry {
  return {
    id: `vitaheal-${kind}-${handle}`,
    channelId: VITAHEAL_CHANNEL_ID,
    kind,
    title,
    handle,
    body,
    status: 'Active',
    template: 'Default',
    seoTitle: `${title} | Vitaheal`,
    seoDescription,
    imageName: '',
    publishedAt: kind === 'blog' ? MENU_DATE : '',
    updatedAt: MENU_DATE,
  }
}

export const VITAHEAL_CONTENT: ContentEntry[] = [
  entry(
    'page',
    'about',
    'About Vitaheal',
    '<h2>Made in Sweden, for every day</h2><p>Vitaheal makes a small range of supplements for sleep, focus, hydration and healthy ageing. Each product does one job, and we only keep the ingredients that earn their place.</p><h3>How we work</h3><ul><li>Everything is blended and packed in Sweden.</li><li>Every batch is tested before it ships.</li><li>Refills come in bags, so one can lasts for years.</li></ul><p>Most customers subscribe, which saves 20% to 30% on every delivery. You can skip a delivery or pause at any time. You can cancel the monthly subscription at any time, and the 3-month supply after your third delivery.</p>',
    'Vitaheal makes a small range of supplements in Sweden for sleep, focus, hydration and healthy ageing.',
  ),
  entry(
    'page',
    'contact',
    'Contact',
    '<h2>We are here to help</h2><p>Questions about an order, a delivery or a subscription? Write to us and we will answer within one business day.</p><ul><li><strong>Email:</strong> hello@vitaheal.example</li><li><strong>Hours:</strong> Monday to Friday, 9 am to 5 pm ET</li></ul><h3>Before you write</h3><p>Orders placed before 2 pm ET on a weekday leave our warehouse the same day. Delivery takes 3 to 7 business days.</p>',
    'Contact Vitaheal about an order, a delivery or a subscription.',
  ),
  entry(
    'page',
    'ambassadors',
    'Ambassadors',
    '<h2>People who train with Vitaheal</h2><p>Our ambassadors are athletes, coaches and clinicians who already used our products before we asked them. They test new formulas early and tell us plainly what they think.</p><h3>Join the programme</h3><p>We open a few places each season. Tell us about your sport and how you train, and we will be in touch when the next round starts.</p>',
    'Meet the athletes, coaches and clinicians who train with Vitaheal.',
  ),
  entry(
    'page',
    'money-back-guarantee',
    'Money-back guarantee terms',
    '<h2>30 days to try Unwind</h2><p>If Unwind is not right for you, tell us within 30 days of delivery and we will refund your first can or bag.</p><h3>What the guarantee covers</h3><ul><li>Your first order of Unwind, in either format.</li><li>One refund per customer and household.</li></ul><h3>What it does not cover</h3><ul><li>Other Vitaheal products.</li><li>Shipping costs for orders outside the US.</li></ul><p>Other returns follow our <a href="/policies/refund-policy">refund policy</a>.</p>',
    'The 30-day money-back guarantee for Unwind: what it covers and how to claim it.',
  ),
  entry(
    'page',
    'cookies',
    'Cookies',
    '<h2>How we use cookies</h2><p>We use a small number of cookies. Some are needed for the store to work, such as the one that remembers your cart. Others help us understand how the store is used, and we only set those with your consent.</p><h3>Your choices</h3><p>You can change your mind at any time from the cookie settings link in the footer.</p>',
    'Which cookies the Vitaheal store sets and how to change your choices.',
  ),
  // One section per claim badge, in the badges' order, each with the badge's id as its anchor (a badge links to it).
  entry(
    'page',
    'quality',
    'Quality and testing',
    '<h2>How we make and test our products</h2><p>Every Vitaheal product starts with a short list of ingredients, each in an amount we show on the label. We blend and pack in Sweden and check every batch before it leaves us. These are the badges you will see on our products, and what each one means.</p><h3 id="vegan">Vegan</h3><p>Products marked Vegan contain nothing from animals, capsules included. Collagen+ is made from bovine collagen, so it does not carry this badge.</p><h3 id="third-party-tested">Third-party tested</h3><p>An independent laboratory tests a sample of every batch. It checks that the batch contains what the label says, and tests it for heavy metals and microbes. A batch that does not pass is not sold.</p><h3 id="made-in-sweden">Made in Sweden</h3><p>We blend, fill and pack every product in Sweden, then send it to our US warehouse, which ships your order.</p><h3 id="no-added-sugar">No added sugar</h3><p>Products marked No added sugar have no sugar or syrup added. Where a product tastes sweet, it is sweetened with stevia leaf extract.</p><h3>What is in each product</h3><p>Each product page lists the supplement facts, the other ingredients, how to use it and its warnings. Questions? Read our <a href="/page/faq">FAQ</a> or <a href="/page/contact">write to us</a>.</p>',
    'How Vitaheal makes and tests its products, and what each badge on them means.',
  ),
  entry(
    'page',
    'faq',
    'FAQ',
    '<h2>Frequently asked questions</h2><h3>Shipping</h3><p><strong>How long does delivery take?</strong> Orders placed before 2 pm ET on a weekday leave our warehouse the same day. Delivery takes 3 to 7 business days.</p><p><strong>Is shipping free?</strong> Yes, on every order, subscription deliveries included.</p><p><strong>Where do you ship?</strong> To the United States, Canada, the United Kingdom, Australia and New Zealand. Duties and taxes may apply outside the US.</p><h3>Subscriptions</h3><p><strong>How does a subscription work?</strong> Your product arrives at the interval you choose and costs 20% to 30% less than buying it once.</p><p><strong>Can I skip, pause or cancel?</strong> You can skip a delivery or pause at any time from your <a href="/account">account page</a>, before the next charge date. You can cancel the monthly subscription at any time, and the 3-month supply after your third delivery.</p><h3>Returns</h3><p><strong>Can I return a product?</strong> You can return unopened products within 14 days of delivery for a full refund. Write to us first and we will send a return label. Read our <a href="/policies/refund-policy">refund policy</a>.</p><p><strong>Is there a guarantee?</strong> Your first order of Unwind has a <a href="/page/money-back-guarantee">30-day money-back guarantee</a>.</p><h3>Ingredients</h3><p><strong>Where can I see what is in a product?</strong> Each product page lists its supplement facts, other ingredients, how to use it and its warnings.</p><p><strong>Are your products vegan?</strong> All our powders and capsules are vegan except Collagen+, which is made from bovine collagen. Read how we make and test them on our <a href="/page/quality">Quality and testing</a> page.</p><p><strong>Can I take your products if I am pregnant or take medication?</strong> Please ask your doctor or pharmacist before you start any supplement.</p>',
    'Answers about shipping, subscriptions, returns and ingredients at Vitaheal.',
  ),
  entry(
    'policy',
    'refund-policy',
    'Refund policy',
    '<h2>Refund policy</h2><p>You can return unopened products within 14 days of delivery for a full refund. Write to us first and we will send a return label.</p><h3>Refunds</h3><p>We refund to your original payment method within 5 business days of receiving the return.</p><h3>Subscriptions</h3><p>You can cancel a monthly subscription before its next charge date, and a 3-month supply after its third delivery. A delivery that has already been charged can be returned under the same 14-day rule.</p><p>Unwind also has a <a href="/page/money-back-guarantee">30-day money-back guarantee</a>.</p>',
    'How returns and refunds work at Vitaheal.',
  ),
  entry(
    'policy',
    'privacy-policy',
    'Privacy policy',
    '<h2>Privacy policy</h2><p>We collect the details we need to deliver your order and look after your subscription: your name, address, email and order history. Your card details go straight to our payment provider and never reach us.</p><h3>Marketing</h3><p>We only send marketing email if you ask for it, and every message has an unsubscribe link.</p><h3>Your rights</h3><p>You can ask for a copy of your data, or ask us to correct or delete it, by writing to hello@vitaheal.example.</p>',
    'What personal data Vitaheal collects, why, and your rights.',
  ),
  entry(
    'policy',
    'terms-of-service',
    'Terms of service',
    '<h2>Terms of service</h2><p>These terms apply when you buy from this store. Prices are in US dollars.</p><h3>Orders</h3><p>An order is confirmed when you receive our confirmation email. We may cancel an order if a product is out of stock, and we refund it in full if we do.</p><h3>Subscriptions</h3><p>A subscription renews at the interval you chose until you cancel it. You can cancel a monthly subscription at any time, and a 3-month supply after its third delivery.</p><h3>Delivery</h3><p>We deliver within 3 to 7 business days. Duties and taxes may apply outside the US.</p>',
    'The terms that apply when you buy from the Vitaheal store.',
  ),
  entry(
    'policy',
    'subscription-terms',
    'Subscription terms',
    '<h2>Subscription terms</h2><p>These terms apply when you buy a product on a subscription.</p><h3>What you agree to</h3><p>You ask us to send the product, and charge the payment method you used at checkout, at the interval of the plan you chose: every month, or every 3 months for a 3-month supply. The subscription runs until you cancel it.</p><h3>Price</h3><p>A monthly subscription saves 20% and a 3-month supply saves 30% on the product’s price. Prices are in US dollars.</p><h3>Before each renewal</h3><p>Your <a href="/account">account page</a> shows each upcoming delivery and its date, so you have time to change it.</p><h3>Skip, pause or cancel</h3><p>You can skip a delivery or pause from <a href="/account">your account</a> at any time before the next charge date. You can cancel a monthly subscription at any time, and a 3-month supply after its third delivery. A delivery that has already been charged can be returned under our <a href="/policies/refund-policy">refund policy</a>.</p>',
    'The terms that apply to a subscription at Vitaheal.',
  ),
  entry(
    'blog',
    'three-habits-for-better-sleep',
    'Three habits for better sleep',
    '<p>Good sleep starts hours before bed. These three habits cost nothing and work for most people.</p><h3>1. Keep one wake-up time</h3><p>Getting up at the same time every day, weekends included, does more for your sleep than an early night.</p><h3>2. Dim the lights after dinner</h3><p>Bright light tells your body it is still daytime. Lower lamps and a darker screen help it wind down.</p><h3>3. Give yourself an hour</h3><p>Stop work, put the phone in another room, and do something slow for the last hour of the day.</p>',
    'Three simple evening habits that make it easier to fall asleep.',
  ),
  entry(
    'blog',
    'how-much-water-do-you-need',
    'How much water do you need when you train?',
    '<p>There is no single number. How much you need depends on how long you train, how hard, and how warm it is.</p><h3>A simple check</h3><p>Weigh yourself before and after a session. Each kilo you lose is about a litre of sweat to replace over the next few hours.</p><h3>Why salt matters</h3><p>Sweat carries sodium out with it. On long or hot sessions, water with electrolytes replaces what plain water cannot.</p>',
    'A practical way to work out how much to drink around training.',
  ),
  entry(
    'blog',
    'why-we-sell-refills',
    'Why we sell refills',
    '<p>A can is the best way to store a powder: it keeps out light, air and moisture. It is also the heaviest part of the parcel.</p><p>So we sell each product once in a can, and after that in a bag. A refill uses far less packaging, costs a little less, and fits through more letterboxes.</p><p>If you subscribe, your first delivery is a can and the ones after it are refills.</p>',
    'Why Vitaheal sells each product once in a can and then in refill bags.',
  ),
]

export const VITAHEAL_BLOG_SEO: BlogSeoSettings = {
  title: 'The Vitaheal Journal',
  metaDescription: 'Short, practical reads on sleep, training and healthy ageing from the Vitaheal team.',
}

// ── Theme templates ──────────────────────────────────────────────────────────
// Drawn by the sections drawing (VITAHEAL_THEME_STYLES.drawing), in the Lumos look:
//   header / footer    Inline, sticky and light; three link columns and the newsletter column.
//   image-banner       a `badge` above the headline, a second button and three `stat` blocks:
//                      true facts about the store, never a rating or a count of customers.
//                      Words on the left (`contentPosition: 'Center left'`, as Lumos): navy on a
//                      wash of the page colour, the accent words in the brand colour. hero.jpg is
//                      cropped so the runner sits three-quarters across, past the wash (white
//                      words over the photo's bright mist read at 1.4:1 to 2.6:1).
//   collection-grid    on the home page: the goals as a carousel, the name on the photo, on the tint.
//   featured-products  an `eyebrow` above the title, as a carousel.
//   icon-row           the promises as centred cards, with an eyebrow.
//   product-detail     the Purchase options block, then the description and four rows; the
//                      buy box opens on the lowest-priced choice, with a quantity and a stock line.
//   collection-grid    on the collection template: boxed cards with quick add, and a price filter
//                      (every product is the same brand and kind, so price is the one filter that helps).
// Every section and block id starts with "vitaheal-", so a copy in another store takes its prefix.
// Shared like the other seeds here, so a store deep-clones them before editing.

/** The storefront link of one of the seeded products. */
function productLink(id: number): string {
  return `/products/${productHandle(PRODUCT_SEEDS.find((p) => p.id === id)!)}`
}

// ── Storytelling sections (2026-12-11) ──────────────────────────────────────

/** What the store promises, as its scrolling strips say it: every claim is one the store makes elsewhere. */
const VITAHEAL_PROMISES = [
  'Blended and packed in Sweden',
  'Every batch third-party tested',
  'Free shipping on every order',
  'Skip or pause anytime',
  '30-day money-back guarantee on Unwind',
]

/** How the store compares with typical alternatives: generic columns, never a named brand, and only what the Quality and testing page says of Vitaheal. */
function vitahealComparison(template: TemplateType): ThemeSection {
  const rows: [feature: string, ours: string, first: string, second: string][] = [
    ['Every batch tested by an independent lab', 'Yes', 'Sometimes', 'No'],
    ['The amount of every ingredient on the label', 'Yes', 'Sometimes', 'No'],
    ['Refills, so one can lasts for years', 'Yes', 'No', 'No'],
    ['Skip or pause a subscription anytime', 'Yes', 'Sometimes', 'No'],
    ['Made in', 'Sweden', 'Varies', 'Varies'],
  ]
  return {
    ...createSection('comparison-table', {
      eyebrow: 'Why choose us',
      title: 'How Vitaheal compares',
      subtitle: 'What you get from us, beside a typical supplement from the supermarket shelf.',
      ourLabel: 'Vitaheal',
      firstLabel: 'Typical store brand',
      secondLabel: 'Typical gummy',
      badge: 'Our pick',
    }, `vitaheal-${template}-compare`),
    blocks: rows.map(([feature, ours, first, second], index) => createBlock('comparison-row', { feature, ours, first, second }, `vitaheal-${template}-compare-${index + 1}`)),
  }
}

/** The store's figures: each one the store states elsewhere (its Quality and testing page, its range, its guarantee). */
function vitahealStats(template: TemplateType): ThemeSection {
  const stats: [value: string, label: string][] = [
    ['100%', 'Of batches tested by an independent lab'],
    ['16', 'Products, every amount on the label'],
    ['30 days', 'Money-back guarantee on Unwind'],
  ]
  return {
    ...createSection('stats-strip', { eyebrow: 'By the numbers', title: 'Made carefully, tested every time', background: 'Tint' }, `vitaheal-${template}-stats`),
    blocks: stats.map(([value, label], index) => createBlock('stat', { value, label }, `vitaheal-${template}-stat-${index + 1}`)),
  }
}

/** The store's own questions, answered as its FAQ page, chat and policies answer them. */
function vitahealFaq(template: TemplateType): ThemeSection {
  const questions: [question: string, answer: string][] = [
    ['Are your products tested?', 'Yes. An independent laboratory tests a sample of every batch: that it contains what the label says, and for heavy metals and microbes. A batch that does not pass is not sold.'],
    ['Are your products vegan?', 'Most are. Products marked Vegan contain nothing from animals, capsules included. Collagen+ is made from bovine collagen, so it is not.'],
    ['Which product is right for me?', 'Start with your goal in the menu: Sleep, Sport, Immunity, Longevity or Hydrate. Our chat can suggest a product too. If you take medication or have a medical condition, ask your doctor first.'],
    ['How long does delivery take?', 'Orders placed before 2 pm ET on a weekday leave our warehouse the same day. Delivery takes 3 to 7 business days, and shipping is free on every order.'],
    ['Can I skip or pause my subscription?', 'Yes, from your account page, before the next charge date. You can cancel the monthly subscription at any time, and the 3-month supply after your third delivery.'],
    ['What if Unwind is not right for me?', 'Tell us within 30 days of delivery and we will refund your first can or bag. The guarantee covers your first order of Unwind, once per household.'],
  ]
  return {
    ...createSection('faq', {
      eyebrow: 'FAQ',
      title: 'Questions, answered',
      subtitle: 'Anything else? Our chat answers in seconds, and we reply to email within one business day.',
      linkLabel: 'See all questions',
      link: '/page/faq',
    }, `vitaheal-${template}-faq`),
    blocks: questions.map(([question, answer], index) => createBlock('faq-item', { question, answer }, `vitaheal-${template}-faq-${index + 1}`)),
  }
}

const HEADER = { menuStyle: 'Inline', sticky: true, colorScheme: 'Light' } as const
const FOOTER = { showSocial: false, columns: 3, colorScheme: 'Light' } as const
const SUBSCRIPTION_ROW = 'This product can be bought on a subscription: a monthly delivery saves 20%, and a 3-month supply saves 30%.\n\nYour account page shows each upcoming delivery. Skip a delivery or pause from your account at any time before the next charge date; cancel a monthly subscription at any time, and a 3-month supply after its third delivery.'
const SHIPPING_AND_RETURNS = 'Orders placed before 2 pm ET on a weekday leave our warehouse the same day. Delivery takes 3 to 7 business days, and shipping is free on every order.\n\nYou can return unopened products within 14 days of delivery for a full refund.'
/** A row under the product page's buy box that opens and closes. */
const row = (key: string, settings: Record<string, string | boolean>) => createBlock('collapsible-row', { text: '', open: false, ...settings }, `vitaheal-row-${key}`)
const header = (template: TemplateType) => createSection('header', { ...HEADER }, `vitaheal-${template}-header`)
const footer = (template: TemplateType) => createSection('footer', { ...FOOTER }, `vitaheal-${template}-footer`)

export const VITAHEAL_THEME_TEMPLATES: Record<TemplateType, ThemeSection[]> = {
  home: [
    createSection('announcement-bar', { text: 'Free shipping on every order · Made in Sweden · 30-day money-back guarantee on Unwind', link: '' }, 'vitaheal-home-announcement'),
    header('home'),
    {
      ...createSection('image-banner', {
        badge: 'Made in Sweden',
        headline: 'Supplements that do one job well',
        accentWords: 'one job well',
        subheadline: 'Sleep, focus and recovery, made in Sweden and delivered to your door.',
        height: 'Large',
        contentPosition: 'Center left',
        image: VITAHEAL_PHOTOS.hero,
      }, 'vitaheal-home-banner'),
      blocks: [
        createBlock('button', { label: 'Shop all products', link: '/collections/all' }, 'vitaheal-banner-button'),
        createBlock('button', { label: 'Subscribe and save', link: '/collections/subscription' }, 'vitaheal-banner-subscribe'),
        // What the plans save (20% a month, 30% on a 3-month supply), the free-shipping line and
        // the guarantee, as the store's pages state them: the guarantee is Unwind's.
        createBlock('stat', { value: '20–30%', label: 'Saved on a plan' }, 'vitaheal-banner-stat-plans'),
        createBlock('stat', { value: 'Free', label: 'Shipping on every order' }, 'vitaheal-banner-stat-shipping'),
        createBlock('stat', { value: '30 days', label: 'Money back on Unwind' }, 'vitaheal-banner-stat-guarantee'),
      ],
    },
    // The store's promises scrolling past under the banner (2026-12-11, after the Flawless › Heal preset).
    {
      ...createSection('marquee', { style: 'Solid' }, 'vitaheal-home-marquee'),
      blocks: VITAHEAL_PROMISES.map((text, index) => createBlock('marquee-item', { text }, `vitaheal-home-marquee-${index + 1}`)),
    },
    {
      ...createSection('collection-grid', {
        title: 'Shop by goal',
        accentWords: 'goal',
        layout: 'Carousel',
        tileStyle: 'Label over photo',
        background: 'Tint',
        columns: 3,
        tileRatio: 'Landscape',
      }, 'vitaheal-home-collections'),
      blocks: [
        createBlock('collection', { label: 'Sleep', link: '/collections/sleep', image: VITAHEAL_PHOTOS.tileSleep }, 'vitaheal-collection-sleep'),
        createBlock('collection', { label: 'Sport', link: '/collections/sport', image: VITAHEAL_PHOTOS.tileSport }, 'vitaheal-collection-sport'),
        createBlock('collection', { label: 'Immunity', link: '/collections/immunity', image: VITAHEAL_PHOTOS.tileImmunity }, 'vitaheal-collection-immunity'),
        createBlock('collection', { label: 'Longevity', link: '/collections/longevity', image: VITAHEAL_PHOTOS.tileLongevity }, 'vitaheal-collection-longevity'),
        createBlock('collection', { label: 'Hydrate', link: '/collections/hydrate', image: VITAHEAL_PHOTOS.tileHydrate }, 'vitaheal-collection-hydrate'),
      ],
    },
    createSection('featured-products', {
      eyebrow: 'Blended and packed in Sweden',
      title: 'Our range',
      collection: 'all',
      // Twelve of the sixteen: the eight first products and four of the newer ones.
      productCount: 12,
      layout: 'Carousel',
    }, 'vitaheal-home-featured'),
    createSection('image-with-text', {
      heading: 'Unwind is made for the hour before bed',
      body: 'One warm cup about an hour before bed, as part of your evening wind-down. Nothing in it knocks you out.',
      buttonLabel: 'Shop Unwind',
      buttonLink: productLink(2001),
      imageSide: 'Left',
      image: VITAHEAL_PHOTOS.storyUnwind,
    }, 'vitaheal-home-story-unwind'),
    // The store's promise as three numbered pillars (2026-12-11; an icon row of four before). Free
    // shipping and the guarantee scroll past in the strip under the banner.
    {
      ...createSection('benefit-pillars', {
        eyebrow: 'Why Vitaheal',
        title: 'The Vitaheal promise',
        background: 'Page',
      }, 'vitaheal-home-promises'),
      blocks: [
        createBlock('feature', { icon: 'shield-check', title: 'Tested, batch by batch', text: 'An independent lab tests a sample of every batch before it ships.' }, 'vitaheal-promise-tested'),
        createBlock('feature', { icon: 'leaf', title: 'Short labels', text: 'A few ingredients in each product, every amount on the label.' }, 'vitaheal-promise-labels'),
        createBlock('feature', { icon: 'clock', title: 'Subscribe and save', text: '20% to 30% off every delivery. Skip or pause anytime.' }, 'vitaheal-promise-subscribe'),
      ],
    },
    // The running campaign (Winter wellness week) with its code and a countdown; hidden while none runs.
    createSection('campaign-banner', {
      eyebrow: 'Limited time',
      title: '',
      buttonLabel: 'Shop the offer',
      buttonLink: '/collections/all',
      background: 'Solid',
    }, 'vitaheal-home-campaign'),
    createSection('image-with-text', {
      heading: 'Clear Focus keeps your mind sharp and your energy steady',
      body: 'Two capsules with breakfast, for long days at a desk or a long session on the road. No jitters, no afternoon dip.',
      buttonLabel: 'Shop Clear Focus',
      buttonLink: productLink(2002),
      imageSide: 'Right',
      image: VITAHEAL_PHOTOS.storyFocus,
    }, 'vitaheal-home-story-focus'),
    vitahealStats('home'),
    // Three customers in their own words, from three products' reviews.
    {
      ...createSection('testimonials', { eyebrow: 'Reviews', title: 'What customers say', count: 3, background: 'Page' }, 'vitaheal-home-reviews'),
      blocks: [
        createBlock('quote', { text: 'I make a cup after dinner while I tidy the kitchen. The raspberry is gentle and not too sweet, and it dissolves without lumps.', author: 'Rachel M.', detail: 'Unwind', rating: 5 }, 'vitaheal-home-quote-unwind'),
        createBlock('quote', { text: 'Two capsules with breakfast and that is it. They are small and easy to swallow.', author: 'Tom H.', detail: 'Clear Focus', rating: 5 }, 'vitaheal-home-quote-focus'),
        createBlock('quote', { text: 'Fresh and not too salty. One stick dissolves in a bottle of water in a few seconds.', author: 'Ben A.', detail: 'Vitaheal Electrolytes', rating: 5 }, 'vitaheal-home-quote-electrolytes'),
      ],
    },
    footer('home'),
  ],
  product: [
    header('product'),
    {
      // Square is the shape of the pack shots. The buy box opens on the lowest-priced choice
      // (a bag, a refill), so one click adds it, and shows a quantity and a stock line.
      ...createSection('product-detail', {
        galleryLayout: 'Thumbnails',
        imageRatio: 'Square',
        sizeGuide: false,
        fitment: false,
        showReviews: true,
        preselectVariant: true,
        quantity: true,
        stockLine: true,
        // Once Add to cart scrolls away, a bar at the foot of the window keeps it.
        stickyBar: true,
        // The rows as one card: an icon and a summary on each, steps, chips, plan cards and the photo inside (2026-12-11).
        rowStyle: 'Rich',
      }, 'vitaheal-product-detail'),
      blocks: [
        // How the store's plans are offered. The 3-month supply stays preselected (it is the
        // store's default plan); the block adds the promise, the terms and the badge on cards.
        createBlock('purchase-options', {
          style: 'Cards',
          defaultSelection: 'One-time purchase',
          policyText: 'Skip or pause anytime.',
          termsLink: '/policies/subscription-terms',
          cardBadge: true,
        }, 'vitaheal-purchase-options'),
        // What a supplement's page has to say, from the product's own label: its facts panel
        // ("Supplement facts"; a product without one shows its facts as a table, "Product facts"),
        // other ingredients, how to use it, its warnings and a few questions.
        row('description', { title: 'Description', source: 'description', open: true }),
        // No title of their own: each row is named for what it shows ("Supplement facts", "How to use").
        row('facts', { title: '', source: 'facts' }),
        row('ingredients', { title: '', source: 'ingredients' }),
        // The product's claim badges, each with what it means, linking to the Quality and testing page.
        row('quality', { title: '', source: 'quality' }),
        row('directions', { title: '', source: 'directions' }),
        // Only on a product sold on a plan: Nasal Strips and Balance are bought once.
        row('subscription', { title: 'How subscriptions work', source: 'custom', text: SUBSCRIPTION_ROW, plansOnly: true }),
        row('warnings', { title: '', source: 'warnings' }),
        row('faq', { title: '', source: 'faq' }),
        row('shipping', { title: 'Shipping and returns', source: 'delivery-returns', text: SHIPPING_AND_RETURNS }),
      ],
    },
    // Under the buy box, the product's story told the way a supplement brand's page tells it
    // (2026-12-11, after the Flawless › Heal preset): the store's promises scrolling past, the
    // product explained, three reasons to choose it, what is in a serving, how the store
    // compares, its figures, the product's reviews and the store's questions. Each reads the
    // product where it can, so every product's page differs; a product without a facts panel
    // (Nasal Strips) has no ingredient cards.
    {
      ...createSection('marquee', { style: 'Solid' }, 'vitaheal-product-marquee'),
      blocks: VITAHEAL_PROMISES.map((text, index) => createBlock('marquee-item', { text }, `vitaheal-product-marquee-${index + 1}`)),
    },
    createSection('product-story', { eyebrow: '{product}, explained', imageSide: 'Left' }, 'vitaheal-product-story'),
    // The product's own benefits, so the section keeps no features of its own.
    { ...createSection('benefit-pillars', { eyebrow: 'Why it works for you', title: 'Why {product}', source: 'Product', background: 'Page' }, 'vitaheal-product-benefits'), blocks: [] },
    createSection('ingredient-cards', { eyebrow: 'In every serving', title: 'What’s in {product}', background: 'Tint' }, 'vitaheal-product-ingredients'),
    vitahealComparison('product'),
    vitahealStats('product'),
    createSection('testimonials', { eyebrow: 'Reviews', title: 'What customers say', count: 3, source: 'Product', background: 'Page' }, 'vitaheal-product-reviews'),
    vitahealFaq('product'),
    createSection('featured-products', { title: 'You may also like' }, 'vitaheal-product-related'),
    footer('product'),
  ],
  collection: [
    header('collection'),
    createSection('collection-grid', { title: '', columns: 4, filters: true, facets: 'price', sort: true, quickAdd: true, cardStyle: 'Boxed' }, 'vitaheal-collection-grid'),
    footer('collection'),
  ],
  cart: [
    header('cart'),
    createSection('cart-summary', {}, 'vitaheal-cart-summary'),
    footer('cart'),
  ],
}
