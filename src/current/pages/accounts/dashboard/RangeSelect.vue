<script setup lang="ts" generic="T extends string">
// A widget's select: live draws it with a filter icon inside and no label ("Last 7 Days", "7 Days",
// "gmail.com"). Marketing's icon is the lines filter, Service's the funnel.
const model = defineModel<T>({ required: true })

withDefaults(defineProps<{
  items: readonly T[]
  ariaLabel: string
  icon?: string
}>(), {
  icon: 'list-filter',
})
</script>

<template>
  <!-- A widget control: no label and no message line, as live. -->
  <v-select
    v-model="model"
    :items="items"
    :aria-label="ariaLabel"
    :prepend-inner-icon="icon"
    hide-details
    class="dash-range-select"
  />
</template>

<style scoped>
.dash-range-select {
  flex: 0 0 auto;
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
