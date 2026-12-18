<script setup lang="ts">
// Import <list name>, as live (docs/current-app/specs/settings-global-suppression-lists.md › Import):
// the format note, Select File, Cancel and Import. Nothing is uploaded.
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
defineProps<{ listName: string }>()
</script>

<template>
  <MpDialog v-model="open" :title="`Import ${listName}`" size="md">
    <p class="text-body-2">
      The maximum file size is 128 MB and the accepted file formats for upload are .txt, .csv, and .zip. The Zip file contain only one file which can only be of .txt or .csv type. The csv file must contain a column with email addresses and header 'email'
    </p>
    <v-btn variant="outlined" block>Select File</v-btn>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Import</v-btn>
    </template>
  </MpDialog>
</template>
