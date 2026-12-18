<script setup lang="ts">
// "New Data Journey", as live (docs/current-app/specs/data-journeys.md): a name, an end date and
// time, and two checkboxes. Edit Data Journey opens the same form with the row's name in it.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const props = defineProps<{ title: string; actionLabel: string; initialName?: string }>()
const open = defineModel<boolean>({ required: true })

const name = ref('')
const endDate = ref('')
const endTime = ref('')
const enabled = ref(false)
const multiple = ref(false)

watch(open, (isOpen) => {
  name.value = isOpen ? (props.initialName ?? '') : ''
  endDate.value = ''
  endTime.value = ''
  enabled.value = false
  multiple.value = false
})
</script>

<template>
  <MpDialog v-model="open" :title="title" size="sm">
    <v-text-field v-model="name" label="Data Journey Name *" />
    <MpFormGrid :cols="2">
      <v-text-field v-model="endDate" label="End Date" append-inner-icon="calendar" />
      <v-text-field v-model="endTime" label="End Time" append-inner-icon="clock" />
      <v-checkbox v-model="enabled" label="Enabled Data Journey" />
      <v-checkbox v-model="multiple" label="Allow multiple instances" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">{{ actionLabel }}</v-btn>
    </template>
  </MpDialog>
</template>
