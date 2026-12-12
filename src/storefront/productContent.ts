// What a product page tells a shopper beyond the description, for a health and
// supplements store (Vitaheal): the supplement facts panel, the questions a product
// answers, the claim badges it carries and its reviews. Every field of a product is
// optional, so the other demo stores' products are untouched. Below the types are the
// few rules a page and a card read them with: how a rating is said and drawn, which
// badges show, how a review is dated, and what a kit holds and saves. The rows that
// show the rest are in productPage.ts; the Vitaheal seed is in vitahealDemo.ts. Pure
// rules: no Vue, no Pinia, no `@/` imports, so `npm run test:storefront` runs them in Node.

import { money, parseDecimal } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'

/** One line of a supplement facts panel. */
export interface SupplementFactRow {
  /** As the label names it: "Magnesium (as magnesium bisglycinate)". */
  ingredient: string
  /** Per serving: "200 mg". */
  amount: string
  /** Percent of the Daily Value per serving ("48%"), or "†" where none is established, as the footnote says. Absent: none printed. */
  dailyValue?: string
}

/** A supplement's facts panel, as its US label prints it. */
export interface SupplementFacts {
  /** "1 scoop (6 g)". */
  servingSize: string
  /** "30", or "30 per box". */
  servingsPerContainer: string
  /** In label order. */
  rows: SupplementFactRow[]
  /** Under the panel: "† Daily Value not established." */
  footnote: string
}

/** One question a product page answers. */
export interface FaqEntry {
  question: string
  answer: string
}

/**
 * A claim a store's products may carry ("Vegan", "Third-party tested"). The store
 * lists its badges once (`StorefrontChrome.claimBadges`); a product names the ones
 * that apply to it by id (`ProductDetail.claimBadges`).
 */
export interface ClaimBadge {
  /** How a product names it, and its section's anchor on the store's quality page: "vegan". */
  id: string
  /** "Vegan". */
  label: string
  /** Its section of the store's quality page: "/page/quality#vegan". */
  href: string
  /** What the claim means, in one line, as the quality page says it (the product page's Quality and testing row). */
  note?: string
}

/** A product's star rating. */
export interface ProductRating {
  /** Out of 5, to one decimal: 4.7. */
  average: number
  /** How many reviews it is from. */
  count: number
}

/** A review shown on a product page. Seeded and display-only. */
export interface ProductReview {
  /** First name and initial: "Maya R." */
  author: string
  /** Whole stars, 1 to 5. */
  rating: number
  /** "YYYY-MM-DD". */
  date: string
  title: string
  text: string
}

/**
 * The product's own story, for its page's "explained" section (`product-story`): a
 * heading and a paragraph about the formula and the routine. Never a health claim the
 * label does not make.
 */
export interface ProductStory {
  title: string
  body: string
}

/** One reason to choose a product, for its page's benefit pillars: an icon (a Lucide name), a title and a line. */
export interface ProductBenefit {
  icon: string
  title: string
  text: string
}

/** One ingredient as its card on the product page shows it, read off the facts panel. */
export interface IngredientCard {
  /** "Magnesium". */
  name: string
  /** The form the label names in brackets, as a line: "As magnesium bisglycinate". Empty when it names none. */
  form: string
  /** Per serving: "200 mg". */
  amount: string
  /** "48% Daily Value"; empty where none is established. */
  dailyValue: string
}

/** The nutrition lines a facts panel opens with, which are not ingredients: they get no card. */
const NUTRITION_LINES = new Set(['calories', 'total fat', 'saturated fat', 'trans fat', 'cholesterol', 'total carbohydrate', 'dietary fiber', 'total sugars', 'added sugars', 'protein'])

/**
 * A supplement's ingredients as cards, in label order, from its facts panel: the name
 * and the form in brackets apart ("Magnesium (as magnesium bisglycinate)" is Magnesium,
 * "As magnesium bisglycinate"), the amount per serving, and the Daily Value where one
 * is established ("†" is none). The panel's nutrition lines (Calories, Total Fat,
 * Protein…) are not ingredients and get no card. Empty without a panel.
 */
