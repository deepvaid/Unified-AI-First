<script setup lang="ts">
// "Edit Attributes", as live (docs/current-app/specs/product-editor.md): width, length, height and
// weight (the dialog's own order, not the card's), then Customs: MID code, HS code and country of
// origin. Escape does not close it (live); Cancel and ✕ do. Save hands the values to the card.
import { reactive, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { COUNTRIES, type AttributeValues } from './data'

const open = defineModel<boolean>({ required: true })
const values = defineModel<AttributeValues>('values', { required: true })
const draft = reactive<AttributeValues>({ ...values.value })

watch(open, (isOpen) => {
  if (isOpen) Object.assign(draft, values.value)
})

function save() {
  values.value = { ...draft }
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Edit Attributes" size="sm" persistent>
    <MpFormGrid>
      <v-text-field v-model="draft.width" label="Width" />
      <v-text-field v-model="draft.length" label="Length" />
      <v-text-field v-model="draft.height" label="Height" />
      <v-text-field v-model="draft.weight" label="Weight" />
      <MpFormSection title="Customs" />
      <v-text-field v-model="draft.midCode" label="MID Code" />
      <v-text-field v-model="draft.hsCode" label="HS Code" />
      <v-select v-model="draft.country" :items="COUNTRIES" label="Country of Origin" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDialog>
</template>
