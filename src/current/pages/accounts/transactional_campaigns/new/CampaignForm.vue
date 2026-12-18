<script setup lang="ts">
// The Transactional Campaign form, shared by New and Edit (docs/current-app/specs/transactional-new.md):
// eleven outlined fields, the Preview link beside Content, the preview-link switch and Save, in one
// card; Save waits for the required fields. Save goes back to the list; nothing is stored.
import { computed } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

export interface CampaignValues {
  name: string
  subject: string
  preheader: string
  fromName: string
  fromEmail: string
  replyTo: string
  language: string
  content: string | null
  previewLink: boolean
  tag: string | null
  address: string
}

const model = defineModel<CampaignValues>({ required: true })
defineProps<{ listPath: string }>()

const LANGUAGES: string[] = ['English', 'Spanish', 'French', 'German', 'Portuguese']
const CONTENTS: string[] = [
  'Email Content For Order Confirmation - Sales Channel 1',
  'Email Content For Rma_email - Sales Channel 1',
  'Email Content For Reset Password - Sales Channel 1',
  'Email Content For Order Shipped - Sales Channel 1',
]
const TAGS: string[] = ['Orders', 'Account', 'Shipping', 'Returns']

const valid = computed(() => {
  const v = model.value
  return [v.name, v.subject, v.fromName, v.fromEmail, v.replyTo, v.address].every((s) => s.trim()) && !!v.content
})
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset cur-campaign-form">
    <MpFormGrid :cols="2">
      <v-text-field v-model="model.name" label="Campaign Name*" hint="You cannot use emojis in this field." persistent-hint class="mp-form-grid__full" />
      <v-text-field v-model="model.subject" label="Subject*" append-inner-icon="smile" class="mp-form-grid__full" />
      <v-text-field v-model="model.preheader" label="Preheader" append-inner-icon="smile" append-icon="info" class="mp-form-grid__full" />
      <v-text-field v-model="model.fromName" label="From Name*" />
      <v-text-field v-model="model.fromEmail" label="From Email*" />
      <v-text-field v-model="model.replyTo" label="Reply To*" />
      <v-select v-model="model.language" :items="LANGUAGES" label="Language" />
      <div class="d-flex align-end ga-4">
        <v-select v-model="model.content" :items="CONTENTS" label="Content*" class="flex-grow-1" />
        <a class="mp-link d-inline-flex align-center ga-1 cur-campaign-form__preview" href="#" @click.prevent>Preview<v-icon icon="eye" size="small" /></a>
      </div>
      <div class="d-flex align-center ga-1 mp-form-grid__full">
        <v-switch v-model="model.previewLink" label="Show email preview link" class="flex-grow-0" />
        <v-icon icon="info" size="small" aria-label="About the email preview link" />
      </div>
      <v-select v-model="model.tag" :items="TAGS" label="Select Campaign tag" append-icon="info" class="mp-form-grid__full" />
      <v-text-field v-model="model.address" label="Address*" class="mp-form-grid__full" />
    </MpFormGrid>
    <div class="d-flex ga-2">
      <v-btn color="primary" variant="flat" :disabled="!valid" :to="listPath">Save</v-btn>
    </div>
  </v-card>
</template>

<style scoped>
.cur-campaign-form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

/* Preview sits on the Content field's box line, under its label. */
.cur-campaign-form__preview {
  height: var(--mp-component-control-height);
}
</style>
