<script setup lang="ts">
// The Filter button on its own: an outlined button at the control height with a count of
// what is applied. MpDataTableToolbar composes it for its drawer button and its quick-filter
// pill; a page uses it directly where the filters open from somewhere else (Service inbox).
//
// It opens nothing itself. Attrs fall through to the button, so a `v-menu` activator's
// props, `@click` and an `aria-label` all bind to the control that takes focus.
defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  /** How many filters are applied. 0 shows no badge. */
  count?: number
  label?: string
  /** Leading Lucide icon; `false` for none. */
  icon?: string | false
  /** Trailing Lucide icon: `chevron-down` when the button opens a menu, not a drawer. */
  appendIcon?: string
}>(), {
  count: 0,
  label: 'Filter',
  icon: 'list-filter',
})
</script>

<template>
  <v-badge
    class="mp-filter-button"
    :model-value="count > 0"
    :content="count"
    color="primary"
    location="top end"
    offset-x="8"
    offset-y="6"
  >
    <v-btn
      variant="outlined"
      class="text-none mp-filter-button__btn"
      :prepend-icon="icon || undefined"
      :append-icon="appendIcon"
      :aria-label="count > 0 ? `${label} (${count} applied)` : undefined"
      v-bind="$attrs"
    >
      <slot>{{ label }}</slot>
    </v-btn>
  </v-badge>
</template>

<style scoped>
/* One height for every control in a toolbar row: the shared 40px control baseline. */
.mp-filter-button__btn {
  height: var(--mp-component-control-height);
}
</style>
