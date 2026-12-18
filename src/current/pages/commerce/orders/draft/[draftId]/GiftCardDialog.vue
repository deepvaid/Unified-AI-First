<script setup lang="ts">
// Gift Card, as live (docs/current-app/specs/draft-order-detail.md): one unlabelled field for the
// card's code. Apply closes it; nothing is saved.
import { ref } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const code = ref('')

function close() {
  open.value = false
  code.value = ''
}
</script>

<template>
  <MpDialog v-model="open" title="Gift Card" subtitle="Add Gift Card" size="sm" @close="close">
    <!-- Live's field has no label and no placeholder; the name is for assistive tech only. -->
    <v-text-field v-model="code" aria-label="Gift card code" hide-details />
    <template #footer>
      <v-btn variant="text" @click="close">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="close">Apply</v-btn>
    </template>
  </MpDialog>
</template>
