<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import type { Brand } from '@/storeMaker/brand'

/**
 * DvStoreOpened — the store is open: its name and address, with the two ways on from here, the
 * store as shoppers see it and its page in Maropost. Drawn like Da Vinci's other cards. Shown once
 * in the conversation, after Launch.
 */
defineProps<{
  brand: Brand
  /** The store's address, without a scheme. */
  domain: string
  /** The storefront, for a new tab. */
  storeHref: string
  /** The store's page in Maropost. */
  manageTo: RouteLocationRaw
}>()
</script>

<template>
  <v-card flat border rounded="lg" role="article" class="dv-store-opened" :aria-label="`${brand.name} is open`">
    <MpListRow emphasis="prominent" :title="brand.name" :subtitle="domain" class="dv-store-opened__row">
      <template #lead>
        <v-avatar size="32" color="primary" variant="tonal"><v-icon size="18">store</v-icon></v-avatar>
      </template>
      <template #trailing><MpStatusChip status="Open" type="general" size="sm" /></template>
    </MpListRow>
    <div class="dv-store-opened__ways">
      <v-btn color="primary" variant="flat" size="small" append-icon="arrow-up-right" :href="storeHref" target="_blank" rel="noopener">Visit the store</v-btn>
      <v-btn variant="outlined" size="small" :to="manageTo">Run the store</v-btn>
    </div>
  </v-card>
</template>

<style scoped>
.v-card.dv-store-opened {
  border-radius: var(--mp-radius-12) !important;
}

.dv-store-opened__row {
  width: auto;
  margin: var(--mp-space-4) var(--mp-component-card-paddingCompact) 0;
}

.dv-store-opened__ways {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  padding: var(--mp-space-4) var(--mp-component-card-paddingCompact) var(--mp-component-card-paddingCompact);
}
</style>
