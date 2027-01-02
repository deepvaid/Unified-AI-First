<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRoute } from 'vue-router'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import StorefrontAnchor from './StorefrontAnchor.vue'
import { STOREFRONT } from './storefrontContext'

// What a business buyer's account has, on top of each of its pages.
const storefront = inject(STOREFRONT)!
const route = useRoute()
const team = useTradeTeamStore()
const approvals = computed(() => (storefront.trade.buyer.value ? team.requestsOf(storefront.trade.buyer.value) : []))
/** Those that wait for whoever is signed in. */
const waiting = computed(() => approvals.value.filter(({ status, buyer }) => status === 'Waiting' && buyer.id !== storefront.trade.buyer.value?.id).length)
const links = computed(() => [
  { href: '/account', text: 'Orders', on: ['StorefrontAccount', 'StorefrontOrder'] },
  { href: '/account/lists', text: 'Lists', on: ['StorefrontLists'] },
  ...(storefront.trade.can('quotes') ? [{ href: '/account/quotes', text: 'Quotes', on: ['StorefrontQuotes', 'StorefrontQuote'] }] : []),
  ...(approvals.value.length || storefront.trade.can('approve') ? [{ href: '/account/approvals', text: waiting.value ? `Approvals (${waiting.value})` : 'Approvals', on: ['StorefrontApprovals'] }] : []),
  ...(storefront.trade.can('invoices') ? [{ href: '/account/invoices', text: 'Invoices', on: ['StorefrontInvoices'] }] : []),
  ...(storefront.trade.can('repeat') ? [{ href: '/account/repeat-orders', text: 'Repeat orders', on: ['StorefrontRepeats'] }] : []),
  ...(storefront.trade.buyer.value?.isCompanyAdmin ? [{ href: '/account/company', text: 'Company', on: ['StorefrontCompany'] }] : []),
])
</script>

<template>
  <nav v-if="storefront.trade.buyer.value" class="sf-bn" aria-label="Your business account">
    <StorefrontAnchor v-for="link in links" :key="link.href" :href="link.href" class="sf-bn__link" :aria-current="link.on.includes(String(route.name)) ? 'page' : undefined">{{ link.text }}</StorefrontAnchor>
  </nav>
</template>

<style scoped>
.sf-bn {
  display: flex;
  gap: 24px;
  margin-bottom: 28px;
  overflow-x: auto;
  border-bottom: 1px solid var(--sf-divider, #e3e3e0);
}

.sf-bn__link {
  flex: none;
  padding: 10px 0 12px;
  border-bottom: 3px solid transparent;
  color: var(--sf-muted, #5f5f5f);
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
}

.sf-bn__link:hover,
.sf-bn__link[aria-current] {
  color: var(--sf-text, #1a1a1a);
}

.sf-bn__link[aria-current] {
  border-bottom-color: var(--sf-accent, currentcolor);
}

.sf-bn__link:focus-visible {
  outline: 2px solid var(--sf-focus, #2563eb);
  outline-offset: -2px;
}
</style>
