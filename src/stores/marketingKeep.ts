import { watch } from 'vue'
import { useToast } from '@/composables/useToast'
import { browserStorage } from '@/stores/demoKeep'
import { useAccountsStore } from '@/stores/useAccounts'
import { changedRows, marketingKey, readKept, withKeptRows, writeKept, type MarketingKind, type Row } from '@/marketing/storage'

// How the campaign and journey stores keep what they hold in the browser, per account (what is kept is
// pure, in src/marketing/storage.ts). A change is saved, another tab's change is taken over, and
// switching account brings up that account's own campaigns and journeys.

/** One warning for the page, however many saves fail after it. */
let warned = false

/**
 * - `samples` makes the sample rows afresh, dated from today.
 * - `read` gives the rows as they are now, `take` puts rows in place.
 *
 * Returns `nextId`, a number no row, sample or other account's row of this kind has.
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
  const changes = () => changedRows(part.read(), samples)

  const load = (accountId: string) => {
    // Kept apart from the rows in use, which are changed in place.
    samples = part.samples()
    part.take(withKeptRows(part.samples(), readKept(browserStorage(), kind, accountId), part.isRow))
    known = JSON.stringify(changes())
  }
  const keep = (accountId: string) => {
    const kept = changes()
    const current = JSON.stringify(kept)
    if (current === known) return
    known = current
    if (writeKept(browserStorage(), kind, accountId, kept) || warned) return
    warned = true
    useToast().warning('This browser can’t store any more, so campaigns and journeys you make or change will be gone after a refresh.', { title: 'Changes not kept' })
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
      0,
      ...samples.map((row) => row.id),
      ...part.read().map((row) => row.id),
      ...accounts.accounts.flatMap((account) => readKept(browserStorage(), kind, account.id).rows.map((row) => row.id)),
    ),
  }
}
