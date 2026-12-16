<script setup lang="ts">
// "Change Content URL for Campaigns", as live (docs/current-app/specs/email-campaigns.md): a note,
// the old address (searched, 5 characters or more) and the new one. Save stays off until both are set.
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import { CONTENT_URLS } from './data'

const open = defineModel<boolean>({ required: true })
const oldUrl = ref<string | null>(null)
const newUrl = ref('')
const ready = computed(() => !!oldUrl.value && oldUrl.value.length >= 5 && newUrl.value.trim().length > 0)
watch(open, (isOpen) => {
  if (!isOpen) {
    oldUrl.value = null
    newUrl.value = ''
  }
})
</script>

<template>
  <MpDialog v-model="open" title="Change Content URL for Campaigns" icon="info" size="md">
    <MpAlert tone="info" live="off">
      Please note that changing the URL here will change it in all the sent and scheduled campaigns that contains the old URL.
    </MpAlert>
    <v-autocomplete
      v-model="oldUrl"
      :items="CONTENT_URLS"
      label="Old URL *"
      hint="Note: Search text must contain consecutive characters. Please enter 5 or more characters."
      persistent-hint
    />
    <v-text-field v-model="newUrl" label="New URL *" />
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!ready" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
