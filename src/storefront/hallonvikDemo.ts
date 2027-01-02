// The "Hallonvik Candy (demo)" store: everything seeded for sales channel `hallonvik-demo`.
//
// Hallonvik is a fictional Swedish candy maker that sells to retailers in the US and
// Canada from a US sales office, in US dollars. It is a trade catalogue, not a shop:
// anyone can browse the candy and its spec sheets, but prices, Add to cart and checkout
// are for approved trade buyers only (its trade settings say `access: 'approved'`).
// It sells pick and mix tubs (loose by weight, 2 to 3 kg) and cases of bagged candy
// (12 to 24 bags of 80 to 120 g), and the catalogue prices are the trade prices, per
// tub or case, so the store has no trade price list.
//
// Every product carries what a retailer needs before listing it: article number, a
// GTIN-13, case pack, net weight, dietary facts, allergens, ingredients, nutrition per
// 100 g, shelf life and storage, as its specification rows, and its description says
// the same allergens. The GTINs are in the GS1 restricted-circulation range (prefix 27),
// so none can ever be a real product's barcode. Every name, product and line of copy was
// written for this store: no real candy brand or product is named. Its products are
// drawn pack shots (src/storefront/packShot.ts: a tub for pick and mix, a bag for bags);
// the store's banners are flat drawings made for this prototype, kept in
// public/storefront/hallonvik (credits in its CREDITS.md). It is the showcase store of
// the Hallonvik theme, so src/storefront/demoStores/hallonvik.ts installs it in any
// store that applies that theme.
//
// Like torqlineDemo.ts, most of it is built from an InstallContext, so a copy in another
// store gets ids of its own and every link follows them. Delivery copy matches the
// checkout: the United States and Canada only, delivery included; every other country
// is the export team's. Pure: types and the pure rule modules only, so Node runs it
// (`npm run test:storefront`, tests/storefront/hallonvikDemo.test.ts checks the tables).

import type { Product, ProductVariant } from '../stores/useCommerce.ts'
import type { SalesChannel } from '../stores/useSalesChannels.ts'
import type { BlogSeoSettings, ContentEntry } from '../stores/useStoreContent.ts'
import type { StoreMenu } from '../stores/useStoreNavigation.ts'
import type { StorefrontChrome } from '../stores/useStorefront.ts'
import type { ChatbotConfig, ChatbotConversation } from '../stores/useChatbot.ts'
import type { PageRedirect, RecommendationEngine, SearchPin, Synonym } from '../stores/useMerchandising.ts'
import { approve, reject, sampleDocument, submit } from '../b2b/applications.ts'
import type { ApplicationInput, TradeApplication } from '../b2b/applications.ts'
import { WHOLESALE_GROUP } from '../b2b/settings.ts'
import type { TradeSettings } from '../b2b/settings.ts'
import type { StoreCampaign } from './campaigns.ts'
import type { InstallContext, SnapshotCollection } from './demoStores/types.ts'
import { toHandle } from './handles.ts'
import { packShot } from './packShot.ts'
import { createBlock, createSection } from './themeSections.ts'
import type { TemplateType, ThemeSection, ThemeStyles } from './themeSections.ts'

export const HALLONVIK_CHANNEL_ID = 'hallonvik-demo'
export const HALLONVIK_CHANNEL_NAME = 'Hallonvik Candy (demo)'

/** When the seed was written: the channel's dates, the theme's publish date and the collections' last update. */
export const HALLONVIK_SEEDED_AT = '2026-12-07T09:00:00Z'

/**
 * The store's sales channel. It starts connected to Merchandise Cloud, so search, its
 * synonyms and "Goes well with" work on the first visit; a restore connects it again.
 */
export const HALLONVIK_CHANNEL: SalesChannel = {
  id: HALLONVIK_CHANNEL_ID,
  accountId: '2000290',
  name: HALLONVIK_CHANNEL_NAME,
  storeNumber: 18,
  type: 'web_store',
  provider: 'maropost_store_builder',
  status: 'connected',
  health: 'healthy',
  description: 'A Swedish candy maker’s trade catalogue for US and Canadian retailers: pick and mix tubs and cases of bagged candy, with prices for approved trade buyers only.',
  connectedClouds: ['commerce', 'store_builder', 'merchandise'],
  createdAt: HALLONVIK_SEEDED_AT,
  updatedAt: HALLONVIK_SEEDED_AT,
  lastActivityAt: HALLONVIK_SEEDED_AT,
  merchandising: { status: 'connected', health: 'healthy', lastSyncAt: HALLONVIK_SEEDED_AT, lastActivityAt: HALLONVIK_SEEDED_AT },
  webStore: {
    domain: '2000290-18.uat.maropost.store',
    storeBuilderEnabled: true,
    published: true,
    merchandiseConnected: true,
    currency: 'USD',
    demo: true,
  },
}

/** Where to write to the store: its trade desk, and its export team for every country it does not deliver to. */
export const HALLONVIK_TRADE_EMAIL = 'trade@hallonvik.example.com'
export const HALLONVIK_EXPORT_EMAIL = 'export@hallonvik.example.com'
const PHONE = '(612) 555-0148'

/** What the store's own page in the admin says about it. The company is made up, like the brand. */
export const HALLONVIK_ADMIN = {
  /** Revenue of the last 30 days, in the store's currency. */
  revenue: '$128.6K',
  themeName: 'Hallonvik 1.0',
  business: [
    { label: 'Legal name', value: 'Hallonvik Candy Inc.' },
    { label: 'Business type', value: 'Corporation' },
    { label: 'Tax ID (EIN)', value: '41-5550148' },
    { label: 'Phone', value: PHONE },
    { label: 'Public email', value: HALLONVIK_TRADE_EMAIL },
    { label: 'Support email', value: HALLONVIK_TRADE_EMAIL },
    { label: 'Website', value: '2000290-18.uat.maropost.store' },
    { label: 'Street', value: '400 North 1st Street, Suite 210' },
    { label: 'City / region', value: 'Minneapolis, MN 55401' },
    { label: 'Country', value: 'United States' },
  ],
} as const

// ── Theme ────────────────────────────────────────────────────────────────────

/**
 * Deep raspberry on a warm cream page, pale pink panels and white cards, Space Grotesk
 * headings over Figtree, pill buttons and corners of 12. Drawn with the sections drawing.
 * Contrast (WCAG 2.1): text on the page 16.4:1, on the pink 14.8:1; white on the
 * raspberry buttons and header 10.3:1; muted text on the page 6.3:1, on the pink 5.7:1;
 * the accent on the page 6.2:1.
 */
export const HALLONVIK_THEME_STYLES: ThemeStyles = {
  brandColor: '#7a1840',
  accentColor: '#b0215a',
  background: '#fff8f3',
  textColor: '#2a1420',
  headingFont: 'Space Grotesk',
  bodyFont: 'Figtree',
  cornerRadius: 12,
  buttonStyle: 'pill',
  saleBadgeColor: '#b3261e',
  customBadgeColor: '#7a1840',
  soldOutBadgeColor: '#6e5662',
  drawing: 'sections',
  // Read by the sections drawing only.
  buttonColor: '#7a1840',
  surfaceColor: '#fbe9ee',
  mutedColor: '#6e5662',
  dividerColor: '#f0d6df',
  headingCase: 'As typed',
  cardColor: '#ffffff',
  cardRadius: 16,
}

/** Where the store's pictures live, as the browser asks for them (the files are in public/). */
export const HALLONVIK_PHOTO_DIR = '/storefront/hallonvik'

const photo = (file: string): string => `${HALLONVIK_PHOTO_DIR}/${file}`

/** The drawings the theme's home page uses. Products are drawn pack shots, made from their names. */
export const HALLONVIK_PHOTOS = {
  hero: photo('hero.svg'),
  tilePickAndMix: photo('tile-pick-and-mix.svg'),
  tileBags: photo('tile-bags.svg'),
  tileVegan: photo('tile-vegan.svg'),
} as const

// ── Catalogue ────────────────────────────────────────────────────────────────

/** The kind of candy (`detail.tag`), which the storefront's Category filter offers. Each is a collection too. */
export const HALLONVIK_CANDY_TYPES = ['Gummies', 'Licorice', 'Foam', 'Sour', 'Chocolate', 'Sugar-free'] as const
export type HallonvikCandyType = (typeof HALLONVIK_CANDY_TYPES)[number]

/** How it is sold: loose from a tub, or in bags by the case. */
export const HALLONVIK_FORMATS = ['Pick and mix', 'Bags'] as const
export type HallonvikFormat = (typeof HALLONVIK_FORMATS)[number]

/** Dietary needs a retailer asks for. A product is in each collection it meets. */
export const HALLONVIK_DIETARY = ['Vegan', 'Gelatin-free', 'Palm-oil-free'] as const
export type HallonvikDietary = (typeof HALLONVIK_DIETARY)[number]

/** The collections, in the order the admin lists them: the two formats, the candy types, then the dietary ones. */
export const HALLONVIK_COLLECTION_NAMES = [...HALLONVIK_FORMATS, ...HALLONVIK_CANDY_TYPES, ...HALLONVIK_DIETARY] as const
export type HallonvikCollection = (typeof HALLONVIK_COLLECTION_NAMES)[number]

