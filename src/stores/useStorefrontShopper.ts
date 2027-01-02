import { useTradeReplay } from './useTradeReplay'
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

// Who is signed in on a storefront, one shopper per store. Like the cart it lives
// for the browser tab (sessionStorage). Sign-in is mocked: the account page asks
// for an email and a code and accepts any six digits; a checkout signs its shopper in.

const KEY = 'mp.storefront.shopper.v1'

const COMPANY_KEY = 'mp.storefront.company.v1'
const LAST_KEY = 'mp.storefront.last-company.v1'

function readMap(storage: Storage | undefined, key: string): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(key) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}
function keepMap(storage: Storage | undefined, key: string, value: Record<string, string>): void {
  try {
    storage?.setItem(key, JSON.stringify(value))
  } catch {
    // Storage blocked: the choice holds for this page view.
  }
}

export const useStorefrontShopperStore = defineStore('storefrontShopper', () => {
  const replay = useTradeReplay()
  const previewing = (id: string) => replay.apps && replay.channel === id
  const emails = ref<Record<string, string>>(readMap(globalThis.sessionStorage, KEY))
  const last = ref<Record<string, string>>(readMap(globalThis.localStorage, LAST_KEY))

  watch(emails, (value) => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(value))
    } catch {
      // Storage blocked: the shopper stays signed in for this page view.
    }
  }, { deep: true })

  /** The signed-in shopper's email on a store, or null. */
  function emailFor(channelId: string): string | null {
    if (previewing(channelId)) return replay.email
    return emails.value[channelId] ?? null
  }

  function signIn(channelId: string, email: string): void {
    if (previewing(channelId)) {
      replay.email = email
      return
    }
    const next = email.trim().toLowerCase()
    if (emails.value[channelId] !== next) delete companies.value[channelId]
    emails.value[channelId] = next
  }

  function signOut(channelId: string): void {
    if (previewing(channelId)) {
      replay.email = null
      return
    }
    delete emails.value[channelId]
    delete companies.value[channelId]
    keepMap(globalThis.sessionStorage, COMPANY_KEY, companies.value)
  }

  // ── Who a business buyer buys for ──
  // One login can buy for several companies. The choice is this tab's, so two tabs can buy for two companies; the
  // browser remembers the last one for the next sign-in.
  const companies = ref<Record<string, string>>(readMap(globalThis.sessionStorage, COMPANY_KEY))
  const lastKey = (channelId: string): string => `${channelId}:${emailFor(channelId) ?? ''}`

  /** The company chosen on a store: here, else the last time. Undefined before the first choice. */
  function companyFor(channelId: string): string | undefined {
    return companies.value[channelId] ?? last.value[lastKey(channelId)]
  }
  function chooseCompany(channelId: string, companyId: string): void {
    companies.value[channelId] = companyId
    last.value[lastKey(channelId)] = companyId
    keepMap(globalThis.sessionStorage, COMPANY_KEY, companies.value)
    keepMap(globalThis.localStorage, LAST_KEY, last.value)
  }

  return { emailFor, signIn, signOut, companyFor, chooseCompany }
})
