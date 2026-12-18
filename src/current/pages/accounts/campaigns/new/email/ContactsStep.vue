<script setup lang="ts">
// Step 2, Contacts (from the September record). Picking a list fills the sender block from that
// list's settings.
import { watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import AudienceSelect from './AudienceSelect.vue'
import {
  JOURNEY_OPTIONS, LANGUAGES, LIST_OPTIONS, LIST_SENDER, NO_BRANDS, NO_OPTIONS, SEGMENT_OPTIONS, TABLE_OPTIONS, audienceOf, type WizardForm,
} from './data'

const props = defineProps<{ form: WizardForm }>()

watch(() => props.form.lists, (lists) => {
  const settings = lists.map((id) => LIST_SENDER[id]).find(Boolean)
  if (settings) Object.assign(props.form.sender, settings)
})
</script>

<template>
  <MpFormGrid>
    <MpFormGrid :cols="2">
      <v-select v-model="form.brand" :items="NO_BRANDS" label="Brands" no-data-text="No data available" />
      <AudienceSelect v-model="form.segments" :items="SEGMENT_OPTIONS" label="Select Segment *" />
      <AudienceSelect v-model="form.tables" :items="TABLE_OPTIONS" label="Select Table *" />
      <AudienceSelect v-model="form.lists" :items="LIST_OPTIONS" label="Select List *" />
    </MpFormGrid>
    <MpAlert v-if="!audienceOf(form)" tone="info" live="off">Please select either List, Segment or Table.</MpAlert>

    <MpFormSection title="Sender" />
    <MpFormGrid :cols="2">
      <v-text-field v-model="form.sender.fromName" label="From Name *" hint="You can not use special characters or emojis in this field." persistent-hint />
      <v-text-field v-model="form.sender.fromEmail" label="From Email *" />
      <v-text-field v-model="form.sender.replyTo" label="Reply To *" />
      <v-select v-model="form.sender.language" :items="LANGUAGES" label="Language *" />
      <v-text-field v-model="form.sender.address" label="Address *" class="mp-form-grid__full" />
    </MpFormGrid>

    <MpFormSection title="Add Suppress Contacts" description="Select the contacts to which the campaign must not be sent." />
    <MpFormGrid :cols="2">
      <AudienceSelect v-model="form.suppressLists" :items="LIST_OPTIONS" label="Select Suppress List" />
      <AudienceSelect v-model="form.suppressJourneys" :items="JOURNEY_OPTIONS" label="Select Suppress Journey" />
      <AudienceSelect v-model="form.suppressSegments" :items="SEGMENT_OPTIONS" label="Select Suppress Segment" />
      <AudienceSelect v-model="form.suppressSecureLists" :items="NO_OPTIONS" label="Select Suppress Secure List" />
    </MpFormGrid>
    <MpAlert tone="info" live="off">To avoid losing the progress, click save before proceeding to the next step.</MpAlert>
  </MpFormGrid>
</template>
