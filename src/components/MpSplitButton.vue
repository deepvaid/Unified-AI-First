<script setup lang="ts">
// A button that opens a short list of actions: "New product ▾" → New product, New kit.
// The pattern was hand-written on six pages (a v-menu, a v-btn with a chevron, a v-list of
// MpMenuItems); this owns the button, the chevron, the menu role and the item markup.
//
// One hit target: the whole button opens the list. There is no default action on the
// label, so the list always says what will happen.
import { mergeProps } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import MpMenuItem from './MpMenuItem.vue'

export interface SplitButtonItem {
  key: string
  /** Verb-first label ("New kit", "Import over FTP"). */
  title: string
  subtitle?: string
  /** Leading Lucide icon. */
  icon?: string
  disabled?: boolean
  /** Destructive action. Place it last, with `divider`. */
  danger?: boolean
  /** A rule above this item, to set a group apart. */
  divider?: boolean
  /** Makes the item a link; `select` still fires. */
  to?: RouteLocationRaw
}

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  label: string
  /** Leading Lucide icon. */
  icon?: string
  items: SplitButtonItem[]
  /** `prominent` is the page's primary action (solid); `default` is outlined. */
  emphasis?: 'default' | 'prominent'
  disabled?: boolean
  /** Names the list for assistive technology. Defaults to the label. */
  menuLabel?: string
}>(), {
  emphasis: 'default',
  disabled: false,
})

const emit = defineEmits<{ select: [key: string] }>()
</script>

<template>
  <v-menu location="bottom end" :disabled="disabled || !items.length">
    <template #activator="{ props: menu }">
      <v-btn
        v-bind="mergeProps(menu, $attrs)"
        class="text-none mp-split-button"
        :color="emphasis === 'prominent' ? 'primary' : undefined"
        :variant="emphasis === 'prominent' ? 'flat' : 'outlined'"
        :prepend-icon="icon"
        append-icon="chevron-down"
        :disabled="disabled || !items.length"
      >
        {{ label }}
      </v-btn>
    </template>
    <v-list role="menu" :aria-label="menuLabel ?? label">
      <template v-for="item in items" :key="item.key">
        <v-divider v-if="item.divider" class="my-1" />
        <MpMenuItem
          :title="item.title"
          :subtitle="item.subtitle"
          :icon="item.icon"
          :danger="item.danger"
          :disabled="item.disabled"
          :to="item.to"
          @click="emit('select', item.key)"
        />
      </template>
    </v-list>
  </v-menu>
</template>
