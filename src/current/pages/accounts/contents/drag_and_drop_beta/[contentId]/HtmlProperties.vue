<script setup lang="ts">
// "HTML properties": what the side panel shows while an HTML block is selected — the block's code,
// Expand, the note for HTML experts, and Block options' "Hide on". Live's code editor numbers its
// lines; the design system has no code editor, so the code sits in a plain text area. Trash, copy
// and Expand were not used during capture and do nothing; close goes back to the panel's tabs.
import { ref, watch } from 'vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import SettingRow from './SettingRow.vue'

const props = defineProps<{ code: string }>()
const emit = defineEmits<{ close: [] }>()

const source = ref(props.code)
watch(() => props.code, (code) => { source.value = code })
const hideOn = ref<string | null>('off')

const HIDE_ON = [
  { value: 'off', label: 'Off' },
  { value: 'desktop', icon: 'monitor', label: 'Desktop' },
  { value: 'mobile', icon: 'smartphone', label: 'Mobile' },
]
</script>

<template>
  <div class="html-props">
    <MpSectionHeader title="HTML properties">
      <template #actions>
        <v-btn icon="trash-2" size="small" variant="text" aria-label="Delete block" />
        <v-btn icon="copy" size="small" variant="text" aria-label="Duplicate block" />
        <v-btn icon="x" size="small" variant="text" aria-label="Close HTML properties" @click="emit('close')" />
      </template>
    </MpSectionHeader>

    <div class="d-flex flex-column ga-1">
      <!-- The code editor: the panel names it, so no label and no message line. -->
      <v-textarea v-model="source" aria-label="HTML" rows="8" hide-details class="html-props__code" />
      <div class="d-flex justify-end">
        <v-btn variant="text" size="small" prepend-icon="maximize-2">Expand</v-btn>
      </div>
    </div>

    <div class="d-flex flex-column ga-1 text-body-2">
      <p class="font-weight-bold">HTML experts only</p>
      <p>Using your own code may affect how the message is rendered. Make sure to use correct and responsive HTML.</p>
    </div>

    <div>
      <MpSectionHeader title="Block options" :headingLevel="3" />
      <SettingRow label="Hide on">
        <MpSegmentedControl v-model="hideOn" :items="HIDE_ON" size="sm" ariaLabel="Hide on" />
      </SettingRow>
    </div>
  </div>
</template>

<style scoped>
.html-props {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-20);
  padding: var(--mp-space-12) var(--mp-space-16) var(--mp-space-16);
}

.html-props__code :deep(textarea) {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-12);
}
</style>
