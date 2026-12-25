<script setup lang="ts">
import { computed } from 'vue'
import JourneyMiniPreview from '@/components/marketing/JourneyMiniPreview.vue'
import { templateById } from '@/stores/journeyFlowData'
import DvAnswerCard from './DvAnswerCard.vue'

/**
 * DvJourneyCard: the journey template that fits a request, drawn as its own steps, and the way into the wizard
 * on it. The steps are the template's, so they are the ones the wizard opens with.
 */
const props = defineProps<{
  /** The template's id (src/stores/journeyFlowData.ts), which is also the wizard's goal. */
  goal: string
}>()

const emit = defineEmits<{
  /** Open the journey wizard on this template. */
  open: []
}>()

const template = computed(() => templateById[props.goal])
/** The steps up to where the journey first branches, which is all of them for most. Past that it is too wide to read here. */
const steps = computed(() => {
  const nodes = template.value?.nodes ?? []
  const fork = nodes.findIndex((node) => node.children.length > 1)
  return fork < 0 ? nodes : [...nodes.slice(0, fork), { ...nodes[fork]!, children: [] }]
})
const more = computed(() => (template.value?.nodes.length ?? 0) - steps.value.length)
</script>

<template>
  <DvAnswerCard v-if="template" :title="`${template.name} journey`" :meta="more ? template.description : undefined">
    <div role="img" :aria-label="`Its steps: ${steps.map((node) => node.title).join(', ')}`">
      <div aria-hidden="true" inert><JourneyMiniPreview :nodes="steps" /></div>
    </div>
    <p v-if="more" class="journey-card__more">and {{ more }} more steps after that</p>
    <template #actions>
      <v-btn color="primary" variant="flat" size="small" @click="emit('open')">Open in journey wizard</v-btn>
    </template>
  </DvAnswerCard>
</template>

<style scoped>
.journey-card__more {
  margin: var(--mp-space-8) 0 0;
  font-size: var(--mp-fontSize-13);
  text-align: center;
  color: var(--on-surface-muted);
}
</style>
