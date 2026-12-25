<script setup lang="ts">
import MpListRow from '@/components/MpListRow.vue'

/**
 * DvTodayRows — what the shop needs from its people today, how many of each: where a conversation with Da Vinci
 * starts, on its landing page, and as the answer to "What needs my attention today?". The host decides what a
 * press does. The counts are `useDaVinciToday`; the rows never hold a zero.
 */
defineProps<{ rows: ReadonlyArray<{ id: string; count: number; label: string }> }>()

const emit = defineEmits<{
  /** The row pressed: its id. */
  select: [id: string]
}>()

/** Enter held down presses a row again and again: once is meant. */
const holdOnce = (event: KeyboardEvent) => { if (event.repeat) event.preventDefault() }
</script>

<template>
  <div class="dv-today">
    <MpListRow v-for="row in rows" :key="row.id" variant="divided" clickable class="dv-today__row" @keydown.enter="holdOnce" @click="emit('select', row.id)">
      <span class="dv-today__words"><span class="d-sr-only">See</span><strong class="dv-today__count">{{ row.count.toLocaleString('en-US') }}</strong> {{ row.label }}</span>
      <template #trailing><v-icon size="16" aria-hidden="true">chevron-right</v-icon></template>
    </MpListRow>
  </div>
</template>

<style scoped>
/* Straight lines between the rows, whatever they stand in. */
.dv-today .dv-today__row {
  border-radius: 0;
}

.dv-today__words {
  display: flex;
  align-items: baseline;
  gap: var(--mp-space-10);
  font-size: var(--mp-fontSize-14);
  line-height: var(--mp-lineHeight-snug);
}

/* The figures stand in one column, so the words line up beside them. */
.dv-today__count {
  flex: none;
  min-width: var(--mp-space-32);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}
</style>
