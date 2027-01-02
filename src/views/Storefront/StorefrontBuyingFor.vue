<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { termsLabels } from '@/b2b/invoices'
import { localMinuteKey, tradeDiscountFor } from '@/b2b/pricing'
import { taxName } from '@/b2b/tax'
import type { TradeBuyer } from '@/b2b/accounts'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import MpDialog from '@/components/MpDialog.vue'
import { STOREFRONT } from './storefrontContext'
import { buyFor, companiesHere } from './storefrontTrade'

// For a login that buys for several companies: which one it is buying for, on every page, and the list to change it.
// Prices, terms, tax, orders and the cart are the chosen company's. The list opens by itself the first time, because
// nobody should find out at the payment step that the order is for the wrong business.

const storefront = inject(STOREFRONT)!
const trade = useTradeAccountsStore()
const shopper = useStorefrontShopperStore()
const cart = useStorefrontCartStore()
const extras = useProductExtrasStore()

const channelId = computed(() => storefront.channel.value.id)
const mine = computed(() => companiesHere(channelId.value))
const several = computed(() => mine.value.length > 1)
const buyer = storefront.trade.buyer
const open = ref(false)
watch(() => several.value && !shopper.companyFor(channelId.value), (first) => { if (first) open.value = true }, { immediate: true })

/** What changes with the company: its prices, how it pays, and its tax. */
function facts(one: TradeBuyer): string {
  const pct = tradeDiscountFor(extras.pricingConfigurations, storefront.channel.value, one.customerGroup, localMinuteKey(Date.now()))
  const credit = trade.creditFor(one.company)
  const tax = storefront.channel.value.webStore?.tax
  return [
    pct ? `${pct}% off` : 'Usual prices',
    credit.paymentTerms === 'none' ? 'Pays at checkout' : `${termsLabels[credit.paymentTerms]}, ${storefront.formatExact(credit.available)} left`,
    ...(tax ? [trade.taxDecisionFor(one.company)?.exempt ? `No ${taxName(tax)}` : `Pays ${taxName(tax)}`] : []),
  ].join(' · ')
}
const items = (one: TradeBuyer): number => (one.companyId === buyer.value?.companyId ? cart.count(channelId.value) : cart.waitingCount(channelId.value, one.companyId))
function choose(one: TradeBuyer): void {
  const changed = one.companyId !== buyer.value?.companyId
  buyFor(channelId.value, one.companyId)
  open.value = false
  if (changed) storefront.announce(`You are buying for ${one.company.name}.`)
}
</script>

<template>
  <div v-if="several && buyer" class="sf-for">
    <p class="sf-for__now"><v-icon size="18" aria-hidden="true">building-2</v-icon><span>Buying for <strong>{{ buyer.company.name }}</strong></span></p>
    <button type="button" class="sf-for__change" aria-haspopup="dialog" @click="open = true">Switch company</button>

    <MpDialog v-model="open" size="sm" title="Who are you buying for?" subtitle="Each company has its own prices, cart and orders.">
      <ul class="sf-for__list">
        <li v-for="one in mine" :key="one.companyId">
          <button type="button" class="sf-for__one" :aria-current="one.companyId === buyer.companyId ? 'true' : undefined" @click="choose(one)">
            <span class="sf-for__name">{{ one.company.name }}<v-icon v-if="one.companyId === buyer.companyId" size="18" aria-hidden="true">check</v-icon></span>
            <span class="sf-for__fact">{{ one.isCompanyAdmin ? 'You are the company admin' : 'You are a buyer' }}, {{ one.company.address.city }}</span>
            <span class="sf-for__fact">{{ facts(one) }}</span>
            <span v-if="items(one)" class="sf-for__cart">{{ items(one) }} {{ items(one) === 1 ? 'item' : 'items' }} in its cart</span>
          </button>
        </li>
      </ul>
    </MpDialog>
  </div>
</template>

<style scoped>
.sf-for {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px 16px;
  padding: 10px 24px;
  border-bottom: 1px solid var(--sf-divider, #e3e3e0);
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #1a1a1a);
  font-size: 14px;
}

.sf-for__now {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
}

.sf-for__change {
  min-height: 24px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.sf-for__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-for__one {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 14px 16px;
  border: 1px solid var(--border-default);
  border-radius: 8px;
  text-align: start;
}

.sf-for__one:hover {
  border-color: currentcolor;
}

.sf-for__one[aria-current] {
  border-color: currentcolor;
  box-shadow: inset 0 0 0 1px currentcolor;
}

.sf-for__one:focus-visible,
.sf-for__change:focus-visible {
  outline: 2px solid currentcolor;
  outline-offset: 2px;
}

.sf-for__name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
}

.sf-for__fact {
  color: var(--text-secondary);
  font-size: 13px;
}

.sf-for__cart {
  font-size: 13px;
  font-weight: 600;
}
</style>
