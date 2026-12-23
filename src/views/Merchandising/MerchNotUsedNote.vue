<script setup lang="ts">
// The one line that says a Merchandising setting does not reach the shop yet. Only a store with
// products of its own shows it: its shop reads synonyms, redirects, search pins, blacklisted
// products and the product-page engine (src/storefront/search.ts), and none of the rest.
import MpAlert from '@/components/MpAlert.vue'
import { useMerchandisingStore } from '@/stores/useMerchandising'

defineProps<{
  /** The setting, as it reads mid-sentence: "merchandising rules". */
  what: string
}>()

const store = useMerchandisingStore()
</script>

<template>
  <MpAlert v-if="store.ownData" tone="info" live="off">
    This store's shop doesn't use {{ what }} yet. What you set up here is saved.
  </MpAlert>
</template>
