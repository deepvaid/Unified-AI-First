// The marketplaces a merchant can sell on through Marketplace Maximizer (Cresco, the middleware
// between Maropost and the marketplaces: PRD "Integration – Cresco (Marketplace Maximizer)").
// Maropost stays the source of truth for products, stock, prices and orders; Cresco carries them
// to each marketplace and brings orders, returns and cancellations back.
//
// Pure: node:test loads it (tests/marketplace/). Imports by relative .ts path.

import { CATALOGUE, type Category } from '../business/catalogue.ts'
import { code, digits, hashOf, sequence } from './random.ts'

export type MarketplaceId = 'amazon-us' | 'walmart-us' | 'ebay-us' | 'tiktok-us' | 'amazon-au' | 'ebay-au' | 'temu-au'
export type MarketplaceBrand = 'amazon' | 'walmart' | 'ebay' | 'tiktok' | 'temu'

export interface Marketplace {
  id: MarketplaceId
  /** How the merchant picks it: "Amazon US". */
  label: string
  brand: MarketplaceBrand
  /** The marketplace without its region: "Amazon". */
  brandLabel: string
  region: 'US' | 'AU'
  currency: 'USD' | 'AUD'
  /** Where the merchant signs in on the marketplace's side, through Cresco. */
  sellerPortal: string
}

/** UAT offers Amazon US, TikTok US, Amazon AU, eBay AU and Temu AU; Walmart US and eBay US are added for US merchants. */
export const MARKETPLACES: readonly Marketplace[] = [
  { id: 'amazon-us', label: 'Amazon US', brand: 'amazon', brandLabel: 'Amazon', region: 'US', currency: 'USD', sellerPortal: 'Amazon Seller Central' },
  { id: 'walmart-us', label: 'Walmart US', brand: 'walmart', brandLabel: 'Walmart', region: 'US', currency: 'USD', sellerPortal: 'Walmart Seller Center' },
  { id: 'ebay-us', label: 'eBay US', brand: 'ebay', brandLabel: 'eBay', region: 'US', currency: 'USD', sellerPortal: 'eBay Seller Hub' },
  { id: 'tiktok-us', label: 'TikTok Shop US', brand: 'tiktok', brandLabel: 'TikTok Shop', region: 'US', currency: 'USD', sellerPortal: 'TikTok Shop Seller Center' },
  { id: 'amazon-au', label: 'Amazon AU', brand: 'amazon', brandLabel: 'Amazon', region: 'AU', currency: 'AUD', sellerPortal: 'Amazon Seller Central' },
  { id: 'ebay-au', label: 'eBay AU', brand: 'ebay', brandLabel: 'eBay', region: 'AU', currency: 'AUD', sellerPortal: 'eBay Seller Hub' },
  { id: 'temu-au', label: 'Temu AU', brand: 'temu', brandLabel: 'Temu', region: 'AU', currency: 'AUD', sellerPortal: 'Temu Seller Center' },
]

/** The partner that connects Maropost to the marketplaces, as merchants see it. */
export const CONNECTOR = {
  name: 'Marketplace Maximizer',
  by: 'CrescoData',
  /** What UAT calls it on its buttons: "Continue to Cresco". */
  short: 'Cresco',
} as const

export function isMarketplaceId(value: unknown): value is MarketplaceId {
  return MARKETPLACES.some((marketplace) => marketplace.id === value)
}

export function marketplaceFor(id: string | undefined | null): Marketplace | undefined {
  return MARKETPLACES.find((marketplace) => marketplace.id === id)
}

/** What a sale on a marketplace in this currency costs, from the shop's US-dollar price. */
const USD_TO = { USD: 1, AUD: 1.5 } as const

/** How a channel prices its listings against the shop's own prices. */
export type PriceRule = { kind: 'same' } | { kind: 'adjust'; percent: number }

/** How far a percentage can move the shop's prices: every price stays above zero, and a slipped digit is caught. */
export const PERCENT_MIN = -90
export const PERCENT_MAX = 500

/** What is wrong with a price adjustment as typed; null when it can be used. An empty field is not 0%. */
export function percentProblem(typed: unknown): string | null {
  const percent = typeof typed === 'string' && typed.trim() ? Number(typed) : typed
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return 'Enter a percentage.'
  return percent < PERCENT_MIN || percent > PERCENT_MAX ? `Enter a percentage from ${PERCENT_MIN} to ${PERCENT_MAX}.` : null
}

export function priceOn(marketplace: Marketplace, usd: number, rule: PriceRule): number {
  const adjusted = rule.kind === 'adjust' ? usd * (1 + rule.percent / 100) : usd
  return Math.round(adjusted * USD_TO[marketplace.currency] * 100) / 100
}

export function formatMoney(amount: number, currency: Marketplace['currency']): string {
  return new Intl.NumberFormat(currency === 'AUD' ? 'en-AU' : 'en-US', { style: 'currency', currency }).format(amount)
}

// ── What can be listed ───────────────────────────────────────────────────────

/**
 * Catalogue indexes a marketplace can take: physical products the shop sells. The draft product
 * (index 0), the in-store services and the gift card stay off marketplaces.
 */
export const LISTABLE_INDEXES: readonly number[] = CATALOGUE.flatMap((item, index) =>
  index === 0 || /Tune-Up|Repair|Gift Card/.test(item.name) ? [] : [index])

