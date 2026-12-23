// The fields a merchandising rule or a recommendation filter tests, and the values each offers. The
// values are read from the store's own products, so a clothing store is never offered a scooter
// shop's categories. Pure — tests/merchandising/ruleFields.test.ts.

export interface RuleProduct {
  brand: string
  color: string
  /** Every colour the product comes in, when it has variants. Absent: `color`. */
  colors?: string[]
  size: string
  sizes?: string[]
  category: string
  tags: string[]
  compareAt?: number
}

export const RULE_FIELDS = ['Brand', 'Color', 'Size', 'Category', 'Tags', 'Discounted'] as const

/** The values of a product a condition on this field is compared with. */
export function productFieldValues(p: RuleProduct, field: string): string[] {
  switch (field) {
    case 'Brand': return [p.brand]
    case 'Color': return p.colors?.length ? p.colors : [p.color]
    case 'Size': return p.sizes?.length ? p.sizes : [p.size]
    case 'Category': return [p.category]
    case 'Tags': return p.tags
    case 'Discounted': return [p.compareAt ? 'Yes' : 'No']
    default: return []
  }
}

/** Whether a product is let through by a recommendation engine's Include and Exclude filters. */
export function passesFilters(p: RuleProduct, filters: { action: string; field: string; values: string[] }[]): boolean {
  return filters.every(({ action, field, values }) => {
    if (values.length === 0) return true
    const matches = productFieldValues(p, field).some((value) => values.includes(value))
    return action === 'include' ? matches : action === 'exclude' ? !matches : true
  })
}

/**
 * Each field with the values these products have for it, in the order the products give them.
 * A field none of them has a value for is left out.
 */
export function ruleFieldOptions(products: RuleProduct[]): Record<string, string[]> {
  const options: Record<string, string[]> = {}
  if (products.length === 0) return options
  for (const field of RULE_FIELDS) {
    const values = field === 'Discounted'
      ? ['Yes', 'No']
      : [...new Set(products.flatMap((p) => productFieldValues(p, field)).map((v) => v.trim()).filter(Boolean))]
    if (values.length > 0) options[field] = values
  }
  return options
}
