// Whether a pinned product can still do its job, what to put in its place, and what a pinning rule's
// earlier saves held. Shoppers never get a pin that does not work; the merchant decides what becomes
// of it. Pure — tests/merchandising/pinHealth.test.ts.

export type PinIssue = 'deleted' | 'blacklisted' | 'not_in_search' | 'sold_out' | 'left'

export interface PinnedProduct {
  /** Absent: the store no longer has it. */
  product?: { sellable: boolean }
  inSearch: boolean
  /** Kept out of search by the merchant's own blacklist; a collection still shows it. */
  blacklisted?: boolean
  /** Whether the collection (or the query's results) still holds it. */
  belongs: boolean
}

export function pinIssueOf({ product, inSearch, blacklisted, belongs }: PinnedProduct): PinIssue | null {
  if (!product) return 'deleted'
  if (blacklisted) return 'blacklisted'
  if (!inSearch) return 'not_in_search'
  if (!product.sellable) return 'sold_out'
  return belongs ? null : 'left'
}

export const PIN_ISSUE_TEXT: Record<PinIssue, string> = {
  deleted: 'No longer in the store',
  blacklisted: 'Blacklisted, so search never shows it',
  not_in_search: 'Missing from search; pinned again once it is back',
  sold_out: 'Sold out; pinned again once it is in stock',
  left: 'No longer in this collection',
}

/** The product to pin instead: the most popular one of `candidates` (those that can be sold) that is not pinned yet. */
export function replacementFor<T extends { id: string; popularity: number }>(candidates: T[], pinned: readonly string[]): T | undefined {
  return candidates.filter((p) => !pinned.includes(p.id)).sort((a, b) => b.popularity - a.popularity)[0]
}

/**
 * The pinned order with one product moved to another's place: after it when it comes from above, before it
 * when it comes from below. By id, as a pin whose product is gone is not on screen: it keeps its place.
 */
export function movedTo(pinned: readonly string[], id: string, target: string): string[] {
  const from = pinned.indexOf(id)
  const to = pinned.indexOf(target)
  if (from < 0 || to < 0 || from === to) return [...pinned]
  const next = pinned.filter((other) => other !== id)
  next.splice(next.indexOf(target) + (from < to ? 1 : 0), 0, id)
  return next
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
