<script setup lang="ts">
import { computed, ref, useSlots, watch } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'

/**
 * MpWizardShell — the one full-page wizard chrome.
 *
 * Owns the anatomy every stepped create flow shares: the surface header band
 * (MpPageHeader with MpWizardSteps in its tabs row), the scrollable body with
 * a centred measure, and the surface footer band (Back · hint · "N / M"
 * counter · primary actions). Before this shell, thirteen wizards copy-pasted
 * the bands with drifting borders, six different measure widths and two
 * subtitle separators; composing this component makes that drift unwritable.
 *
 * The shell composes the `Step N of M — <label>` subtitle itself. Pass
 * `subtitle` only to override it (entitlement banners, single-step flows).
 *
 * Step state belongs to the page — pair with `useWizardSteps` and feed its
 * `step`/`maxStep` straight into `current`/`max-step`. The leave guard also
 * stays with the page (it owns the dirty state): wizards with explicit
 * persistence wire `useDirtyLeaveGuard` + `MpConfirmDialog`; autosaving flows
 * don't block. That is a deliberate non-feature of the shell.
 */
const props = withDefaults(defineProps<{
  title: string
  /** Ordered step labels. Omit for single-step action flows — no steps row, no composed subtitle. */
  steps?: string[]
  /** 1-based current step. Required when `steps` is set. */
  current?: number
  /** High-water mark of visited steps (useWizardSteps' maxStep). Defaults to `current` (nothing jumpable). */
  maxStep?: number
  /** Visited steps clickable. MpWizardSteps already gates jumps on maxStep. */
  clickable?: boolean
  backTo?: string | Record<string, unknown>
  eyebrow?: string
  /** Overrides the composed `Step N of M — <label>` subtitle. */
  subtitle?: string
  /** Content column width → component.wizard.measure.{sm,md,lg}. sm (780) is the canonical form measure. */
  measure?: 'sm' | 'md' | 'lg'
  /** Show the tabular "N / M" footer counter (only renders when `steps` is set). */
  counter?: boolean
  /** Disabled-reason caption before the counter (why the primary action is inert). */
  hint?: string
  /** Fill the parent instead of the app frame — nested shells and Storybook. Same contract as MpBuilderShell. */
  standalone?: boolean
}>(), {
  clickable: true,
  counter: true,
  measure: 'sm',
  standalone: false,
})

const emit = defineEmits<{
  /** A visited step was clicked in the header. */
  select: [step: number]
  /** The fallback footer Back button was clicked (only when #footerStart is not overridden). */
  back: []
}>()

const slots = useSlots()

// Each step opens at its top: the body is one scroller, so it kept the last step's position.
const body = ref<HTMLElement | null>(null)
watch(() => props.current, () => body.value?.scrollTo({ top: 0 }), { flush: 'post' })

const composedSubtitle = computed(() => {
  if (props.subtitle) return props.subtitle
  if (props.steps?.length && props.current) {
    return `Step ${props.current} of ${props.steps.length} — ${props.steps[props.current - 1]}`
  }
  return undefined
})

// The button that changed the step can go with it, which left the keyboard at the top of the page.
// It goes on from the new step's heading, or from the body when the step has none.
const shell = ref<HTMLElement | null>(null)
watch(() => props.current, () => {
  const step = shell.value?.querySelector<HTMLElement>('.mp-wizard-shell__body')
  const heading = step?.querySelector<HTMLElement>('h2, h3')
  if (heading) heading.tabIndex = -1
  ;(heading ?? step)?.focus({ preventScroll: true })
}, { flush: 'post' })
</script>

<template>
  <div
    ref="shell"
    class="mp-wizard-shell d-flex flex-column"
    :class="standalone ? 'mp-wizard-shell--contain' : 'mp-frame-fill'"
  >
    <div class="mp-wizard-shell__head bg-surface">
      <MpPageHeader
        :title="title"
        :subtitle="composedSubtitle"
        :back-to="backTo"
        :eyebrow="eyebrow"
      >
        <template v-if="slots.actions" #actions>
          <slot name="actions" />
        </template>
        <template v-if="steps?.length" #tabs>
          <MpWizardSteps
            :steps="steps"
            :current="current ?? 1"
            :clickable="clickable"
            :max-step="maxStep ?? current"
            class="mt-3"
            @select="emit('select', $event)"
          />
        </template>
      </MpPageHeader>
    </div>

    <!-- Focusable so a step with no fields (a review, a summary) can still be
         scrolled from the keyboard (WCAG 2.1.1 — W-13). -->
    <div
      ref="body"
      class="mp-wizard-shell__body flex-grow-1 overflow-y-auto bg-background"
      tabindex="0"
      role="group"
      :aria-label="title"
    >
      <div class="mp-wizard-shell__measure" :class="`mp-wizard-shell__measure--${measure}`">
        <slot />
      </div>
    </div>

    <div class="mp-wizard-shell__foot bg-surface d-flex justify-space-between align-center">
      <slot name="footerStart">
        <v-btn
          v-if="current && current > 1"
          variant="text"
          class="text-none"
          prepend-icon="arrow-left"
          @click="emit('back')"
        >
          Back
        </v-btn>
        <div v-else></div>
      </slot>
      <div class="d-flex align-center justify-end flex-wrap ga-3">
        <span v-if="hint" class="text-caption text-medium-emphasis">{{ hint }}</span>
        <span
          v-if="counter && steps?.length && current"
          class="text-caption text-medium-emphasis mp-wizard-shell__counter"
        >{{ current }} / {{ steps.length }}</span>
        <slot name="footer" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mp-wizard-shell--contain {
  height: 100%;
}
.mp-wizard-shell__head {
  padding: var(--mp-space-24) var(--mp-space-32) var(--mp-space-16);
  border-bottom: 1px solid var(--mp-border-subtle);
}
/* The header band owns the vertical rhythm; the header's own bottom margin would double it. */
.mp-wizard-shell__head :deep(.mp-page-header) {
  margin-bottom: 0;
}
.mp-wizard-shell__body {
  padding: var(--mp-space-32);
}
.mp-wizard-shell__measure {
  margin-inline: auto;
}
.mp-wizard-shell__measure--sm { max-width: var(--mp-component-wizard-measure-sm); }
.mp-wizard-shell__measure--md { max-width: var(--mp-component-wizard-measure-md); }
.mp-wizard-shell__measure--lg { max-width: var(--mp-component-wizard-measure-lg); }
.mp-wizard-shell__foot {
  padding: var(--mp-space-16) var(--mp-space-32);
  border-top: 1px solid var(--mp-border-subtle);
}
/* A text button leading the footer (Back, or a #footerStart Cancel) is pulled back by its own
   inline padding, so it starts on the header title's edge instead of 14px in from it. */
.mp-wizard-shell__foot > :deep(.v-btn--variant-text:first-child) {
  margin-inline-start: calc(-1 * var(--mp-component-button-paddingInline));
}
.mp-wizard-shell__counter {
  font-variant-numeric: tabular-nums;
  /* "4 / 4" stays on one line beside a long primary label on a phone. */
  white-space: nowrap;
}
/* On a phone the last step's two buttons ran past the edge: a tighter inset, no counter (the
   steps above are numbered), and the buttons wrap when they still do not fit. */
@media (max-width: #{$mp-layout-breakpointCompact}) {
  .mp-wizard-shell__head,
  .mp-wizard-shell__foot {
    padding-inline: var(--mp-component-dialog-paddingCompact);
  }
  .mp-wizard-shell__body {
    padding: var(--mp-component-dialog-paddingCompact);
  }
  .mp-wizard-shell__counter {
    display: none;
  }
}
</style>
