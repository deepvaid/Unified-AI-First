<script setup lang="ts">
// The app bar as a frame: the bar itself, its height and insets, and three places for parts.
// It draws nothing of its own. AppBar is this app's composition of it (search, quick create,
// notifications, Da Vinci, the user menu); another app fills the same places with its own parts.
//
//   #start    the leading part, which takes the spare width (the search)
//   #actions  the utilities, at the end
//   #end      the last part, set apart by a rule (the user menu)
//   default   overlays the bar owns (a full-screen search)
import { mp_layout_appbarHeight } from '@/design-tokens/generated/tokens'
</script>

<template>
  <v-app-bar :height="Number.parseInt(mp_layout_appbarHeight, 10)" color="surface" flat class="mp-appbar">
    <div class="mp-appbar-shell w-100 d-flex align-center px-4 gap-2">
      <slot name="start" />

      <v-spacer />

      <slot name="actions" />

      <span v-if="$slots.end" class="appbar-divider" aria-hidden="true"></span>

      <slot name="end" />
    </div>

    <slot />
  </v-app-bar>
</template>

<style scoped>
/* Classic chrome; the studio shell and the sidebar skins override it in shell-variants.css,
   by these class names. */
.mp-appbar {
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-primary);
}

.mp-appbar :deep(.v-toolbar__content) {
  background: transparent;
}

.mp-appbar-shell {
  min-width: 0;
  padding: 0 var(--mp-space-24);
  height: 100%;
  /* Transparent so the header (.mp-appbar) is the single painted surface —
     lets the shell-variant nav color show through instead of a white wrapper. */
  background: transparent;
}

.appbar-divider {
  display: block;
  width: 1px;
  height: var(--mp-space-24);
  margin-inline: var(--mp-space-8);
  background: var(--border-default);
  flex-shrink: 0;
}

/* On a phone the bar is full: its space says what the rule says. */
@media (max-width: 600px) {
  .appbar-divider {
    display: none;
  }
}
</style>
