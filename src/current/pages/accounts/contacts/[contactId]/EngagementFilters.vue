<script setup lang="ts">
// Customer Engagement's Filters popover, as live (docs/current-app/specs/contact-detail.md › Filters):
// a title with ✕, Reset and Apply, the date range and the type of data. Apply sets the range the
// card's title names.
import { ref } from 'vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { ENGAGEMENT_RANGES, ENGAGEMENT_TYPES } from './data'

const range = defineModel<string>({ required: true })

const open = ref(false)
const draftRange = ref(range.value)
const types = ref<string[]>([])

function onOpen(value: boolean) {
  if (value) draftRange.value = range.value
}
function reset() {
  draftRange.value = ENGAGEMENT_RANGES[0]!
  types.value = []
}
function apply() {
  range.value = draftRange.value
  open.value = false
}
</script>

<template>
  <v-menu v-model="open" location="bottom end" :close-on-content-click="false" @update:model-value="onOpen">
    <template #activator="{ props: menuProps }">
      <MpFilterButton v-bind="menuProps" label="Filters" />
    </template>
    <v-card width="360" class="mp-card-inset">
      <div class="d-flex align-center ga-2">
        <h3 class="text-h6 flex-grow-1">Filters</h3>
        <v-btn icon="x" variant="text" size="small" aria-label="Close" @click="open = false" />
      </div>
      <div class="d-flex ga-2 py-3">
        <v-btn variant="outlined" @click="reset">Reset</v-btn>
        <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
      </div>
      <div class="d-flex flex-column ga-4">
        <MpFormSection title="Date Range" :heading-level="4">
          <v-select v-model="draftRange" :items="ENGAGEMENT_RANGES" label="View data for" />
        </MpFormSection>
        <MpFormSection title="Type of data" :heading-level="4">
          <v-chip-group v-model="types" multiple column aria-label="Type of data">
            <v-chip v-for="type in ENGAGEMENT_TYPES" :key="type" :value="type" filter variant="outlined">{{ type }} (0)</v-chip>
          </v-chip-group>
        </MpFormSection>
      </div>
    </v-card>
  </v-menu>
</template>
