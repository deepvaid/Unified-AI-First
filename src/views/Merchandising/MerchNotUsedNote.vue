<script setup lang="ts">
// The one line that says a Merchandising setting does not reach the shop yet, on a store whose shop
// is this app's storefront (`ownShop`). The slot says what follows from it on the page.
import MpAlert from '@/components/MpAlert.vue'
import { useMerchandisingStore } from '@/stores/useMerchandising'

defineProps<{
  /** The setting, as it reads mid-sentence: "merchandising rules". */
  what: string
}>()

const store = useMerchandisingStore()
</script>

<template>
  <MpAlert v-if="store.ownShop" tone="info" live="off">
    This store's shop doesn't use {{ what }} yet. <slot>What you set up here is saved.</slot>
  </MpAlert>
</template>
