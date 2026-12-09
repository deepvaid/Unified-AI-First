<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

/**
 * MpOptionCard — the keyboard-operable card of a chooser gallery, in two modes
 * derived from its props (the MpListRow "resolve your own tag" rule):
 *
 * - **Button** (no target): `role="button"` + Enter/Space. With `selected` it
 *   is a toggle (`aria-pressed`, primary ring + check) for select-then-commit
 *   wizard galleries; without it, a plain action card (`choose()`-style
 *   click-to-go with side effects) — no pressed state announced.
 * - **Navigation** (`to`/`href` given): a real anchor via v-card's own link
 *   rendering — natively keyboard operable, no `aria-pressed` (a link is not
 *   a toggle). Pure-navigation choosers (campaign type, segment builder).
 *
 * `emphasis="prominent"` paints the card solid in the accent, with everything on
 * it in the accent's own foreground: the one recommended option of a pair, so the
 * two are not read as equals. At most one prominent card in a group.
 */
const props = withDefaults(defineProps<{
  /** Selection mode: whether this option is selected (ring + check). Omit entirely for plain/navigation cards. */
  selected?: boolean
  title: string
  description?: string
  /** Lucide icon name rendered in a tonal primary avatar before the title. */
  icon?: string
  /** Navigation mode: render the card as a router link. */
  to?: RouteLocationRaw
  /** Navigation mode: render the card as a plain anchor. */
  href?: string
  /** Render the title as a real heading — chooser tiles are page landmarks. Omit for a plain div. */
  headingLevel?: 2 | 3
  /** Visual weight. `prominent`: a solid accent card, for the one recommended option of a group. */
  emphasis?: 'default' | 'prominent'
}>(), {
  selected: undefined,
  emphasis: 'default',
})

const prominent = computed(() => props.emphasis === 'prominent')

const isLink = computed(() => props.to !== undefined || props.href !== undefined)
const isButton = computed(() => !isLink.value)
const titleTag = computed(() => (props.headingLevel ? `h${props.headingLevel}` : 'div'))

// Click/dblclick are native events that fall through to the root v-card.
// Enter/Space re-dispatch a native click on the root so those fallthrough
// listeners fire for keyboard users too. (Selection mode only — a link
// handles its own keys.)
function onKeyActivate(e: KeyboardEvent) {
  if (e.target !== e.currentTarget) return
  e.preventDefault()
  ;(e.currentTarget as HTMLElement).click()
}
</script>

<template>
  <v-card
    flat
    border
    rounded="lg"
    class="mp-option-card d-flex flex-column"
    :class="{ 'mp-option-card--selected': selected, 'mp-option-card--prominent': prominent }"
    :to="to"
    :href="href"
    :role="isButton ? 'button' : undefined"
    :tabindex="isButton ? 0 : undefined"
    :aria-pressed="isButton && selected !== undefined ? selected : undefined"
    @keydown.enter="isButton && onKeyActivate($event)"
    @keydown.space="isButton && onKeyActivate($event)"
  >
    <div class="mp-option-card__body d-flex flex-column flex-grow-1">
      <div class="d-flex align-center ga-3" :class="{ 'mb-2': description || $slots.default }">
        <v-avatar
          v-if="icon"
          :color="prominent ? undefined : 'primary'"
          :variant="prominent ? 'flat' : 'tonal'"
          size="34"
          rounded="lg"
          class="mp-option-card__avatar flex-shrink-0"
        >
          <v-icon size="18">{{ icon }}</v-icon>
        </v-avatar>
        <component :is="titleTag" class="mp-option-card__title text-body-2 font-weight-bold">{{ title }}</component>
        <slot name="title-append" />
        <v-icon v-if="selected" :color="prominent ? undefined : 'primary'" size="18" class="ml-auto flex-shrink-0">circle-check</v-icon>
      </div>
      <!-- On the accent the words are the accent's own foreground: the muted utility would fade them below contrast. -->
      <div v-if="description" class="text-caption" :class="{ 'text-medium-emphasis': !prominent }">{{ description }}</div>
      <slot />
    </div>
    <div v-if="$slots.media" class="mp-option-card__media mt-auto">
      <slot name="media" />
    </div>
  </v-card>
</template>

<style scoped>
.mp-option-card__body {
  padding: var(--mp-component-card-padding);
}

.mp-option-card {
  cursor: pointer;
  color: inherit;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.mp-option-card:hover {
  border-color: var(--border-hover);
}
.mp-option-card:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
.mp-option-card--selected {
  border-color: var(--accent-default);
  box-shadow: 0 0 0 1px var(--accent-default);
}

/* Prominent: the accent as the surface, so every word and icon on it is the accent's foreground. */
.mp-option-card--prominent {
  border-color: var(--accent-default);
  background: var(--accent-default);
  color: var(--accent-on);
}
.mp-option-card--prominent:hover {
  border-color: var(--accent-hover);
  background: var(--accent-hover);
}
.mp-option-card--prominent .mp-option-card__avatar {
  background: color-mix(in srgb, var(--accent-on) 18%, transparent);
  color: var(--accent-on);
}
/* Selected on the accent: the ring is the foreground colour, inside the card, where it can be seen. */
.mp-option-card--prominent.mp-option-card--selected {
  box-shadow: inset 0 0 0 2px var(--accent-on);
}
.mp-option-card__title {
  margin: 0;
}
.mp-option-card__media {
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-canvas);
}
</style>
