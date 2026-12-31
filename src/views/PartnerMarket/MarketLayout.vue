<script setup lang="ts">
// The public side of the partner portal: the app store and the agency directory, as a merchant finds them. A site
// header of its own over plain pages, no admin menu. The visitor is the prototype's own shop (partners/visitor.ts).
import maropostLogo from '@/assets/maropost-logo.svg?raw'
import PartnerUserMenu from '@/views/PartnerPortal/PartnerUserMenu.vue'
import { VISITOR } from '@/partners/visitor'
import { pageKey } from '@/router/pageKey'
import { usePartnerMarket } from '@/stores/usePartnerMarket'

const market = usePartnerMarket()
</script>

<template>
  <div class="pm-site">
    <header class="pm-bar">
      <div class="pm-bar__in">
        <RouterLink :to="{ name: 'PartnerAppStore' }" class="pm-bar__logo" aria-label="Maropost app store"><span class="pm-bar__word" aria-hidden="true" v-html="maropostLogo" /><span class="pm-bar__m" aria-hidden="true">M</span></RouterLink>
        <nav class="pm-bar__nav" aria-label="Main navigation">
          <RouterLink :to="{ name: 'PartnerAppStore' }" class="pm-bar__link" :class="{ 'is-here': $route.path.startsWith('/apps') }">Apps</RouterLink>
          <RouterLink :to="{ name: 'PartnerDirectory' }" class="pm-bar__link" :class="{ 'is-here': $route.path.startsWith('/agencies') }">Agencies</RouterLink>
          <RouterLink :to="{ name: 'PartnerYourApps' }" class="pm-bar__link" :class="{ 'is-here': $route.name === 'PartnerYourApps' }">Your apps<span v-if="market.installed.length" class="pm-bar__count">{{ market.installed.length }}</span></RouterLink>
        </nav>
        <span class="pm-bar__store">{{ VISITOR.store }}</span>
        <PartnerUserMenu :place="VISITOR.store" />
      </div>
    </header>

    <div class="pm-main"><router-view :key="pageKey" /></div>

    <footer class="pm-foot">
      <div class="pm-foot__in">
        <span>Do you build for Maropost stores, or look after them?</span>
        <RouterLink :to="{ name: 'PartnerHome' }" class="mp-link">Go to the partner portal</RouterLink>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* The page background the admin's pages have (shell-variants.css), without its dots. */
.pm-site {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--mp-canvas-bed);
}

.pm-bar {
  position: sticky;
  top: 0;
  z-index: var(--mp-zIndex-bulkActionBar);
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.pm-bar__in,
.pm-main,
.pm-foot__in {
  width: 100%;
  max-width: var(--mp-layout-contentMaxWidth);
  margin-inline: auto;
  padding-inline: var(--mp-space-24);
}

.pm-bar__in {
  display: flex;
  align-items: center;
  gap: var(--mp-space-24);
  min-height: 64px;
}

.pm-bar__logo {
  display: inline-flex;
  align-items: center;
  min-height: var(--mp-component-control-height);
  color: inherit;
}

.pm-bar__logo :deep(svg) {
  display: block;
  width: auto;
  height: var(--mp-space-20);
}

/* The name does not fit on a phone: its first letter, as in the closed side menu. */
.pm-bar__m {
  display: none;
  place-items: center;
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border-radius: var(--mp-radius-8);
  background: var(--ink-panel-bg);
  color: var(--ink-panel-fg);
  font-weight: var(--mp-fontWeight-bold);
}

.pm-bar__nav {
  display: flex;
  flex: 1 1 auto;
  gap: var(--mp-space-4);
  min-width: 0;
}

.pm-bar__link {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  min-height: var(--mp-component-control-height);
  padding-inline: var(--mp-space-12);
  border-radius: var(--mp-radius-full);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  text-decoration: none;
  white-space: nowrap;
}

.pm-bar__link:hover,
.pm-bar__link.is-here {
  background: var(--surface-interactive);
  color: var(--on-surface);
}

.pm-bar__link:focus-visible,
.pm-bar__logo:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.pm-bar__count {
  min-width: var(--mp-space-20);
  padding-inline: var(--mp-space-6);
  border-radius: var(--mp-radius-full);
  background: var(--accent-container);
  color: var(--accent-on-container);
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-space-20);
  text-align: center;
}

.pm-bar__store {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
  white-space: nowrap;
}

.pm-main {
  flex: 1 1 auto;
  padding-block: var(--mp-space-40) var(--mp-space-64);
}

.pm-foot {
  border-top: 1px solid var(--border-subtle);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

.pm-foot__in {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-12);
  padding-block: var(--mp-space-20);
}

/* On a phone: the logo gives way, and the links take the width. */
@media (max-width: 600px) {
  .pm-bar__in,
  .pm-main,
  .pm-foot__in {
    padding-inline: var(--mp-space-16);
  }

  .pm-bar__in {
    gap: var(--mp-space-8);
  }

  .pm-bar__word,
  .pm-bar__store {
    display: none;
  }

  .pm-bar__m {
    display: grid;
  }

  .pm-bar__nav {
    gap: 0;
  }

  .pm-bar__link {
    padding-inline: var(--mp-space-8);
  }

  .pm-main {
    padding-block: var(--mp-space-24) var(--mp-space-48);
  }
}
</style>
