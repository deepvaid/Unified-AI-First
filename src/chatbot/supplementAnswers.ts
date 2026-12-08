/**
 * A supplement's answers in the store assistant: what is in a product and how to take
 * or use it, read from the product's own facts panel, other ingredients and directions
 * (src/storefront/productContent.ts), as its page lists them. The label's words, never
 * advice: a health question has already had the profile's careful answer before this
 * is asked. A product without those fields is left to the other answers, so a store
 * whose products carry none answers exactly as it did.
 *
 * Pure, with relative `.ts` imports only, so `npm run test:chatbot` runs it in Node.
 */

import { supplementFactsOf } from '../storefront/productPage.ts'
import { productsNamed, subjectOf } from './clothingAnswers.ts'
import type { AssistantContext, AssistantProduct, AssistantReply } from './storeAssistant.ts'

/** "What's in Unwind?", "What are the ingredients?", "Does it contain sugar?" */
const CONTENTS = /\b(what(['’]?s| is| are) in(side)?|ingredients?|contain\w*|made (of|from|with)|what goes in(to)?)\b/
/** "How do I take Clear Focus?", "How much Collagen+ should I use?", "When should I take it?" */
const DIRECTIONS = /\b(how (do|should|can|would) (i|you|we) (take|use|mix|drink|have)|how (much|many|often)\b.{0,40}?\b(should|do|can|would) i (take|use|mix|drink|have)|how to (take|use|mix|drink)|directions?|dosage|doses?|serving size|when (should|do|can) i (take|use|drink|have))\b/

export interface SupplementTurn {
  replies: AssistantReply[]
  /** The product the answer was about, so "and how do I take it?" needs no name. */
  productId: number
}

/** A question that points at the product in hand without naming it: "it", "this", or a word only a label answers. */
const ABOUT_IT = /\b(it|this|that|them|these|those|ingredients?|contain\w*|dosage|doses?|serving size|directions?)\b/
/** A question about the range or a plan, not the product in hand: "Which of your products contain…?", "What does the 3-month plan contain?" */
const NOT_ONE_PRODUCT = /\b(which|any(thing)?|something|products|do you (have|sell)|plans?)\b/

/** "Which of your products contains magnesium?": a name said after "contains" or "with" is an ingredient asked about, not the product Magnesium. */
function asIngredient(text: string, name: string): boolean {
  const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\b(contain\\w*|with(out)?|free of)\\s+(any\\s+)?${escaped}\\b`).test(text)
}

/**
 * The product a question is about: the one whose whole name it says ("Balance", not
 * "Balance Refill", which shares the word), else the one it names, else the one the
 * last answer or the shopper's page is about, when the question points at it ("How do
 * I take it?", not "How do I use a gift card?" or "Which of your products contain magnesium?").
 */
function productAsked(message: string, ctx: AssistantContext, previous?: number): AssistantProduct | undefined {
  const text = message.toLowerCase()
  const named = productsNamed(message, ctx.products).filter((product) => !asIngredient(text, product.name))
  const whole = named.filter((product) => text.includes(product.name.toLowerCase()))
  if (whole.length === 1) return whole[0]
  // "What does the 3-month plan contain?" is about the plan, even though "plan" is close to "Plant Protein".
  if (!whole.length && /\bplans?\b/.test(text)) return undefined
  if (!named.length && (!ABOUT_IT.test(text) || NOT_ONE_PRODUCT.test(text))) return undefined
  return subjectOf(message, ctx, previous).product
}

/** "One serving of Unwind, 1 scoop (6 g), has: Glycine 3 g, … Other ingredients: …", or null when its page lists neither. */
function contentsOf(product: AssistantProduct): string | null {
  const facts = supplementFactsOf(product.supplementFacts)
  const other = product.ingredients?.trim()
  if (!facts) return other ? `${product.name}: ${other}` : null
  const serving = `One serving of ${product.name}, ${facts.servingSize}, has: ${facts.rows.map((row) => `${row.ingredient} ${row.amount}`).join(', ')}.`
  return other ? `${serving} Other ingredients: ${other}` : serving
}

/** What is in a product and how to take it, when the message asks and the product's page says; null otherwise. */
export function supplementAnswer(message: string, ctx: AssistantContext, previous?: number): SupplementTurn | null {
  const text = message.toLowerCase()
  const asksContents = CONTENTS.test(text)
  const asksDirections = DIRECTIONS.test(text)
  if (!asksContents && !asksDirections) return null
  const product = productAsked(message, ctx, previous)
  if (!product) return null
  const directions = product.directions?.trim()
  const said = [
    asksContents ? contentsOf(product) : null,
    asksDirections && directions ? `How to use ${product.name}: ${directions}` : null,
  ].filter((line): line is string => !!line)
  if (!said.length) return null
  return {
    replies: [{
      kind: 'text',
      topic: 'Product advice',
      text: said.join(' '),
      ...(product.url ? { link: { label: `See ${product.name}`, href: product.url } } : {}),
    }],
    productId: product.id,
  }
}
