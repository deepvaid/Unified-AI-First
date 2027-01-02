<script setup lang="ts">
// One widget that cannot be shown says so in its own place, with a way to try again. The rest of the dashboard
// goes on.
import { onErrorCaptured, ref } from 'vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ remove: [] }>()
defineSlots<{ default(): unknown }>()

const failed = ref(false)
onErrorCaptured((error) => {
  failed.value = true
  console.error(error)
  return false
})
</script>

<template>
  <slot v-if="!failed" />
  <MpWidgetCard v-else :title="title">
    <template #menu><MpMenuItem icon="trash-2" title="Remove" danger @click="emit('remove')" /></template>
    <MpErrorState title="This widget could not be shown" description="The others are not affected." action-label="Try again" :heading-level="3" @action="failed = false" />
  </MpWidgetCard>
</template>