/** The house brand: the vendor of everything the store sells. */
export const HALLONVIK_BRAND = 'Hallonvik'

/**
 * The major food allergens a US label names (the FDA's nine), in the words this store
 * writes them: an ingredient list names each in capitals ("WHEAT flour").
 */
export const MAJOR_ALLERGENS = ['milk', 'eggs', 'fish', 'shellfish', 'tree nuts', 'hazelnuts', 'almonds', 'peanuts', 'wheat', 'soy', 'sesame'] as const
export type Allergen = (typeof MAJOR_ALLERGENS)[number]

/** "milk and soy", "hazelnuts, almonds and milk". */
function listOf(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** What the "Allergens" row says: "Milk and soy". */
export function allergenRow(contains: readonly Allergen[]): string {
  return contains.length ? capital(listOf(contains)) : 'None of the major food allergens'
}

/** What the "May contain" row says: "Hazelnuts and almonds". */
export function mayContainRow(mayContain: readonly Allergen[]): string {
  return mayContain.length ? capital(listOf(mayContain)) : 'Nothing else'
}

/** The allergen sentence every description ends with: the same facts as the two rows. */
export function allergenSentence(contains: readonly Allergen[], mayContain: readonly Allergen[]): string {
  const head = contains.length ? `Contains ${listOf(contains)}.` : 'Contains none of the major food allergens.'
  return mayContain.length ? `${head} May contain ${listOf(mayContain)}.` : head
}

/** Nutrition per 100 g, as the label states it. */
interface Nutrition {
  kcal: number
  fat: number
  saturates: number
  carbohydrate: number
  sugars: number
  /** Sugar alcohols, in a sugar-free candy. */
  polyols?: number
  protein: number
  salt: number
}

/** "Energy 1464 kJ / 350 kcal; fat 0.2 g, of which saturates 0.1 g; …". */
function nutritionRow(n: Nutrition): string {
  const carbs = `carbohydrate ${n.carbohydrate} g, of which sugars ${n.sugars} g${n.polyols !== undefined ? `, of which polyols ${n.polyols} g` : ''}`
  return `Energy ${Math.round(n.kcal * 4.184)} kJ / ${n.kcal} kcal; fat ${n.fat} g, of which saturates ${n.saturates} g; ${carbs}; protein ${n.protein} g; salt ${n.salt} g`
}

/** One candy: what is in it, whatever it is packed in. A tub and a case of bags of the same candy share it. */
interface Candy {
  name: string
  type: HallonvikCandyType
  flavour: string
  dietary: HallonvikDietary[]
  /** As the label lists it; a major allergen in capitals. */
  ingredients: string
  contains: Allergen[]
  mayContain: Allergen[]
  nutrition: Nutrition
  /** What it is like, in a sentence or two. The pack and the allergens are added to it. */
  blurb: string
  shelfLife: string
  storage: string
  /** A line a sugar-free candy's label carries. */
  notice?: string
}

const KEEP_COOL = 'Cool and dry, 59–68°F (15–20°C), out of direct sunlight'
const KEEP_CHOCOLATE = 'Cool and dry, 59–64°F (15–18°C), out of direct sunlight and away from strong smells'
const TWELVE_MONTHS = '12 months from the day it is made; at least 6 months left when it leaves our warehouse'
const LAXATIVE = 'Excess consumption may have a laxative effect.'

const CANDIES = {
  sourRaspberryHearts: {
    name: 'Sour Raspberry Hearts',
    type: 'Sour',
    flavour: 'Raspberry',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, modified potato starch, acids (citric acid, malic acid), raspberry juice from concentrate, pectin, natural flavoring, color (black carrot concentrate), glazing agent (carnauba wax).',
    contains: [],
    mayContain: ['wheat'],
    nutrition: { kcal: 350, fat: 0.2, saturates: 0.1, carbohydrate: 86, sugars: 62, protein: 0.3, salt: 0.08 },
    blurb: 'Soft raspberry hearts in a sour sugar coat, made without gelatin.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  strawberryFoamHearts: {
    name: 'Strawberry Cream Foam Hearts',
    type: 'Foam',
    flavour: 'Strawberry and cream',
    dietary: ['Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, dextrose, gelatin (pork), modified corn starch, acid (citric acid), flavorings, color (beetroot red), glazing agent (carnauba wax).',
    contains: [],
    mayContain: ['milk'],
    nutrition: { kcal: 352, fat: 0.1, saturates: 0.1, carbohydrate: 82, sugars: 66, protein: 4.6, salt: 0.05 },
    blurb: 'Light, pink and white foam hearts that taste of strawberries and cream.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  saltyLicoriceDiamonds: {
    name: 'Salty Licorice Diamonds',
    type: 'Licorice',
    flavour: 'Salty licorice',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sugar, WHEAT flour, glucose syrup, molasses, ammonium chloride (salmiak), licorice extract, salt, vegetable oil (coconut), color (vegetable carbon), flavoring, glazing agent (carnauba wax).',
    contains: ['wheat'],
    mayContain: [],
    nutrition: { kcal: 335, fat: 0.9, saturates: 0.8, carbohydrate: 76, sugars: 38, protein: 3.6, salt: 1.2 },
    blurb: 'Chewy black diamonds with a strong salty licorice taste.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  sweetLicoriceRopes: {
    name: 'Sweet Licorice Ropes',
    type: 'Licorice',
    flavour: 'Sweet licorice',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sugar, WHEAT flour, glucose syrup, molasses, licorice extract, aniseed oil, vegetable oil (coconut), color (vegetable carbon), salt, glazing agent (carnauba wax).',
    contains: ['wheat'],
    mayContain: [],
    nutrition: { kcal: 340, fat: 0.6, saturates: 0.5, carbohydrate: 78, sugars: 40, protein: 3.4, salt: 0.3 },
    blurb: 'Soft, sweet licorice ropes with a hint of aniseed, for anyone new to licorice.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  fruitGummyMix: {
    name: 'Fruit Gummy Mix',
    type: 'Gummies',
    flavour: 'Mixed fruit',
    dietary: ['Palm-oil-free'],
    ingredients: 'Glucose syrup, sugar, gelatin (pork), dextrose, acid (citric acid), fruit and vegetable concentrates (apple, blackcurrant, carrot, spirulina), flavorings, glazing agent (carnauba wax).',
    contains: [],
    mayContain: [],
    nutrition: { kcal: 342, fat: 0.1, saturates: 0.1, carbohydrate: 77, sugars: 53, protein: 6.4, salt: 0.03 },
    blurb: 'Firm, glossy fruit gummies in six shapes and six flavors, colored with fruit and vegetables.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  veganFruitStars: {
    name: 'Vegan Fruit Stars',
    type: 'Gummies',
    flavour: 'Mixed fruit',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, modified potato starch, pectin, acid (citric acid), fruit juices from concentrate (apple, pear, blackcurrant), flavorings, colors (spirulina, black carrot, paprika extract), glazing agent (carnauba wax).',
    contains: [],
    mayContain: [],
    nutrition: { kcal: 348, fat: 0.2, saturates: 0.1, carbohydrate: 85, sugars: 58, protein: 0.3, salt: 0.06 },
    blurb: 'Soft fruit stars set with pectin instead of gelatin, in pear, apple and blackcurrant.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  sourColaBottles: {
    name: 'Sour Cola Bottles',
    type: 'Sour',
    flavour: 'Cola',
    dietary: ['Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, gelatin (beef), acids (citric acid, malic acid), caramelized sugar syrup, flavoring, glazing agent (carnauba wax).',
    contains: [],
    mayContain: ['wheat'],
    nutrition: { kcal: 344, fat: 0.1, saturates: 0.1, carbohydrate: 80, sugars: 63, protein: 5.8, salt: 0.05 },
    blurb: 'Chewy cola bottles rolled in sour sugar.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  chocolateToffeeBites: {
    name: 'Milk Chocolate Toffee Bites',
    type: 'Chocolate',
    flavour: 'Chocolate and toffee',
    dietary: ['Gelatin-free'],
    ingredients: 'Milk chocolate (sugar, cocoa butter, whole MILK powder, cocoa mass, emulsifier (SOY lecithin), vanilla extract), glucose syrup, sugar, sweetened condensed MILK, palm oil, butter (MILK), salt, flavoring.',
    contains: ['milk', 'soy'],
    mayContain: ['hazelnuts'],
    nutrition: { kcal: 488, fat: 22, saturates: 14, carbohydrate: 68, sugars: 56, protein: 4.8, salt: 0.4 },
    blurb: 'Soft butter toffee in a thick milk chocolate shell.',
    shelfLife: '9 months from the day it is made; at least 5 months left when it leaves our warehouse',
    storage: KEEP_CHOCOLATE,
  },
  sugarFreeFruitDrops: {
    name: 'Sugar-Free Fruit Drops',
    type: 'Sugar-free',
    flavour: 'Mixed fruit',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sweetener (isomalt), acid (citric acid), flavorings, colors (black carrot, safflower, spirulina), sweetener (sucralose).',
    contains: [],
    mayContain: [],
    nutrition: { kcal: 236, fat: 0, saturates: 0, carbohydrate: 97, sugars: 0, polyols: 97, protein: 0, salt: 0.01 },
    blurb: 'Hard fruit drops made without sugar, sweetened with isomalt.',
    shelfLife: '18 months from the day it is made; at least 9 months left when it leaves our warehouse',
    storage: KEEP_COOL,
    notice: LAXATIVE,
  },
  foamBananas: {
    name: 'Foam Bananas',
    type: 'Foam',
    flavour: 'Banana',
    dietary: ['Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, dextrose, gelatin (pork), modified corn starch, flavoring, color (curcumin), glazing agent (carnauba wax).',
    contains: [],
    mayContain: ['milk'],
    nutrition: { kcal: 350, fat: 0.1, saturates: 0.1, carbohydrate: 83, sugars: 66, protein: 4.4, salt: 0.04 },
    blurb: 'Soft yellow foam bananas with a sweet banana taste.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  sourAppleRings: {
    name: 'Sour Apple Rings',
    type: 'Sour',
    flavour: 'Green apple',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, modified potato starch, acids (citric acid, malic acid), apple juice from concentrate, pectin, flavoring, colors (spirulina, safflower).',
    contains: [],
    mayContain: [],
    nutrition: { kcal: 346, fat: 0.2, saturates: 0.1, carbohydrate: 85, sugars: 60, protein: 0.2, salt: 0.1 },
    blurb: 'Green apple rings in a sharp sour coat, made without gelatin.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  chocolateRaspberryDrops: {
    name: 'Milk Chocolate Raspberry Drops',
    type: 'Chocolate',
    flavour: 'Raspberry and chocolate',
    dietary: ['Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Milk chocolate (sugar, cocoa butter, whole MILK powder, cocoa mass, emulsifier (SOY lecithin), vanilla extract), raspberry jelly (sugar, glucose syrup, raspberry puree, pectin, acid (citric acid)), glazing agents (gum arabic, shellac).',
    contains: ['milk', 'soy'],
    mayContain: ['hazelnuts', 'almonds'],
    nutrition: { kcal: 452, fat: 18, saturates: 11, carbohydrate: 68, sugars: 62, protein: 4.6, salt: 0.15 },
    blurb: 'Raspberry jelly centers in a milk chocolate shell, polished to a shine.',
    shelfLife: '9 months from the day it is made; at least 5 months left when it leaves our warehouse',
    storage: KEEP_CHOCOLATE,
  },
  sugarFreeLicoriceCoins: {
    name: 'Sugar-Free Licorice Coins',
    type: 'Sugar-free',
    flavour: 'Salty licorice',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sweeteners (maltitol syrup, isomalt), WHEAT flour, licorice extract, ammonium chloride (salmiak), salt, vegetable oil (coconut), color (vegetable carbon), glazing agent (carnauba wax).',
    contains: ['wheat'],
    mayContain: [],
    nutrition: { kcal: 254, fat: 0.8, saturates: 0.7, carbohydrate: 84, sugars: 0.6, polyols: 70, protein: 2.9, salt: 1 },
    blurb: 'Salty licorice coins made without sugar, sweetened with maltitol and isomalt.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
    notice: LAXATIVE,
  },
  licoriceRaspberryTwists: {
    name: 'Licorice Raspberry Twists',
    type: 'Licorice',
    flavour: 'Raspberry and licorice',
    dietary: ['Vegan', 'Gelatin-free', 'Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, WHEAT flour, raspberry juice from concentrate, licorice extract, acid (citric acid), vegetable oil (coconut), flavoring, color (black carrot), glazing agent (carnauba wax).',
    contains: ['wheat'],
    mayContain: [],
    nutrition: { kcal: 342, fat: 0.7, saturates: 0.6, carbohydrate: 79, sugars: 44, protein: 3.2, salt: 0.2 },
    blurb: 'Twists of raspberry and licorice in one soft bite.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
  sourMix: {
    name: 'Sour Mix',
    type: 'Sour',
    flavour: 'Mixed sour fruit',
    dietary: ['Palm-oil-free'],
    ingredients: 'Sugar, glucose syrup, gelatin (pork), modified potato starch, acids (citric acid, malic acid), fruit and vegetable concentrates (carrot, blackcurrant, spirulina), flavorings, glazing agent (carnauba wax).',
    contains: [],
    mayContain: ['wheat'],
    nutrition: { kcal: 340, fat: 0.1, saturates: 0.1, carbohydrate: 79, sugars: 60, protein: 5.2, salt: 0.08 },
    blurb: 'Eight sour shapes in one bag: lemon, lime, raspberry, blackcurrant and more.',
    shelfLife: TWELVE_MONTHS,
    storage: KEEP_COOL,
  },
} satisfies Record<string, Candy>

/** How a product is packed: a pick and mix tub sold loose by weight, or a case of bags. */
type Pack =
  | { format: 'Pick and mix'; kg: number }
  | { format: 'Bags'; bags: number; grams: number }

interface CandySeed {
  /** Its place in the "All" collection and in the id block: product n is id `ctx.ids.product(n)` (8001 at home). */
  n: number
  candy: Candy
  pack: Pack
  /** The article number, its SKU. */
  article: string
  /** A GTIN-13 in the GS1 restricted-circulation range (prefix 27): never a real product's. */
  gtin: string
  /** USD, the trade price per tub or case. */
  price: number
  /** Tubs or cases on hand in the US warehouse. */
  stock: number
}

/**
 * In the order the "All" collection lists them, which is also each collection's order:
 * the nine pick and mix tubs, then the nine cases of bags.
 */
const CANDY_SEEDS: CandySeed[] = [
  { n: 1, candy: CANDIES.sourRaspberryHearts, pack: { format: 'Pick and mix', kg: 2.5 }, article: 'HV-31101', gtin: '2736400031112', price: 31.5, stock: 140 },
  { n: 2, candy: CANDIES.strawberryFoamHearts, pack: { format: 'Pick and mix', kg: 2.5 }, article: 'HV-31102', gtin: '2736400031129', price: 29.75, stock: 96 },
  { n: 3, candy: CANDIES.saltyLicoriceDiamonds, pack: { format: 'Pick and mix', kg: 3 }, article: 'HV-31103', gtin: '2736400031136', price: 36.9, stock: 112 },
  { n: 4, candy: CANDIES.sweetLicoriceRopes, pack: { format: 'Pick and mix', kg: 2.5 }, article: 'HV-31104', gtin: '2736400031143', price: 28.4, stock: 74 },
  { n: 5, candy: CANDIES.fruitGummyMix, pack: { format: 'Pick and mix', kg: 3 }, article: 'HV-31105', gtin: '2736400031150', price: 33.6, stock: 128 },
  { n: 6, candy: CANDIES.veganFruitStars, pack: { format: 'Pick and mix', kg: 2.5 }, article: 'HV-31106', gtin: '2736400031167', price: 32.25, stock: 88 },
  { n: 7, candy: CANDIES.sourColaBottles, pack: { format: 'Pick and mix', kg: 2.5 }, article: 'HV-31107', gtin: '2736400031174', price: 30.8, stock: 104 },
  { n: 8, candy: CANDIES.chocolateToffeeBites, pack: { format: 'Pick and mix', kg: 2 }, article: 'HV-31108', gtin: '2736400031181', price: 41.2, stock: 52 },
  { n: 9, candy: CANDIES.sugarFreeFruitDrops, pack: { format: 'Pick and mix', kg: 2 }, article: 'HV-31109', gtin: '2736400031198', price: 38.6, stock: 40 },
  { n: 10, candy: CANDIES.sourRaspberryHearts, pack: { format: 'Bags', bags: 18, grams: 100 }, article: 'HV-32101', gtin: '2736400032119', price: 30.6, stock: 210 },
  { n: 11, candy: CANDIES.saltyLicoriceDiamonds, pack: { format: 'Bags', bags: 16, grams: 120 }, article: 'HV-32102', gtin: '2736400032126', price: 31.2, stock: 160 },
  { n: 12, candy: CANDIES.fruitGummyMix, pack: { format: 'Bags', bags: 20, grams: 100 }, article: 'HV-32103', gtin: '2736400032133', price: 33, stock: 185 },
  { n: 13, candy: CANDIES.foamBananas, pack: { format: 'Bags', bags: 24, grams: 80 }, article: 'HV-32104', gtin: '2736400032140', price: 36, stock: 6 },
  { n: 14, candy: CANDIES.sourAppleRings, pack: { format: 'Bags', bags: 20, grams: 90 }, article: 'HV-32105', gtin: '2736400032157', price: 31, stock: 150 },
  { n: 15, candy: CANDIES.chocolateRaspberryDrops, pack: { format: 'Bags', bags: 18, grams: 100 }, article: 'HV-32106', gtin: '2736400032164', price: 39.6, stock: 90 },
  { n: 16, candy: CANDIES.sugarFreeLicoriceCoins, pack: { format: 'Bags', bags: 24, grams: 80 }, article: 'HV-32107', gtin: '2736400032171', price: 43.2, stock: 0 },
  { n: 17, candy: CANDIES.licoriceRaspberryTwists, pack: { format: 'Bags', bags: 18, grams: 100 }, article: 'HV-32108', gtin: '2736400032188', price: 28.8, stock: 130 },
  { n: 18, candy: CANDIES.sourMix, pack: { format: 'Bags', bags: 16, grams: 120 }, article: 'HV-32109', gtin: '2736400032195', price: 32, stock: 175 },
]

/** Where every tub and case is stocked (the location the other demo stores use too). */
const LOCATION = 'Oxford Warehouse'

/** "2.5" and "3": the kilograms as a label writes them. */
const kgText = (kg: number): string => String(kg)
const pounds = (kg: number): string => (kg * 2.20462).toFixed(2)

/** The weight of candy in one tub or case, in kilograms. */
function netKg(pack: Pack): number {
  return pack.format === 'Pick and mix' ? pack.kg : (pack.bags * pack.grams) / 1000
}

function productName(seed: CandySeed): string {
  const { pack } = seed
  return pack.format === 'Pick and mix'
    ? `${seed.candy.name}, ${kgText(pack.kg)} kg tub`
    : `${seed.candy.name}, case of ${pack.bags} × ${pack.grams} g`
}

function subtitleOf(pack: Pack): string {
  return pack.format === 'Pick and mix' ? `Pick and mix, ${kgText(pack.kg)} kg tub` : `Case of ${pack.bags} bags, ${pack.grams} g each`
}

/** The line a drawn pack shot carries under the candy's name. */
function packCaption(pack: Pack): string {
  return pack.format === 'Pick and mix' ? `${kgText(pack.kg)} KG TUB` : `${pack.bags} × ${pack.grams} G BAGS`
}

/** "Vegan, gelatin-free and palm-oil-free". */
function dietaryText(dietary: readonly HallonvikDietary[]): string {
  return listOf(dietary.map((d, i) => (i === 0 ? d : d.toLowerCase())))
}

/** What the product page says: the candy, how it is packed, the dietary facts and its allergens, in that order. */
function descriptionOf(seed: CandySeed): string {
  const { candy, pack } = seed
  const packed = pack.format === 'Pick and mix'
    ? `Sold loose by weight: one ${kgText(pack.kg)} kg tub for your pick and mix wall.`
    : `${pack.bags} bags of ${pack.grams} g to a case, ready for the shelf.`
  const dietary = ` ${dietaryText(candy.dietary)}.`
  const notice = candy.notice ? ` ${candy.notice}` : ''
  return `${candy.blurb} ${packed}${dietary} ${allergenSentence(candy.contains, candy.mayContain)}${notice}`
}

/** The product's specification table: what a retailer needs before listing it. */
function specsOf(seed: CandySeed): { label: string; value: string }[] {
  const { candy, pack } = seed
  const net = netKg(pack)
  const rows: [string, string][] = [
    ['Article number', seed.article],
    ['GTIN', seed.gtin],
    ['Case pack', pack.format === 'Pick and mix' ? `1 tub of ${kgText(pack.kg)} kg, sold loose by weight` : `${pack.bags} bags of ${pack.grams} g`],
    ['Net weight', pack.format === 'Pick and mix'
      ? `${kgText(pack.kg)} kg (${pounds(pack.kg)} lb)`
      : `${net} kg (${pounds(net)} lb) a case; ${pack.grams} g (${(pack.grams / 28.3495).toFixed(1)} oz) a bag`],
    ['Flavor', candy.flavour],
    ['Dietary', dietaryText(candy.dietary)],
    ['Allergens', allergenRow(candy.contains)],
    ['May contain', mayContainRow(candy.mayContain)],
    ['Ingredients', candy.ingredients],
    ['Nutrition per 100 g', nutritionRow(candy.nutrition)],
    ['Shelf life', candy.shelfLife],
    ['Storage', candy.storage],
    ['Cases per pallet', pack.format === 'Pick and mix' ? '48 tubs' : '120 cases'],
    ['Made in', 'Sweden'],
  ]
  return rows.map(([label, value]) => ({ label, value }))
}

/** The pack shots a candy gets, in the store's colours: a tub or a bag, front and tilted. */
const TYPE_ACCENTS: Record<HallonvikCandyType, string> = {
  Gummies: '#f28c28',
  Licorice: '#2a1420',
  Foam: '#f6a5c0',
  Sour: '#7cc242',
  Chocolate: '#8b5a2b',
  'Sugar-free': '#4fb3bf',
}

function packShotsOf(seed: CandySeed): string[] {
  const pack = {
    name: seed.candy.name,
    caption: packCaption(seed.pack),
    shape: seed.pack.format === 'Pick and mix' ? 'tub' as const : 'bag' as const,
    ink: HALLONVIK_THEME_STYLES.brandColor,
    surface: HALLONVIK_THEME_STYLES.surfaceColor!,
    accent: TYPE_ACCENTS[seed.candy.type],
  }
  return [packShot(pack), packShot({ ...pack, view: 'angle' })]
}

function collectionsOf(seed: CandySeed): HallonvikCollection[] {
  return [seed.candy.type, seed.pack.format, ...seed.candy.dietary]
}

/**
 * The eighteen tubs and cases, assigned to the store they are installed in. Each is
 * one product with one variant: the pack is the product, so its GTIN and case pack
 * are its own. `status` is left to useCommerce, which derives it from the stock.
 */
export function hallonvikProducts(ctx: InstallContext): Omit<Product, 'status'>[] {
  return CANDY_SEEDS.map((seed) => {
    const id = ctx.ids.product(seed.n)
    const name = productName(seed)
    const handle = toHandle(name)
    const subtitle = subtitleOf(seed.pack)
    const description = descriptionOf(seed)
    // The shipping weight: the candy, and the tub or the carton and bags around it.
    const weight = (netKg(seed.pack) + (seed.pack.format === 'Pick and mix' ? 0.3 : 0.25)).toFixed(2)
    const variant: ProductVariant = {
      id: ctx.ids.variant(id, 1),
      title: 'Default',
      sku: seed.article,
      manageInventory: true,
      allowBackorder: false,
      costPrice: (seed.price * 0.55).toFixed(2),
      price: seed.price.toFixed(2),
      weight,
      stock: { [LOCATION]: seed.stock },
    }
    const collections = collectionsOf(seed)
    return {
      id,
      name,
      sku: seed.article,
      price: seed.price.toFixed(2),
      compareAtPrice: '',
      inventory: seed.stock,
      category: 'Confectionery',
      vendor: HALLONVIK_BRAND,
      images: 2,
      variants: 1,
      type: 'product',
      publishStatus: 'Published',
      collections: [...collections],
      salesChannelNames: [ctx.channelName],
      productType: 'Physical',
      channelIds: [ctx.channelId],
      imageUrls: packShotsOf(seed),
      detail: {
        subtitle,
        url: handle,
        description,
        hasVariants: false,
        options: [],
        variantsList: [variant],
        taxCategory: 'Standard General Merchandise',
        material: '',
        brand: HALLONVIK_BRAND,
        tag: seed.candy.type,
        collection: seed.candy.type,
        categories: ['Confectionery'],
        width: '',
        length: '',
        height: '',
        weight,
        midCode: '',
        hsCode: seed.candy.type === 'Chocolate' ? '1806.90' : '1704.90',
        countryOfOrigin: 'Sweden',
        discountable: true,
        salesChannels: [ctx.channelName],
        seo: {
          title: `${name} | Hallonvik`,
          metaDescription: `${subtitle}. ${description}`,
          urlHandle: handle,
          ogTitle: name,
          ogDescription: subtitle,
        },
        specs: specsOf(seed),
      },
    }
  })
}

/** What each collection page says under its title. */
const COLLECTION_DESCRIPTIONS: Record<HallonvikCollection, string> = {
  'Pick and mix': 'Loose candy by weight, in tubs of 2 to 3 kg for your pick and mix wall.',
  Bags: 'Bagged candy in cases of 16 to 24 bags, ready for the shelf.',
  Gummies: 'Fruit gummies, with gelatin or made without it.',
  Licorice: 'Sweet and salty licorice, the Swedish way.',
  Foam: 'Soft foam candy in hearts and bananas.',
  Sour: 'Candy rolled in sour sugar.',
  Chocolate: 'Toffee and raspberry jelly in milk chocolate.',
  'Sugar-free': 'Fruit drops and licorice made without sugar.',
  Vegan: 'Candy made without anything from animals: no gelatin, milk, eggs or shellac.',
  'Gelatin-free': 'Candy set with starch or pectin instead of gelatin.',
  'Palm-oil-free': 'Candy made without palm oil.',
}

/** The collections as the admin lists them. On the storefront a collection is its name on the products. */
export function hallonvikCollections(ctx: InstallContext): SnapshotCollection[] {
  return HALLONVIK_COLLECTION_NAMES.map((title, i) => ({
    id: ctx.ids.collection(i + 1),
    title,
    productCount: CANDY_SEEDS.filter((p) => (collectionsOf(p) as readonly string[]).includes(title)).length,
    updatedAt: HALLONVIK_SEEDED_AT,
    description: COLLECTION_DESCRIPTIONS[title],
  }))
}

// ── Business accounts ───────────────────────────────────────────────────────────
// Hallonvik sells to businesses only. Anyone can browse the catalogue and the spec
// sheets; prices, Add to cart and checkout are for approved trade buyers signed in
// (`access: 'approved'`). The catalogue prices are the trade prices, so the store has
// no trade price list. Five made-up applications from retailers: three
// waiting, one approved and one turned down (an importer, whom the export team serves). The rules are in src/b2b/.

export const HALLONVIK_TRADE_SETTINGS: TradeSettings = {
  enabled: true,
  access: 'approved',
  defaultGroup: WHOLESALE_GROUP,
  requiredFields: ['phone', 'taxId'],
  terms: {
    version: '2026-12',
    text: 'Business accounts are for companies in the United States and Canada that resell Hallonvik candy: shops, chains, cinemas and cafés. Prices are shown in US dollars, per tub or case, once you are signed in to an approved account, and delivery is included. The smallest order is $500. Orders ship once payment has arrived, by card or bank transfer. Candy is resold in its original bags, or loose from our tubs, at a price you choose. Tell us about damaged or missing cases within 5 business days of delivery. We may close a business account that is no longer used for a business.',
  },
  notify: true,
  reapply: { when: 'now', days: 30 },
  minOrder: 500,
  bankTransfer: true,
  withoutTax: true,
  documents: { 'resale-certificate': 'optional', 'business-licence': 'off' },
  reviewDays: 2,
}

/** The approved trade buyer: a pick and mix shop. Never the checkout's sample shopper. */
export const HALLONVIK_TRADE_BUYER_EMAIL = 'clara.holm@example.com'

/** Who at Hallonvik's US office reviewed the seeded applications. */
const TRADE_REVIEWER = 'Elin Strand'

const TRADE_APPLICANTS: Record<'grocer' | 'convenience' | 'cinema' | 'shop' | 'importer', ApplicationInput> = {
  grocer: {
    applicant: { email: 'derek.olsen@example.com', firstName: 'Derek', lastName: 'Olsen', phone: '+1 608 555 0131' },
    business: { legalName: 'Northway Markets Inc.', tradingName: 'Northway Markets', type: 'company', industry: 'Grocery chain', website: 'https://northwaymarkets.example', taxId: '39-5550131' },
    address: { line1: '2900 Distribution Drive', city: 'Madison', region: 'WI', postalCode: '53718', country: 'United States' },
    expectedMonthlySpend: 'About $12,000',
    notes: 'We run 34 grocery stores. Deliveries go to our central warehouse in Madison, which supplies every store. We would start with pick and mix in 12 stores.',
    termsAccepted: true,
    marketingConsent: true,
  },
  convenience: {
    applicant: { email: 'tasha.greene@example.com', firstName: 'Tasha', lastName: 'Greene', phone: '+1 216 555 0177' },
    business: { legalName: 'Corner Pantry Stores LLC', tradingName: 'Corner Pantry', type: 'company', industry: 'Convenience stores', website: 'https://cornerpantry.example', taxId: '34-5550177' },
    address: { line1: '1801 Superior Avenue', city: 'Cleveland', region: 'OH', postalCode: '44114', country: 'United States' },
    expectedMonthlySpend: 'About $3,500',
    notes: 'Nine convenience stores. We want bagged candy for the counter: sour and licorice first.',
    termsAccepted: true,
    marketingConsent: false,
  },
  cinema: {
    applicant: { email: 'owen.price@example.com', firstName: 'Owen', lastName: 'Price', phone: '+1 503 555 0109' },
    business: { legalName: 'Bijou Row Cinemas LLC', tradingName: 'Bijou Row Cinemas', type: 'company', industry: 'Cinema chain', website: 'https://bijourow.example', taxId: '93-5550109' },
    address: { line1: '730 SW Alder Street', city: 'Portland', region: 'OR', postalCode: '97205', country: 'United States' },
    expectedMonthlySpend: 'About $2,500',
    notes: 'Five cinemas. We are adding a pick and mix wall to each lobby.',
    termsAccepted: true,
    marketingConsent: true,
  },
  shop: {
    applicant: { email: HALLONVIK_TRADE_BUYER_EMAIL, firstName: 'Clara', lastName: 'Holm', phone: '+1 206 555 0186' },
    business: { legalName: 'Saltwater Sweets LLC', tradingName: 'Saltwater Sweets', type: 'company', industry: 'Candy shop', website: 'https://saltwatersweets.example', taxId: '91-5550186' },
    address: { line1: '1520 Western Avenue', city: 'Seattle', region: 'WA', postalCode: '98101', country: 'United States' },
    expectedMonthlySpend: 'About $1,800',
    notes: 'A pick and mix shop by the waterfront, with a small online shop for bags.',
    termsAccepted: true,
    marketingConsent: true,
  },
  importer: {
    applicant: { email: 'luis.ortega@example.com', firstName: 'Luis', lastName: 'Ortega', phone: '+1 305 555 0152' },
    business: { legalName: 'Bayfront Food Imports Corp.', tradingName: 'Bayfront Imports', type: 'company', industry: 'Food importer', website: 'https://bayfrontimports.example', taxId: '65-5550152' },
    address: { line1: '8200 NW 41st Street', city: 'Doral', region: 'FL', postalCode: '33166', country: 'United States' },
    expectedMonthlySpend: 'About $20,000',
    notes: 'We import European candy for supermarkets in the Caribbean and Central America and would buy by the container.',
    termsAccepted: true,
    marketingConsent: false,
  },
}

/** "YYYY-MM-DD" less `days`, counted in UTC from the day's own numbers, so no time zone moves it. */
function daysBefore(today: string, days: number): string {
  const [year = 1970, month = 1, day = 1] = today.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10)
}

/** The resale certificate some applicants sent (the store asks for one but does not insist): the file's name and its size in bytes. */
const TRADE_CERTIFICATES: Partial<Record<keyof typeof TRADE_APPLICANTS, [name: string, size: number]>> = {
  grocer: ['resale-certificate.pdf', 341800],
  shop: ['sellers-permit.pdf', 502600],
}

/**
 * The store's seeded business account applications, as of `today` ("YYYY-MM-DD"), newest
 * first: three waiting, one approved, and one turned down
 * with the reason shared (an importer, whom the export team serves). Each is made with
 * the rules themselves, so its timeline reads as if it had happened.
 */
export function hallonvikTradeApplications(today: string): TradeApplication[] {
  const at = (daysAgo: number, time: string): string => `${daysBefore(today, daysAgo)}T${time}:00Z`
  const applied = (n: number, who: keyof typeof TRADE_APPLICANTS, daysAgo: number, time: string): TradeApplication => {
    const id = `ta-${8000 + n}`
    const certificate = TRADE_CERTIFICATES[who]
    const documents = certificate ? [sampleDocument(id, 'resale-certificate', ...certificate, at(daysAgo, time))] : []
    return submit({ ...TRADE_APPLICANTS[who], documents }, { id, number: 8000 + n, channelId: HALLONVIK_CHANNEL_ID, termsVersion: HALLONVIK_TRADE_SETTINGS.terms.version, now: at(daysAgo, time) })
  }
  return [
    applied(1, 'grocer', 1, '14:20'),
    applied(2, 'convenience', 2, '09:45'),
    applied(3, 'cinema', 5, '16:30'),
    approve(applied(4, 'shop', 30, '11:05'), {
      group: WHOLESALE_GROUP,
      note: 'Shop and resale certificate checked.',
    }, TRADE_REVIEWER, at(28, '09:20')),
    reject(applied(5, 'importer', 12, '15:40'), {
      reason: 'Not a business we supply',
      note: 'Importers buy from the export team in Sweden. Details passed on to them.',
      shareReason: true,
    }, TRADE_REVIEWER, at(11, '13:00')),
  ]
}

// ── Campaigns ────────────────────────────────────────────────────────────────
// One over and one to come, so the Campaigns page shows both states. None runs now, so
// the announcement bar keeps the store's own words. Their dates count from the day the
// store is opened.

/** The store's campaigns, as of `ctx.today` ("YYYY-MM-DD"). */
export function hallonvikCampaigns(ctx: InstallContext): StoreCampaign[] {
  const day = (fromToday: number): string => daysBefore(ctx.today, -fromToday)
  const stamp = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  return [
    {
      id: `camp-${ctx.prefix}-halloween`,
      channelId: ctx.channelId,
      name: 'Halloween pick and mix',
      targets: ['Pick and mix'],
      startDate: day(-70), startTime: '08:00', endDate: day(-38), endTime: '23:59',
      updatedAt: stamp(day(-38)),
      offer: { message: 'Halloween: 5% off pick and mix tubs with code SPOOKY5', code: 'SPOOKY5', discountPct: 5 },
      orders: 46,
      revenue: 3_184_000,
    },
    {
      id: `camp-${ctx.prefix}-valentines`,
      channelId: ctx.channelId,
      name: 'Valentine’s hearts',
      targets: ['Sour', 'Foam'],
      startDate: day(25), startTime: '08:00', endDate: day(55), endTime: '23:59',
      updatedAt: stamp(day(-1)),
      offer: { message: 'Valentine’s: 5% off sour and foam candy with code HEARTS5', code: 'HEARTS5', discountPct: 5 },
      orders: 0,
      revenue: 0,
    },
  ]
}

// ── Merchandising ────────────────────────────────────────────────────────────
// Search rules and recommendation engines (the store is connected to Merchandise
// Cloud from the start). Each changes what a search finds (src/storefront/search.ts)
// or the row under a product.

const MERCH_UPDATED = 'Dec 7, 2026'

export function hallonvikMerchandising(ctx: InstallContext): {
  synonyms: Synonym[]
  redirects: PageRedirect[]
  searchPins: SearchPin[]
  engines: RecommendationEngine[]
} {
  const id = (name: string): string => `${ctx.home ? 'hv' : ctx.prefix}-${name}`
  const row = { channelId: ctx.channelId, updatedAt: MERCH_UPDATED }
  const storeUrl = `https://${ctx.domain}`
  const pin = (...ns: number[]): string[] => ns.map((n) => String(ctx.ids.product(n)))
  return {
    synonyms: [
      // The British spelling finds the licorice, which no product spells that way.
      { id: id('syn-licorice'), ...row, status: 'active', type: 'two_way', queries: ['licorice', 'liquorice'], leadsTo: [] },
      { id: id('syn-pick-and-mix'), ...row, status: 'active', type: 'one_way', queries: ['bulk candy', 'loose candy', 'pick n mix'], leadsTo: ['pick and mix'] },
      { id: id('syn-marshmallow'), ...row, status: 'active', type: 'one_way', queries: ['marshmallow', 'marshmallows'], leadsTo: ['foam'] },
      { id: id('syn-salmiak'), ...row, status: 'active', type: 'one_way', queries: ['salmiak', 'salty'], leadsTo: ['salty licorice'] },
      { id: id('syn-gummies'), ...row, status: 'active', type: 'two_way', queries: ['gummies', 'gummy', 'jelly candy'], leadsTo: [] },
    ],
    redirects: [
      { id: id('red-export'), ...row, queries: ['export', 'importer', 'import', 'distributor'], leadsTo: `${storeUrl}/page/export` },
      { id: id('red-faq'), ...row, queries: ['minimum order', 'shelf life', 'best before', 'faq'], leadsTo: `${storeUrl}/page/faq` },
      { id: id('red-trade'), ...row, queries: ['business account', 'trade account', 'wholesale account', 'apply'], leadsTo: `${storeUrl}/trade/apply` },
    ],
    searchPins: [
      // The vegan candy leads a search for "vegan", the bags first: the format most stores start with.
      { id: id('pin-vegan'), ...row, query: 'vegan', pinnedProductIds: pin(10, 14, 6) },
    ],
    engines: [
      { id: id('engine-goes-with'), ...row, name: 'Goes well with', page: 'product', type: 'frequently_purchased_together', status: 'active', minProducts: 2, maxProducts: 4, fallbacks: ['Popular products'], updatedAt: `${MERCH_UPDATED} at 10:15 AM` },
      // Switched off: turn it on, and the first one off, and the row under a product shows the best sellers.
      { id: id('engine-popular'), ...row, name: 'Popular candy', page: 'product', type: 'popular_products', status: 'inactive', minProducts: 2, maxProducts: 4, fallbacks: ['Popular products'], updatedAt: `${MERCH_UPDATED} at 10:20 AM` },
    ],
  }
}

// ── Chatbot ──────────────────────────────────────────────────────────────────
// The assistant answers on the confectionery profile (src/chatbot/assistantProfiles.ts):
// allergens, ingredients, case packs and shelf life from each product's own rows, and the
// minimum order and how to open a business account from the store's trade settings. It never
// names a price to someone the store hides prices from. What it knows about the store is
// written here in short answers, each agreeing with the page it names.

/** When an order ships and arrives: the same words on every page, row and answer. */
const DELIVERY = 'Orders placed by noon Central time on a business day ship within 2 business days from our warehouse in Minneapolis. Delivery takes 2 to 5 business days in the United States and 5 to 8 in Canada, and it is included in our trade prices.'

/** What differs from a new chatbot's settings. */
export const HALLONVIK_CHATBOT: Partial<ChatbotConfig> = {
  storeName: 'Hallonvik',
  storeType: 'Food & Beverage',
  brandName: 'Hallonvik assistant',
  brandSubtitle: 'Business accounts, allergens and orders',
  primaryColor: '#7a1840',
  position: 'right',
  launcherText: 'Questions?',
  launcherTextEnabled: true,
  welcomeMessage: 'Hi, I’m the Hallonvik assistant. I can tell you what is in our candy, its allergens, case packs and shelf life, how to open a business account and what the minimum order is. What can I help with?',
  // As the contact page has them.
  businessHours: [
    { day: 'Monday', enabled: true, open: '08:00', close: '17:00' },
    { day: 'Tuesday', enabled: true, open: '08:00', close: '17:00' },
    { day: 'Wednesday', enabled: true, open: '08:00', close: '17:00' },
    { day: 'Thursday', enabled: true, open: '08:00', close: '17:00' },
    { day: 'Friday', enabled: true, open: '08:00', close: '17:00' },
    { day: 'Saturday', enabled: false, open: '10:00', close: '14:00' },
    { day: 'Sunday', enabled: false, open: '10:00', close: '14:00' },
  ],
  preChatEnabled: false,
  quickPrompts: [
    { id: 1, text: 'How do I open a business account?', enabled: true },
    { id: 2, text: 'What is the minimum order?', enabled: true },
    { id: 3, text: 'Which candy is vegan?', enabled: true },
    { id: 4, text: 'How long does the candy keep?', enabled: true },
    { id: 5, text: 'Where is my order?', enabled: true },
  ],
  knowledgeSources: [
    {
      id: 1, name: 'Trade terms', icon: 'file-text', items: 3, meta: 'Added 7 Dec 2026', status: 'Active', enabled: true,
      entries: [
        { title: 'Who we sell to', url: '/policies/trade-terms', text: 'We sell to businesses only: shops, chains, cinemas and cafés in the United States and Canada, with an approved business account. We don’t sell to the public.' },
        { title: 'Prices and payment', url: '/policies/trade-terms', text: 'Prices are in US dollars, per tub or case, and show once you are signed in to an approved business account. Delivery is included. Orders ship once payment has arrived, by card or bank transfer.' },
        { title: 'Damaged or missing cases', url: '/policies/trade-terms', text: 'Tell us about damaged or missing cases within 5 business days of delivery, with your order number and a photo, and we send replacements with your next order or refund them.' },
      ],
    },
    {
      id: 2, name: 'Questions from retailers', icon: 'globe', items: 6, meta: 'Added 7 Dec 2026', status: 'Active', enabled: true,
      entries: [
        { title: 'Lead times and delivery', url: '/page/faq', text: DELIVERY },
        { title: 'Shelf life and best-before', url: '/page/faq', text: 'Most of our candy keeps for 12 months from the day it is made, chocolate for 9 and sugar-free drops for 18. Every case and tub leaves our warehouse with at least half of that left, and the best-before date is printed on every bag and tub label.' },
        { title: 'Allergens and ingredients', url: '/page/faq', text: 'Every product lists its allergens, what it may contain and its full ingredients under Allergens and ingredients on its page. Our licorice contains wheat, and our chocolate contains milk and soy. Always check the label on the case: it is the one that counts.' },
        { title: 'Vegan, gelatin and palm oil', url: '/page/faq', text: 'Our vegan candy is made without gelatin, milk, eggs or shellac. Candy that has gelatin says so in its ingredients: pork or beef. We don’t hold halal or kosher certification. Most of our candy is made without palm oil; the Milk Chocolate Toffee Bites are the exception.' },
        { title: 'Case packs and pallets', url: '/page/faq', text: 'Pick and mix comes in tubs of 2 to 3 kg, sold loose by weight. Bags come in cases of 16 to 24 bags of 80 to 120 g. We sell whole tubs and cases only. A pallet holds 48 tubs or 120 cases.' },
        { title: 'Contact the trade desk', url: '/page/contact', text: `Write to ${HALLONVIK_TRADE_EMAIL} or call ${PHONE}, Monday to Friday, 8 a.m. to 5 p.m. Central time. We answer within one business day.` },
      ],
    },
    {
      id: 3, name: 'Export', icon: 'globe', items: 1, meta: 'Added 7 Dec 2026', status: 'Active', enabled: true,
      entries: [
        { title: 'Buying from outside the US and Canada', url: '/page/export', text: `Retailers and importers in every other country buy from our export team in Sweden. Write to ${HALLONVIK_EXPORT_EMAIL} with your company, your country and the candy you want. Export orders ship from Sweden by the pallet and take 3 to 5 weeks to arrive by sea.` },
      ],
    },
  ],
}

/** Earlier chats, so the admin's Conversations page has this store's own history. */
export const HALLONVIK_CONVERSATIONS: Omit<ChatbotConversation, 'id' | 'chatbotId'>[] = [
  {
    visitor: 'Guest visitor', startedAt: 'Today, 9:12 AM', topic: 'Allergens', resolved: true,
    messages: [
      { from: 'shopper', text: 'Do the milk chocolate toffee bites have nuts in them?', time: '9:12 AM' },
      { from: 'bot', text: 'Milk Chocolate Toffee Bites: Contains milk and soy. May contain hazelnuts. Always check the label on the case: it is the one that counts, and recipes can change.', time: '9:12 AM' },
    ],
  },
  {
    visitor: HALLONVIK_TRADE_BUYER_EMAIL, startedAt: 'Yesterday, 3:40 PM', topic: 'Minimum order', resolved: true,
    messages: [
      { from: 'shopper', text: 'What is the minimum order?', time: '3:40 PM' },
      { from: 'bot', text: 'Trade orders start at $500.00, before tax. Mix any tubs and cases you like to reach it.', time: '3:40 PM' },
    ],
  },
  {
    visitor: 'Guest visitor', startedAt: 'Fri, 11:30 AM', topic: 'Business accounts', resolved: true,
    messages: [
      { from: 'shopper', text: 'How do I open a business account?', time: '11:30 AM' },
      { from: 'bot', text: 'Apply on our business account page: tell us about your business, and we answer within 2 business days. Once you are approved, sign in with the same email to see prices and order.', time: '11:30 AM' },
    ],
  },
]

// ── Storefront header and footer ─────────────────────────────────────────────
// A catalogue for retailers: nothing in the header or the banner offers to sell to
// the public. "Business accounts" (the apply page) is added beside the copyright by the
// storefront itself, from the store's trade settings.

const linkTo = (title: HallonvikCollection) => ({ label: title, href: `/collections/${toHandle(title)}` })

export const HALLONVIK_CHROME: StorefrontChrome = {
  wordmark: 'Hallonvik',
  wordmarkIcon: null,
  announcementAboveHeader: true,
  // Search shows while the store is connected to Merchandise Cloud (it starts connected),
  // so a search box never leads to a page that cannot search.
  headerTools: ['account'],
  accountHref: '/account',
  social: [],
  searchPlaceholder: 'Search candy or flavors',
  nav: [
    { label: 'Pick and mix', href: '/collections/pick-and-mix' },
    { label: 'Bags', href: '/collections/bags' },
    { label: 'Vegan', href: '/collections/vegan' },
    { label: 'Export', href: '/page/export' },
    { label: 'FAQ', href: '/page/faq' },
  ],
  mobileNav: [
    { label: 'All candy', href: '/collections/all' },
    ...HALLONVIK_COLLECTION_NAMES.map(linkTo),
    { label: 'Export', href: '/page/export' },
    { label: 'FAQ', href: '/page/faq' },
    { label: 'About', href: '/page/about' },
    { label: 'Contact', href: '/page/contact' },
    { label: 'Your account', href: '/account' },
  ],
  footerColumns: [
    {
      heading: { label: 'Catalogue', href: '/collections/all' },
      items: [{ label: 'All candy', href: '/collections/all' }, ...[...HALLONVIK_FORMATS, ...HALLONVIK_CANDY_TYPES].map(linkTo)],
    },
    {
      heading: { label: 'Dietary', href: '/collections/vegan' },
      items: HALLONVIK_DIETARY.map(linkTo),
    },
    {
      heading: { label: 'For retailers', href: '/page/faq' },
      items: [
        { label: 'FAQ', href: '/page/faq' },
        { label: 'Export', href: '/page/export' },
        { label: 'Trade terms', href: '/policies/trade-terms' },
        { label: 'Your account', href: '/account' },
      ],
    },
    {
      heading: { label: 'Hallonvik', href: '/page/about' },
      items: [
        { label: 'About', href: '/page/about' },
        { label: 'Contact', href: '/page/contact' },
        { label: 'Privacy policy', href: '/policies/privacy-policy' },
      ],
    },
  ],
  newsletter: {
    heading: 'New candy and seasonal ranges',
    placeholder: 'Work email address',
    consent: [
      'I agree to the ',
      { label: 'trade terms', href: '/policies/trade-terms' },
      ' and the ',
      { label: 'privacy policy', href: '/policies/privacy-policy' },
      '.',
    ],
    button: 'Sign up',
    busy: 'Signing up...',
    success: 'Thanks. We’ll write when a new range is out.',
  },
  copyright: '© 2026 Hallonvik Candy (demo store)',
}

// ── Navigation menus (store editor › Navigation) ─────────────────────────────

export function hallonvikMenus(ctx: InstallContext): StoreMenu[] {
  const menu = (name: string, handle: string, key: string, links: { label: string; href: string }[]): StoreMenu => ({
    id: `menu-${ctx.prefix}-${key}`,
    channelId: ctx.channelId,
    name,
    handle,
    status: 'Active',
    updatedAt: MERCH_UPDATED,
    items: links.map((link, i) => ({ id: `mi-${ctx.prefix}-${key}-${i + 1}`, title: link.label, linkType: 'url' as const, target: link.href })),
  })
  return [
    menu('Main menu', 'main-menu', 'main', HALLONVIK_CHROME.nav),
    menu('Footer menu', 'footer-menu', 'footer', HALLONVIK_CHROME.footerColumns.slice(2).flatMap((column) => column.items)),
  ]
}

// ── Pages and policies ───────────────────────────────────────────────────────
// No blog posts, so nothing links to a blog. Every fact agrees with the trade settings,
// the checkout (the US and Canada), the chatbot's knowledge and the other pages.

const PAGES: [kind: ContentEntry['kind'], handle: string, title: string, body: string, seoDescription: string][] = [
  [
    'page', 'about', 'About Hallonvik',
    '<h2>Candy from Sweden, for your shelves</h2><p>Hallonvik is a candy maker in Sweden. We make pick and mix and bagged candy: gummies, licorice, foam, sour candy, chocolate and sugar-free drops, many of them vegan.</p><p>Our US office in Minneapolis sells to retailers in the United States and Canada, from stock we keep in our warehouse there. Everywhere else, our <a href="/page/export">export team</a> in Sweden looks after you.</p><h3>Who we sell to</h3><p>We sell to businesses only: candy shops, grocery and convenience chains, cinemas and cafés. To see prices and order, <a href="/trade/apply">apply for a business account</a>.</p><h3>What every product tells you</h3><ul><li>Article number and GTIN</li><li>Case pack and net weight</li><li>Allergens, ingredients and nutrition per 100 g</li><li>Shelf life and how to store it</li></ul>',
    'Hallonvik makes pick and mix and bagged candy in Sweden and sells it to retailers in the US and Canada.',
  ],
  [
    'page', 'export', 'Export',
    `<h2>Buying from outside the US and Canada</h2><p>This site and our US warehouse serve retailers in the United States and Canada. Retailers and importers in every other country buy from our export team in Sweden.</p><h3>How it works</h3><ol><li>Write to our export team at ${HALLONVIK_EXPORT_EMAIL} with your company, your country and the candy you want.</li><li>They send you the export price list and the labels your country needs, and answer within 2 business days.</li><li>Export orders ship from Sweden by the pallet: at least one mixed pallet, 48 tubs or 120 cases.</li></ol><h3>Lead times</h3><p>An export order is packed within 1 to 2 weeks of your payment. By sea it then takes 3 to 5 weeks to arrive, depending on the port. Your importer or freight forwarder clears it through customs.</p><h3>In the US or Canada?</h3><p>Order here: our US stock is held in our warehouse in Minneapolis, so there is no import for you to arrange. <a href="/trade/apply">Apply for a business account</a> to see prices.</p>`,
    'How retailers and importers outside the US and Canada buy Hallonvik candy from our export team.',
  ],
  [
    'page', 'faq', 'Questions from retailers',
    `<h2>Ordering</h2><h3>Do you sell to the public?</h3><p>No. We sell to businesses only, with an approved business account.</p><h3>How do I open a business account?</h3><p><a href="/trade/apply">Apply for a business account</a> with your business details and tax ID. We answer within 2 business days. Once you are approved, sign in with the same email to see prices and order.</p><h3>Is there a minimum order?</h3><p>Yes. Trade orders start at $500, before tax. Mix any tubs and cases you like to reach it.</p><h3>How long does delivery take?</h3><p>${DELIVERY}</p><h3>How do I pay?</h3><p>By card, or by bank transfer once your account is approved. Orders ship once payment has arrived.</p><h2>Our candy</h2><h3>How long does it keep?</h3><p>Most of our candy keeps for 12 months from the day it is made, chocolate for 9 and sugar-free drops for 18. Every case and tub leaves our warehouse with at least half of that left, and the best-before date is printed on every bag and tub label. Store it cool and dry, out of direct sunlight.</p><h3>Where are the allergens and ingredients?</h3><p>Every product lists its allergens, what it may contain, its full ingredients and its dietary facts under Allergens and ingredients on its page, and its nutrition per 100 g under Specifications. Our licorice contains wheat, and our chocolate contains milk and soy. Always check the label on the case: it is the one that counts.</p><h3>Which candy is vegan, and which has gelatin?</h3><p>Our <a href="/collections/vegan">vegan candy</a> is made without gelatin, milk, eggs or shellac. Candy that has gelatin says so in its ingredients: pork or beef. We don’t hold halal or kosher certification. Most of our candy is made without palm oil; the Milk Chocolate Toffee Bites are the exception.</p><h2>Packs and pallets</h2><h3>What are the case packs?</h3><p>Pick and mix comes in tubs of 2 to 3 kg, sold loose by weight. Bags come in cases of 16 to 24 bags of 80 to 120 g. We sell whole tubs and cases only.</p><h3>Can I order a full pallet?</h3><p>Yes. A pallet holds 48 tubs or 120 cases, and you can mix them. Write to our <a href="/page/contact">trade desk</a> and we pack it as one pallet.</p>`,
    'Minimum order, lead times, shelf life, allergens, vegan and gelatin, case packs and how to open a business account.',
  ],
  [
    'page', 'contact', 'Contact',
    `<h2>Talk to our trade desk</h2><p>Questions about a product, an order or your business account? Write or call, and we answer within one business day.</p><ul><li><strong>Email:</strong> ${HALLONVIK_TRADE_EMAIL}</li><li><strong>Phone:</strong> ${PHONE}</li><li><strong>Hours:</strong> Monday to Friday, 8 a.m. to 5 p.m. Central time</li></ul><h3>Outside the US and Canada?</h3><p>Write to our export team at ${HALLONVIK_EXPORT_EMAIL}. More on our <a href="/page/export">export page</a>.</p><h3>Already a trade buyer?</h3><p>Your orders and your business account are in <a href="/account">your account</a>.</p>`,
    'Contact Hallonvik’s trade desk about a product, an order or a business account.',
  ],
  [
    'policy', 'trade-terms', 'Trade terms',
    `<h2>Trade terms</h2><p>These terms apply to every order placed on this site. We sell to businesses in the United States and Canada with an approved business account, and never to the public.</p><h3>Prices</h3><p>Prices are in US dollars, per tub or case, and show once you are signed in to an approved business account. Delivery is included.</p><h3>Orders</h3><p>The smallest order is $500, before tax. We sell whole tubs and cases only. An order is confirmed when you receive our confirmation email.</p><h3>Payment</h3><p>Pay by card, or by bank transfer once your account is approved. Orders ship once payment has arrived.</p><h3>Delivery</h3><p>${DELIVERY}</p><h3>Damaged or missing cases</h3><p>Tell us about damaged or missing cases within 5 business days of delivery, with your order number and a photo, and we send replacements with your next order or refund them. Candy can’t be returned for any other reason.</p><h3>Reselling</h3><p>Candy is resold in its original bags, or loose from our tubs, at a price you choose. Keep each tub’s label by the pick and mix wall, so shoppers can read its allergens and ingredients.</p><h3>Your account</h3><p>We may close a business account that is no longer used for a business.</p>`,
    'The terms for business accounts and orders: who we sell to, prices, the minimum order, payment, delivery and claims.',
  ],
  [
    'policy', 'privacy-policy', 'Privacy policy',
    `<h2>Privacy policy</h2><p>We collect what we need to run your business account and deliver your orders: your name, your business’s details and addresses, your email and phone, and your order history. Card details go straight to our payment provider and never reach us.</p><h3>Email</h3><p>We send news of new candy and seasonal ranges only if you sign up for it, and every message has an unsubscribe link.</p><h3>Your rights</h3><p>You can ask for a copy of your data, or ask us to correct or delete it, by writing to ${HALLONVIK_TRADE_EMAIL}.</p>`,
    'What data Hallonvik keeps for business accounts and orders, and your rights.',
  ],
]

export function hallonvikContent(ctx: InstallContext): ContentEntry[] {
  return PAGES.map(([kind, handle, title, body, seoDescription]) => ({
    id: `${ctx.prefix}-${kind}-${handle}`,
    channelId: ctx.channelId,
    kind,
    title,
    handle,
    body,
    status: 'Active',
    template: 'Default',
    seoTitle: `${title} | Hallonvik`,
    seoDescription,
    imageName: '',
    publishedAt: '',
    updatedAt: MERCH_UPDATED,
  }))
}

export const HALLONVIK_BLOG_SEO: BlogSeoSettings = {
  title: 'Hallonvik Trade News',
  metaDescription: 'New candy, seasonal ranges and selling tips from Hallonvik’s trade team.',
}

// ── Theme templates ──────────────────────────────────────────────────────────
// Drawn by the sections drawing (HALLONVIK_THEME_STYLES.drawing). The product page splits
// the spec sheet (detail.specs) in two open rows: "Allergens and ingredients" first, so a
// buyer finds the allergens straight under the description, then "Specifications" with the
// rest (productRows: a row's `labels`). The collection grid filters by candy type (the
// Category filter), flavor, dietary need and price; a store that shows prices to approved
// trade buyers only shows the price filter to them alone.

const HEADER = { menuStyle: 'Inline', sticky: true, colorScheme: 'Light' } as const
const FOOTER = { showSocial: false, columns: 4, colorScheme: 'Dark' } as const
const DELIVERY_AND_CLAIMS = `${DELIVERY} Tell us about damaged or missing cases within 5 business days of delivery.`
/** The spec rows the product page's "Allergens and ingredients" row shows, in this order. */
const ALLERGEN_ROW_LABELS = 'Allergens, May contain, Ingredients, Dietary'

export function hallonvikThemeTemplates(ctx: InstallContext): Record<TemplateType, ThemeSection[]> {
  const id = (name: string): string => `${ctx.prefix}-${name}`
  const header = (template: TemplateType) => createSection('header', { ...HEADER }, id(`${template}-header`))
  const footer = (template: TemplateType) => createSection('footer', { ...FOOTER }, id(`${template}-footer`))
  const row = (key: string, settings: Record<string, string | boolean>) => createBlock('collapsible-row', { text: '', open: false, ...settings }, id(`row-${key}`))
  const tile = (title: HallonvikCollection, image: string) => {
    const handle = toHandle(title)
    return createBlock('collection', { label: title, link: `/collections/${handle}`, image }, id(`collection-${handle}`))
  }
  return {
    home: [
      createSection('announcement-bar', { text: 'For retailers only. Prices show once your business account is approved.', link: '' }, id('home-announcement')),
      header('home'),
      {
        ...createSection('image-banner', {
          badge: 'Trade catalogue',
          headline: 'Swedish candy for your shelves',
          accentWords: 'Swedish candy',
          subheadline: 'Pick and mix tubs and bagged candy, made in Sweden and held in our Minneapolis warehouse, for shops, chains and cinemas in the US and Canada.',
          height: 'Large',
          contentPosition: 'Center left',
          image: HALLONVIK_PHOTOS.hero,
        }, id('home-hero')),
        blocks: [
          createBlock('button', { label: 'Apply for a business account', link: '/trade/apply' }, id('hero-apply')),
          createBlock('button', { label: 'Browse the catalogue', link: '/collections/all' }, id('hero-catalogue')),
        ],
      },
      {
        ...createSection('collection-grid', { title: 'Browse the range', columns: 3, tileRatio: 'Landscape', tileStyle: 'Label below' }, id('home-collections')),
        blocks: [tile('Pick and mix', HALLONVIK_PHOTOS.tilePickAndMix), tile('Bags', HALLONVIK_PHOTOS.tileBags), tile('Vegan', HALLONVIK_PHOTOS.tileVegan)],
      },
      createSection('featured-products', { title: 'Pick and mix tubs', collection: 'pick-and-mix', productCount: 4, layout: 'Grid' }, id('home-pick-and-mix')),
      {
        ...createSection('icon-row', { title: 'How trade works', alignment: 'Center', tileStyle: 'Card' }, id('home-trade')),
        blocks: [
          createBlock('feature', { icon: 'user-check', title: 'Apply once', text: 'Tell us about your business. We answer within 2 business days.', link: '/trade/apply' }, id('trade-apply')),
          createBlock('feature', { icon: 'package', title: 'From $500', text: 'Mix any tubs and cases to reach the minimum order.', link: '/page/faq' }, id('trade-minimum')),
          createBlock('feature', { icon: 'file-text', title: 'Full spec sheets', text: 'Article number, GTIN, allergens, ingredients and nutrition on every product.', link: '/page/faq' }, id('trade-specs')),
          createBlock('feature', { icon: 'globe', title: 'Outside the US?', text: 'Our export team in Sweden ships by the pallet.', link: '/page/export' }, id('trade-export')),
        ],
      },
      createSection('featured-products', { title: 'Bagged candy', collection: 'bags', productCount: 4, layout: 'Grid' }, id('home-bags')),
      createSection('newsletter', { headline: 'New candy and seasonal ranges', buttonLabel: 'Sign up' }, id('home-newsletter')),
      footer('home'),
    ],
    product: [
      header('product'),
      {
        ...createSection('product-detail', { galleryLayout: 'Thumbnails', imageRatio: 'Square', sizeGuide: false, fitment: false, showReviews: false }, id('product-detail')),
        blocks: [
          row('description', { title: 'Description', source: 'description', open: true }),
          row('allergens', { title: 'Allergens and ingredients', source: 'specs', labels: ALLERGEN_ROW_LABELS, open: true }),
          row('specs', { title: 'Specifications', source: 'specs', open: true }),
          row('delivery-claims', { title: 'Delivery and claims', source: 'delivery-returns', text: DELIVERY_AND_CLAIMS }),
        ],
      },
      createSection('featured-products', { title: 'Goes well with' }, id('product-related')),
      footer('product'),
    ],
    collection: [
      header('collection'),
      // The product grid: filters for candy type (Category), flavor, dietary need and price, sort, quick add, and the boxed card.
      createSection('collection-grid', { title: '', columns: 4, filters: true, facets: 'category,flavor,dietary,price', sort: true, quickAdd: true, cardStyle: 'Boxed' }, id('collection-grid')),
      footer('collection'),
    ],
    cart: [
      header('cart'),
      createSection('cart-summary', { showNotes: true, upsells: false }, id('cart-summary')),
      footer('cart'),
    ],
  }
}
