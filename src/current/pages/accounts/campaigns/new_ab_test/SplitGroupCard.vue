<script setup lang="ts">
// One split group: its tick and live's eight fields.
import MpFormGrid from '@/components/MpFormGrid.vue'
import EmojiButton from '../new/email/EmojiButton.vue'
import { CONTENT_NAMES, type SplitGroup } from './data'

defineProps<{ group: SplitGroup; index: number }>()
const ticked = defineModel<boolean>('ticked', { required: true })
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-2">
    <v-checkbox v-model="ticked" :label="`Group ${index}`" :aria-label="`Select group ${index}`" />
    <MpFormGrid :cols="2">
      <v-text-field v-model="group.name" label="Name *" />
      <v-select v-model="group.content" :items="CONTENT_NAMES" label="Content Name *" />
      <v-text-field v-model="group.subject" label="Subject *">
        <template #append-inner><EmojiButton :field="`the subject of group ${index}`" @pick="group.subject += $event" /></template>
      </v-text-field>
      <v-text-field v-model="group.preheader" label="Pre-header">
        <template #append-inner><EmojiButton :field="`the pre-header of group ${index}`" @pick="group.preheader += $event" /></template>
      </v-text-field>
      <v-text-field v-model="group.fromName" label="From Name *" />
      <v-text-field v-model="group.size" label="Size (%) *" inputmode="numeric" />
      <v-text-field v-model="group.date" type="date" label="Select Date *" />
      <v-text-field v-model="group.time" type="time" label="Select Time *" />
    </MpFormGrid>
  </v-card>
</template>
