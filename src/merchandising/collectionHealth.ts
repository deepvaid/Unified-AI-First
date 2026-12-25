// Whether a collection here shows what the store's own collection does: what is wrong, in words, and
// the one press that puts it right. Pure — tests/merchandising/collectionHealth.test.ts.

/** What the store's platform (Shopify) has for a synced collection, where that is not what is here. */
export interface OnPlatform {
  products?: string[]
  pageUrl?: string
  /** The kind of condition it is made with that does not come over: "metafield conditions". */
  unsupported?: string
}

export interface CheckedCollection {
  status: 'active' | 'inactive'
  filterType: 'manual' | 'synced'
  /** The address it is shown at. */
  pageUrl: string
  /** The products it is set to hold here, those missing from search among them. */
  held: string[]
  /** The ones of them that are in search. */
  shown: string[]
  onPlatform?: OnPlatform
}

export type CollectionIssue =
  | { kind: 'unsupported'; what: string }
  | { kind: 'moved'; to: string }
  | { kind: 'differs'; add: string[]; remove: string[] }
  | { kind: 'not_in_search'; products: string[] }
  | { kind: 'empty' }

/** What needs a look, the most telling first. A collection that is turned off, or made here, has less to go wrong. */
export function collectionIssues(collection: CheckedCollection): CollectionIssue[] {
  if (collection.status === 'inactive') return []
  const { held, shown, onPlatform } = collection
  const issues: CollectionIssue[] = []
  if (collection.filterType === 'synced' && onPlatform) {
    if (onPlatform.unsupported) issues.push({ kind: 'unsupported', what: onPlatform.unsupported })
    if (onPlatform.pageUrl && onPlatform.pageUrl !== collection.pageUrl) issues.push({ kind: 'moved', to: onPlatform.pageUrl })
    const theirs = onPlatform.products
    const add = theirs?.filter((id) => !held.includes(id)) ?? []
    const remove = theirs ? held.filter((id) => !theirs.includes(id)) : []
    if (add.length || remove.length) issues.push({ kind: 'differs', add, remove })
  }
  const waiting = held.filter((id) => !shown.includes(id))
  if (waiting.length) issues.push({ kind: 'not_in_search', products: waiting })
  if (!shown.length && !issues.length) issues.push({ kind: 'empty' })
  return issues
}

/** Whether it is the collection that needs a look: products missing from search are a matter of the store's sync, said there. */
export const isItsOwn = (issue: CollectionIssue): boolean => issue.kind !== 'not_in_search'

const some = (count: number): string => `${count} ${count === 1 ? 'product' : 'products'}`

/** An issue in words: a line for the list, a sentence for the collection's page, and the press. */
export function issueText(issue: CollectionIssue, platform: string): { short: string; title: string; text: string; action: string } {
  switch (issue.kind) {
    case 'unsupported': return {
      short: `Uses ${issue.what}, which do not sync yet`,
      title: `${platform}’s ${issue.what} do not sync yet`,
      text: `Changes made to this collection in ${platform} do not reach it here. Keep the products it has now; ${platform} no longer changes them.`,
      action: 'Keep these products',
    }
    case 'moved': return {
      short: `Has a new address in ${platform}`,
      title: `${platform} shows this collection at a new address`,
      text: `It is at /${issue.to} now. Here it still has the old address.`,
      action: 'Use the new address',
    }
    case 'differs': {
      const parts = [issue.add.length ? `${some(issue.add.length)} to add` : '', issue.remove.length ? `${some(issue.remove.length)} to remove` : ''].filter(Boolean)
      return {
        short: `Differs from ${platform}: ${parts.join(', ')}`,
        title: `This collection is not what ${platform} has`,
        text: `It was changed in ${platform} and the change did not come over. Syncing again does not bring it.`,
        action: `Match ${platform}`,
      }
    }
    case 'not_in_search': return {
      short: `${some(issue.products.length)} missing from search`,
      title: `${some(issue.products.length)} of this collection ${issue.products.length === 1 ? 'is' : 'are'} missing from search`,
      text: `${issue.products.length === 1 ? 'It does' : 'They do'} not show in this collection until ${issue.products.length === 1 ? 'it is' : 'they are'} back in search.`,
      action: 'See product sync',
    }
    case 'empty': return {
      short: 'Has no products',
      title: 'This collection has no products',
      text: 'Nothing in the store fits this collection now. Turn it off until something does.',
      action: 'Turn it off',
    }
  }
}
