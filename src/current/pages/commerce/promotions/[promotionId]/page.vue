<script setup lang="ts">
// Edit Promotion — live /commerce/:accountId/promotions/:id (docs/current-app/specs/promotion-edit.md).
// The same form as Create Promotion, filled from the promotion whose id is in the address (the
// first sample row when it is not one). Nothing is saved.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { promotionRows } from '../data'
import PromotionForm from '../new/PromotionForm.vue'

const route = useRoute()
const promotion = computed(() => promotionRows.find((row) => String(row.id) === String(route.params.promotionId)) ?? promotionRows[0]!)
</script>

<template>
  <PromotionForm :key="promotion.id" :promotion="promotion" />
</template>
