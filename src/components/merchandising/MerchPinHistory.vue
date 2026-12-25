<script setup lang="ts">
// The last saves of a pinning rule, newest first, each with what it changed and the products it held.
// Restore puts one back in the editor; Save makes it the rule.
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import { changeText, type PinVersion } from '@/merchandising/pinHealth'

const open = defineModel<boolean>({ required: true })
defineProps<{
  history: PinVersion[]
  nameOf: (productId: string) => string
}>()
const emit = defineEmits<{ restore: [version: PinVersion] }>()

function restore(version: PinVersion) {
  open.value = false
  emit('restore', version)
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="History" subtitle="The last ten saves of these pins">
    <MpEmptyState v-if="!history.length" icon="history" title="No saves yet" description="Each time these pins are saved, what they held is kept here." />
    <div v-else>
      <MpListRow v-for="(version, index) in history" :key="index" variant="divided">
        <div class="text-body-2 font-weight-medium">{{ changeText(version, history[index + 1]) }}</div>
        <div class="text-caption text-medium-emphasis">{{ version.at }}{{ version.by ? ` · ${version.by}` : '' }}</div>
        <div class="text-caption mt-1">{{ version.pinnedProductIds.map(nameOf).join(', ') || 'Nothing pinned' }}</div>
        <template #trailing>
          <span v-if="index === 0" class="text-caption text-medium-emphasis">Now</span>
          <v-btn v-else variant="outlined" size="small" class="text-none" :aria-label="`Restore the pins of ${version.at}`" @click="restore(version)">Restore</v-btn>
        </template>
      </MpListRow>
    </div>
  </MpDrawerWrapper>
</template>
