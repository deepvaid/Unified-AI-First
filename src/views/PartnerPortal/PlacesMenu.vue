<script setup lang="ts">
// The icon in every top bar that goes to the other places of the partner portal, each at its own address: the partner's
// side as it will be and as it is today, what merchants see, and Maropost's side.
import { ref } from 'vue'

const open = ref(false)

/** `here` is every address that belongs to the place. */
const PLACES: { title: string; sub: string; to: string; icon: string; here?: RegExp }[] = [
  { title: 'Partner portal', sub: 'What partners will have', to: '/partners', icon: 'handshake', here: /^\/partners(\/|$)/ },
  { title: 'Today’s portal', sub: 'What partners have now, redrawn', to: '/partners-today', icon: 'history', here: /^\/partners-today(\/|$)/ },
  { title: 'App store', sub: 'For merchants', to: '/apps', icon: 'blocks', here: /^\/(apps|your-apps)(\/|$)/ },
  { title: 'Agency directory', sub: 'For merchants', to: '/agencies', icon: 'store', here: /^\/agencies(\/|$)/ },
  { title: 'Partner admin', sub: 'For Maropost’s partner team', to: '/partner-admin', icon: 'shield-check', here: /^\/partner-admin(\/|$)/ },
  { title: 'Maropost app', sub: 'The future app', to: '/', icon: 'layout-dashboard' },
]
</script>

<template>
  <v-menu v-model="open" location="bottom end" offset="8">
    <template #activator="{ props: menuProps }">
      <v-tooltip text="Go to" location="bottom" :disabled="open">
        <template #activator="{ props: tooltipProps }">
          <v-btn v-bind="{ ...tooltipProps, ...menuProps }" icon size="40" variant="text" aria-label="Go to another part of the partner portal" aria-haspopup="dialog"><v-icon>grip</v-icon></v-btn>
        </template>
      </v-tooltip>
    </template>
    <nav class="places" aria-label="Parts of the partner portal">
      <div class="um-section um-section--last">
        <div class="um-subheader">Go to</div>
        <RouterLink v-for="place in PLACES" :key="place.to" class="um-item" :class="{ 'um-item--active': place.here?.test($route.path) }" :aria-current="place.here?.test($route.path) ? 'page' : undefined" :to="place.to">
          <v-icon class="um-item__icon" size="20">{{ place.icon }}</v-icon>
          <span class="um-item__body">
            <span class="um-item__title d-block">{{ place.title }}</span>
            <span class="um-item__sub d-block">{{ place.sub }}</span>
          </span>
          <span class="um-item__aside places__address">{{ place.to }}</span>
        </RouterLink>
      </div>
    </nav>
  </v-menu>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';

.places {
  width: min(380px, calc(100vw - var(--mp-space-24)));
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  background: var(--surface-overlay);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
}

.places__address {
  font-family: var(--mp-fontFamily-mono);
}
</style>
