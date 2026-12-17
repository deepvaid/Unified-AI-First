<script setup lang="ts">
// The "Scheduled" cell of a campaign and of a campaign's rule: live's two date chips, the first
// minute of the start day and the last of the end day.
import { endStamp, startStamp } from '../../../campaignData'

defineProps<{ start: string; end: string }>()
</script>

<template>
  <div class="d-inline-flex align-center flex-wrap ga-1">
    <v-chip size="small" variant="tonal" label>{{ startStamp(start) }}</v-chip>
    <span aria-hidden="true">–</span>
    <v-chip size="small" variant="tonal" label>{{ endStamp(end) }}</v-chip>
  </div>
</template>
