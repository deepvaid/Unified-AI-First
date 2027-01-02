<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useTradeStore } from '@/composables/useTradeStore'
import MpPageHeader from '@/components/MpPageHeader.vue'

// The top of a B2B page that is about one store: its title, and the store it is about where the account has more.
defineProps<{ title: string; subtitle: string; backTo?: string | Record<string, unknown> }>()
const route = useRoute()
const { stores, storeId, choose } = useTradeStore(computed(() => String(route.params.accountId)))
</script>

<template>
  <MpPageHeader :title="title" :subtitle="subtitle" :back-to="backTo">
    <template #title-append><slot name="title-append" /></template>
    <template #actions>
      <v-select v-if="stores.length > 1" :model-value="storeId" :items="stores" item-title="name" item-value="id" aria-label="Store" hide-details class="ts-store" @update:model-value="choose" />
      <slot name="actions" />
    </template>
  </MpPageHeader>
</template>

<style scoped>
.ts-store {
  flex: 0 0 auto;
  width: 250px;
  max-width: 100%;
}
</style>
