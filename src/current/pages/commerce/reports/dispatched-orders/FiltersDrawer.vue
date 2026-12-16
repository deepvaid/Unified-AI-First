<script setup lang="ts">
// The Filters drawer (docs/current-app/specs/dispatched-orders.md › Filter): one select, Cancel and Apply.
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const open = defineModel<boolean>({ required: true })
const CHANNELS: string[] = ['Web Store', 'POS', 'Amazon', 'eBay']
const channel = ref<string | null>(null)
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="channel" :items="CHANNELS" label="Sales Channel" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
