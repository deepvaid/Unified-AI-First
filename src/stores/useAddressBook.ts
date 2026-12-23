import { defineStore } from 'pinia'
import { ref } from 'vue'
import { browserStorage } from '@/stores/demoKeep'
import { channelStoragePrefix } from '@/storefront/demoStorage'
import { isAddressList, withAdded, withUpdated, withUsed } from '@/storefront/addressBook'
import type { AddressInput, SavedAddress } from '@/storefront/addressBook'
import { applicationAddressBook, isSampleTradeBuyer, sampleAddressBook, sampleBillingAddresses } from '@/storefront/sampleAddressBooks'
import type { AddressBookOwner } from '@/storefront/sampleAddressBooks'
import { TORQLINE_CHANNEL_ID, TORQLINE_TRADE_BUYER_EMAIL, torqlineTradeAddressBook, torqlineTradeBillingAddresses } from '@/storefront/torqlineDemo'
import { localDateKey } from '@/utils/localDate'

// The saved delivery and billing addresses of a store's signed-in sample account
// (MCB-12397): its approved trade buyer where the store takes business accounts, else its
// sample shopper. The checkout decides whose book it is (an AddressBookOwner); every
// store's sample account has one. A book starts from its seed (Torqline's buyer has
// its own, every other sample account one from src/storefront/sampleAddressBooks.ts), and
// any other business buyer's from the address on their application; an address added,
// edited or used at checkout is kept in this browser under
// `<store prefix>address-book.v1`, per account email, and "Restore original store"
// forgets it. The rules are pure, in src/storefront/addressBook.ts.

interface Seed {
  delivery: (today: string) => SavedAddress[]
  billing: () => SavedAddress[]
}

/** Accounts with a seed of their own, by store and then email. */
const OWN_SEEDS: Record<string, Record<string, Seed>> = {
  [TORQLINE_CHANNEL_ID]: {
    [TORQLINE_TRADE_BUYER_EMAIL]: { delivery: torqlineTradeAddressBook, billing: torqlineTradeBillingAddresses },
  },
}

const keyFor = (channelId: string): string => `${channelStoragePrefix(channelId)}address-book.v1`

function load(channelId: string): Record<string, SavedAddress[]> {
  try {
    const raw = JSON.parse(browserStorage()?.getItem(keyFor(channelId)) ?? '{}') as unknown
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, SavedAddress[]] => isAddressList(e[1])))
  } catch {
    return {}
  }
}

export const useAddressBookStore = defineStore('addressBook', () => {
  /** What this browser changed, by store and then account email. An account not in here follows its seed. */
  const saved = ref<Record<string, Record<string, SavedAddress[]>>>({})
  const seeded = new Map<string, SavedAddress[]>()
  /** What the browser held when the store was first read; a plain cache, so reading never writes state. */
  const stored = new Map<string, Record<string, SavedAddress[]>>()

  function seedOf(channelId: string, owner: AddressBookOwner, countries: readonly string[]): Seed {
    const own = OWN_SEEDS[channelId]?.[owner.email.toLowerCase()]
    if (own) return own
    if (owner.kind === 'trade' && !isSampleTradeBuyer(owner.email)) {
      const { delivery, billing } = applicationAddressBook(owner)
      return { delivery: () => delivery, billing: () => billing }
    }
    return {
      delivery: (today) => sampleAddressBook(owner, countries, today),
      billing: () => sampleBillingAddresses(owner, countries),
    }
  }

  function savedFor(channelId: string): Record<string, SavedAddress[]> {
    const own = saved.value[channelId]
    if (own) return own
    if (!stored.has(channelId)) stored.set(channelId, load(channelId))
    return stored.get(channelId)!
  }

  /** The account's delivery addresses on the store. */
  function deliveryBook(channelId: string, owner: AddressBookOwner, countries: readonly string[]): SavedAddress[] {
    const email = owner.email.toLowerCase()
    const own = savedFor(channelId)[email]
    if (own) return own
    const key = `${channelId}|${email}`
    if (!seeded.has(key)) seeded.set(key, seedOf(channelId, owner, countries).delivery(localDateKey(new Date())))
    return seeded.get(key)!
  }

  /** Where the account's invoices can go, the default first. */
  function billingAddresses(channelId: string, owner: AddressBookOwner, countries: readonly string[]): SavedAddress[] {
    return seedOf(channelId, owner, countries).billing()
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
  function add(channelId: string, owner: AddressBookOwner, countries: readonly string[], input: AddressInput): SavedAddress {
    const id = `addr-new-${Date.now().toString(36)}`
    const book = withAdded(deliveryBook(channelId, owner, countries), input, id, new Date().toISOString())
    put(channelId, owner.email, book)
    return book[0]!
  }

  function update(channelId: string, owner: AddressBookOwner, countries: readonly string[], id: string, input: AddressInput): void {
    put(channelId, owner.email, withUpdated(deliveryBook(channelId, owner, countries), id, input))
  }

  /** An order went to the address: it moves to the top of Recent. */
  function markUsed(channelId: string, owner: AddressBookOwner, countries: readonly string[], id: string): void {
    const book = deliveryBook(channelId, owner, countries)
    if (book.some((a) => a.id === id)) put(channelId, owner.email, withUsed(book, id, new Date().toISOString()))
  }

  /** This browser changed an account's addresses on the store: what a restore takes back. Reads what is kept now, so another tab's checkout counts. */
  function isChanged(channelId: string): boolean {
    return Object.keys(saved.value[channelId] ?? load(channelId)).length > 0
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

  return { deliveryBook, billingAddresses, add, update, markUsed, isChanged, clear }
})
