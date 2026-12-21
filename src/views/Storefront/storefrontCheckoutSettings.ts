import { computed, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { useRoute } from 'vue-router'
import { useCheckoutSettingsStore } from '@/stores/useCheckoutSettings'
import type { CheckoutSettings } from '@/storefront/checkoutSettings'

/** The query a checkout opens with when it is the checkout builder's preview (StoreCheckoutBuilder). */
export const BUILDER_PREVIEW = 'builder'

/**
 * The checkout settings in force on this page: the merchant's draft in the checkout
 * builder's preview (`?preview=builder`), else what shoppers get. Shared by the checkout,
 * its header and the store's layout, which paints the checkout's own look.
 */
export function useCheckoutSettings(channelId: Ref<string> | ComputedRef<string>): {
  preview: ComputedRef<boolean>
  settings: ComputedRef<CheckoutSettings>
} {
  const route = useRoute()
  const store = useCheckoutSettingsStore()
  watch(channelId, (id) => store.attach(id), { immediate: true })
  const preview = computed(() => route.query.preview === BUILDER_PREVIEW)
  const settings = computed(() => (preview.value ? store.draft(channelId.value) : store.published(channelId.value)))
  return { preview, settings }
}
