<script setup lang="ts">
import { computed } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import type { CampaignOnboardingProps } from '../../stores/useCopilot'
import DvOnboardingCardShell from './DvOnboardingCardShell.vue'

// What a campaign needs before its draft is made: who gets it, a quiet line for each check that is fine, and
// for each one that is not, the row that opens the page where it is put right.

const props = withDefaults(defineProps<CampaignOnboardingProps>(), {
  description: '',
  items: () => [],
  primaryAction: undefined,
  secondaryAction: undefined,
})

const emit = defineEmits<{
  action: [action: string]
}>()

const missing = computed(() => props.items.filter((item) => item.status !== 'ready'))
const ready = computed(() => props.items.filter((item) => item.status === 'ready'))
</script>

<template>
  <DvOnboardingCardShell
    :title="title"
    :description="description"
    :step="step"
    :total-steps="totalSteps"
    :primary-action="primaryAction"
    :secondary-action="secondaryAction"
    @action="emit('action', $event)"
  >
    <template v-if="items.length" #default>
      <MpListRow
        v-for="item in missing"
        :key="item.id"
        clickable
        :title="item.actionLabel"
        :subtitle="item.description"
        @click="emit('action', `open-${item.id}`)"
      >
        <template #lead>
          <v-icon size="16" :color="item.status === 'unknown' ? undefined : 'warning'">{{ item.status === 'unknown' ? 'circle-help' : 'circle-alert' }}</v-icon>
        </template>
        <template #trailing><v-icon size="16" aria-hidden="true">chevron-right</v-icon></template>
      </MpListRow>
      <MpListRow v-for="item in ready" :key="item.id" density="compact">
        <template #lead><v-icon size="16" color="success">check</v-icon></template>
        <span class="campaign-check">{{ item.description }}</span>
      </MpListRow>
    </template>
  </DvOnboardingCardShell>
</template>

<style scoped>
.campaign-check {
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
}
</style>
