<script setup lang="ts">
import { useRouter, type RouteLocationRaw } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import type { IllustrationName } from '@/components/MpIllustration.vue'

export type BuilderPersistenceMode = 'explicit' | 'autosave' | 'live'

/**
 * Shared chrome for builder/editor routes (meta `builderShell`): a 56px toolbar
 * (back · title · optional center cluster · status chip · actions), an optional
 * 52px steps row, and left/canvas/right panels. By default the shell fills the
 * app's rounded content frame edge-to-edge (`.mp-frame-fill`); pass `standalone`
 * to contain it in the parent instead (Storybook, embedded previews).
 *
 * Under 960px (a tablet held upright) the two panels share one column, left over right, so the
 * canvas keeps its room. Under 744px there is no room for the panels beside the canvas, so a builder
 * with panels shows a notice with the way back in place of its body and centre cluster.
 *
 * Leave-guard rule of thumb: views with `explicit`/`live` persistence should
 * wire `useDirtyLeaveGuard` (back navigation flows through vue-router, so the
 * guard intercepts the shell's back button too); `autosave` views should NOT
 * add a blocking guard — leaving is loss-free by design.
 */
const props = withDefaults(
  defineProps<{
    /** Back navigation target. */
    backTo?: RouteLocationRaw
    backLabel?: string
    /** Primary title in the toolbar. */
    title: string
    subtitle?: string
    /** When true, shows the dirty/status chip. */
    dirty?: boolean
    /**
     * Persistence model for the status chip copy.
     * - explicit: Unsaved / Saved
     * - autosave: Unsaved / Autosaved
     * - live: Unpublished changes / Published
     */
    persistenceMode?: BuilderPersistenceMode
    /** Optional override for the chip label. */
    statusLabel?: string
    /** Hide the status chip entirely (screens where it is redundant). */
    hideStatus?: boolean
    /** Fill the parent (height 100%) instead of the app content frame. */
    standalone?: boolean
    /** Left panel width in px (≤1024px viewports render it 20px narrower). */
    leftWidth?: number
    /** Right panel width in px (≤1024px viewports render it 40px narrower). */
    rightWidth?: number
    /** The page draws its panels itself in the default slot, so it needs the room as well. */
    wideOnly?: boolean
    /** A picture on the notice that asks for a larger screen, in place of its icon. */
    narrowIllustration?: IllustrationName
  }>(),
  {
    backLabel: 'Back',
    dirty: false,
    persistenceMode: 'explicit',
    hideStatus: false,
    standalone: false,
    leftWidth: 220,
    rightWidth: 300,
    wideOnly: false,
  },
)

const emit = defineEmits<{
  back: []
}>()

const router = useRouter()

function goBack() {
  if (props.backTo) router.push(props.backTo)
  else emit('back')
}

defineSlots<{
  /** Extra controls after the title (rename field, chips, etc.). */
  title?(): unknown
  /** Mid-toolbar cluster (device toggles, template selects). */
  'toolbar-center'?(): unknown
  /** Right-side toolbar actions (preview, save, publish). */
  actions?(): unknown
  /** Optional second 52px row under the toolbar (wizard steps). */
  steps?(): unknown
  /** Left panel (palette / layers). */
  left?(): unknown
  /** Center canvas / main editor surface. */
  default?(): unknown
  /** Right inspector panel. */
  right?(): unknown
}>()

const chipLabel = () => {
  if (props.statusLabel) return props.statusLabel
  if (props.persistenceMode === 'autosave') return props.dirty ? 'Unsaved' : 'Autosaved'
  if (props.persistenceMode === 'live') return props.dirty ? 'Unpublished changes' : 'Published'
  return props.dirty ? 'Unsaved' : 'Saved'
}
</script>

