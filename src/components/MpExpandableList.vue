<script setup lang="ts">
// A list of values in the space of one: the first as a chip, then "+N more" that shows the
// rest. It is the overflow cell of the Data Table pattern (a product's collections, a menu's
// items), which was hand-written per table.
//
// The rest opens in a panel, one value to a line. The panel has one size limit however many
// values it holds: a long value wraps at its width, and past its height the panel scrolls. (It
// was a tooltip with every value on one line, which grew sideways with the list and ran off the
// window at ten values.)
//
// The panel opens on hover, and on a click, a tap or Enter, so "+N more" is a tab stop. It does
// not open on focus alone: Escape hands focus back to "+N more", which would open it again. Tab
// from "+N more" moves into the open panel, where the arrow keys scroll a long list.
import { computed, ref, useId } from 'vue'

const props = withDefaults(defineProps<{
  items: string[]
  /** How many values show as chips before "+N more". */
  visible?: number
  /** What to say when there are no values. Nothing renders without it. */
  emptyText?: string
}>(), {
  visible: 1,
})

const shown = computed(() => props.items.slice(0, props.visible))
const rest = computed(() => props.items.slice(props.visible))
const panelId = useId()
const open = ref(false)
</script>

<template>
  <div v-if="items.length" class="mp-expandable-list d-flex flex-wrap align-center ga-1">
    <v-chip v-for="item in shown" :key="item" size="x-small" variant="tonal" label>{{ item }}</v-chip>
    <v-menu
      v-if="rest.length"
      v-model="open"
      location="bottom start"
      open-on-hover
      :open-on-focus="false"
      :open-on-click="false"
      :close-on-content-click="false"
    >
      <template #activator="{ props: menu }">
        <v-chip
          v-bind="menu"
          size="x-small"
          variant="text"
          tabindex="0"
          role="button"
          aria-haspopup="true"
          :aria-controls="panelId"
          :aria-label="`${rest.length} more: ${rest.join(', ')}`"
          @click="open = true"
        >+{{ rest.length }} more</v-chip>
      </template>
      <v-list :id="panelId" class="mp-expandable-list__panel" tabindex="0" :aria-label="`${rest.length} more`">
        <v-list-item v-for="item in rest" :key="item" class="mp-expandable-list__value" :title="item" />
      </v-list>
    </v-menu>
  </div>
  <span v-else-if="emptyText" class="mp-expandable-list__empty text-body-2 text-medium-emphasis">{{ emptyText }}</span>
</template>

<style scoped>
/* The panel is the menu surface (the global popover rule gives it the fill, border, radius and
   shadow). These are its limits. `.v-overlay__content > .v-list` is there to outrank that rule,
   which hides overflow. */
.v-overlay__content > .v-list.mp-expandable-list__panel {
  max-width: var(--mp-component-expandableList-panelMaxWidth);
  max-height: var(--mp-component-expandableList-panelMaxHeight);
  overflow-y: auto;
}

.mp-expandable-list__panel:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

/* A value is text, not an action: no pointer, and a long one wraps where a menu item would be cut. */
.mp-expandable-list__value {
  cursor: default;
}

.mp-expandable-list__value :deep(.v-list-item-title) {
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
