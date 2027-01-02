<script setup lang="ts">
import { computed } from 'vue'
import { invoiceDate } from '@/b2b/invoices'
import { quoteStanding, quoteSums } from '@/b2b/quotes'
import type { Quote } from '@/b2b/quotes'
import { localDateKey } from '@/maropay/model'
import { placedOn } from '@/storefront/shopperOrders'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontAskAdmin from './StorefrontAskAdmin.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import { useBuyerLines } from './buyerLines'
import { quoteSays } from './quoteWords'

// /account/quotes: the prices a business buyer asked for, and where each one stands.
const { storefront, currency } = useBuyerLines()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const buyer = storefront.trade.buyer
const today = localDateKey(Date.now())
const quotes = computed(() => (buyer.value ? desk.quotesOf(buyer.value) : []))
const about = (quote: Quote) => [`${quote.lines.length} ${quote.lines.length === 1 ? 'product' : 'products'}`, ...(quote.status === 'Requested' ? [] : [storefront.formatExact(quoteSums(quote.lines, currency.value).total)]), `asked ${placedOn(quote.askedAt)}${quote.buyer.email === buyer.value?.email ? '' : ` by ${quote.buyer.name}`}`, ...(quote.companyId === buyer.value?.companyId ? [] : [trade.companyById(quote.companyId)?.name ?? ''])].filter(Boolean).join(' · ')
</script>

<template>
  <div class="sfb">
    <StorefrontBusinessNav />
    <div class="sfb__head"><div><h1 class="sf-page-title">Quotes</h1><p v-if="buyer" class="sfb__sub sf-muted">Ask for a price on a bigger order, from your cart.</p></div></div>
    <div v-if="!buyer" class="sfb__empty"><p>Quotes are for business accounts. Sign in with the email your company buys with.</p><StorefrontAnchor href="/account" class="sf-button">Sign in</StorefrontAnchor></div>
    <StorefrontAskAdmin v-else-if="!storefront.trade.can('quotes')" what="ask for quotes" />
    <ul v-else-if="quotes.length" class="sfb__list">
      <li v-for="quote in quotes" :key="quote.id" class="sfb__card">
        <div class="sfb__what">
          <StorefrontAnchor :href="`/account/quotes/${quote.number}`" class="sfb__name">{{ quote.number }}</StorefrontAnchor>
          <span class="sfb__fact">{{ about(quote) }}</span>
          <span v-if="quoteStanding(quote, today) === 'Sent' && quote.validUntil" class="sfb__fact">Stands until {{ invoiceDate(quote.validUntil) }}</span>
        </div>
        <span class="sfb__mark" :class="{ 'is-due': quoteStanding(quote, today) === 'Sent' }">{{ quoteSays(quote, today) }}</span>
      </li>
    </ul>
    <div v-else class="sfb__empty"><p><strong>No quotes yet</strong></p><p>Put what you need in your cart, and choose “Ask for a quote”.</p><StorefrontAnchor href="/quick-order" class="sf-button">Open Quick order</StorefrontAnchor></div>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped src="./storefront-business.css"></style>
