<script setup lang="ts">
import MpListRow from '@/components/MpListRow.vue'
import type { AccessEvent } from '@/partners/access'
import { stepText } from '@/partners/access'
import { calendarDay } from '@/utils/displayDate'

// What happened between one partner and one merchant, newest first. Both read the same steps, each in words of its own;
// only the merchant reads who of its people it was.

defineProps<{ events: AccessEvent[]; reader: 'partner' | 'merchant' }>()
</script>

<template>
  <div>
    <MpListRow v-for="(event, index) in events" :key="index" variant="divided" density="compact" class="access-history__row" :title="stepText(event, reader)" :subtitle="event.note ? `“${event.note}”` : undefined" :meta="calendarDay(event.date)" />
  </div>
</template>

<style scoped>
.access-history__row {
  padding-inline: 0;
}
</style>
