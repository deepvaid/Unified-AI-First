<script setup lang="ts">
// Spam Check, still step 3 (from the September record): a short spinner while it checks, then the
// passing score. The check always passes here.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import StepHeading from './StepHeading.vue'
import type { Screen } from './data'

defineEmits<{ go: [screen: Screen] }>()

const checking = ref(true)
let timer: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  timer = setTimeout(() => (checking.value = false), 400)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <StepHeading title="Spam Check" subtitle="Identify deliverability issues that could impact campaign performance." />

  <div class="cur-email-spam d-flex flex-column align-center justify-center ga-4 text-center">
    <v-progress-circular v-if="checking" indeterminate color="primary" aria-label="Checking the spam score" />
    <template v-else>
      <v-progress-circular :model-value="100" color="success" size="160" width="12">
        <div class="d-flex flex-column align-center">
          <span class="text-body-2 text-medium-emphasis">Spam Score</span>
          <span class="text-h4 font-weight-bold">0</span>
        </div>
      </v-progress-circular>
      <p class="text-body-1 font-weight-medium">Fantastic! Your spam score is all clear!</p>
    </template>
  </div>

  <div class="d-flex ga-2">
    <v-btn variant="outlined" @click="$emit('go', 'content')">Back</v-btn>
    <v-btn color="primary" variant="flat" @click="$emit('go', 'schedule')">Next</v-btn>
  </div>
</template>

<style scoped>
.cur-email-spam {
  min-height: var(--mp-component-state-minHeight);
}
</style>
