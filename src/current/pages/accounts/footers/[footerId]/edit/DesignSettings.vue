<script setup lang="ts">
// The footer editor's Settings tab: Design settings, open, with the footer's own values (a 750px
// content area, its link colour). Each setting is named by its row, so its control carries no
// label and no message line. The settings change nothing on the canvas (live's effect was not
// captured).
import { ref } from 'vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import ColorField from '../../../contents/drag_and_drop_beta/[contentId]/ColorField.vue'
import SettingRow from '../../../contents/drag_and_drop_beta/[contentId]/SettingRow.vue'

const open = ref([0])
const width = ref(750)
const alignment = ref<string | null>('center')
const ALIGNMENTS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
]
const backgroundImage = ref(false)
const font = ref('Arial')
const FONTS: string[] = ['Arial']
</script>

<template>
  <v-expansion-panels v-model="open" multiple flat variant="accordion">
    <v-expansion-panel>
      <v-expansion-panel-title>Design settings</v-expansion-panel-title>
      <v-expansion-panel-text>
        <SettingRow label="Content area width">
          <v-slider v-model="width" :min="320" :max="900" :step="10" thumb-label="always" aria-label="Content area width" hide-details class="design-settings__slider">
            <template #thumb-label="{ modelValue }">{{ modelValue }}px</template>
          </v-slider>
        </SettingRow>
        <SettingRow label="Content area alignment">
          <MpSegmentedControl v-model="alignment" :items="ALIGNMENTS" size="sm" ariaLabel="Content area alignment" />
        </SettingRow>
        <SettingRow label="Background color">
          <ColorField ariaLabel="Background color" value="#ffffff" swatch="white" />
        </SettingRow>
        <SettingRow label="Content area background color">
          <ColorField ariaLabel="Content area background color" value="transparent" />
        </SettingRow>
        <SettingRow label="Background image">
          <v-switch v-model="backgroundImage" aria-label="Background image" hide-details />
        </SettingRow>
        <SettingRow label="Default font">
          <v-select v-model="font" :items="FONTS" aria-label="Default font" hide-details class="design-settings__select" />
        </SettingRow>
        <SettingRow label="Link color">
          <ColorField ariaLabel="Link color" value="#0068A5" swatch="primary" />
        </SettingRow>
      </v-expansion-panel-text>
    </v-expansion-panel>
  </v-expansion-panels>
</template>

<style scoped>
.design-settings__slider {
  width: calc(var(--mp-space-80) * 2);
}

.design-settings__select {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) + var(--mp-space-48));
}
</style>
