<script setup lang="ts">
// Import Contacts, as live (docs/current-app/specs/all-contacts.md › Import): three methods, a file
// or an SFTP file, the delimiter and the list. Continue stays off until a file and a list are chosen.
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormField from '@/components/MpFormField.vue'
import CurTable from '../../../kit/CurTable.vue'
import { CONTACT_LISTS, SFTP_FILES } from './data'

const open = defineModel<boolean>({ required: true })

const method = ref<'file' | 'ftp' | 'automated'>('file')
const file = ref<string | null>(null)
const ftpFile = ref<string | null>(null)
const delimiter = ref('comma')
const list = ref<string | null>(null)

const ready = computed(() => !!list.value && (method.value === 'automated' || (method.value === 'ftp' ? !!ftpFile.value : !!file.value)))
const AUTOMATED_HEADERS = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Modified At', key: 'modifiedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Action', key: 'action', sortable: false },
]

watch(open, (isOpen) => {
  if (isOpen) return
  method.value = 'file'
  file.value = ftpFile.value = list.value = null
  delimiter.value = 'comma'
})
</script>

<template>
  <MpDialog
    v-model="open"
    title="Import Contacts"
    subtitle="Select the import method and upload your list. Download the example file to view the format."
    size="md"
  >
    <MpFormField label="Import Method">
      <v-radio-group v-model="method" inline hide-details aria-label="Import Method">
        <v-radio label="File Import" value="file" />
        <v-radio label="FTP Import" value="ftp" />
        <v-radio label="Automated Import" value="automated" />
      </v-radio-group>
    </MpFormField>

    <CurTable v-if="method === 'automated'" :headers="AUTOMATED_HEADERS" :items="[]" hide-default-footer />

    <MpFormField
      v-if="method !== 'ftp'"
      label="Select File"
      :required="method === 'file'"
    >
      <div class="text-caption text-medium-emphasis mb-2">{{ method === 'automated' ? 'Select CSV File for header row mappings. (Optional)' : 'Select .csv, .txt, .zip only. The zip file must contain only one .txt or .csv file.' }}</div>
      <div class="d-flex align-center ga-3">
        <v-btn color="primary" variant="flat" @click="file = 'contacts.csv'">Select File</v-btn>
        <span v-if="file" class="text-body-2">{{ file }}</span>
        <v-spacer />
        <v-btn variant="text" prepend-icon="download">Example</v-btn>
      </div>
    </MpFormField>
    <div v-if="method === 'file'" class="text-body-2 text-medium-emphasis">The file size limit is 128 MB.</div>

    <div v-if="method === 'ftp'" class="d-flex align-start ga-3">
      <v-select
        v-model="ftpFile"
        :items="SFTP_FILES"
        label="Select File *"
        hint="Select CSV or TXT File from FTP server (SFTP Access)"
        persistent-hint
        class="flex-grow-1"
      />
      <v-btn variant="text" prepend-icon="download" class="mt-6">Example</v-btn>
    </div>

    <MpFormField label="Delimiter">
      <v-radio-group v-model="delimiter" inline hide-details aria-label="Delimiter">
        <v-radio label="Comma" value="comma" />
        <v-radio label="Tab" value="tab" />
        <v-radio label="Colon" value="colon" />
        <v-radio label="Semi-Colon" value="semicolon" />
      </v-radio-group>
    </MpFormField>

    <div class="text-body-2">Select the list to import contacts.</div>
    <v-select v-model="list" :items="CONTACT_LISTS" label="Select List *" />

    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!ready" @click="open = false">Continue</v-btn>
    </template>
  </MpDialog>
</template>