<template>
  <div
    class="mp-builder d-flex flex-column"
    :class="[standalone ? 'mp-builder--contain' : 'mp-frame-fill', { 'mp-builder--wide': $slots.left || $slots.right || wideOnly }]"
    :style="{ '--mp-builder-left-w': `${leftWidth}px`, '--mp-builder-right-w': `${rightWidth}px` }"
  >
    <header class="mp-builder__top px-4">
      <div class="mp-builder__start d-flex align-center ga-3">
        <v-btn
          v-if="backTo"
          variant="text"
          icon="chevron-left"
          :to="backTo"
          :aria-label="backLabel"
        />
        <v-btn
          v-else
          variant="text"
          icon="chevron-left"
          :aria-label="backLabel"
          @click="$emit('back')"
        />

        <div class="mp-builder__title min-width-0 flex-grow-1 d-flex align-center ga-3">
          <slot name="title">
            <div class="min-width-0">
              <!-- The builder's page heading (WCAG best practice — W-18): an h1 at the toolbar's size. -->
              <h1 class="text-subtitle-2 font-weight-bold text-truncate ma-0">{{ title }}</h1>
              <div v-if="subtitle" class="text-caption text-medium-emphasis text-truncate">{{ subtitle }}</div>
            </div>
          </slot>
        </div>
      </div>

      <div v-if="$slots['toolbar-center']" class="mp-builder__center align-center ga-2 flex-shrink-0">
        <slot name="toolbar-center" />
      </div>

      <div class="mp-builder__end">
        <div
          v-if="!hideStatus"
          class="mp-builder__chip"
          :class="{ 'mp-builder__chip--dirty': dirty }"
          role="status"
        >
          <span class="mp-builder__chip-dot" />
          {{ chipLabel() }}
        </div>

        <div class="mp-builder__actions d-flex align-center ga-2 flex-shrink-0">
          <slot name="actions" />
        </div>
      </div>
    </header>

    <div v-if="$slots.steps" class="mp-builder__steps">
      <slot name="steps" />
    </div>

    <div class="mp-builder__narrow">
      <MpEmptyState
        icon="monitor"
        :emphasis="narrowIllustration ? 'prominent' : 'default'"
        :illustration="narrowIllustration"
        title="Use a larger screen"
        description="There isn’t room here for this editor and its settings. Open it on a computer, or make this window wider."
        :action-label="backLabel"
        action-icon="arrow-left"
        @action="goBack"
      />
    </div>

    <div class="mp-builder__body flex-grow-1 overflow-hidden" :class="{ 'mp-builder__body--paired': $slots.left && $slots.right }">
      <aside v-if="$slots.left" class="mp-builder__left">
        <slot name="left" />
      </aside>
      <!-- A div, not <main>: v-main is already the page's main landmark (WCAG W-18). -->
      <div class="mp-builder__canvas flex-grow-1 overflow-auto">
        <slot />
      </div>
      <aside v-if="$slots.right" class="mp-builder__right">
        <slot name="right" />
      </aside>
    </div>
  </div>
</template>

<style scoped>
.mp-builder {
  background: rgb(var(--v-theme-background));
}
.mp-builder--contain {
  height: 100%;
}
/* Three columns, the outer two equal, so the toolbar's centre cluster sits on the bar's centre.
   The title gives way first (it truncates); the actions never do, so a wide cluster moves the
   centre over rather than running into it. */
.mp-builder__top {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  column-gap: var(--mp-space-12);
  height: var(--mp-layout-appbarHeight);
  flex-shrink: 0;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.10);
  background: rgb(var(--v-theme-surface));
}
.mp-builder__start {
  grid-column: 1;
  min-width: 0;
}
.mp-builder__center {
  grid-column: 2;
  display: flex;
}
.mp-builder__end {
  grid-column: 3;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--mp-space-12);
}
/* 52 has no token: it is this band's own measure. */
.mp-builder__steps {
  height: 52px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 var(--mp-space-16);
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.10);
  background: rgb(var(--v-theme-surface));
}
.mp-builder__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  /* Declared soft pairs, not a tinted fill under the full-strength ink
     (that read 4.49 / 4.13:1 — WCAG W-08). */
  color: var(--pos-ink);
  padding: var(--mp-space-4) var(--mp-space-10);
  border-radius: var(--mp-radius-full);
  background: var(--pos-soft);
  flex-shrink: 0;
}
.mp-builder__chip--dirty {
  color: var(--warn-ink);
  background: var(--warn-soft);
}
.mp-builder__chip-dot {
  width: var(--mp-space-6);
  height: var(--mp-space-6);
  border-radius: 50%;
  background: currentColor;
}
.mp-builder__body {
  display: flex;
  min-height: 0;
}
.mp-builder__narrow {
  display: none;
}
.mp-builder__left {
  width: var(--mp-builder-left-w, 220px);
  flex-shrink: 0;
  border-right: 1px solid rgba(var(--v-theme-on-surface), 0.10);
  background: rgb(var(--v-theme-surface));
  overflow-y: auto;
}
.mp-builder__right {
  width: var(--mp-builder-right-w, 300px);
  flex-shrink: 0;
  border-left: 1px solid rgba(var(--v-theme-on-surface), 0.10);
  background: rgb(var(--v-theme-surface));
  overflow-y: auto;
}
.mp-builder__canvas {
  background: rgb(var(--v-theme-background));
}

