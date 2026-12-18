import { computed, inject } from 'vue'
import type { ComputedRef } from 'vue'
import { businessName } from '@/b2b/applications'
import type { AddressBookOwner } from '@/storefront/sampleAddressBooks'
import { useDemoStores } from '@/stores/useDemoStores'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { STOREFRONT } from './storefrontContext'

/**
 * Whose saved addresses the storefront shows (MCB-12397), at checkout and on the
 * account's Addresses page: the signed-in approved trade buyer, or the store's sample
 * shopper; else nobody's (everyone else types the address at checkout). With the
 * countries the store delivers to and bills.
 */
export function useAddressBookOwner(): { owner: ComputedRef<AddressBookOwner | null>; countries: readonly string[] } {
  const storefront = inject(STOREFRONT)!
  const shopper = useStorefrontShopperStore()
  const channelId = storefront.channel.value.id
  const profile = useDemoStores().snapshotOf(channelId)?.checkout ?? storefront.checkout.value

  const owner = computed<AddressBookOwner | null>(() => {
    const app = storefront.trade.buyer.value
    if (app) {
      return {
        email: app.applicant.email, kind: 'trade', name: `${app.applicant.firstName} ${app.applicant.lastName}`, company: businessName(app),
        home: app.shippingAddress ?? app.address, ...(app.billingAddress ? { billing: app.billingAddress } : {}),
      }
    }
    if (shopper.emailFor(channelId)?.toLowerCase() !== profile.shopper.email.toLowerCase()) return null
    const s = profile.shopper
    return {
      email: s.email, kind: 'shopper', name: `${s.firstName} ${s.lastName}`,
      home: { line1: s.address1, city: s.city, region: s.region, postalCode: s.postcode, country: s.country },
    }
  })

  return { owner, countries: profile.countries }
}
