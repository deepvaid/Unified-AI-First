<script setup lang="ts">
// Import Tags Hierarchy, as live: a file, the two example links, the rules, Cancel and Continue.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormField from '@/components/MpFormField.vue'

const open = defineModel<boolean>({ required: true })
const file = ref<string | null>(null)
watch(open, (isOpen) => {
  if (!isOpen) file.value = null
})
</script>

<template>
  <MpDialog v-model="open" title="Import Tags Hierarchy" size="sm">
    <MpFormField label="Upload XML or JSON file">
      <div class="d-flex align-center ga-3 flex-wrap">
        <v-btn variant="outlined" @click="file = 'tags.json'">Select File</v-btn>
        <span v-if="file" class="text-body-2">{{ file }}</span>
      </div>
    </MpFormField>
    <div class="d-flex align-center ga-2">
      <v-btn variant="text" prepend-icon="download">XML Example</v-btn>
      <v-divider vertical />
      <v-btn variant="text" prepend-icon="download">JSON Example</v-btn>
    </div>
    <div class="text-body-2">
      <div class="font-weight-medium">Rules:</div>
      <p>* It is acceptable to have multiple top-level tags; but top-most level tags should be unique.</p>
      <p>* Campaign tags within a hierarchy do not need to be unique. It is acceptable for the same tag value to exist at different levels of the hierarchy.</p>
    </div>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Continue</v-btn>
    </template>
  </MpDialog>
</template>
