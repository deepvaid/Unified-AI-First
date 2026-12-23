// What a shopper has filled in at checkout, kept for the browser tab so a refresh, or a
// trip back to the cart, doesn't lose it. One per store, for whoever was signed in when
// they typed it, and forgotten once the order is placed. The card is never in it.
// Pure: the storage is passed in, so `npm run test:storefront` runs this in Node.

import { isAddressList } from './addressBook.ts'
import type { SavedAddress } from './addressBook.ts'
import type { DeliveryMethodId } from './checkoutSettings.ts'
import { slotAt } from './demoStorage.ts'
import type { DemoSlot, StorageLike } from './demoStorage.ts'

export interface CheckoutDraft {
  /** The email signed in on the store; empty for a guest. */
  who: string
  contact: { email: string; confirm: string; news: boolean }
  address: { firstName: string; lastName: string; company: string; address1: string; city: string; region: string; postcode: string; country: string }
  delivery: DeliveryMethodId
  signature: boolean
  instructions: string
  poNumber: string
  /** Chosen from the account's saved addresses, for a shopper who has them. */
  shipTo: SavedAddress | null
  billTo: SavedAddress | null
}

const SHAPE = {
  who: '',
  contact: { email: '', confirm: '', news: false },
  address: { firstName: '', lastName: '', company: '', address1: '', city: '', region: '', postcode: '', country: '' },
  signature: false,
  instructions: '',
  poNumber: '',
}

/** `value` has every field of `shape`, each of the same kind. */
function sameShape(value: unknown, shape: object): boolean {
  if (typeof value !== 'object' || value === null) return false
  return Object.entries(shape).every(([key, like]) => {
    const own = (value as Record<string, unknown>)[key]
    return typeof like === 'object' ? sameShape(own, like) : typeof own === typeof like
  })
}

/** What the tab kept reads as a draft: checked again, in case it was edited by hand. */
export function isCheckoutDraft(value: unknown): value is CheckoutDraft {
  if (!sameShape(value, SHAPE)) return false
  const { delivery, shipTo, billTo } = value as CheckoutDraft
  return ['standard', 'express', 'pickup'].includes(delivery) && [shipTo, billTo].every((a) => a === null || isAddressList([a]))
}

/** The draft on the store as it is now: a country or delivery method it no longer offers (another theme applied since) gives way to the checkout's own. */
export function offeredDraft(draft: CheckoutDraft, now: { countries: readonly string[]; country: string; methods: readonly DeliveryMethodId[] }): CheckoutDraft {
  return {
    ...draft,
    address: { ...draft.address, country: now.countries.includes(draft.address.country) ? draft.address.country : now.country },
    delivery: now.methods.includes(draft.delivery) ? draft.delivery : 'standard',
  }
}

/** Where a store's draft is kept: beside the cart, in the tab's own storage. */
export function checkoutDraftSlot(channelId: string, storage: StorageLike | undefined): DemoSlot<CheckoutDraft> {
  return slotAt(`mp.storefront.checkout.v1:${channelId}`, storage, isCheckoutDraft)
}
