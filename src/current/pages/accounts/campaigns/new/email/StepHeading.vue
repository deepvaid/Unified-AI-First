<script setup lang="ts">
// A wizard screen's heading and the grey line under it. Live has no page title, so this heading is
// the page's h1, at live's small bold size, and it names the browser tab.
import { watchEffect } from 'vue'
import { setPageTitle } from '@/composables/usePageTitle'

const props = defineProps<{ title: string; subtitle: string }>()
watchEffect(() => setPageTitle(props.title))
</script>

<template>
  <div>
    <h1 class="cur-step-heading__title">{{ title }}</h1>
    <p class="text-body-2 text-medium-emphasis">{{ subtitle }}</p>
  </div>
</template>

<style scoped>
.cur-step-heading__title {
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.4;
  color: var(--on-surface);
}
</style>
