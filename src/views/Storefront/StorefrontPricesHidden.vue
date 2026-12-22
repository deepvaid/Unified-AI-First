<script setup lang="ts">
import { computed, inject } from 'vue'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import StorefrontAnchor from './StorefrontAnchor.vue'
import { STOREFRONT } from './storefrontContext'

// What a store that shows its prices to approved trade buyers only (TradeSettings.access,
// storefront.trade.pricesShown) shows everyone else where a price and Add to cart would be:
// in the product page's buy box, and in place of the cart and the checkout. One line on who
// can order, then "Sign in to see prices" (the account page) and, while the store takes
// applications, "Apply for a business account". A shopper who is signed in without an approved
// account is told so, and goes to their account, where their application stands.

withDefaults(defineProps<{
  /** Centred, under a page title (the cart, the checkout); else it starts at the left, as a buy box does. */
  centered?: boolean
}>(), {
  centered: false,
})

const storefront = inject(STOREFRONT)!
const shopper = useStorefrontShopperStore()
const signedIn = computed(() => shopper.emailFor(storefront.channel.value.id))
const applies = computed(() => storefront.trade.settings.value.enabled)
</script>

<template>
  <div class="sf-hidden-prices" :class="{ 'sf-hidden-prices--centered': centered }">
    <p class="sf-hidden-prices__text">
      <v-icon size="18" aria-hidden="true">lock</v-icon>
      <span>Prices and ordering are for approved trade buyers.</span>
    </p>
    <p v-if="signedIn" class="sf-hidden-prices__note sf-muted">You’re signed in as {{ signedIn }}, which has no approved business account with this store.</p>
    <div class="sf-hidden-prices__actions">
      <StorefrontAnchor href="/account" class="sf-button">{{ signedIn ? 'Go to your account' : 'Sign in to see prices' }}</StorefrontAnchor>
      <StorefrontAnchor v-if="applies" href="/trade/apply" class="sf-button sf-button--secondary">Apply for a business account</StorefrontAnchor>
    </div>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. The theme's own text and buttons. */
.sf-hidden-prices {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.sf-hidden-prices--centered {
  align-items: center;
  text-align: center;
}

.sf-hidden-prices p {
  margin: 0;
}

.sf-hidden-prices__text {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
}

.sf-hidden-prices__text .v-icon {
  flex: none;
  margin-top: 2px;
}

.sf-hidden-prices__note {
  font-size: 14px;
}

.sf-hidden-prices__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.sf-hidden-prices--centered .sf-hidden-prices__actions {
  justify-content: center;
}
</style>
