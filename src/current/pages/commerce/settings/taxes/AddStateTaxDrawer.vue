<script setup lang="ts">
// Add State Tax, as live (docs/current-app/specs/settings-taxes.md › New Tax Rate): country (the
// store's own, as a chip), an optional state, the default rate and code, then Tax Configuration's
// Attribute. Edit opens it with the row's values. Add stores nothing; Cancel puts the values back.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { ATTRIBUTES, COUNTRIES, STATES, type TaxRateRow } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ row: TaxRateRow | null }>()

const blank = () => ({ country: 'Australia' as string | null, state: null as string | null, rate: '', code: '', attribute: null as string | null })
const form = ref(blank())

watch(open, (isOpen) => {
  if (!isOpen) return
  const row = props.row
  form.value = row
    ? { country: row.country, state: STATES.includes(row.state) ? row.state : null, rate: String(row.rate), code: row.code, attribute: ATTRIBUTES.includes(row.attribute) ? row.attribute : null }
    : blank()
})
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="row ? 'Edit State Tax' : 'Add State Tax'" subtitle="Create a new tax rate for a specific state." size="md">
    <MpFormGrid>
      <v-autocomplete v-model="form.country" :items="COUNTRIES" label="Country*" chips closable-chips />
      <v-select
        v-model="form.state"
        :items="STATES"
        label="State"
        hint="State selection is optional. If left blank, tax will be applicable to all states."
        persistent-hint
        clearable
      />
      <v-text-field v-model="form.rate" label="Default Tax Rate*" type="number" />
      <v-text-field v-model="form.code" label="Default Tax Code*" />
    </MpFormGrid>
    <MpFormSection title="Tax Configuration" />
    <MpFormGrid>
      <v-select v-model="form.attribute" :items="ATTRIBUTES" label="Attribute" clearable />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">{{ row ? 'Save' : 'Add' }}</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