@media (max-width: 1024px) {
  .mp-builder__left { width: calc(var(--mp-builder-left-w, 220px) - 20px); }
  .mp-builder__right { width: calc(var(--mp-builder-right-w, 300px) - 40px); }
}
/* A tablet held upright: both panels in one column, each with its own scroll. */
@media (min-width: 744px) and (max-width: 959px) {
  .mp-builder__body--paired {
    display: grid;
    grid-template-columns: max(var(--mp-builder-left-w) - var(--mp-space-20), var(--mp-builder-right-w) - var(--mp-space-40)) minmax(0, 1fr);
    grid-template-rows: repeat(2, minmax(0, 1fr));
  }
  .mp-builder__body--paired > .mp-builder__left,
  .mp-builder__body--paired > .mp-builder__right {
    grid-column: 1;
    width: auto;
    border-inline: 0;
    border-right: 1px solid rgba(var(--v-theme-on-surface), 0.10);
  }
  .mp-builder__body--paired > .mp-builder__right {
    border-top: 1px solid rgba(var(--v-theme-on-surface), 0.10);
  }
  .mp-builder__body--paired > .mp-builder__canvas {
    grid-area: 1 / 2 / span 2;
  }
}
/* A tablet: the head band takes a second line when its clusters leave the title less than its floor,
   where one line cut the title or ran the centre cluster over it. */
@media (max-width: 1199px) {
  .mp-builder__top {
    display: flex;
    flex-wrap: wrap;
    row-gap: var(--mp-space-8);
    height: auto;
    min-height: var(--mp-layout-appbarHeight);
    padding-block: var(--mp-space-8);
  }
  .mp-builder__start {
    flex: 1 1 var(--mp-component-pageHeader-titleMinWidth);
  }
  .mp-builder__end {
    margin-inline-start: auto;
  }
}
/* Under a tablet held upright (an iPad mini is 744 wide). */
@media (max-width: 743px) {
  .mp-builder--wide .mp-builder__body,
  .mp-builder--wide .mp-builder__center { display: none; }
  .mp-builder--wide .mp-builder__narrow {
    display: flex;
    align-items: center;
    flex-grow: 1;
    min-height: 0;
    overflow-y: auto;
  }
  /* A phone: the actions cluster takes a full line instead of clipping off the right edge
     (EmailContentEditor at 375). */
  .mp-builder__top {
    gap: var(--mp-space-12);
    padding-top: 0;
  }
  .mp-builder__start {
    flex: 1 1 0;
  }
  /* The status chip stays on the first line; the actions take a line of their own. */
  .mp-builder__end {
    display: contents;
  }
  .mp-builder__actions {
    flex: 1 0 100%;
    justify-content: flex-end;
  }
  /* Each cluster wraps in turn: a row of seven actions or a name field beside two chips
     cannot fit 357px, and clipped (Save, Publish) or squeezed (a 20px name input) is worse. */
  .mp-builder__title,
  .mp-builder__center,
  .mp-builder__actions {
    flex-wrap: wrap;
    row-gap: var(--mp-space-4);
  }
  .mp-builder__center {
    flex: 1 0 100%;
  }
}
</style>
