<script setup lang="ts">
// One split group: its tick, two rows of four fields and the ⓘ at its end (its text was not
// recorded, so the icon alone). The smileys open nothing (no emoji picker); Select Date and Select
// Time are text fields whose icons open no picker.
import MpFormGrid from '@/components/MpFormGrid.vue'
import FieldTip from '../new/email/FieldTip.vue'
import { CONTENT_NAMES, type SplitGroup } from './data'

defineProps<{ group: SplitGroup; index: number }>()
const ticked = defineModel<boolean>('ticked', { required: true })
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex align-start ga-2">
    <v-checkbox-btn v-model="ticked" :aria-label="`Select group ${index}`" class="cur-ab-group__edge flex-grow-0" />

    <!-- Four fields a row: a two-column grid of two-column grids. -->
    <MpFormGrid :cols="2" class="cur-ab-group__fields">
      <MpFormGrid :cols="2">
        <v-text-field v-model="group.name" label="Name *" />
        <v-select v-model="group.content" :items="CONTENT_NAMES" label="Content Name *" />
      </MpFormGrid>
      <MpFormGrid :cols="2">
        <v-text-field v-model="group.subject" label="Subject *">
          <template #append-inner>
            <v-btn icon="smile" variant="text" size="small" :aria-label="`Insert emoji in Subject of group ${index}`" />
          </template>
        </v-text-field>
        <v-text-field v-model="group.preheader" label="Pre-header">
          <template #append-inner>
            <v-btn icon="smile" variant="text" size="small" :aria-label="`Insert emoji in Pre-header of group ${index}`" />
          </template>
        </v-text-field>
      </MpFormGrid>
      <MpFormGrid :cols="2">
        <v-text-field v-model="group.fromName" label="From Name *" />
        <v-text-field v-model="group.size" label="Size (%) *" />
      </MpFormGrid>
      <MpFormGrid :cols="2">
        <v-text-field v-model="group.date" label="Select Date *" append-inner-icon="calendar" />
        <v-text-field v-model="group.time" label="Select Time *" append-inner-icon="clock" />
      </MpFormGrid>
    </MpFormGrid>

    <FieldTip :about="`group ${index}`" class="cur-ab-group__edge" />
  </v-card>
</template>

<style scoped>
.cur-ab-group__fields {
  flex: 1 1 auto;
  min-width: 0;
}

/* The tick and the ⓘ drop by the static label's headroom, onto the first row's fields. */
.cur-ab-group__edge {
  margin-block-start: calc(var(--mp-component-field-labelHeight) + var(--mp-component-field-labelGap));
}
</style>
