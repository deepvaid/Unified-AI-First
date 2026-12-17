<script setup lang="ts">
// Row menu › Show Script Link (older field notes, AUDIT §4.2): the script tag to call the form.
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
defineProps<{ formId: number; accountId: string }>()
</script>

<template>
  <MpDialog v-model="open" title="Acquisition Form Script" size="md">
    <v-text-field
      :model-value="`<script type=&quot;text/javascript&quot; async src=&quot;https://example.com/uploads/${accountId}/acquisition/builder_${formId}/script.js&quot;></script>`"
      label="Use the following script tag to call the form."
      readonly
      append-inner-icon="copy"
    />
    <v-textarea label="Use the following script content to call the form." readonly rows="3" append-inner-icon="copy" />
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
    </template>
  </MpDialog>
</template>
