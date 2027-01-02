<script setup lang="ts">
import type { OwnField } from '@/b2b/ownFields'

// The store's own fields, in the store's controls: at checkout, with a quote, in an application (src/b2b/ownFields.ts).
defineProps<{ fields: OwnField[]; problems?: Record<string, string>; idPrefix: string }>()
const values = defineModel<Record<string, string>>({ required: true })
const set = (id: string, value: string) => { values.value = { ...values.value, [id]: value } }
</script>

<template>
  <div v-for="field in fields" :key="field.id" class="sf-field">
    <label :for="`${idPrefix}-${field.id}`">{{ field.label }}{{ field.required ? '' : ' (optional)' }}</label>
    <select v-if="field.type === 'choice' || field.type === 'yesno'" :id="`${idPrefix}-${field.id}`" class="sf-input" :value="values[field.id] ?? ''" :aria-invalid="!!problems?.[field.id]" @change="set(field.id, ($event.target as HTMLSelectElement).value)">
      <option value="">Choose</option>
      <option v-for="option in field.type === 'yesno' ? ['Yes', 'No'] : field.options" :key="option" :value="option">{{ option }}</option>
    </select>
    <input v-else :id="`${idPrefix}-${field.id}`" class="sf-input" :type="field.type === 'date' ? 'date' : 'text'" :inputmode="field.type === 'number' ? 'decimal' : undefined" :value="values[field.id] ?? ''" :aria-invalid="!!problems?.[field.id]" :aria-describedby="problems?.[field.id] ? `${idPrefix}-${field.id}-err` : undefined" @input="set(field.id, ($event.target as HTMLInputElement).value)">
    <span v-if="problems?.[field.id]" :id="`${idPrefix}-${field.id}-err`" class="sf-field__error">{{ problems[field.id] }}</span>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
