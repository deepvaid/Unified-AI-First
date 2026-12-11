// What the storytelling sections of the sections drawing draw: a product page's
// "explained" story, benefit pillars, ingredient cards and quotes (Vitaheal), and the
// same kinds on the home page, where they take the section's own blocks. A section that
// reads the product (`source: 'Product'`) and finds nothing for it draws nothing, so a
// refill or a product without a label never shows an empty band (bkm-build-prompt.md
// S4, decision 4). Pure rules: no Vue, no `@/` imports, so `npm run test:storefront`
// runs them in Node.

import { ingredientCards } from './productContent.ts'
import type { IngredientCard, ProductBenefit, ProductReview, ProductStory, SupplementFacts } from './productContent.ts'
import type { ThemeBlock, ThemeSection } from './themeSections.ts'

/** What these sections read off a product. */
export interface StoryProduct {
  name: string
  imageUrls?: string[]
  detail?: { story?: ProductStory; benefits?: ProductBenefit[]; supplementFacts?: SupplementFacts }
  reviews?: ProductReview[]
}

/** The word a section's text uses for the product's name: "Why {product}" reads "Why Unwind" on Unwind's page. */
export const PRODUCT_TOKEN = '{product}'

/** A section's text on a product page: `{product}` is the product's name. Without a product the token goes, with the space or comma beside it ("Why", "explained"). */
export function withProductName(text: string, name: string | undefined): string {
  if (!text.includes(PRODUCT_TOKEN)) return text
  if (name) return text.split(PRODUCT_TOKEN).join(name)
  return text.split(PRODUCT_TOKEN).join('').replace(/\s{2,}/g, ' ').replace(/\s+([,.!?:])/g, '$1').replace(/^[\s,.:;]+/, '').trim()
}

const str = (settings: ThemeBlock['settings'], key: string): string => {
  const value = settings[key]
  return typeof value === 'string' ? value.trim() : ''
}

/** Whether the section reads the product (its `source` is 'Product') rather than its own blocks. */
export function readsProduct(section: Pick<ThemeSection, 'settings'>): boolean {
  return section.settings.source === 'Product'
}

/** The story a product-story section tells, with its photo: the product's second photo, else its first. Null without a story. */
export function storyFor(product: StoryProduct | null): (ProductStory & { image: string }) | null {
  const story = product?.detail?.story
  if (!story?.title.trim() && !story?.body.trim()) return null
  return { title: story.title.trim(), body: story.body.trim(), image: product?.imageUrls?.[1] ?? product?.imageUrls?.[0] ?? '' }
}

/** The pillars a benefit-pillars section shows: the product's own, or the section's `feature` blocks. Three at most. */
export function benefitsFor(section: Pick<ThemeSection, 'settings' | 'blocks'>, product: StoryProduct | null): ProductBenefit[] {
  const found = readsProduct(section)
    ? (product?.detail?.benefits ?? [])
    : (section.blocks ?? []).filter((block) => block.kind === 'feature').map((block) => ({
        icon: str(block.settings, 'icon') || 'badge-check',
        title: str(block.settings, 'title'),
        text: str(block.settings, 'text'),
      }))
  return found.filter((benefit) => benefit.title || benefit.text).slice(0, 3)
}

/** The ingredient cards for a product, off its facts panel. */
export function ingredientsFor(product: StoryProduct | null): IngredientCard[] {
  return ingredientCards(product?.detail?.supplementFacts)
}

/** One quote in a testimonials section. */
export interface Quote {
  id: string
  text: string
  /** "Rachel M." */
  author: string
  /** "Unwind subscriber", or a review's title. */
  detail: string
  /** Whole stars, 1 to 5; 0 for none drawn. */
  rating: number
}

/**
 * The quotes a testimonials section shows, as many as its `count` (three when unset):
 * the product's reviews, newest first as seeded, or the section's `quote` blocks.
 */
export function quotesFor(section: Pick<ThemeSection, 'settings' | 'blocks'>, product: StoryProduct | null): Quote[] {
  const count = typeof section.settings.count === 'number' && section.settings.count > 0 ? section.settings.count : 3
  const found: Quote[] = readsProduct(section)
    ? (product?.reviews ?? []).map((review) => ({
        id: `${review.author} ${review.date}`,
        text: review.text,
        author: review.author,
        detail: review.title,
        rating: review.rating,
      }))
    : (section.blocks ?? []).filter((block) => block.kind === 'quote').map((block) => ({
        id: block.id,
        text: str(block.settings, 'text'),
        author: str(block.settings, 'author'),
        detail: str(block.settings, 'detail'),
        rating: typeof block.settings.rating === 'number' ? Math.min(5, Math.max(0, Math.round(block.settings.rating))) : 0,
      }))
  return found.filter((quote) => quote.text).slice(0, count)
}

/**
 * Whether a product template shows the product's reviews in a section of its own (a
 * shown testimonials section that reads the product), so the buy box does not show
 * them a second time under the photos.
 */
export function reviewsInSections(template: readonly Pick<ThemeSection, 'kind' | 'settings' | 'hidden'>[] | undefined): boolean {
  return (template ?? []).some((section) => section.kind === 'testimonials' && !section.hidden && readsProduct(section))
}

/** One row of a comparison table: what is compared, and what each column says. */
export interface ComparisonRow {
  id: string
  feature: string
  /** "Yes", "No" or a short value ("3 g"), for the store, then the two others. */
  values: [ours: string, first: string, second: string]
}

/** The rows a comparison-table section compares, from its `comparison-row` blocks; a row without a feature is left out. */
export function comparisonRows(section: Pick<ThemeSection, 'blocks'>): ComparisonRow[] {
  return (section.blocks ?? [])
    .filter((block) => block.kind === 'comparison-row')
    .map((block) => ({
      id: block.id,
      feature: str(block.settings, 'feature'),
      values: [str(block.settings, 'ours'), str(block.settings, 'first'), str(block.settings, 'second')] as ComparisonRow['values'],
    }))
    .filter((row) => row.feature)
}

/** How a comparison cell is drawn: a tick, a cross, or the words as they are. */
export function comparisonMark(value: string): 'yes' | 'no' | 'text' {
  const word = value.trim().toLowerCase()
  if (word === 'yes') return 'yes'
  if (word === 'no') return 'no'
  return 'text'
}
