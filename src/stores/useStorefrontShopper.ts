import { useTradeReplay } from './useTradeReplay'
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

// Who is signed in on a storefront, one shopper per store. Like the cart it lives
// for the browser tab (sessionStorage). Sign-in is mocked: the account page asks
// for an email and a code and accepts any six digits; a checkout signs its shopper in.

const KEY = 'mp.storefront.shopper.v1'

function read(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}

export const useStorefrontShopperStore = defineStore('storefrontShopper', () => {
  const replay = useTradeReplay()
  const previewing = (id: string) => replay.apps && replay.channel === id
  const emails = ref<Record<string, string>>(read())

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
    emails.value[channelId] = email.trim().toLowerCase()
  }

  function signOut(channelId: string): void {
    if (previewing(channelId)) {
      replay.email = null
      return
    }
    delete emails.value[channelId]
  }

  return { emailFor, signIn, signOut }
})
