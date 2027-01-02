// The lists a company's buyers save to order from again. Pure rules (`npm run test:b2b`). A list keeps products and
// quantities, never prices: it is always at today's.

export interface KeptLine { productId: number; variantId?: number; qty: number }
export interface SavedList {
  id: string
  companyId: string
  name: string
  /** Who made it, by the email they sign in with. */
  by: string
  byName: string
  /** Everybody who buys for the company has it. Else only who made it. */
  shared: boolean
  lines: KeptLine[]
  /** ISO date-times. */
  updatedAt: string
  usedAt?: string
}

/** A buyer's lists: their own and the company's shared ones, the one used last first. */
export const listsFor = (lists: readonly SavedList[], companyId: string, email: string): SavedList[] =>
  lists.filter((list) => list.companyId === companyId && (list.shared || list.by === email)).sort((a, b) => (b.usedAt ?? b.updatedAt).localeCompare(a.usedAt ?? a.updatedAt))

export function listNameProblem(lists: readonly SavedList[], companyId: string, name: string, id?: string): string {
  const wanted = name.trim().toLowerCase()
  if (!wanted) return 'Give the list a name.'
  return lists.some((list) => list.companyId === companyId && list.id !== id && list.name.toLowerCase() === wanted) ? 'There is a list with this name already.' : ''
}
export const sameLine = (a: Pick<KeptLine, 'productId' | 'variantId'>, b: Pick<KeptLine, 'productId' | 'variantId'>): boolean => a.productId === b.productId && a.variantId === b.variantId
export const isKeptLines = (value: unknown): value is KeptLine[] => Array.isArray(value) && value.every((line: Partial<KeptLine> | null) => !!line && typeof line.productId === 'number' && Number.isInteger(line.qty) && line.qty! > 0)
