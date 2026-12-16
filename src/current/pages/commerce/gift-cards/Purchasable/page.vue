<script setup lang="ts">
// Purchasable Gift Cards — live /commerce/:accountId/gift-cards/Purchasable redirects to Products
// filtered by "Is giftcard: Yes" (docs/current-app/specs/purchasable-gift-cards.md).
import { useRoute, useRouter } from 'vue-router'
import { cur } from '../../../../paths'

const route = useRoute()
const router = useRouter()
router.replace(cur(`/commerce/${String(route.params.accountId)}/products`) + '?is_giftcard=yes')
</script>

<template>
  <div />
</template>
