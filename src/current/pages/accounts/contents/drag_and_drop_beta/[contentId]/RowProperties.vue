<script setup lang="ts">
// "Row properties": what the side panel shows while a row is selected — Backgrounds, Borders and
// Layout, each a section that folds. Save, trash and copy were not used during capture and do
// nothing; close goes back to the panel's tabs. The rounded-corners thumbnail is left out.
import { ref } from 'vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import ColorField from './ColorField.vue'
import SettingRow from './SettingRow.vue'

const emit = defineEmits<{ close: [] }>()

const open = ref([0, 1, 2])
const backgroundImage = ref(false)
const borderStyle = ref<string | null>(null)
const borderWidth = ref(0)
const radius = ref(0)
const align = ref<string | null>('top')
const stack = ref<string | null>('on')

// The border style select's options were not captured.
const NONE: string[] = []
const ALIGN = [
  { value: 'top', icon: 'align-start-horizontal', label: 'Top' },
  { value: 'middle', icon: 'align-center-horizontal', label: 'Middle' },
  { value: 'bottom', icon: 'align-end-horizontal', label: 'Bottom' },
]
const ON_OFF = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
]
</script>

<template>
  <div class="row-props">
    <MpSectionHeader title="Row properties" class="row-props__head">
      <template #actions>
        <v-btn icon="save" size="small" variant="text" aria-label="Save row" />
        <v-btn icon="trash-2" size="small" variant="text" aria-label="Delete row" />
        <v-btn icon="copy" size="small" variant="text" aria-label="Duplicate row" />
        <v-btn icon="x" size="small" variant="text" aria-label="Close row properties" @click="emit('close')" />
      </template>
    </MpSectionHeader>

    <v-expansion-panels v-model="open" multiple flat variant="accordion">
      <v-expansion-panel>
        <v-expansion-panel-title>Backgrounds</v-expansion-panel-title>
        <v-expansion-panel-text>
          <SettingRow label="Row background color">
            <ColorField ariaLabel="Row background color" value="transparent" />
          </SettingRow>
          <SettingRow label="Content area background color">
            <ColorField ariaLabel="Content area background color" value="transparent" />
          </SettingRow>
          <SettingRow label="Row background image">
            <!-- A panel setting: the row names it, so no label and no message line. -->
            <v-switch v-model="backgroundImage" aria-label="Row background image" hide-details />
          </SettingRow>
        </v-expansion-panel-text>
      </v-expansion-panel>

      <v-expansion-panel>
        <v-expansion-panel-title>Borders</v-expansion-panel-title>
        <v-expansion-panel-text>
          <SettingRow label="Content area border">
            <v-btn variant="text" size="small">More options</v-btn>
          </SettingRow>
          <div class="row-props__group">
            <span class="text-body-2">All sides</span>
            <div class="d-flex align-center ga-2">
              <!-- Settings in a row of three: the line above names them, so no labels and no message line. -->
              <v-select v-model="borderStyle" :items="NONE" aria-label="Border style" hide-details class="flex-1-1" />
              <v-number-input v-model="borderWidth" :min="0" control-variant="split" aria-label="Border width" hide-details class="row-props__number" />
              <ColorField ariaLabel="Border color" value="transparent" />
            </div>
          </div>
          <SettingRow label="Content area rounded corners">
            <v-btn variant="text" size="small">More options</v-btn>
          </SettingRow>
          <div class="row-props__group">
            <span class="text-body-2">All corners</span>
            <!-- The line above names it: no label, no message line. -->
            <v-number-input v-model="radius" :min="0" control-variant="split" aria-label="Rounded corners" hide-details class="row-props__number" />
          </div>
        </v-expansion-panel-text>
      </v-expansion-panel>

      <v-expansion-panel>
        <v-expansion-panel-title>Layout</v-expansion-panel-title>
        <v-expansion-panel-text>
          <SettingRow label="Vertical align">
            <MpSegmentedControl v-model="align" :items="ALIGN" size="sm" ariaLabel="Vertical align" />
          </SettingRow>
          <SettingRow label="Stack on mobile">
            <MpSegmentedControl v-model="stack" :items="ON_OFF" size="sm" ariaLabel="Stack on mobile" />
          </SettingRow>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>

<style scoped>
.row-props__head {
  padding: var(--mp-space-12) var(--mp-space-16) 0;
}

.row-props__group {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding-bottom: var(--mp-space-12);
}

.row-props__number {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) + var(--mp-space-48));
}
</style>
