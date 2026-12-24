<script setup lang="ts">
import MpEmptyState from './MpEmptyState.vue'
import type { IllustrationName } from './MpIllustration.vue'

withDefaults(defineProps<{
  icon?: string
  title?: string
  description?: string
  actionLabel?: string
  actionIcon?: string
  /** Heading level announced to assistive tech (role="heading" + aria-level). */
  headingLevel?: number
  /** 'prominent' with an `illustration` when the whole page is the error; the default stays the icon. */
  emphasis?: 'default' | 'prominent'
  /** Named MpIllustration, shown when `emphasis="prominent"`: `error` for a failure, `not-found` for a missing record. */
  illustration?: IllustrationName
}>(), {
  icon: 'alert-triangle',
  title: 'Something went wrong',
  actionLabel: 'Try again',
  actionIcon: 'refresh-cw',
  headingLevel: 2,
  emphasis: 'default',
})

defineEmits<{
  action: []
}>()
</script>

<template>
  <!-- Composes MpEmptyState rather than re-implementing the centred-state shape.
       What it adds is the semantics: role="alert" (an error must be announced, an
       empty list must not) plus the error tone and retry-flavoured defaults. -->
  <MpEmptyState
    class="mp-error-state"
    role="alert"
    tone="error"
    :icon="icon"
    :title="title"
    :description="description"
    :action-label="actionLabel"
    :action-icon="actionIcon"
    :heading-level="headingLevel"
    :emphasis="emphasis"
    :illustration="illustration"
    @action="$emit('action')"
  >
    <template v-if="$slots.illustration" #illustration><slot name="illustration" /></template>
  </MpEmptyState>
</template>
