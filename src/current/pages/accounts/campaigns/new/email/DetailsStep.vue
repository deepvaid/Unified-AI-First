<script setup lang="ts">
// Step 1, Campaign Details (seen live). Live's ⓘ texts are the fields' hints, as the design system
// writes help; the smileys open a short emoji list.
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpTreeDropdown from '@/components/transitional/MpTreeDropdown.vue'
import EmojiButton from './EmojiButton.vue'
import { CAMPAIGN_TAGS, TIPS, type WizardForm } from './data'

defineProps<{ form: WizardForm }>()

const PREHEADER_MAX = 100
const preheaderRules = [(v: string) => v.length <= PREHEADER_MAX || `Max ${PREHEADER_MAX} characters`]
</script>

<template>
  <MpFormGrid>
    <v-text-field v-model="form.name" label="Campaign Name *" hint="You cannot use emojis in this field." persistent-hint />
    <v-text-field v-model="form.subject" label="Subject *">
      <template #append-inner><EmojiButton field="Subject" @pick="form.subject += $event" /></template>
    </v-text-field>
    <v-text-field v-model="form.preheader" label="Preheader" :hint="TIPS.preheader" persistent-hint :counter="PREHEADER_MAX" persistent-counter :rules="preheaderRules">
      <template #append-inner><EmojiButton field="Preheader" @pick="form.preheader += $event" /></template>
    </v-text-field>
    <div>
      <MpTreeDropdown v-model="form.tags" :items="CAMPAIGN_TAGS" label="Select Campaign tag" multiple select-all />
      <p class="text-caption text-medium-emphasis mt-1">{{ TIPS.tag }}</p>
    </div>
    <MpAlert tone="info" live="off">Campaign is in draft mode, please Save on Step 2.</MpAlert>
  </MpFormGrid>
</template>
