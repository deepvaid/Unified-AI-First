import { watch } from 'vue'
import { useToast } from '@/composables/useToast'
import { browserStorage } from '@/stores/demoKeep'
import { useAccountsStore } from '@/stores/useAccounts'
import { changedRows, marketingKey, readKept, withKeptRows, writeKept, type MarketingKind, type Row } from '@/marketing/storage'

// How the campaign, journey, email content and folder stores keep what they hold in the browser, per
// account (what is kept is pure, in src/marketing/storage.ts). A change is saved, another tab's change
// is taken over, and switching account brings up that account's own. The samples are the demo company's:
// an account someone signed up for has none, only what was made in it.

/** One warning for the page, however many saves fail after it. */
let warned = false

/** The number an id ends in: 107, or 1000 of "campaigns-1000". */
const numberOf = (row: Row): number => Number(String(row.id).match(/\d+$/)?.[0] ?? 0)

/**
 * - `samples` makes the sample rows afresh, dated from today.
 * - `read` gives the rows as they are now, `take` puts rows in place.
 *
 * Returns `nextId`, a number no row, sample or other account's row of this kind has, or had.
 */
export function keepPerAccount<T extends Row>(kind: MarketingKind, part: {
  samples: () => T[]
  isRow: (value: unknown) => value is T
  read: () => T[]
  take: (rows: T[]) => void
}): { nextId: () => number } {
  const accounts = useAccountsStore()
  let samples: T[] = []
  let known = ''
  let last = 0
  const changes = () => {
    last = Math.max(last, ...part.read().map(numberOf))
    return { ...changedRows(part.read(), samples), last }
  }

  const load = (accountId: string) => {
    // Kept apart from the rows in use, which are changed in place.
    samples = accounts.signedUp ? [] : part.samples()
    const kept = readKept(browserStorage(), kind, accountId)
    last = Math.max(last, kept.last ?? 0)
    part.take(withKeptRows(accounts.signedUp ? [] : part.samples(), kept, part.isRow))
    known = JSON.stringify(changes())
  }
  const keep = (accountId: string) => {
    const kept = changes()
    const current = JSON.stringify(kept)
    if (current === known) return
    known = current
    if (writeKept(browserStorage(), kind, accountId, kept) || warned) return
    warned = true
    useToast().warning('This browser can’t store any more, so what you make or change here will be gone after a refresh.', { title: 'Changes not kept' })
  }

  load(accounts.activeId)
  watch(part.read, () => keep(accounts.activeId), { deep: true })
  // Sync, so a change made just before the switch is saved for the account it was made in.
  watch(() => accounts.activeId, (next, previous) => {
    keep(previous)
    load(next)
  }, { flush: 'sync' })
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === marketingKey(kind, accounts.activeId)) load(accounts.activeId)
    })
  }

  return {
    nextId: () => 1 + Math.max(
      last,
      ...part.samples().map(numberOf),
      ...part.read().map(numberOf),
      ...accounts.accounts.flatMap((account) => {
        const kept = readKept(browserStorage(), kind, account.id)
        return [kept.last ?? 0, ...kept.rows.map(numberOf)]
      }),
    ),
  }
}
