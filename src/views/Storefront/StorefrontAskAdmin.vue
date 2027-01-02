<script setup lang="ts">
import { computed, inject } from 'vue'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { STOREFRONT } from './storefrontContext'

// A page of the business account that is not this buyer's: who can change that (src/b2b/buyerRules.ts).
defineProps<{ what: string }>()
const storefront = inject(STOREFRONT)!
const admin = computed(() => (storefront.trade.buyer.value ? useTradeAccountsStore().adminFor(storefront.trade.buyer.value.company) : undefined))
</script>

<template>
  <div class="sfb__empty"><p><strong>You cannot {{ what }} yet</strong></p><p>{{ admin ? `${admin.name} decides that for your company. Ask at ${admin.email}.` : 'Ask the store to change that.' }}</p></div>
</template>

<style scoped src="./storefront-business.css"></style>
