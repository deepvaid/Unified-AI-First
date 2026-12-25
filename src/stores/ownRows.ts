import { toRaw, watch, type Ref } from 'vue'
import { slotAt, type DemoSlot } from '@/storefront/demoStorage'
import { browserStorage, warnNotKept } from '@/stores/demoKeep'
import { useAccountsStore } from '@/stores/useAccounts'

// The lists a store states once (contact lists, tags, forms, coupons) are the demo company's, and every
// account that came with the prototype shows them. An account someone signed up for has lists of its own:
// empty at first, then what was made in it, kept in the browser under `mp.own.<name>.v1:<accountId>`.
//
// The store's own refs change hands when the account on screen changes, so a page, a menu or Da Vinci that
// reads them needs no rule. For rows that belong to a store or an order (products, orders, subscriptions),
// which other accounts' stores add to in the background, use useAccountRecords instead.

type Rows = Record<string, unknown[]>

const isRow = (value: unknown) => typeof value === 'string' || (typeof value === 'object' && value !== null && !Array.isArray(value))

/**
 * Call it once, at the end of a store's setup, with every list that is the account's.
 *
 * `start` gives the rows a new account has from the first day (a default an account cannot be without);
 * a list it does not name starts empty.
 */
export function keepOwnRows<T extends Rows>(name: string, lists: { [K in keyof T]: Ref<T[K]> }, start: (accountId: string) => Partial<NoInfer<T>> = () => ({})): void {
  const accounts = useAccountsStore()
  const names = Object.keys(lists) as (keyof T)[]
  const isKept = (value: unknown): value is Partial<T> => typeof value === 'object' && value !== null
    && names.every((key) => { const rows = (value as Partial<Rows>)[key as string]; return rows === undefined || (Array.isArray(rows) && rows.every(isRow)) })
  const isOwn = (accountId: string) => !!accounts.accounts.find((account) => account.id === accountId)?.owner
  const slotOf = (accountId: string): DemoSlot<Partial<T>> => slotAt(`mp.own.${name}.v1:${accountId}`, browserStorage(), isKept)
  const read = () => Object.fromEntries(names.map((key) => [key, lists[key].value])) as unknown as T
  const put = (rows: Partial<T>) => { for (const key of names) lists[key].value = rows[key] ?? ([] as unknown[] as T[keyof T]) }

  /** The demo company's rows, while an account of someone's own is on screen. */
  let demo: T | null = null
  let known = ''

  const bringUp = (accountId: string) => {
    if (isOwn(accountId)) {
      demo ??= Object.fromEntries(names.map((key) => [key, toRaw(lists[key].value)])) as unknown as T
      put({ ...start(accountId), ...slotOf(accountId).load() })
      known = JSON.stringify(read())
    } else if (demo) {
      put(demo)
      demo = null
    }
  }
  const keep = (accountId: string) => {
    if (!demo) return
    const current = JSON.stringify(read())
    if (current === known) return
    known = current
    if (!slotOf(accountId).save(read())) warnNotKept()
  }

  bringUp(accounts.activeId)
  watch(() => (isOwn(accounts.activeId) ? read() : null), () => keep(accounts.activeId), { deep: true })
  // Sync, so a change made just before the switch is saved for the account it was made in.
  watch(() => accounts.activeId, (next, previous) => {
    keep(previous)
    bringUp(next)
  }, { flush: 'sync' })
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (demo && event.key === slotOf(accounts.activeId).key) bringUp(accounts.activeId)
    })
  }
}
