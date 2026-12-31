<script setup lang="ts">
// The icon in every top bar that goes to the other places of the partner portal, each at its own address: the partner's
// side as it will be and as it is today, what merchants see, and Maropost's side.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const route = useRoute()
const portal = usePartnerPortal()
const open = ref(false)

const at = (pattern: RegExp) => pattern.test(route.path)
const onPartnerSide = () => at(/^\/partners(\/|$)/)
const PLACES = [
  { title: 'Partner portal', sub: 'What partners will have', to: '/partners?view=future', shown: '/partners', icon: 'handshake', here: () => onPartnerSide() && !portal.todayOnly },
  { title: 'Today’s portal', sub: 'What partners have now, redrawn', to: '/partners?view=today', shown: '/partners?view=today', icon: 'history', here: () => onPartnerSide() && portal.todayOnly },
  { title: 'App store', sub: 'For merchants', to: '/apps', shown: '/apps', icon: 'blocks', here: () => at(/^\/(apps|your-apps)(\/|$)/) },
  { title: 'Agency directory', sub: 'For merchants', to: '/agencies', shown: '/agencies', icon: 'store', here: () => at(/^\/agencies(\/|$)/) },
  { title: 'Partner admin', sub: 'For Maropost’s partner team', to: '/partner-admin', shown: '/partner-admin', icon: 'shield-check', here: () => at(/^\/partner-admin(\/|$)/) },
  { title: 'Maropost app', sub: 'The future app', to: '/', shown: '/', icon: 'layout-dashboard', here: () => false },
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
        <RouterLink v-for="place in PLACES" :key="place.to" class="um-item" :class="{ 'um-item--active': place.here() }" :aria-current="place.here() ? 'page' : undefined" :to="place.to">
          <v-icon class="um-item__icon" size="20">{{ place.icon }}</v-icon>
          <span class="um-item__body">
            <span class="um-item__title d-block">{{ place.title }}</span>
            <span class="um-item__sub d-block">{{ place.sub }}</span>
          </span>
          <span class="um-item__aside places__address">{{ place.shown }}</span>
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
