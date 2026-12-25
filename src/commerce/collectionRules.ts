// Which products an automated collection's conditions let in (Products › Collections and its editor),
// so the list's count, its pictures and the editor's preview all come from one rule. Text is compared
// without regard to case; a condition still missing its value is left out, so a preview can follow
// the merchant as they type. Pure: tests/commerce/collectionRules.test.ts.

export interface CollectionCondition {
  field: string
  operator: string
  value: string
}

/** The fields these rules read from a product. A commerce `Product` satisfies it. */
export interface RuledProduct {
  name: string
  category: string
  vendor: string
  productType: string
  price: string | number
  detail?: { tag: string }
}

function textOf(product: RuledProduct, field: string): string {
  switch (field) {
    case 'Title': return product.name
    case 'Category': return product.category
    case 'Brand': return product.vendor
    case 'Product Type': return product.productType
    case 'Tags': return product.detail?.tag ?? ''
    default: return ''
  }
}

function meets(product: RuledProduct, { field, operator, value }: CollectionCondition): boolean {
  if (field === 'Price') {
    const price = Number(product.price)
    const amount = Number(value)
    if (operator === 'Greater than') return price > amount
    if (operator === 'Less than') return price < amount
    return price === amount
  }
  const text = textOf(product, field).toLowerCase()
  const wanted = value.trim().toLowerCase()
  if (operator === 'Does not contain') return !text.includes(wanted)
  if (operator === 'Starts with') return text.startsWith(wanted)
  if (operator === 'Ends with') return text.endsWith(wanted)
  return text.includes(wanted)
}

/** The conditions that say something: the ones with a value. */
export const filledConditions = (rules: readonly CollectionCondition[]): CollectionCondition[] => rules.filter((rule) => String(rule.value).trim() !== '')

/**
 * The conditions in one line, for the list: `Category contains “Scooters” and title contains “Folding”`,
 * `Title contains “Tyre” or “Tube”`. Two are spelled out, the rest counted.
 */
export function conditionsLine(rules: readonly CollectionCondition[], mode: 'all' | 'any'): string {
  const filled = filledConditions(rules)
  const joiner = mode === 'all' ? ' and ' : ' or '
  const said = filled.slice(0, 2).map(({ field, operator, value }, n, shown) => {
    const amount = field === 'Price' ? value : `“${value}”`
    const before = shown[n - 1]
    if (before?.field === field && before.operator === operator && operator !== 'Does not contain') return amount
    return `${n ? field.toLowerCase() : field} ${operator.toLowerCase()} ${amount}`
  })
  return said.join(joiner) + (filled.length > 2 ? `${joiner}${filled.length - 2} more` : '')
}

/** The products that meet all the conditions, or any of them. None while no condition has a value. */
export function productsMatching<T extends RuledProduct>(products: readonly T[], rules: readonly CollectionCondition[], mode: 'all' | 'any'): T[] {
  const filled = filledConditions(rules)
  if (!filled.length) return []
  return products.filter((product) => (mode === 'all' ? filled.every((rule) => meets(product, rule)) : filled.some((rule) => meets(product, rule))))
}
