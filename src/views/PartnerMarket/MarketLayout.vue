<script setup lang="ts">
// The public side of the partner portal: the app store and the agency directory, as a merchant finds them. A site
// header of its own over plain pages, no admin menu. The visitor is the prototype's own shop (partners/visitor.ts).
import maropostLogo from '@/assets/maropost-logo.svg?raw'
import PartnerUserMenu from '@/views/PartnerPortal/PartnerUserMenu.vue'
import PlacesMenu from '@/views/PartnerPortal/PlacesMenu.vue'
import { VISITOR } from '@/partners/visitor'
import { pageKey } from '@/router/pageKey'
import { usePartnerMarket } from '@/stores/usePartnerMarket'

const market = usePartnerMarket()
</script>

<template>
  <div class="pm-site">
    <header class="pm-bar">
      <div class="pm-bar__in">
        <RouterLink :to="{ name: 'PartnerAppStore' }" class="pm-bar__logo" aria-label="Maropost app store"><span aria-hidden="true" v-html="maropostLogo" /></RouterLink>
        <nav class="pm-bar__nav" aria-label="Main navigation">
          <RouterLink :to="{ name: 'PartnerAppStore' }" class="pm-bar__link" :class="{ 'is-here': $route.path.startsWith('/apps') }">Apps</RouterLink>
          <RouterLink :to="{ name: 'PartnerDirectory' }" class="pm-bar__link" :class="{ 'is-here': $route.path.startsWith('/agencies') }">Agencies</RouterLink>
          <RouterLink :to="{ name: 'PartnerYourApps' }" class="pm-bar__link" :class="{ 'is-here': $route.name === 'PartnerYourApps' }">Your apps<span v-if="market.installed.length" class="pm-bar__count">{{ market.installed.length }}</span></RouterLink>
        </nav>
        <span class="pm-bar__store">{{ VISITOR.store }}</span>
        <PlacesMenu />
        <PartnerUserMenu :place="VISITOR.store" />
      </div>
    </header>

    <div id="portal-page" tabindex="-1" class="pm-main"><router-view :key="pageKey" /></div>

    <footer class="pm-foot">
      <div class="pm-foot__in">
        <span>Do you build for Maropost stores, or look after them?</span>
        <RouterLink :to="{ name: 'PartnerApply' }" class="mp-link">Become a partner</RouterLink>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* What is reached with Shift and Tab stops below the bar, not behind it. */
:global(html:has(.pm-bar)) {
  scroll-padding-top: calc(var(--mp-space-64) + var(--mp-space-16));
}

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
  --pm-main-start: var(--mp-space-40);
  --pm-main-end: var(--mp-space-64);
  flex: 1 1 auto;
  padding-block: var(--pm-main-start) var(--pm-main-end);
  /* Skipped to, it stops under the bar. */
  scroll-margin-top: var(--mp-space-64);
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

/* No room for the store's name beside the links: it is in the menu under your initials too. */
@media (max-width: 760px) {
  .pm-bar__store {
    display: none;
  }
}

/* On a phone the links take the width: the logo goes where Apps goes. */
@media (max-width: 640px) {
  .pm-bar__in,
  .pm-main,
  .pm-foot__in {
    padding-inline: var(--mp-space-16);
  }

  .pm-bar__in {
    gap: var(--mp-space-8);
  }

  .pm-bar__logo,
  .pm-bar__count {
    display: none;
  }

  .pm-bar__nav {
    gap: 0;
  }

  .pm-bar__link {
    flex: 1 1 auto;
    justify-content: center;
    padding-inline: var(--mp-space-4);
  }

  .pm-main {
    --pm-main-start: var(--mp-space-24);
    --pm-main-end: var(--mp-space-48);
  }
}
</style>
