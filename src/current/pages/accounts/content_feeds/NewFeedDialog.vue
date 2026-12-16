<script setup lang="ts">
// New Feed, as live (docs/current-app/specs/content-feeds.md): intro, feed type, name, update
// schedule, URL with an eye button and the grey note. Save closes it; nothing persists.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { DAYS, HOURS } from './data'

const open = defineModel<boolean>({ required: true })
const type = ref('Single Feed')
const name = ref('')
const day = ref<string | null>(null)
const hour = ref<string | null>(null)
const url = ref('')
const showUrl = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) {
    type.value = 'Single Feed'
    name.value = ''
    day.value = null
    hour.value = null
    url.value = ''
    showUrl.value = false
  }
})
</script>

<template>
  <MpDialog v-model="open" title="New Feed" size="md">
    <p class="text-body-2 ma-0">
      Create a reusable email template and use a structured data file to provide specific content at send time.
      To learn more, see <a class="mp-link" href="#" @click.prevent>Content Feeds</a>
    </p>
    <MpFormField label="Feed Type">
      <v-radio-group v-model="type" inline hide-details>
        <v-radio label="Single Feed" value="Single Feed" />
        <v-radio label="Merge Feed" value="Merge Feed" />
      </v-radio-group>
    </MpFormField>
    <v-text-field v-model="name" label="Name *" />
    <MpFormSection title="Update Content Feed On:" />
    <MpFormGrid :cols="2">
      <v-select v-model="day" :items="DAYS" label="Day of the Week" />
      <v-select v-model="hour" :items="HOURS" label="Hour of the Day" />
    </MpFormGrid>
    <div class="d-flex align-center ga-2">
      <v-text-field
        v-model="url"
        label="URL *"
        :type="showUrl ? 'text' : 'password'"
        class="flex-grow-1"
      />
      <v-btn icon="eye" variant="text" aria-label="Show URL" @click="showUrl = !showUrl" />
    </div>
    <MpAlert tone="info" live="off" title="For Journey campaigns and Transactional campaigns only">
      The content feed will be pulled from the specified URL according to the defined update schedule. For normal,
      batch and recurring campaigns, the content feed will be pulled at the time of the campaign's scheduled send
      date and time.
    </MpAlert>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
