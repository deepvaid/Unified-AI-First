<script setup lang="ts">
import { todayAct, type TodayRow } from '@/davinci/today'
import DvAnswerCard from './DvAnswerCard.vue'
import DvTodayRows from './DvTodayRows.vue'

/**
 * DvTodayCard — how many of what is waiting, one row each: where a conversation starts, and the answer to "What
 * needs my attention today?" (the counts are the ones of the moment it was asked). A row opens just what it
 * counted, or asks the question that shows it.
 */
const props = defineProps<{ rows: TodayRow[] }>()

const emit = defineEmits<{
  /** What the row pressed does: `todayAct`. */
  act: [action: string]
}>()

function press(id: string) {
  const row = props.rows.find((entry) => entry.id === id)
  if (row) emit('act', todayAct(row))
}
</script>

<template>
  <DvAnswerCard flush>
    <DvTodayRows :rows="rows" @select="press" />
  </DvAnswerCard>
</template>
