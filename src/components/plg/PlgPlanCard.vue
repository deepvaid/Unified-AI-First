<script setup lang="ts">
// One tier on the plans page: its price, what is in it, and the button that puts it in the order.
// A cloud's plans and a store's Merchandising packages are the same card.
import type { PlanFeature } from '@/stores/usePlg'

withDefaults(defineProps<{
  name: string
  /** "Start here". The accent goes on it with `featured`. */
  badge: string
  /** Formatted, in the currency on show. */
  price: string
  caption?: string
  features: readonly PlanFeature[]
  current?: boolean
  /** The one tier worth pointing at. */
  featured?: boolean
}>(), { caption: '', current: false, featured: false })

defineSlots<{
  /** In place of the plain price: an offer's old and new one. */
  price?(): unknown
  /** Under the price: an offer, or what the tier would mean for this store. */
  note?(): unknown
  action(): unknown
}>()
</script>

<template>
  <v-card
    flat
    border
    rounded="lg"
    class="plan-card d-flex flex-column"
    :class="{ 'plan-card--featured': featured }"
  >
    <div v-if="current" class="plan-card__ribbon">Current plan</div>

    <div class="plan-card__body flex-grow-1">
      <v-chip size="small" :color="featured ? 'primary' : 'default'" variant="tonal" class="mb-3">{{ badge }}</v-chip>
      <div class="plan-card__name">{{ name }}</div>
      <div class="plan-card__price">
        <slot name="price">{{ price }}<span class="plan-card__unit">/mo</span></slot>
      </div>
      <div v-if="caption" class="plan-card__caption">{{ caption }}</div>
      <slot name="note" />

      <v-divider class="my-3" />

      <ul class="plan-card__features">
        <li v-for="f in features" :key="f.label" :class="{ 'plan-card__feature--excluded': !f.included }">
          <v-icon size="16" :color="f.included ? 'success' : undefined">{{ f.included ? 'check' : 'minus' }}</v-icon>
          <span><span v-if="!f.included" class="d-sr-only">Not included: </span>{{ f.label }}</span>
        </li>
      </ul>
    </div>

    <div class="plan-card__footer">
      <slot name="action" />
    </div>
  </v-card>
</template>

<style scoped>
.plan-card {
  position: relative;
  height: 100%;
  overflow: hidden;
}

.plan-card__ribbon {
  padding: var(--mp-space-6) var(--mp-space-16);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: 0.03em;
  text-transform: uppercase;
  text-align: center;
  color: rgb(var(--v-theme-on-surface-variant));
  background: rgba(var(--v-theme-on-surface), 0.05);
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

/* The accent belongs to the plan worth choosing, not the one already owned. */
.plan-card--featured {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: inset 0 0 0 1px rgb(var(--v-theme-primary));
}

.plan-card__body {
  padding: var(--mp-space-16);
}

.plan-card__name {
  margin-bottom: var(--mp-space-6);
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-bold);
  color: rgb(var(--v-theme-on-surface));
}

.plan-card__price {
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.2;
  color: rgb(var(--v-theme-on-surface));
}

.plan-card__unit {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  color: rgb(var(--v-theme-on-surface-variant));
}

.plan-card__caption {
  font-size: var(--mp-fontSize-12);
  color: rgb(var(--v-theme-on-surface-variant));
}

.plan-card__features {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  list-style: none;
}

.plan-card__features li {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
  font-size: var(--mp-fontSize-13);
  color: rgb(var(--v-theme-on-surface));
}

.plan-card__feature--excluded {
  color: rgb(var(--v-theme-on-surface-variant));
}

.plan-card__footer {
  margin-top: auto;
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}
</style>
