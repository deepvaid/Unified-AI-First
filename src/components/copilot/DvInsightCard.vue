<script setup lang="ts">
import MpAlert from '@/components/MpAlert.vue'
import DvAnswerCard from './DvAnswerCard.vue'

defineProps<{
  /** Drawn for an error only. */
  icon?: string
  headline: string
  description: string
  actionLabel?: string
  /** Destination the host navigates to on `action` (declared so it does not leak onto the root as an attribute). */
  routeName?: string
  /** What the button asks again; the host sends it. The sentence above has said what went wrong, so only the button is drawn. */
  ask?: string
  severity?: 'info' | 'warning' | 'success' | 'error'
}>()

const emit = defineEmits<{
  action: []
}>()
</script>

<template>
  <div v-if="ask">
    <v-btn variant="outlined" size="small" prepend-icon="refresh-cw" @click="emit('action')">{{ actionLabel ?? 'Try again' }}</v-btn>
  </div>
  <!-- Something failed: MpAlert, soft fill on the semantic container pairs, ink paired with it.
       live="off": the chat transcript is already a live log, so it isn't announced twice. -->
  <MpAlert v-else-if="severity === 'error'" tone="error" :title="headline" :icon="icon" live="off">
    {{ description }}
    <template v-if="actionLabel" #actions>
      <v-btn variant="flat" color="surface" size="small" @click="emit('action')">{{ actionLabel }}</v-btn>
    </template>
  </MpAlert>
  <!-- Advice, or the next step: plain words in the same card as every other answer. -->
  <DvAnswerCard v-else :title="headline">
    <template v-if="description" #default><p class="dv-insight__text">{{ description }}</p></template>
    <template v-if="actionLabel" #actions>
      <v-btn variant="flat" color="primary" size="small" @click="emit('action')">{{ actionLabel }}</v-btn>
    </template>
  </DvAnswerCard>
</template>

<style scoped>
.dv-insight__text {
  margin: 0;
  line-height: var(--mp-lineHeight-normal);
  color: var(--on-surface);
}
</style>
