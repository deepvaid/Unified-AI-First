<script setup lang="ts">
// Theme Settings: the colours, type and corners every page of the theme takes.
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { themeFonts, type ThemeStyles } from '@/stores/themeBuilderData'
import ColorField from './ColorField.vue'

defineProps<{ styles: ThemeStyles }>()
const emit = defineEmits<{ change: [patch: Partial<ThemeStyles>] }>()

const COLORS = [
  { key: 'brandColor', label: 'Brand color' },
  { key: 'accentColor', label: 'Accent color' },
  { key: 'background', label: 'Background' },
  { key: 'textColor', label: 'Text' },
  { key: 'saleBadgeColor', label: 'Sale badge' },
] as const
const BUTTONS = [{ value: 'solid', label: 'Solid' }, { value: 'outline', label: 'Outline' }, { value: 'pill', label: 'Pill' }]
const setButton = (value: string | null) => { if (value) emit('change', { buttonStyle: value as ThemeStyles['buttonStyle'] }) }
</script>

<template>
  <MpFormGrid>
    <MpFormSection title="Colors" />
    <ColorField v-for="color in COLORS" :key="color.key" :model-value="styles[color.key]" :label="color.label" @update:model-value="$emit('change', { [color.key]: $event })" />
    <MpFormSection title="Typography" />
    <v-select :model-value="styles.headingFont" :items="themeFonts" label="Heading font" @update:model-value="$emit('change', { headingFont: $event })" />
    <v-select :model-value="styles.bodyFont" :items="themeFonts" label="Body font" @update:model-value="$emit('change', { bodyFont: $event })" />
    <MpFormSection title="Shape" />
    <MpFormField label="Corner radius">
      <template #default="{ labelId }">
        <v-slider :model-value="styles.cornerRadius" :min="0" :max="24" :step="2" thumb-label :aria-labelledby="labelId" @update:model-value="$emit('change', { cornerRadius: $event })" />
      </template>
    </MpFormField>
    <MpFormField label="Buttons">
      <MpSegmentedControl :model-value="styles.buttonStyle" :items="BUTTONS" ariaLabel="Button style" @update:model-value="setButton" />
    </MpFormField>
  </MpFormGrid>
</template>
