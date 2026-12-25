// Whether a pinned product can still do its job, what to put in its place, and what a pinning rule's
// earlier saves held. Shoppers never get a pin that does not work; the merchant decides what becomes
// of it. Pure — tests/merchandising/pinHealth.test.ts.

export type PinIssue = 'deleted' | 'not_in_search' | 'sold_out' | 'left'

export interface PinnedProduct {
  /** Absent: the store no longer has it. */
  product?: { sellable: boolean }
  inSearch: boolean
  /** Whether the collection (or the query's results) still holds it. */
  belongs: boolean
}

export function pinIssueOf({ product, inSearch, belongs }: PinnedProduct): PinIssue | null {
  if (!product) return 'deleted'
  if (!inSearch) return 'not_in_search'
  if (!product.sellable) return 'sold_out'
  return belongs ? null : 'left'
}

export const PIN_ISSUE_TEXT: Record<PinIssue, string> = {
  deleted: 'No longer in the store',
  not_in_search: 'Missing from search; pinned again once it is back',
  sold_out: 'Sold out; pinned again once it is in stock',
  left: 'No longer in this collection',
}

/** The product to pin instead: the most popular one of `candidates` (those that can be sold) that is not pinned yet. */
export function replacementFor<T extends { id: string; popularity: number }>(candidates: T[], pinned: readonly string[]): T | undefined {
  return candidates.filter((p) => !pinned.includes(p.id)).sort((a, b) => b.popularity - a.popularity)[0]
}

/** One save of a pinning rule. */
export interface PinVersion {
  /** When, as the page writes it. */
  at: string
  /** Who; absent for what was there before saves were kept. */
  by?: string
  pinnedProductIds: string[]
}

const KEPT_VERSIONS = 10

/** The rule's versions after a save, newest first. The first save also keeps what was there before it. */
export function withVersion(history: PinVersion[] | undefined, before: PinVersion, saved: PinVersion): PinVersion[] {
  const earlier = history?.length ? history : before.pinnedProductIds.length ? [before] : []
  return [saved, ...earlier].slice(0, KEPT_VERSIONS)
}

/** What a version changed against the one before it, in words. */
export function changeText(version: PinVersion, previous?: PinVersion): string {
  const now = version.pinnedProductIds
  if (!previous) return `${now.length} pinned`
  const then = previous.pinnedProductIds
  const added = now.filter((id) => !then.includes(id)).length
  const removed = then.filter((id) => !now.includes(id)).length
  const parts = [added ? `${added} added` : '', removed ? `${removed} removed` : ''].filter(Boolean)
  if (parts.length) return parts.join(', ')
  return now.some((id, index) => id !== then[index]) ? 'New order' : 'No change'
}