// ── Category mapping (the Cresco "Map your catalogue" step) ──────────────────

const CATEGORY_TREES: Record<MarketplaceBrand, Record<Category, string>> = {
  amazon: {
    'Electric Scooters': 'Sports & Outdoors › Scooters › Electric Scooters',
    'E-Bikes': 'Sports & Outdoors › Cycling › Electric Bikes',
    Helmets: 'Sports & Outdoors › Cycling › Helmets',
    'Safety & Lights': 'Sports & Outdoors › Cycling › Lights & Reflectors',
    'Parts & Service': 'Sports & Outdoors › Scooters › Replacement Parts',
    Accessories: 'Sports & Outdoors › Cycling › Accessories',
  },
  walmart: {
    'Electric Scooters': 'Sports & Outdoors › Bikes & Scooters › Electric Scooters',
    'E-Bikes': 'Sports & Outdoors › Bikes & Scooters › Electric Bikes',
    Helmets: 'Sports & Outdoors › Bikes & Scooters › Helmets & Protective Gear',
    'Safety & Lights': 'Sports & Outdoors › Bikes & Scooters › Bike Lights',
    'Parts & Service': 'Sports & Outdoors › Bikes & Scooters › Parts & Tools',
    Accessories: 'Sports & Outdoors › Bikes & Scooters › Accessories',
  },
  ebay: {
    'Electric Scooters': 'Sporting Goods › Outdoor Sports › Scooters › Electric Scooters',
    'E-Bikes': 'Sporting Goods › Cycling › Bikes › Electric Bikes',
    Helmets: 'Sporting Goods › Cycling › Helmets & Protective Gear',
    'Safety & Lights': 'Sporting Goods › Cycling › Bike Lights & Reflectors',
    'Parts & Service': 'Sporting Goods › Outdoor Sports › Scooters › Scooter Parts',
    Accessories: 'Sporting Goods › Cycling › Bike Accessories',
  },
  tiktok: {
    'Electric Scooters': 'Sports & Outdoor › Cycling & Scooters › Electric Scooters',
    'E-Bikes': 'Sports & Outdoor › Cycling & Scooters › Electric Bikes',
    Helmets: 'Sports & Outdoor › Cycling & Scooters › Helmets',
    'Safety & Lights': 'Sports & Outdoor › Cycling & Scooters › Lights',
    'Parts & Service': 'Sports & Outdoor › Cycling & Scooters › Parts',
    Accessories: 'Sports & Outdoor › Cycling & Scooters › Accessories',
  },
  temu: {
    'Electric Scooters': 'Sports & Outdoors › Scooters › Electric Scooters',
    'E-Bikes': 'Sports & Outdoors › Cycling › Electric Bicycles',
    Helmets: 'Sports & Outdoors › Cycling › Helmets',
    'Safety & Lights': 'Sports & Outdoors › Cycling › Lights',
    'Parts & Service': 'Sports & Outdoors › Cycling › Parts',
    Accessories: 'Sports & Outdoors › Cycling › Accessories',
  },
}

/** Where Cresco first suggests each of the shop's categories goes on a marketplace. */
export function suggestedCategory(brand: MarketplaceBrand, category: Category): string {
  return CATEGORY_TREES[brand][category]
}

/** The marketplace categories offered for mapping: every suggestion, plus a catch-all. */
export function categoryChoices(brand: MarketplaceBrand): string[] {
  const tree = Object.values(CATEGORY_TREES[brand])
  const root = tree[0]!.split(' › ')[0]!
  return [...new Set([...tree, `${root} › Other`])]
}

// ── Ids as each marketplace writes them ──────────────────────────────────────

/** The seller account id a marketplace gives the merchant, from a seed (the channel id). */
export function sellerIdFor(brand: MarketplaceBrand, seed: string): string {
  const next = sequence(hashOf(`seller:${seed}`))
  switch (brand) {
    case 'amazon': return `A${code(next, 13)}`
    case 'walmart': return `10${digits(next, 6)}`
    case 'ebay': return `scootervillage_${digits(next, 2)}`
    case 'tiktok': return `7${digits(next, 18)}`
    case 'temu': return `634${digits(next, 9)}`
  }
}

/** A listing's id on the marketplace (an ASIN on Amazon, an item number on eBay). */
export function listingIdFor(brand: MarketplaceBrand, seed: string): string {
  const next = sequence(hashOf(`listing:${seed}`))
  switch (brand) {
    case 'amazon': return `B0${code(next, 8)}`
    case 'walmart': return `${1 + Math.floor(next() * 9)}${digits(next, 8)}`
    case 'ebay': return `3${digits(next, 11)}`
    case 'tiktok': return `17${digits(next, 17)}`
    case 'temu': return `60${digits(next, 13)}`
  }
}

/** The order number the marketplace gave an order it sent to Maropost. */
export function marketplaceOrderIdFor(brand: MarketplaceBrand, orderId: number): string {
  const next = sequence(hashOf(`order:${brand}:${orderId}`))
  switch (brand) {
    case 'amazon': return `11${digits(next, 1)}-${digits(next, 7)}-${digits(next, 7)}`
    case 'walmart': return `10${digits(next, 11)}`
    case 'ebay': return `${digits(next, 2)}-${digits(next, 5)}-${digits(next, 5)}`
    case 'tiktok': return `57${digits(next, 16)}`
    case 'temu': return `PO-211-${digits(next, 14)}`
  }
}
