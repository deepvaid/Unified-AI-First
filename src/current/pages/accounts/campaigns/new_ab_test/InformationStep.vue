<script setup lang="ts">
// Step 1, Campaign Information and Contacts (seen live). Picking a list fills nothing here (no From
// Name on this step: it is per split group).
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpTreeDropdown from '@/components/transitional/MpTreeDropdown.vue'
import AudienceSelect from '../new/email/AudienceSelect.vue'
import { CAMPAIGN_TAGS, JOURNEYS, LANGUAGES, LISTS, NOTICES, NO_OPTIONS, SEGMENTS, TIPS, type AbForm } from './data'

defineProps<{ form: AbForm }>()
</script>

<template>
  <MpFormGrid>
    <MpFormGrid :cols="2">
      <v-text-field v-model="form.name" label="Campaign Name *" hint="You cannot use emojis in this field." persistent-hint class="mp-form-grid__full" />
      <v-text-field v-model="form.fromEmail" label="From Email *" />
      <v-text-field v-model="form.replyTo" label="Reply To *" />
    </MpFormGrid>

    <MpFormSection title="Contacts" />
    <MpAlert v-if="!form.lists.length && !form.segments.length" tone="info" live="off">{{ NOTICES.audience }}</MpAlert>
    <MpFormGrid :cols="2">
      <AudienceSelect v-model="form.lists" :items="LISTS" label="Select Lists" />
      <AudienceSelect v-model="form.segments" :items="SEGMENTS" label="Select Segments" />
      <AudienceSelect v-model="form.suppressLists" :items="LISTS" label="Select Suppress Lists" />
      <AudienceSelect v-model="form.suppressSecureLists" :items="NO_OPTIONS" label="Select Suppress Secure Lists" />
      <AudienceSelect v-model="form.suppressSegments" :items="SEGMENTS" label="Select Suppress Segments" />
      <AudienceSelect v-model="form.suppressJourneys" :items="JOURNEYS" label="Select Suppress Journeys" />
      <MpTreeDropdown v-model="form.tags" :items="CAMPAIGN_TAGS" label="Select Campaign Tags" multiple select-all />
      <v-select v-model="form.language" :items="LANGUAGES" label="Language" />
      <v-text-field v-model="form.address" label="Address" class="mp-form-grid__full" />
    </MpFormGrid>
    <v-switch v-model="form.previewLink" label="Show email preview link" :hint="TIPS.previewLink" persistent-hint />
  </MpFormGrid>
</template>
