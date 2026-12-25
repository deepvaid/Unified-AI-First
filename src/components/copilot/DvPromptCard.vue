<script setup lang="ts">
import MpListRow from '@/components/MpListRow.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { useCopilotStore } from '@/stores/useCopilot'

// Things to hand Da Vinci from the page you are on. Each row asks that question: the drawer opens
// with the answer on its way, so a row is worded as the question itself.

defineProps<{ prompts: string[] }>()
const copilot = useCopilotStore()
</script>

<template>
  <MpWidgetCard title="Ask Da Vinci">
    <MpListRow v-for="prompt in prompts" :key="prompt" variant="divided" clickable @click="copilot.openWithPrompt(prompt)">
      <span class="text-body-2 text-wrap">{{ prompt }}</span>
      <template #trailing><v-icon size="16" aria-hidden="true">chevron-right</v-icon></template>
    </MpListRow>
  </MpWidgetCard>
</template>
