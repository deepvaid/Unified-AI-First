<script setup lang="ts">
import { computed } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import type { PlgCloud } from '@/stores/usePlg'

// One line of what the plan covers: a cloud or an add-on, what it did this month, and its price. A
// cloud keeps its own colour. The bar only repeats what the words say, so it is hidden from
// assistive tech and gone where there is no room.

const props = defineProps<{
  name: string
  icon: string
  /** "Professional · 640K of 10M emails sent this month" */
  detail: string
  /** Gives the row its colour; an add-on has none. */
  cloud?: PlgCloud
  /** "$899.00" */
  price?: string
  /** "/mo", "/yr". */
  per?: string
  /** Set when the row is anything but active and paid. */
  chipText?: string
  chipColor?: string
  /** How much of its limit is used, 0 to 100. Absent: it has no limit. */
  percent?: number
}>()

const accent = computed(() => (props.cloud ? `var(--cloud-${props.cloud}-accent)` : 'var(--accent-default)'))
</script>

<template>
  <MpListRow variant="divided" :title="name" :subtitle="detail" class="plan-row" :style="{ '--plan-row-accent': accent }">
    <template #lead><span class="plan-row__tile"><v-icon size="20">{{ icon }}</v-icon></span></template>
    <template #trailing>
      <v-chip v-if="chipText" :color="chipColor" size="small" variant="tonal">{{ chipText }}</v-chip>
      <span v-if="percent !== undefined" class="plan-row__bar" aria-hidden="true"><span :style="{ width: `${Math.max(3, percent)}%` }" /></span>
      <span v-if="price" class="plan-row__price">{{ price }}<small v-if="per">{{ per }}</small></span>
      <span class="plan-row__menu"><slot name="menu" /></span>
    </template>
  </MpListRow>
</template>

<style scoped lang="scss">
.plan-row {
  min-height: var(--mp-space-64);
}

.plan-row :deep(.mp-list-row__trailing) {
  gap: var(--mp-space-16);
}

.plan-row__tile {
  display: grid;
  place-items: center;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-12);
  background: color-mix(in srgb, var(--plan-row-accent) 14%, var(--surface-primary));
  color: var(--plan-row-accent);
}

.plan-row__bar {
  width: calc(var(--mp-space-80) * 1.5);
  height: var(--mp-space-6);
  overflow: hidden;
  border-radius: var(--mp-radius-full);
  background: color-mix(in srgb, var(--plan-row-accent) 16%, var(--surface-primary));
}

.plan-row__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--plan-row-accent);
}

.plan-row__price {
  min-width: calc(var(--mp-space-48) * 2);
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  text-align: end;
  color: var(--on-surface);
}

.plan-row__price small {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-regular);
  color: var(--on-surface-muted);
}

/* Kept without a menu too, so every price ends on one line. */
.plan-row__menu {
  min-width: var(--mp-space-28);
}

@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  .plan-row__bar {
    display: none;
  }

  /* The price goes under the words, in line with them, so they keep the row's full width. */
  .plan-row {
    flex-wrap: wrap;
    padding-block: var(--mp-space-12);
  }

  .plan-row :deep(.mp-list-row__body) {
    flex-basis: calc(100% - var(--mp-space-64));
  }

  .plan-row :deep(.mp-list-row__trailing) {
    --plan-row-indent: calc(var(--mp-space-40) + var(--mp-component-listItem-gap));
    width: calc(100% - var(--plan-row-indent));
    margin-inline-start: var(--plan-row-indent);
    gap: var(--mp-space-8);
  }

  .plan-row__price {
    min-width: 0;
    text-align: start;
  }

  .plan-row__menu {
    margin-inline-start: auto;
  }
}
</style>
