<script setup lang="ts">
// How a widget's figure is worked out: what it counts, where it comes from, which days it covers and when it was
// last updated. From the card's menu.
import MpDialog from '@/components/MpDialog.vue'

defineProps<{
  title: string
  /** What it counts: "Net revenue less cost of goods, fees, shipping and ads". */
  description: string
  facts: Array<{ label: string; value: string }>
}>()

const open = defineModel<boolean>({ required: true })
</script>

<template>
  <MpDialog v-model="open" size="sm" :title="title" subtitle="How it’s worked out">
    <p class="text-body-2 mb-0">{{ description }}</p>
    <dl class="mp-label-value mp-label-value--inline">
      <div v-for="fact in facts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
    </dl>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Close</v-btn>
    </template>
  </MpDialog>
</template>
