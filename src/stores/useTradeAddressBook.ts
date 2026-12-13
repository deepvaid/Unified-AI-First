import { defineStore } from 'pinia'
import { ref } from 'vue'
import { browserStorage } from '@/stores/demoKeep'
import { channelStoragePrefix } from '@/storefront/demoStorage'
import { isAddressList, withAdded, withUpdated, withUsed } from '@/storefront/addressBook'
import type { AddressInput, SavedAddress } from '@/storefront/addressBook'
import { TORQLINE_CHANNEL_ID, TORQLINE_TRADE_BUYER_EMAIL, torqlineTradeAddressBook, torqlineTradeBillingAddresses } from '@/storefront/torqlineDemo'
import { localDateKey } from '@/utils/localDate'

// A signed-in trade buyer's saved delivery addresses and billing addresses on a store
// (MCB-12397). Only a buyer with a seeded book has one: Northside Tire & Brake on
// Torqline. Its book starts from the seed; an address added, edited or used at
// checkout is kept in this browser under `<store prefix>trade-address-book.v1`, per
// buyer email, and "Restore original store" forgets it. The rules are pure, in
// src/storefront/addressBook.ts.

interface Seed {
  delivery: (today: string) => SavedAddress[]
  billing: () => SavedAddress[]
}

const SEEDS: Record<string, Record<string, Seed>> = {
  [TORQLINE_CHANNEL_ID]: {
    [TORQLINE_TRADE_BUYER_EMAIL]: { delivery: torqlineTradeAddressBook, billing: torqlineTradeBillingAddresses },
  },
}

const keyFor = (channelId: string): string => `${channelStoragePrefix(channelId)}trade-address-book.v1`

function load(channelId: string): Record<string, SavedAddress[]> {
  try {
    const raw = JSON.parse(browserStorage()?.getItem(keyFor(channelId)) ?? '{}') as unknown
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, SavedAddress[]] => isAddressList(e[1])))
  } catch {
    return {}
  }
}

export const useTradeAddressBookStore = defineStore('tradeAddressBook', () => {
  /** What this browser changed, by store and then buyer email. A store not in here follows its seed. */
  const saved = ref<Record<string, Record<string, SavedAddress[]>>>({})
  const seeded = new Map<string, SavedAddress[]>()
  /** What the browser held when the store was first read; a plain cache, so reading never writes state. */
  const stored = new Map<string, Record<string, SavedAddress[]>>()

  function seedOf(channelId: string, email: string): Seed | null {
    return SEEDS[channelId]?.[email.trim().toLowerCase()] ?? null
  }

  function savedFor(channelId: string): Record<string, SavedAddress[]> {
    const own = saved.value[channelId]
    if (own) return own
    if (!stored.has(channelId)) stored.set(channelId, load(channelId))
    return stored.get(channelId)!
  }

  /** The buyer's delivery addresses on the store, or null when the buyer has no address book there. */
  function deliveryBook(channelId: string, email: string): SavedAddress[] | null {
    const seed = seedOf(channelId, email)
    if (!seed) return null
    const own = savedFor(channelId)[email.toLowerCase()]
    if (own) return own
    const key = `${channelId}|${email.toLowerCase()}`
    if (!seeded.has(key)) seeded.set(key, seed.delivery(localDateKey(new Date())))
    return seeded.get(key)!
  }

  /** Where the buyer's invoices can go, the default first; null without an address book. */
  function billingAddresses(channelId: string, email: string): SavedAddress[] | null {
    return seedOf(channelId, email)?.billing() ?? null
  }

  function put(channelId: string, email: string, book: SavedAddress[]): void {
    const mine = { ...savedFor(channelId), [email.toLowerCase()]: book }
    saved.value = { ...saved.value, [channelId]: mine }
    try {
      browserStorage()?.setItem(keyFor(channelId), JSON.stringify(mine))
    } catch {
      // Storage blocked or full: the change lasts for this page view.
    }
  }

  /** Saves a new address to the book and returns it. */
  function add(channelId: string, email: string, input: AddressInput): SavedAddress {
    const id = `addr-new-${Date.now().toString(36)}`
    const book = withAdded(deliveryBook(channelId, email) ?? [], input, id, new Date().toISOString())
    put(channelId, email, book)
    return book[0]!
  }

  function update(channelId: string, email: string, id: string, input: AddressInput): void {
    put(channelId, email, withUpdated(deliveryBook(channelId, email) ?? [], id, input))
  }

  /** An order went to the address: it moves to the top of Recent. */
  function markUsed(channelId: string, email: string, id: string): void {
    const book = deliveryBook(channelId, email)
    if (book?.some((a) => a.id === id)) put(channelId, email, withUsed(book, id, new Date().toISOString()))
  }

  /** Forgets what this browser changed on the store: it was restored. */
  function clear(channelId: string): void {
    const { [channelId]: _, ...rest } = saved.value
    saved.value = rest
    stored.delete(channelId)
    for (const key of [...seeded.keys()]) if (key.startsWith(`${channelId}|`)) seeded.delete(key)
    try {
      browserStorage()?.removeItem(keyFor(channelId))
    } catch {
      // Nothing to forget.
    }
  }

  return { deliveryBook, billingAddresses, add, update, markUsed, clear }
})
