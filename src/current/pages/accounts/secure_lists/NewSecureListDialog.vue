<script setup lang="ts">
// "New Secure List", as live (docs/current-app/specs/secure-lists.md): one name field, Cancel and Save.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ save: [name: string] }>()
const name = ref('')
watch(open, (isOpen) => {
  if (!isOpen) name.value = ''
})

function save() {
  emit('save', name.value.trim())
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="New Secure List" size="sm">
    <v-text-field v-model="name" label="Enter Name*" autofocus />
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDialog>
</template>
