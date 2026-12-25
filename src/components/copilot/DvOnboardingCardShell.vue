<script setup lang="ts">
import { computed } from 'vue'
import DvAnswerCard from './DvAnswerCard.vue'
import type { CampaignOnboardingAction } from '@/stores/useCopilot'

// What the two guided cards share (DvCampaignOnboardingCard, DvSetupOnboardingCard): the answer card with
// the step it is at, and the main and second button. The rows differ, so they arrive through the default slot.

const props = withDefaults(defineProps<{
  title: string
  /** One muted line under the title. */
  description?: string
  /** Where this is in a guided path. Shown only when the path has more than one step. */
  step?: number
  totalSteps?: number
  primaryAction?: CampaignOnboardingAction
  secondaryAction?: CampaignOnboardingAction
}>(), {
  description: '',
  step: 1,
  totalSteps: 1,
  primaryAction: undefined,
  secondaryAction: undefined,
})

const emit = defineEmits<{
  action: [action: string]
}>()

defineSlots<{
  /** The rows. */
  default?(): unknown
}>()

const steps = computed(() => (props.totalSteps > 1 ? `Step ${props.step} of ${props.totalSteps}` : ''))
</script>

<template>
  <DvAnswerCard :title="title" :meta="description || undefined">
    <template v-if="steps" #trailing><span class="dv-onboarding__steps">{{ steps }}</span></template>
    <template v-if="$slots.default" #default><slot /></template>
    <template v-if="primaryAction || secondaryAction" #actions>
      <v-btn v-if="primaryAction" color="primary" variant="flat" size="small" @click="emit('action', primaryAction.action)">
        {{ primaryAction.label }}
      </v-btn>
      <v-btn v-if="secondaryAction" variant="text" size="small" class="px-2 ms-n2" @click="emit('action', secondaryAction.action)">
        {{ secondaryAction.label }}
      </v-btn>
    </template>
  </DvAnswerCard>
</template>

<style scoped>
.dv-onboarding__steps {
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
  white-space: nowrap;
}
</style>
