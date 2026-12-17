<script setup lang="ts">
// Step 1, Campaign Information and Contacts (seen live). Next waits for Campaign Name, From Email,
// Reply To and a list or segment, as live's does; Back returns to the campaign type chooser. Picking
// a list fills nothing here (no From Name on this step: it is per split group).
import { computed } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpTreeDropdown from '@/components/transitional/MpTreeDropdown.vue'
import AudienceSelect from '../new/email/AudienceSelect.vue'
import FieldTip from '../new/email/FieldTip.vue'
import { CAMPAIGN_TAGS, JOURNEYS, LANGUAGES, LISTS, NOTICES, NO_OPTIONS, SEGMENTS, TIPS, type AbForm } from './data'

const props = defineProps<{ form: AbForm; backTo: string }>()
defineEmits<{ next: [] }>()

const canContinue = computed(() =>
  [props.form.name, props.form.fromEmail, props.form.replyTo].every((value) => !!value.trim())
  && props.form.lists.length + props.form.segments.length > 0,
)
</script>

<template>
  <h2 class="mp-section-title">Campaign Information</h2>

  <MpFormGrid :cols="2">
    <v-text-field
      v-model="form.name"
      label="Campaign Name *"
      hint="You cannot use emojis in this field."
      persistent-hint
      class="mp-form-grid__full"
    />
    <v-text-field v-model="form.fromEmail" label="From Email *" />
    <v-text-field v-model="form.replyTo" label="Reply To *" />
  </MpFormGrid>

  <h2 class="mp-page-title">Contacts</h2>

  <MpAlert tone="info" live="off">{{ NOTICES.audience }}</MpAlert>

  <MpFormGrid>
    <AudienceSelect v-model="form.lists" :items="LISTS" label="Select Lists" />
    <AudienceSelect v-model="form.segments" :items="SEGMENTS" label="Select Segments" />
    <AudienceSelect v-model="form.suppressLists" :items="LISTS" label="Select Suppress Lists" />
    <AudienceSelect v-model="form.suppressSecureLists" :items="NO_OPTIONS" label="Select Suppress Secure Lists" />
    <AudienceSelect v-model="form.suppressSegments" :items="SEGMENTS" label="Select Suppress Segments" />
    <AudienceSelect v-model="form.suppressJourneys" :items="JOURNEYS" label="Select Suppress Journeys" />
    <MpTreeDropdown v-model="form.tags" :items="CAMPAIGN_TAGS" label="Select Campaign Tags" multiple select-all />
    <v-text-field v-model="form.address" label="Address" />
    <v-select v-model="form.language" :items="LANGUAGES" label="Language" />
    <div class="d-flex align-center ga-1">
      <v-switch v-model="form.previewLink" label="Show email preview link" class="flex-grow-0" />
      <FieldTip about="Show email preview link" :text="TIPS.previewLink" />
    </div>
  </MpFormGrid>

  <!-- `cur-ab-actions` is the shots' way down the page: clicking the row's empty end scrolls to it. -->
  <div class="cur-ab-actions d-flex ga-2">
    <v-btn variant="outlined" :to="backTo">Back</v-btn>
    <v-btn color="primary" variant="flat" :disabled="!canContinue" @click="$emit('next')">Next</v-btn>
  </div>
</template>
