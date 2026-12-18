import { defineStore } from 'pinia'
import { ref } from 'vue'
import { browserStorage } from '@/stores/demoKeep'
import { channelStoragePrefix } from '@/storefront/demoStorage'
import { asBilling, isAddress, isAddressList, withAdded, withUpdated, withUsed } from '@/storefront/addressBook'
import type { AddressInput, SavedAddress } from '@/storefront/addressBook'
import { sampleAddressBook, sampleBillingAddress } from '@/storefront/sampleAddressBooks'
import type { AddressBookOwner } from '@/storefront/sampleAddressBooks'
import { TORQLINE_CHANNEL_ID, TORQLINE_TRADE_BUYER_EMAIL, torqlineTradeAddressBook, torqlineTradeBillingAddress } from '@/storefront/torqlineDemo'
import { localDateKey } from '@/utils/localDate'

// The saved delivery addresses and the one billing address of a store's signed-in
// sample account (MCB-12397): its approved trade buyer where the store takes trade
// accounts, else its sample shopper. The checkout decides whose they are (an
// AddressBookOwner); every store's sample account has them. They start from a seed
// (Torqline's buyer has its own, every other account one from
// src/storefront/sampleAddressBooks.ts). A delivery address added or used at checkout,
// or edited in the account, is kept in this browser under `<store prefix>address-book.v1`,
// and the billing address edited at checkout or in the account under
// `<store prefix>billing-address.v1`, both per account email. Another tab's change is
// followed (the account's Addresses page opens beside the checkout), and "Restore
// original store" forgets both. The rules are pure, in src/storefront/addressBook.ts.

interface Seed {
  delivery: (today: string) => SavedAddress[]
  billing: () => SavedAddress
}

/** Accounts with a seed of their own, by store and then email. */
const OWN_SEEDS: Record<string, Record<string, Seed>> = {
  [TORQLINE_CHANNEL_ID]: {
    [TORQLINE_TRADE_BUYER_EMAIL]: { delivery: torqlineTradeAddressBook, billing: torqlineTradeBillingAddress },
  },
}

/**
 * One kind of thing the browser keeps for each account on a store, under
 * `<store prefix><name>`: what this browser changed, by store and then account email.
 * An account not in it follows its seed.
 */
function keptByAccount<T>(name: string, isValid: (value: unknown) => value is T) {
  const keyFor = (channelId: string): string => `${channelStoragePrefix(channelId)}${name}`
  const changed = ref<Record<string, Record<string, T>>>({})
  /** What the browser held when the store was first read; a plain cache, so reading never writes state. */
  const stored = new Map<string, Record<string, T>>()

  function load(channelId: string): Record<string, T> {
    try {
      const raw = JSON.parse(browserStorage()?.getItem(keyFor(channelId)) ?? '{}') as unknown
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
      return Object.fromEntries(Object.entries(raw).filter((e): e is [string, T] => isValid(e[1])))
    } catch {
      return {}
    }
  }

  function read(channelId: string): Record<string, T> {
    const own = changed.value[channelId]
    if (own) return own
    if (!stored.has(channelId)) stored.set(channelId, load(channelId))
    return stored.get(channelId)!
  }

  function write(channelId: string, email: string, value: T): void {
    const mine = { ...read(channelId), [email.toLowerCase()]: value }
    changed.value = { ...changed.value, [channelId]: mine }
    try {
      browserStorage()?.setItem(keyFor(channelId), JSON.stringify(mine))
    } catch {
      // Storage blocked or full: the change lasts for this page view.
    }
  }

  function clear(channelId: string): void {
    const { [channelId]: _, ...rest } = changed.value
    changed.value = rest
    stored.delete(channelId)
    try {
      browserStorage()?.removeItem(keyFor(channelId))
    } catch {
      // Nothing to forget.
    }
  }

  /** Another tab saved (or forgot) a store's value: take it, for every store this tab has read. */
  function follow(key: string | null): void {
    for (const channelId of new Set([...stored.keys(), ...Object.keys(changed.value)])) {
      if (key === keyFor(channelId)) changed.value = { ...changed.value, [channelId]: load(channelId) }
    }
  }

  return { read, write, clear, follow }
}

export const useAddressBookStore = defineStore('addressBook', () => {
  const books = keptByAccount('address-book.v1', isAddressList)
  const bills = keptByAccount('billing-address.v1', isAddress)
  const seeded = new Map<string, SavedAddress[]>()

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      books.follow(event.key)
      bills.follow(event.key)
    })
  }

  function seedOf(channelId: string, owner: AddressBookOwner, countries: readonly string[]): Seed {
    return OWN_SEEDS[channelId]?.[owner.email.toLowerCase()] ?? {
      delivery: (today) => sampleAddressBook(owner, countries, today),
      billing: () => sampleBillingAddress(owner),
    }
  }

  /** The account's delivery addresses on the store. */
  function deliveryBook(channelId: string, owner: AddressBookOwner, countries: readonly string[]): SavedAddress[] {
    const email = owner.email.toLowerCase()
    const own = books.read(channelId)[email]
    if (own) return own
    const key = `${channelId}|${email}`
    if (!seeded.has(key)) seeded.set(key, seedOf(channelId, owner, countries).delivery(localDateKey(new Date())))
    return seeded.get(key)!
  }

  /** Where the account's invoices go: its one billing address. */
  function billingAddress(channelId: string, owner: AddressBookOwner, countries: readonly string[]): SavedAddress {
    return bills.read(channelId)[owner.email.toLowerCase()] ?? seedOf(channelId, owner, countries).billing()
  }

  /** Changes the account's billing address, for this order and the next. */
  function updateBilling(channelId: string, owner: AddressBookOwner, countries: readonly string[], input: AddressInput): void {
    bills.write(channelId, owner.email, asBilling(input, billingAddress(channelId, owner, countries).id))
  }

  /** Saves a new address to the book and returns it. */
  function add(channelId: string, owner: AddressBookOwner, countries: readonly string[], input: AddressInput): SavedAddress {
    const id = `addr-new-${Date.now().toString(36)}`
    const book = withAdded(deliveryBook(channelId, owner, countries), input, id, new Date().toISOString())
    books.write(channelId, owner.email, book)
    return book[0]!
  }

  /** Changes a saved address: in the account, never at checkout. */
  function update(channelId: string, owner: AddressBookOwner, countries: readonly string[], id: string, input: AddressInput): void {
    books.write(channelId, owner.email, withUpdated(deliveryBook(channelId, owner, countries), id, input))
  }

  /** An order went to the address: it moves to the top of Recent. */
  function markUsed(channelId: string, owner: AddressBookOwner, countries: readonly string[], id: string): void {
    const book = deliveryBook(channelId, owner, countries)
    if (book.some((a) => a.id === id)) books.write(channelId, owner.email, withUsed(book, id, new Date().toISOString()))
  }

  /** Forgets what this browser changed on the store: it was restored. */
  function clear(channelId: string): void {
    books.clear(channelId)
    bills.clear(channelId)
    for (const key of [...seeded.keys()]) if (key.startsWith(`${channelId}|`)) seeded.delete(key)
  }

  return { deliveryBook, billingAddress, updateBilling, add, update, markUsed, clear }
})
