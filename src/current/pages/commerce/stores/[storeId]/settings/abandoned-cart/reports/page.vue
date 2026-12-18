<script setup lang="ts">
// Abandoned Carts, Reports — live …/settings/abandoned-cart/reports (docs/current-app/specs/store-admin.md):
// the campaign live makes for the store, by name. Its report was not opened.
import MpListRow from '@/components/MpListRow.vue'
import { useStorePage } from '../../../../../../../kit/useStorePage'
import CartTabs from '../../../CartTabs.vue'

const { store } = useStorePage()
</script>

<template>
  <CartTabs tab="reports">
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpListRow :title="`Abandoned Cart Campaign Created For The Shop: ${store.title} - Email 1`" subtitle="You left something in your cart">
        <template #lead><v-icon icon="mail" size="18" class="text-medium-emphasis" aria-hidden="true" /></template>
      </MpListRow>
    </v-card>
  </CartTabs>
</template>
