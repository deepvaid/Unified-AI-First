<script setup lang="ts" generic="Value extends string">
// Pick one, with every choice in view: the builder's figure and its chart. A list that can grow long, such
// as the data or the fields a widget can be split by, is searched or opened instead.
withDefaults(defineProps<{
  items: Array<{ value: Value; label: string; icon?: string }>
  /** What the group is, for a screen reader: "Chart". */
  ariaLabel: string
  /** `compact` when there are many. */
  density?: 'default' | 'compact'
}>(), { density: 'default' })

const model = defineModel<Value>({ required: true })
</script>

<template>
  <div class="choice-tiles" :class="`choice-tiles--${density}`" role="group" :aria-label="ariaLabel">
    <button
      v-for="item in items"
      :key="item.value"
      type="button"
      class="choice-tiles__tile"
      :class="{ 'choice-tiles__tile--on': model === item.value }"
      :aria-pressed="model === item.value"
      @click="model = item.value"
    >
      <v-icon v-if="item.icon" size="16">{{ item.icon }}</v-icon>
      <span>{{ item.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.choice-tiles {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

.choice-tiles__tile {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
  padding-inline: var(--mp-space-14);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-input-radius);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
  transition: border-color 120ms ease, background 120ms ease;
}

.choice-tiles--compact {
  gap: var(--mp-space-6);
}

.choice-tiles--compact .choice-tiles__tile {
  min-height: var(--mp-component-field-height-sm);
  padding-inline: var(--mp-space-10);
}

.choice-tiles__tile:not(.choice-tiles__tile--on):hover {
  background: var(--surface-secondary);
}

.choice-tiles__tile:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.choice-tiles__tile--on {
  border-color: rgb(var(--v-theme-primary));
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 8%, var(--surface-primary));
}

.choice-tiles__tile--on .v-icon {
  color: rgb(var(--v-theme-primary));
}
</style>
