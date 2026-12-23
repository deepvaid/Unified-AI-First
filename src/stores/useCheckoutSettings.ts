import { getCurrentScope, ref } from 'vue'
import { defineStore } from 'pinia'
import { cloneCheckout, DEFAULT_CHECKOUT, freshCheckout, hasChanges, isKeptCheckout, readKeptCheckout } from '@/storefront/checkoutSettings'
import type { CheckoutSettings, KeptCheckout } from '@/storefront/checkoutSettings'
import { demoSlotFor } from '@/storefront/demoStorage'
import { browserStorage, keepPerChannel } from './demoKeep'

// Each store's checkout as the merchant sets it in the checkout builder
// (src/storefront/checkoutSettings.ts): what shoppers get, and the changes not published
// yet. Kept in this browser under the store's own key (`…checkout.v1`), so the builder's
// preview (an iframe of the store's checkout) follows each change as it is made, an open
// storefront tab follows a Publish, deleting the store removes it and a restore forgets it.

export const useCheckoutSettingsStore = defineStore('checkoutSettings', () => {
  const kept = ref<Record<string, KeptCheckout>>({})
  // The store's own scope: what keeps a store's settings in the browser lives as long as the
  // app, not as long as the page that first asked for them.
  const scope = getCurrentScope()

  const keeper = keepPerChannel<KeptCheckout>('checkout', 1, isKeptCheckout, {
    read: (channelId) => kept.value[channelId] ?? freshCheckout(),
    take: (channelId, saved) => {
      kept.value[channelId] = saved ? readKeptCheckout(saved) : freshCheckout()
    },
  })

  /** Reads what this browser kept for the store and follows its changes. Call it when a page that shows the checkout opens. */
  function attach(channelId: string): void {
    if (!kept.value[channelId]) kept.value[channelId] = freshCheckout()
    if (scope) scope.run(() => keeper.attach(channelId))
    else keeper.attach(channelId)
  }

  /** What shoppers get. */
  function published(channelId: string): CheckoutSettings {
    return kept.value[channelId]?.published ?? DEFAULT_CHECKOUT
  }

  /** What the builder shows: the published checkout with the merchant's changes. */
  function draft(channelId: string): CheckoutSettings {
    return kept.value[channelId]?.draft ?? DEFAULT_CHECKOUT
  }

  function isDirty(channelId: string): boolean {
    const entry = kept.value[channelId]
    return !!entry && hasChanges(entry)
  }

  /** The merchant changed the store's checkout, published or not: what a restore takes back. Reads only. */
  function isSet(channelId: string): boolean {
    const entry = kept.value[channelId] ?? demoSlotFor(channelId, 'checkout', 1, browserStorage(), isKeptCheckout).load()
    if (!entry) return false
    const { published, draft } = readKeptCheckout(entry)
    return [published, draft].some((settings) => JSON.stringify(settings) !== JSON.stringify(DEFAULT_CHECKOUT))
  }

  function publishedAt(channelId: string): string | null {
    return kept.value[channelId]?.publishedAt ?? null
  }

  /** Changes the draft; shoppers see it after a Publish. */
  function edit(channelId: string, change: (draft: CheckoutSettings) => void): void {
    attach(channelId)
    change(kept.value[channelId]!.draft)
  }

  /** Shoppers get the draft from now on. */
  function publish(channelId: string): void {
    attach(channelId)
    const entry = kept.value[channelId]!
    entry.published = cloneCheckout(entry.draft)
    entry.publishedAt = new Date().toISOString()
  }

  /** The draft goes back to what shoppers get. */
  function discard(channelId: string): void {
    attach(channelId)
    const entry = kept.value[channelId]!
    entry.draft = cloneCheckout(entry.published)
  }

  /**
   * The payment methods were put in another order outside the builder (src/storefront/paymentOrder.ts).
   * Shoppers get it at once, and so does the draft, unless it holds an order of its own that waits for a Publish.
   */
  function reorderPayment(channelId: string, change: (order: readonly string[]) => string[]): void {
    attach(channelId)
    const { published, draft } = kept.value[channelId]!
    const follows = draft.payment.order.join() === published.payment.order.join()
    published.payment.order = change(published.payment.order)
    if (follows) draft.payment.order = [...published.payment.order]
  }

  /** The store was restored or deleted: its checkout is the usual one again. */
  function forget(channelId: string): void {
    keeper.clear(channelId)
    kept.value[channelId] = freshCheckout()
    keeper.adopt(channelId)
  }

  return { attach, published, draft, isDirty, isSet, publishedAt, edit, publish, discard, reorderPayment, forget }
})
