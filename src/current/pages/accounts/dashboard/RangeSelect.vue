<script setup lang="ts" generic="T extends string">
// A widget's choice ("Last 7 Days", "7 Days", "gmail.com"): a small tonal pill with the value and a
// chevron, opening a menu with the chosen one marked, the same control as the Commerce dashboard's
// filters at the size a card's head takes.
import MpMenuItem from '@/components/MpMenuItem.vue'

const model = defineModel<T>({ required: true })

withDefaults(defineProps<{
  items: readonly T[]
  ariaLabel: string
  icon?: string
}>(), {
  icon: 'calendar',
})
</script>

<template>
  <v-menu location="bottom end">
    <template #activator="{ props: activator }">
      <v-btn
        v-bind="activator"
        variant="tonal"
        size="small"
        :prepend-icon="icon"
        append-icon="chevron-down"
        aria-haspopup="menu"
        :aria-label="`${ariaLabel}: ${model}`"
      >
        {{ model }}
      </v-btn>
    </template>
    <v-list density="compact" role="menu" :aria-label="ariaLabel">
      <MpMenuItem v-for="item in items" :key="item" :title="item" :active="item === model" color="primary" @click="model = item" />
    </v-list>
  </v-menu>
</template>
