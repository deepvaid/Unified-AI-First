<script setup lang="ts">
import { computed } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import type { SetupOnboardingProps } from '../../stores/useCopilot'
import type { SetupTaskStatus } from '@/stores/useOnboarding'
import DvOnboardingCardShell from './DvOnboardingCardShell.vue'

// Guided setup, one card for each of its phases (`kind`): the path with its tasks, the task being done, a task
// Da Vinci could not check, and a task or the whole path finished.

const props = withDefaults(defineProps<SetupOnboardingProps>(), {
  description: '',
  taskId: undefined,
  status: undefined,
  items: () => [],
  primaryAction: undefined,
  secondaryAction: undefined,
})

const emit = defineEmits<{
  action: [action: string]
}>()

const statusMeta: Record<SetupTaskStatus, { icon: string; label: string; color?: string }> = {
  pending: { icon: 'circle', label: 'To do' },
  verified: { icon: 'check', label: 'Verified', color: 'success' },
  'user-confirmed': { icon: 'check', label: 'Confirmed', color: 'success' },
  skipped: { icon: 'redo-2', label: 'Skipped' },
}

/** A task and what follows it have a place in the path; the goal, the path itself and a check do not. */
const inPath = computed(() => props.kind === 'task' || props.kind === 'complete')
</script>

<template>
  <DvOnboardingCardShell
    :title="title"
    :description="description"
    :step="step"
    :total-steps="inPath ? totalSteps : undefined"
    :primary-action="primaryAction"
    :secondary-action="secondaryAction"
    @action="emit('action', $event)"
  >
    <template v-if="items.length" #default>
      <MpListRow
        v-for="item in items"
        :key="item.id"
        density="compact"
        :meta="item.status === 'pending' && item.minutes ? `${item.minutes} min` : statusMeta[item.status].label"
      >
        <template #lead>
          <v-icon size="16" :color="statusMeta[item.status].color">{{ statusMeta[item.status].icon }}</v-icon>
        </template>
        <span class="setup-task">{{ item.label }}</span>
      </MpListRow>
    </template>
  </DvOnboardingCardShell>
</template>

<style scoped>
.setup-task {
  font-size: var(--mp-fontSize-14);
  line-height: var(--mp-lineHeight-snug);
}
</style>
