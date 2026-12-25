<script setup lang="ts">
/**
 * DvPills — what to ask Da Vinci next, as pills side by side: at the start of a conversation and under an
 * answer. Pressing one says it in the conversation. Words only: a mark beside each said nothing the words do not.
 */
defineProps<{ pills: ReadonlyArray<{ label: string; value: string }> }>()

const emit = defineEmits<{
  /** What to ask. */
  select: [value: string]
}>()
</script>

<template>
  <div class="dv-pills">
    <button v-for="pill in pills" :key="pill.value" type="button" class="dv-landing__pill" @click="emit('select', pill.value)">{{ pill.label }}</button>
  </div>
</template>

<style scoped>
.dv-pills {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6);
}

.dv-landing__pill {
  min-height: var(--mp-component-segmented-height-sm);
  padding: var(--mp-space-6) var(--mp-space-10);
  border: 1px solid var(--dv-border);
  border-radius: var(--mp-radius-16);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font: inherit;
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-snug);
  text-align: start;
  cursor: pointer;
  transition: background var(--mp-motion-duration-fast) var(--mp-motion-easing-standard), border-color var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.dv-landing__pill:hover {
  border-color: var(--dv-accent);
  background: var(--dv-accent-soft);
  color: var(--dv-text-primary);
}

.dv-landing__pill:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: var(--mp-space-2);
}

/* Pressed with a finger. */
@media (pointer: coarse) {
  .dv-landing__pill {
    min-height: var(--mp-component-control-height);
  }
}
</style>
