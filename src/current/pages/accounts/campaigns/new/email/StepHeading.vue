<script setup lang="ts">
// A wizard screen's heading and the grey line under it, at live's small bold size, under the page's
// title ("New Email Campaign").
defineProps<{ title: string; subtitle: string }>()
</script>

<template>
  <div>
    <h2 class="cur-step-heading__title">{{ title }}</h2>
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
