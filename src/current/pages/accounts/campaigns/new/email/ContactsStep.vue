<script setup lang="ts">
// Step 2, Contacts (from the September record). Next and Save wait for a list, segment or table, as
// live's do; picking a list fills the sender block from that list's settings. Save does nothing.
import { computed, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import AudienceSelect from './AudienceSelect.vue'
import FieldTip from './FieldTip.vue'
import StepHeading from './StepHeading.vue'
import {
  JOURNEY_OPTIONS, LANGUAGES, LIST_OPTIONS, LIST_SENDER, NO_BRANDS, NO_OPTIONS, SEGMENT_OPTIONS, TABLE_OPTIONS,
  type Screen, type WizardForm,
} from './data'

const props = defineProps<{ form: WizardForm }>()
defineEmits<{ go: [screen: Screen] }>()

const hasAudience = computed(() => props.form.lists.length + props.form.segments.length + props.form.tables.length > 0)

watch(() => props.form.lists, (lists) => {
  const settings = lists.map((id) => LIST_SENDER[id]).find(Boolean)
  if (settings) Object.assign(props.form.sender, settings)
})
</script>

<template>
  <StepHeading title="Contacts" subtitle="Select the contacts to which the campaign must be sent." />

  <MpFormGrid>
    <v-select v-model="form.brand" :items="NO_BRANDS" label="Brands" no-data-text="No data available" />
    <AudienceSelect v-model="form.segments" :items="SEGMENT_OPTIONS" label="Select Segment *" />
    <AudienceSelect v-model="form.tables" :items="TABLE_OPTIONS" label="Select Table *" />
    <AudienceSelect v-model="form.lists" :items="LIST_OPTIONS" label="Select List *" />
  </MpFormGrid>

  <MpAlert tone="info" live="off">Please select either List, Segment or Table.</MpAlert>

  <MpFormGrid :cols="2">
    <v-text-field
      v-model="form.sender.fromName"
      label="From Name *"
      hint="You can not use special characters or emojis in this field."
      persistent-hint
    />
    <v-text-field v-model="form.sender.fromEmail" label="From Email *" />
    <v-text-field v-model="form.sender.replyTo" label="Reply To *" />
    <v-select v-model="form.sender.language" :items="LANGUAGES" label="Language *" />
    <v-text-field v-model="form.sender.address" label="Address *" class="mp-form-grid__full" />
  </MpFormGrid>

  <MpFormSection title="Add Suppress Contacts" description="Select the contacts to which the campaign must not be sent." :heading-level="2">
    <MpFormGrid>
      <div class="mp-form-grid__trailing cur-email-hang">
        <AudienceSelect v-model="form.suppressLists" :items="LIST_OPTIONS" label="Select Suppress List" />
        <FieldTip about="Select Suppress List" />
      </div>
      <AudienceSelect v-model="form.suppressJourneys" :items="JOURNEY_OPTIONS" label="Select Suppress Journey" />
      <AudienceSelect v-model="form.suppressSegments" :items="SEGMENT_OPTIONS" label="Select Suppress Segment" />
      <div class="mp-form-grid__trailing cur-email-hang">
        <AudienceSelect v-model="form.suppressSecureLists" :items="NO_OPTIONS" label="Select Suppress Secure List" />
        <FieldTip about="Select Suppress Secure List" />
      </div>
    </MpFormGrid>
  </MpFormSection>

  <MpAlert tone="info" live="off">To avoid losing the progress, click save before proceeding to the next step.</MpAlert>

  <div class="d-flex ga-2">
    <v-btn variant="outlined" @click="$emit('go', 'details')">Back</v-btn>
    <v-btn color="primary" variant="flat" :disabled="!hasAudience" @click="$emit('go', 'content')">Next</v-btn>
    <v-btn variant="outlined" prepend-icon="save" :disabled="!hasAudience">Save</v-btn>
  </div>
</template>
