<script setup lang="ts">
// New Pricing Configuration — live /commerce/:accountId/price-lists/new (docs/current-app/specs/price-lists.md › New Price List).
// Eyebrow with the back link to Price Lists, Cancel and Save, and the form in one card.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import { CONTACT_LIST_ITEMS, SALES_CHANNEL_ITEMS } from '../data'

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/price-lists`)

const title = ref('')
const channel = ref<string | null>(null)
const description = ref('')
const attribute = ref('Contact Lists')
const operator = ref('Equal')
const value = ref<string | null>(null)
const startDate = ref('')
const startTime = ref('')
const endDate = ref('')
const endTime = ref('')
const direction = ref('Decrease')
const percentage = ref('')
</script>

<template>
  <CurPage title="New Pricing Configuration" eyebrow="Price Lists · New Price List" :back-to="listPath">
    <template #actions>
      <v-btn variant="text" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpFormSection title="General Information" />
      <MpFormGrid :cols="2">
        <v-text-field v-model="title" label="Title *" />
        <v-select v-model="channel" :items="SALES_CHANNEL_ITEMS" label="Sales Channel *" />
        <div class="mp-form-grid__full">
          <MpRichTextArea v-model="description" label="Description" />
        </div>
      </MpFormGrid>

      <MpFormSection
        title="Who can use this price list?"
        description="Price list prices will be applied to this contact list. If left untouched, they will apply to everyone."
      />
      <div class="cur-row-3">
        <v-select v-model="attribute" :items="['Contact Lists']" label="Select Attribute" />
        <v-select v-model="operator" :items="['Equal']" label="Select Operator" />
        <v-select v-model="value" :items="CONTACT_LIST_ITEMS" label="Select Value" />
      </div>

      <MpFormSection title="Time Configuration" description="Schedule the price list to activate in the future." />
      <MpFormGrid :cols="2">
        <v-text-field v-model="startDate" label="Start Date" type="date" prepend-inner-icon="calendar" />
        <v-text-field v-model="startTime" label="Select Time" type="time" prepend-inner-icon="clock" />
        <v-text-field v-model="endDate" label="End Date" type="date" prepend-inner-icon="calendar" />
        <v-text-field v-model="endTime" label="Select Time" type="time" prepend-inner-icon="clock" />
      </MpFormGrid>

      <MpFormSection
        title="Pricing"
        description="Customer will see price in Australian Dollar ($AUD). This is based on Market customer shops from."
      />
      <div class="cur-row-3">
        <v-select v-model="direction" :items="['Decrease', 'Increase']" label="Decrease" />
        <span class="cur-adjust text-body-2">Overall price adjustment</span>
        <v-text-field v-model="percentage" label="Percentage %" suffix="%" />
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-row-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-component-field-groupGap);
  align-items: end;
}
</style>
