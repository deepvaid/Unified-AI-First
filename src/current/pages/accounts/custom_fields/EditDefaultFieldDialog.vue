<script setup lang="ts">
// Edit Default Field, as live: the two display labels, First Name and Last Name, both empty.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })

const first = ref('')
const last = ref('')
watch(open, (isOpen) => {
  if (!isOpen) first.value = last.value = ''
})
</script>

<template>
  <MpDialog v-model="open" title="Edit Default Field" size="sm">
    <v-text-field v-model="first" label="First Name" />
    <v-text-field v-model="last" label="Last Name" />
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
