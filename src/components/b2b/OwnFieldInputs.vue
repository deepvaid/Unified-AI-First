<script setup lang="ts">
import type { OwnField } from '@/b2b/ownFields'

// The store's own fields (src/b2b/ownFields.ts) in a form of the team's: a company, an order staff take. Put it in an
// MpFormGrid: each field is one of the grid's own.
defineProps<{ fields: OwnField[]; problems?: Record<string, string> }>()
const values = defineModel<Record<string, string>>({ required: true })
const set = (id: string, value: string | null) => { values.value = { ...values.value, [id]: value ?? '' } }
</script>

<template>
  <template v-for="field in fields" :key="field.id">
    <v-select
      v-if="field.type === 'choice' || field.type === 'yesno'" :model-value="values[field.id] || null" :items="field.type === 'yesno' ? ['Yes', 'No'] : field.options"
      :label="field.required ? `${field.label} *` : field.label" :error-messages="problems?.[field.id]" :clearable="!field.required" @update:model-value="set(field.id, $event)"
    />
    <v-text-field
      v-else :model-value="values[field.id] ?? ''" :type="field.type === 'date' ? 'date' : 'text'" :inputmode="field.type === 'number' ? 'decimal' : undefined"
      :label="field.required ? `${field.label} *` : field.label" :error-messages="problems?.[field.id]" @update:model-value="set(field.id, $event)"
    />
  </template>
</template>
