<script setup lang="ts">
import { watchEffect } from 'vue'
import { RouterLink } from 'vue-router'
import { setPageTitle } from '@/composables/usePageTitle'

const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  backTo?: string | Record<string, unknown>
  level?: 1 | 2
  density?: 'default' | 'compact'
  /** Muted, uppercase, tracked label above the title (e.g. "COMMERCE · ORDERS"). */
  eyebrow?: string
  /**
   * Visual weight. 'prominent' renders the title (and subtitle) as a two-tone
   * display-scale masthead. Shared system-wide vocabulary (P2-7).
   */
  emphasis?: 'default' | 'prominent'
}>(), {
  level: 1,
  density: 'default',
  emphasis: 'default',
})

// The page's own heading names the document (WCAG 2.4.2).
watchEffect(() => {
  if (props.level === 1) setPageTitle(props.title)
})
</script>

<template>
  <div class="mp-page-header" :class="density === 'compact' ? 'mb-1' : 'mb-2'">
    <div class="mp-page-header__top d-flex align-start ga-3">
      <div class="mp-page-header__main min-width-0 flex-grow-1 d-flex align-start ga-3">
        <div
          class="mp-page-header__heading min-width-0 flex-grow-1"
          :class="{ 'mp-page-header__heading--back': backTo }"
        >
          <span v-if="eyebrow" class="mp-page-header__eyebrow mp-meta-label">{{ eyebrow }}</span>

          <RouterLink
            v-if="backTo"
            v-slot="{ href, navigate }"
            :to="backTo"
            custom
          >
            <a
              class="mp-page-header__back"
              :href="href"
              aria-label="Back"
              @click="navigate"
            >
              <v-icon size="20">chevron-left</v-icon>
            </a>
          </RouterLink>

          <div v-if="emphasis === 'prominent'" class="mp-headline-duo">
            <component
              :is="level === 2 ? 'h2' : 'h1'"
              class="is-ink mp-display-sm"
            >{{ title }}</component>
            <span v-if="subtitle" class="is-muted mp-display-sm">{{ subtitle }}</span>
          </div>

          <template v-else>
            <div v-if="$slots['title-append']" class="mp-page-header__title-row">
              <component
                :is="level === 2 ? 'h2' : 'h1'"
                class="mp-page-header__title mp-page-title"
                :class="{ 'mp-page-title--sm': level === 2 }"
              >{{ title }}</component>
              <slot name="title-append" />
            </div>
            <component
              :is="level === 2 ? 'h2' : 'h1'"
              v-else
              class="mp-page-header__title mp-page-title"
              :class="{ 'mp-page-title--sm': level === 2 }"
            >{{ title }}</component>
            <div v-if="subtitle" class="mp-page-header__subtitle mp-page-subtitle mt-1">
              {{ subtitle }}
            </div>
          </template>
        </div>
        <div v-if="$slots.actions" class="mp-page-header__actions d-flex align-center ga-2 flex-shrink-0">
          <slot name="actions" />
        </div>
      </div>
    </div>
  </div>

  <slot name="tabs" />
</template>

<style scoped>
.mp-page-header__title {
  /* A name can be one long word: it breaks before it runs under the buttons beside it. */
  min-width: 0;
  line-height: 1.2;
  color: rgb(var(--v-theme-on-surface));
  overflow-wrap: break-word;
}

/* `#title-append`: a status chip beside the title (a payment's amount + its state). */
.mp-page-header__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-12);
}

/* Actions sit beside the title while the title keeps its minimum width; past that
   they wrap under it. Content-driven, not viewport-driven: a docked Da Vinci drawer
   narrows the page without changing the viewport, and a wide action cluster used to
   squeeze the title into a sliver ("40 of 40 / products"). */
.mp-page-header__main {
  flex-wrap: wrap;
}

.mp-page-header__heading {
  flex: 1 1 var(--mp-component-pageHeader-titleMinWidth);
}

/* With a back link the heading is two columns: the link in the first, on the title's row and
   centred on it, and the eyebrow, title and subtitle in the second. So the link sits on the
   title line at either level, with or without an eyebrow above. */
.mp-page-header__heading--back {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  column-gap: var(--mp-space-12);
}

.mp-page-header__heading--back > * {
  grid-column: 2;
}

.mp-page-header__heading--back > .mp-page-header__back {
  grid-column: 1;
}

/* Once wrapped under the title, a cluster wider than the header wraps itself
   rather than running past the edge and clipping its last action. */
.mp-page-header__actions {
  flex-wrap: wrap;
  max-width: 100%;
}

/* Actions sit beside the title from tablet up. On phones the row wraps instead:
   `flex-shrink-0` (correct on wide viewports, so a button cluster never squashes)
   otherwise forces a wide cluster — e.g. a date-range select next to an Export
   button — past the header's right edge, clipping the last action. Wrapping keeps
   every action reachable at 375px without shrinking anything. */
@media (max-width: 599.98px) {
  .mp-page-header__main {
    flex-wrap: wrap;
  }

  .mp-page-header__actions {
    width: 100%;
    flex-wrap: wrap;
  }
}

/* Level-2 (drawer / settings-page) title: modest scale, not the full masthead. */
.mp-page-title--sm {
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: -0.01em;
}

.mp-page-header__eyebrow {
  display: block;
  margin-bottom: var(--mp-space-4);
  color: var(--text-muted);
}

.mp-page-header__subtitle {
  overflow-wrap: break-word;
  /* Count / revenue subtitles ("82 orders · $43,565.90") read as aligned figures. */
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
}

.mp-page-header__back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border-radius: var(--mp-component-chip-radius);
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  background: rgb(var(--v-theme-surface));
  text-decoration: none;
  color: rgb(var(--v-theme-on-surface));
  transition:
    background var(--mp-motion-duration-fast) var(--mp-motion-easing-standard),
    border-color var(--mp-motion-duration-fast) var(--mp-motion-easing-standard),
    transform var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
  cursor: pointer;
}

.mp-page-header__back:hover {
  background: rgba(var(--v-theme-on-surface), 0.05);
  border-color: rgba(var(--v-theme-on-surface), 0.22);
  transform: translateX(-1px);
}

.mp-page-header__back:active {
  background: rgba(var(--v-theme-on-surface), 0.08);
  transform: translateX(-1px);
}

.mp-page-header__back:focus-visible {
  outline: none;
  border-color: var(--focus-ring);
  box-shadow: 0 0 0 2px var(--focus-ring);
}
</style>
