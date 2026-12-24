// What applying a product draft writes into the form. Pure — unit-tested under `node --test`
// (tests/davinci-catalog/draftFields.test.ts).
//
// Apply used to write every drafted field over whatever was there and leave the rest: a small change to a draft
// undid the title and sizes the merchant had changed by hand, and a mug applied after a shoe kept its sizes and price.

import type { CatalogDraft, CatalogFieldKey } from '../composables/useCatalogGenerator.ts'

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? '') === JSON.stringify(b ?? '')

export interface DraftFill {
  /** The fields to write. */
  set: CatalogDraft
  /** Fields the last draft filled that this one, for another product, leaves blank. */
  clear: CatalogFieldKey[]
}

/**
 * `wrote` is what Da Vinci last put in this form, and `form` what it holds now. For the same product, a field the
 * merchant has changed since keeps their value, unless this draft changes it too. Another product starts clean.
 * `sameProduct`: the draft came from changing the one before. A new title alone does not make it another
 * product: "make it for women" changes the title too.
 */
export function fieldsToFill(draft: CatalogDraft, wrote: CatalogDraft | null, form: CatalogDraft, sameProduct = same(draft.title, wrote?.title)): DraftFill {
  if (!wrote) return { set: draft, clear: [] }
  const keys = Object.keys(draft) as CatalogFieldKey[]
  const gone = (Object.keys(wrote) as CatalogFieldKey[]).filter((key) => draft[key] === undefined && wrote[key] !== undefined)
  if (!sameProduct) return { set: draft, clear: gone }
  const set: CatalogDraft = {}
  for (const key of keys) {
    const byHand = !same(form[key], wrote[key])
    if (!byHand || !same(draft[key], wrote[key])) Object.assign(set, { [key]: draft[key] })
  }
  return { set, clear: gone.filter((key) => same(form[key], wrote[key])) }
}
