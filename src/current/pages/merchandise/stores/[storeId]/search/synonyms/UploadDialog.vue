<script setup lang="ts">
// Bulk Synonyms Upload (docs/current-app/specs/merchandising-unified.md › Synonyms): the type the
// file's rows are, a sample file, the file and whether its first row is a title row. Choosing a file
// is simulated and nothing is read from it: Upload Synonyms closes the dialog and the page says so.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormField from '@/components/MpFormField.vue'
import { SYNONYM_TYPES } from './data'

const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ uploaded: [] }>()

const TYPES: string[] = [...SYNONYM_TYPES]
const SAMPLE = `data:text/csv;charset=utf-8,${encodeURIComponent('Queries,Leads To\n"couch,settee",sofa\n"tee,t-shirt",\n')}`

const type = ref<string | null>(null)
const file = ref<string | null>(null)
const ignoreFirst = ref(true)

watch(open, (isOpen) => {
  if (isOpen) return
  type.value = file.value = null
  ignoreFirst.value = true
})

function upload() {
  emit('uploaded')
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Bulk Synonyms Upload" size="sm">
    <v-select v-model="type" :items="TYPES" label="Synonym Type" />
    <MpFormField label="Sample CSV file">
      <a class="mp-link" :href="SAMPLE" download="synonyms-sample.csv">Download Sample CSV File</a>
    </MpFormField>
    <div class="d-flex align-center ga-3">
      <v-btn variant="outlined" prepend-icon="paperclip" @click="file = 'synonyms.csv'">Choose file</v-btn>
      <span class="text-body-2" :class="{ 'text-medium-emphasis': !file }">{{ file ?? 'No file chosen' }}</span>
    </div>
    <v-checkbox v-model="ignoreFirst" label="Ignore first title row" />
    <template #footer>
      <v-btn color="primary" variant="flat" :disabled="!type || !file" @click="upload">Upload Synonyms</v-btn>
    </template>
  </MpDialog>
</template>
