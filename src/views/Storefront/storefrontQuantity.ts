import { computed, inject, ref, watch } from 'vue'
import { roomFor, unitsToSell, wholeQty } from '@/storefront/cart'
import type { Product, ProductVariant } from '@/stores/useCommerce'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { linePlan } from '@/subscriptions/plans'
import type { SubscriptionPlan } from '@/subscriptions/plans'
import { STOREFRONT } from './storefrontContext'

/** What the page sells now: the product, the variant chosen where it has a choice, and the plan. */
interface Sold {
  product: Product | null | undefined
  variant?: ProductVariant
  plan?: SubscriptionPlan | null
}

/**
 * A product page's quantity box, on either drawing: a whole number, never more than the
 * cart has room for (src/storefront/cart.ts). When it lowers a quantity `limit` says why
 * ("Only 5 in stock."); the page puts an add's own reason there too.
 */
export function useQuantityBox(sold: () => Sold) {
  const storefront = inject(STOREFRONT)!
  const cart = useStorefrontCartStore()
  const qty = ref(1)
  const limit = ref('')

  const room = computed(() => {
    const { product, variant, plan } = sold()
    if (!product) return null
    const item = { productId: product.id, ...(variant ? { variantId: variant.id } : {}), ...(plan ? { plan: linePlan(plan) } : {}) }
    return roomFor(cart.linesFor(storefront.channel.value.id), item, unitsToSell(product, variant?.id))
  })

  // What the box shows is what the cart will hold: a typed 2.5 becomes 2 there too, and
  // another variant, or a plan that sends several at a time, may have fewer in stock.
  watch([qty, () => sold().product?.id, () => sold().variant?.id, () => sold().plan?.id], ([value], [, productId]) => {
    const most = Math.max(1, room.value?.left ?? 1)
    const kept = Math.min(wholeQty(value), most)
    if (Number(value) > most) {
      limit.value = room.value!.why
      storefront.announce(limit.value)
    } else if (kept < most || sold().product?.id !== productId) limit.value = ''
    if (kept !== value) qty.value = kept
  })

  return { qty, limit }
}
