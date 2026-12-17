<script setup lang="ts">
// Step 1, Campaign Details (seen live). Next waits for Campaign Name and Subject, as live's does;
// Back returns to the campaign type chooser. The smiley buttons open nothing (no emoji picker).
import { computed } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpTreeDropdown from '@/components/transitional/MpTreeDropdown.vue'
import FieldTip from './FieldTip.vue'
import StepHeading from './StepHeading.vue'
import { CAMPAIGN_TAGS, TIPS, type Screen, type WizardForm } from './data'

const props = defineProps<{ form: WizardForm; backTo: string }>()
defineEmits<{ go: [screen: Screen] }>()

const PREHEADER_MAX = 100
const preheaderRules = [(v: string) => v.length <= PREHEADER_MAX || `Max ${PREHEADER_MAX} characters`]
const canContinue = computed(() => !!props.form.name.trim() && !!props.form.subject.trim())
</script>

<template>
  <StepHeading title="Campaign Details" subtitle="Enter the details of your campaign." />

  <MpFormGrid>
    <v-text-field v-model="form.name" label="Campaign Name *" hint="You cannot use emojis in this field." persistent-hint />
    <v-text-field v-model="form.subject" label="Subject *">
      <template #append-inner>
        <v-btn icon="smile" variant="text" size="small" aria-label="Insert emoji in Subject" />
      </template>
    </v-text-field>
    <div class="mp-form-grid__trailing cur-email-hang">
      <v-text-field v-model="form.preheader" label="Preheader" :counter="PREHEADER_MAX" persistent-counter :rules="preheaderRules">
        <template #append-inner>
          <v-btn icon="smile" variant="text" size="small" aria-label="Insert emoji in Preheader" />
        </template>
      </v-text-field>
      <FieldTip about="Preheader" :text="TIPS.preheader" />
    </div>
    <div class="mp-form-grid__trailing cur-email-hang">
      <MpTreeDropdown v-model="form.tags" :items="CAMPAIGN_TAGS" label="Select Campaign tag" multiple select-all />
      <FieldTip about="Select Campaign tag" :text="TIPS.tag" />
    </div>
  </MpFormGrid>

  <MpAlert tone="info" live="off">Campaign is in draft mode, please Save on Step 2.</MpAlert>

  <div class="d-flex ga-2">
    <v-btn variant="outlined" :to="backTo">Back</v-btn>
    <v-btn color="primary" variant="flat" :disabled="!canContinue" @click="$emit('go', 'contacts')">Next</v-btn>
  </div>
</template>
