<script setup lang="ts">
// Step 3, Content (from the September record). Choosing a content renders the sample email in the
// card; Render Preview waits for a choice. Spam Check is the only way on, as live; there is no Next.
// The pencil (live: the content editor, full screen) and Save do nothing.
import MpFormGrid from '@/components/MpFormGrid.vue'
import EmailPreview from '../../../contents/[contentId]/EmailPreview.vue'
import FieldTip from './FieldTip.vue'
import StepHeading from './StepHeading.vue'
import { CONTENT_NAMES, TIPS, type Screen, type WizardForm } from './data'

defineProps<{ form: WizardForm }>()
defineEmits<{ go: [screen: Screen] }>()
</script>

<template>
  <StepHeading title="Content" subtitle="Select the content for your campaign." />

  <MpFormGrid>
    <v-autocomplete v-model="form.content" :items="CONTENT_NAMES" label="Content Name *" />
    <div class="d-flex align-center ga-1">
      <v-switch v-model="form.previewLink" label="Show email preview link" class="flex-grow-0" />
      <FieldTip about="Show email preview link" :text="TIPS.previewLink" />
    </div>
    <div class="d-flex align-center ga-1">
      <v-switch v-model="form.dynamicPreview" label="Dynamic content preview" class="flex-grow-0" />
      <FieldTip about="Dynamic content preview" :text="TIPS.dynamicPreview" />
    </div>
  </MpFormGrid>

  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
    <div class="d-flex justify-end">
      <v-btn variant="outlined" :disabled="!form.content">Render Preview</v-btn>
    </div>
    <div class="d-flex align-start ga-2">
      <div class="flex-grow-1">
        <EmailPreview v-if="form.content" />
        <div v-else class="cur-email-content__placeholder d-flex align-center justify-center">
          <v-icon icon="image" size="64" class="text-medium-emphasis" aria-hidden="true" />
        </div>
      </div>
      <v-btn icon="pencil" variant="text" size="small" aria-label="Edit Content" />
    </div>
  </v-card>

  <div class="d-flex ga-2">
    <v-btn variant="outlined" @click="$emit('go', 'contacts')">Back</v-btn>
    <v-btn color="primary" variant="flat" @click="$emit('go', 'spam')">Spam Check</v-btn>
    <v-btn variant="outlined">Save</v-btn>
  </div>
</template>

<style scoped>
/* Live's grey placeholder picture before a content is chosen. */
.cur-email-content__placeholder {
  min-height: var(--mp-component-state-minHeight);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-sunken);
  color: var(--on-surface-muted);
}
</style>
