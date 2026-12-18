<script setup lang="ts">
// Import Contact Tags, as live: a file, the example link, the header note and the journey checkbox.
// Import stays off until a file is chosen.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormField from '@/components/MpFormField.vue'

const open = defineModel<boolean>({ required: true })
const file = ref<string | null>(null)
const skipJourneys = ref(false)
watch(open, (isOpen) => {
  if (isOpen) return
  file.value = null
  skipJourneys.value = false
})
</script>

<template>
  <MpDialog v-model="open" title="Import Contact Tags" size="sm">
    <MpFormField
      label="Select File"
      required
      hint="Supported file formats for upload are .csv, and .zip. The file size limit is 128 MB. The ZIP file must contain only one file which can only be of .csv type."
    >
      <div class="d-flex align-center ga-3">
        <v-btn variant="outlined" @click="file = 'tags.csv'">Select File</v-btn>
        <span v-if="file" class="text-body-2">{{ file }}</span>
        <v-spacer />
        <v-btn variant="text" prepend-icon="download">Example</v-btn>
      </div>
    </MpFormField>
    <div class="text-body-2 text-medium-emphasis">
      CSV file header should be: email,add_tags,remove_tags. Both add_tags and remove_tags columns should contain comma separated tag names.
    </div>
    <v-checkbox v-model="skipJourneys" hide-details>
      <template #label>
        <span class="d-inline-flex align-center ga-2">Do not trigger Journey Campaigns <v-icon icon="info" size="small" aria-hidden="true" /></span>
      </template>
    </v-checkbox>

    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!file" @click="open = false">Import</v-btn>
    </template>
  </MpDialog>
</template>
