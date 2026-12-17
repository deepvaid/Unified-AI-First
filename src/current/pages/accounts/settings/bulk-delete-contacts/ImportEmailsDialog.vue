<script setup lang="ts">
// Import Emails to Delete, as live (docs/current-app/specs/settings-bulk-delete-contacts.md): a file,
// the delimiter and which column holds the emails. Import waits for a file. Nothing is deleted.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })

const DELIMITERS: string[] = ['Comma', 'Tab', 'Colon', 'Semi-Colon']
const file = ref<string | null>(null)
const delimiter = ref('Comma')
const by = ref<'name' | 'number'>('name')
const columnName = ref('')
const columnNumber = ref('')

watch(open, (isOpen) => {
  if (isOpen) return
  file.value = columnName.value = columnNumber.value = ''
  file.value = null
  delimiter.value = 'Comma'
  by.value = 'name'
})
</script>

<template>
  <MpDialog v-model="open" title="Import Emails to Delete" size="md">
    <p class="text-body-2">
      All emails you import here will be permanently deleted from Maropost. Select file to be imported, acceptable formats are CSV and TXT files.
    </p>
    <div class="d-flex align-center ga-3">
      <v-btn variant="outlined" @click="file = 'emails.csv'">Select File</v-btn>
      <span v-if="file" class="text-body-2">{{ file }}</span>
    </div>
    <v-select v-model="delimiter" :items="DELIMITERS" label="Delimiter" />
    <v-radio-group v-model="by" hide-details aria-label="Column">
      <div class="d-flex align-center ga-3">
        <v-radio label="Column Name" value="name" class="flex-shrink-0" />
        <v-text-field v-model="columnName" placeholder="Enter Name" aria-label="Column Name" :disabled="by !== 'name'" />
      </div>
      <div class="d-flex align-center ga-3">
        <v-radio label="Column Number (Ordered from left to right)" value="number" class="flex-shrink-0" />
        <v-text-field v-model="columnNumber" placeholder="Enter Number" aria-label="Column Number" :disabled="by !== 'number'" />
      </div>
    </v-radio-group>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!file" @click="open = false">Import</v-btn>
    </template>
  </MpDialog>
</template>
