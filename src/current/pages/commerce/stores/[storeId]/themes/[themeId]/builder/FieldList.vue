<script setup lang="ts">
// The settings of a section or a block, drawn from the theme's own field list, as the target's
// builder draws them. Every change shows on the canvas as it is made.
import { computed } from 'vue'
import MpFormField from '@/components/MpFormField.vue'
import { fieldShown, selectValue, type ThemeSectionField } from '@/stores/themeBuilderData'
import ColorField from './ColorField.vue'

type Value = string | number | boolean
const props = defineProps<{ fields: ThemeSectionField[]; settings: Record<string, Value>; collections: { title: string; value: string }[] }>()
const emit = defineEmits<{ change: [key: string, value: Value] }>()

const shown = computed(() => props.fields.filter((field) => fieldShown(field, props.settings)))
const text = (key: string) => String(props.settings[key] ?? '')
const set = (key: string, value: unknown) => emit('change', key, (value ?? '') as Value)
const choices = (field: ThemeSectionField) => (field.options ?? []).map((value) => ({ title: field.optionLabels?.[value] ?? value, value }))
</script>

<template>
  <template v-for="field in shown" :key="field.key">
    <v-textarea v-if="field.type === 'textarea'" :model-value="text(field.key)" :label="field.label" rows="3" auto-grow @update:model-value="set(field.key, $event)" />
    <v-select v-else-if="field.type === 'select'" :model-value="selectValue(field, settings[field.key])" :label="field.label" :items="choices(field)" @update:model-value="set(field.key, $event)" />
    <v-select v-else-if="field.type === 'collection'" :model-value="text(field.key) || 'all'" :label="field.label" :items="collections" @update:model-value="set(field.key, $event)" />
    <v-switch v-else-if="field.type === 'toggle'" :model-value="settings[field.key] === true" :label="field.label" :hint="field.hint" :persistent-hint="!!field.hint" @update:model-value="set(field.key, $event === true)" />
    <ColorField v-else-if="field.type === 'color'" :model-value="text(field.key)" :label="field.label" @update:model-value="set(field.key, $event)" />
    <MpFormField v-else-if="field.type === 'slider'" :label="field.label">
      <template #default="{ labelId }">
        <v-slider :model-value="Number(settings[field.key] ?? field.min ?? 0)" :min="field.min ?? 0" :max="field.max ?? 10" :step="1" thumb-label :aria-labelledby="labelId" @update:model-value="set(field.key, $event)" />
      </template>
    </MpFormField>
    <v-text-field v-else :model-value="text(field.key)" :label="field.label" @update:model-value="set(field.key, $event)" />
  </template>
</template>
