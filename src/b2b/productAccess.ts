// Which products a company sees. A store can keep some for its dealers, or show a company only what was agreed with it.
// Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).
//
// Who a rule is for is chosen as for a price list (whoFor.ts). A product somebody may not see is not in any list, not in
// search and not on its own page: a link to it says it is not found, never that it is for somebody else.

import { isChosen, isForCompany } from './whoFor.ts'
import type { KeptAudience } from './whoFor.ts'
import type { PriceShopper } from './pricing.ts'

/** `private`: nobody else sees these products. `only`: they see nothing but these products. */
export type AccessMode = 'private' | 'only'
export interface AccessRule extends KeptAudience {
  id: number
  title: string
  mode: AccessMode
  productIds: number[]
  /** Every product in one of these, also one added later. */
  collections: string[]
  status: 'Active' | 'Draft'
}

interface Seen { id: number; collections: readonly string[] }
export const inRule = (rule: Pick<AccessRule, 'productIds' | 'collections'>, product: Seen): boolean => rule.productIds.includes(product.id) || product.collections.some((name) => rule.collections.includes(name))

/** Whether a shopper is one of those a rule was made for. Customers by name count where the plan has them. */
export const isInAudience = (rule: KeptAudience, shopper: PriceShopper, byCustomer = true): boolean =>
  (byCustomer && isChosen(rule.customers ?? [], shopper.email)) || isForCompany(rule.companies, shopper.companies) || (!!shopper.group && rule.audienceAttribute === 'Customer Group' && rule.audienceOperator === 'Equal' && rule.audienceValue === shopper.group)

/** The products a shopper sees. With no rule on, everybody sees them all. */
export function visibleTo<T extends Seen>(products: readonly T[], rules: readonly AccessRule[], shopper: PriceShopper, byCustomer = true): T[] {
  const on = rules.filter(({ status }) => status === 'Active')
  if (!on.length) return [...products]
  const mine = on.filter((rule) => isInAudience(rule, shopper, byCustomer))
  const only = mine.some(({ mode }) => mode === 'only')
  return products.filter((product) => {
    // What was made for them, they see. Shown only some products, they see nothing else.
    if (mine.some((rule) => inRule(rule, product))) return true
    return !only && !on.some((rule) => rule.mode === 'private' && inRule(rule, product))
  })
}

/** What is missing before a rule can be kept. */
export function accessProblems({ title, mode, productIds, collections }: Pick<AccessRule, 'title' | 'mode' | 'productIds' | 'collections'>, nobody: string): Partial<Record<'title' | 'products' | 'who', string>> {
  return {
    ...(title.trim() ? {} : { title: 'Give it a name your team knows.' }),
    ...(productIds.length || collections.length ? {} : { products: mode === 'private' ? 'Choose the products to keep for them.' : 'Choose the products they see.' }),
    ...(nobody ? { who: nobody } : {}),
  }
}

export const isAccessRules = (value: unknown): value is AccessRule[] => Array.isArray(value) && value.every((one: Partial<AccessRule> | null) => !!one && typeof one.id === 'number' && typeof one.title === 'string'
  && (one.mode === 'private' || one.mode === 'only') && (one.status === 'Active' || one.status === 'Draft') && Array.isArray(one.productIds) && one.productIds.every((id) => typeof id === 'number')
  && Array.isArray(one.collections) && one.collections.every((name) => typeof name === 'string') && typeof one.audienceValue === 'string')
