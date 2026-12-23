import { watch } from 'vue'
import { useToast } from '@/composables/useToast'
import { useAccountsStore } from '@/stores/useAccounts'

// How the Service stores keep what they hold in the browser, per account (the record itself is pure, in
// src/service/storage.ts). A change is saved, another tab's change is taken over, and switching account
// brings up that account's own desk.

/** One warning for the page, however many saves fail after it. */
let warned = false

/**
 * - `state` is what is kept; a real change to it is saved.
 * - `load` puts what the account has kept in place, or the samples.
 * - `save` says false when the browser refused.
 *
 * Returns `reload`, for after the kept record was removed.
 */
export function keepPerAccount(part: {
  key: (accountId: string) => string
  state: () => unknown
  load: (accountId: string) => void
  save: (accountId: string) => boolean
}): { reload: () => void } {
  const accounts = useAccountsStore()
  let known = ''
  const load = (accountId: string) => {
    part.load(accountId)
    known = JSON.stringify(part.state())
  }
  const keep = (accountId: string) => {
    const current = JSON.stringify(part.state())
    if (current === known) return
    known = current
    if (part.save(accountId) || warned) return
    warned = true
    useToast().warning('This browser can’t store any more, so what you do in Service will be gone after a refresh.', { title: 'Changes not kept' })
  }

  load(accounts.activeId)
  watch(part.state, () => keep(accounts.activeId), { deep: true })
  // Sync, so a change made just before the switch is saved for the account it was made in.
  watch(() => accounts.activeId, (next, previous) => {
    keep(previous)
    load(next)
  }, { flush: 'sync' })
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === part.key(accounts.activeId)) load(accounts.activeId)
    })
  }
  return { reload: () => load(accounts.activeId) }
}