export function ingredientCards(facts: SupplementFacts | undefined): IngredientCard[] {
  return (facts?.rows ?? []).filter((row) => !NUTRITION_LINES.has(row.ingredient.trim().toLowerCase())).map((row) => {
    const match = /^(.*?)\s*\((.+)\)\s*$/.exec(row.ingredient.trim())
    const name = (match?.[1] ?? row.ingredient).trim()
    const form = match?.[2]?.trim() ?? ''
    const value = row.dailyValue?.trim() ?? ''
    return {
      name,
      form: form ? form.charAt(0).toUpperCase() + form.slice(1) : '',
      amount: row.amount,
      dailyValue: value && value !== '†' ? `${value} Daily Value` : '',
    }
  })
}

// ── Ratings ──────────────────────────────────────────────────────────────────

/** How one of the five stars is drawn. */
export type StarFill = 'full' | 'half' | 'empty'

/** The five stars for an average, to the nearest half star: 4.7 is four and a half. */
export function ratingStars(average: number): StarFill[] {
  const halves = Math.round(Math.min(5, Math.max(0, average)) * 2)
  return [0, 1, 2, 3, 4].map((i) => (halves >= (i + 1) * 2 ? 'full' : halves === i * 2 + 1 ? 'half' : 'empty'))
}

/** "312 reviews", "1 review", "1,204 reviews". */
export function reviewCountText(count: number): string {
  return `${count.toLocaleString('en-US')} ${count === 1 ? 'review' : 'reviews'}`
}

/**
 * What the stars say to someone who cannot see them: "4.7 out of 5 stars, 312
 * reviews", or "5 out of 5 stars" for one review's own rating.
 */
export function ratingLabel(average: number, count?: number): string {
  const stars = `${Number.isInteger(average) ? average : average.toFixed(1)} out of 5 stars`
  return count === undefined ? stars : `${stars}, ${reviewCountText(count)}`
}

/** A review's day as a US store writes it: "2026-11-09" is "Nov 9, 2026". */
export function reviewDateLabel(date: string): string {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

// ── Claim badges ─────────────────────────────────────────────────────────────

/** How many of its badges a product card shows. The product page shows them all. */
export const CARD_CLAIM_BADGES = 2

/** The store's badges a product names (`ids`), in the store's order; an id the store does not list is left out. */
export function claimBadgesFor(store: readonly ClaimBadge[] | undefined, ids: readonly string[] | undefined): ClaimBadge[] {
  if (!ids?.length) return []
  return (store ?? []).filter((badge) => ids.includes(badge.id))
}

/** The badges a product card shows: its first two, in the store's order. */
export function cardClaimBadges(store: readonly ClaimBadge[] | undefined, ids: readonly string[] | undefined): ClaimBadge[] {
  return claimBadgesFor(store, ids).slice(0, CARD_CLAIM_BADGES)
}

// ── Kits ─────────────────────────────────────────────────────────────────────

/** One part of a kit (a starter kit), as the product keeps it (`Product.components`). */
export interface KitPart {
  name: string
  qty: number
  /** One of it on its own, as a decimal string: "39.99". */
  price: string
}

/** How many parts a card names before "and 2 more". */
const CARD_KIT_PARTS = 3

/** A part as a kit lists it: "Unwind", or "2 × Clear Focus". */
export function kitPartLabel(part: Pick<KitPart, 'name' | 'qty'>): string {
  return part.qty > 1 ? `${part.qty} × ${part.name}` : part.name
}

/** What a kit's card says it holds: "Includes Unwind and 2 × Clear Focus"; past three parts, "… and 2 more". Empty without parts. */
export function kitContentsLine(parts: readonly Pick<KitPart, 'name' | 'qty'>[]): string {
  if (!parts.length) return ''
  const shown = parts.slice(0, CARD_KIT_PARTS).map(kitPartLabel)
  const more = parts.length - shown.length
  const names = more ? [...shown, `${more} more`] : shown
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
  return `Includes ${list}`
}

/**
 * What a kit saves against buying its parts one by one: the parts' prices times
 * their quantities, less the kit's price. Null when that is nothing, or when a part
 * has no price to add up.
 */
export function kitSaving(parts: readonly KitPart[], kitPrice: Money): Money | null {
  if (!parts.length) return null
  let total = 0
  for (const part of parts) {
    const price = parseDecimal(part.price, kitPrice.currency)
    if (!price || !(part.qty > 0)) return null
    total += price.amount * part.qty
  }
  return total > kitPrice.amount ? money(total - kitPrice.amount, kitPrice.currency) : null
}
