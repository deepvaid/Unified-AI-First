<script setup lang="ts">
// New Tag, as live: one field, Cancel and Create.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const name = ref('')
watch(open, (isOpen) => {
  if (!isOpen) name.value = ''
})
</script>

<template>
  <MpDialog v-model="open" title="New Tag" size="sm">
    <v-text-field v-model="name" label="Tag Name *" autofocus />
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Create</v-btn>
    </template>
  </MpDialog>
</template>
