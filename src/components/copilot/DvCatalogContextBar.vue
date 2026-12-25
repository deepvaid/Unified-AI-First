<script setup lang="ts">
// DvCatalogContextBar — the line under the Da Vinci header while the drawer is in
// catalog context: what Da Vinci is working on, what's left in the allowance, and
// the way out. Plain, like the header it belongs to.
import { computed } from 'vue'
import {
  CATALOG_FIELD_TITLES,
  walletLabel,
  type CatalogField,
  type CatalogMode,
  type CatalogWallet,
} from '@/composables/catalogCopilotConfig'

const props = defineProps<{
  mode: CatalogMode
  field?: CatalogField
  productName?: string
  wallet: CatalogWallet
}>()

const emit = defineEmits<{ exit: [] }>()

/** What Da Vinci is working on, in one line. */
const task = computed(() => {
  const name = props.productName?.trim()
  if (props.mode === 'create') return 'Adding a new product'
  if (props.mode === 'enrich') return `Improving ${name || 'this product'}`
  return `${CATALOG_FIELD_TITLES[props.field ?? 'description']} of ${name || 'an untitled product'}`
})

const allowance = computed(() => walletLabel(props.wallet))
</script>

<template>
  <section class="dv-catalog-bar" aria-label="Catalog Co-Pilot">
    <span class="dv-catalog-bar__task">{{ task }}</span>
    <v-tooltip
      location="bottom"
      max-width="280"
      text="Credits are used when you apply a draft, not when you publish. Discarding is free."
    >
      <template #activator="{ props: tip }">
        <span v-bind="tip" class="dv-catalog-bar__allowance" tabindex="0">{{ allowance }}</span>
      </template>
    </v-tooltip>
    <v-btn
      icon
      size="28"
      variant="text"
      class="dv-catalog-bar__exit"
      aria-label="Leave Catalog Co-Pilot"
      @click="emit('exit')"
    >
      <v-icon size="16">x</v-icon>
      <v-tooltip activator="parent" location="bottom">Leave Catalog Co-Pilot</v-tooltip>
    </v-btn>
  </section>
</template>

<style scoped>
.dv-catalog-bar {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  min-height: var(--mp-component-control-height);
  padding: var(--mp-space-6) var(--mp-space-8) var(--mp-space-6) var(--mp-space-20);
  background: rgb(var(--v-theme-surface));
  color: var(--on-surface);
  border-bottom: 1px solid var(--border-default);
  flex-shrink: 0;
}

.dv-catalog-bar__task {
  flex: 1;
  min-width: 0;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-compact);
  overflow-wrap: anywhere;
}

.dv-catalog-bar__allowance {
  flex-shrink: 0;
  font-size: var(--mp-fontSize-12);
  font-variant-numeric: tabular-nums;
  color: var(--on-surface-muted);
  white-space: nowrap;
}

.dv-catalog-bar__allowance:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: var(--mp-radius-4);
}

.dv-catalog-bar__exit {
  flex-shrink: 0;
  color: var(--on-surface-muted);
}
</style>
