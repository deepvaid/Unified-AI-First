<script setup lang="ts">
// New Page, as live (docs/current-app/specs/preference-management.md): name, page type, redirect with
// an eye button, editor radios. Create stays off until the name is filled.
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormField from '@/components/MpFormField.vue'
import { PAGE_TYPES, REDIRECTS } from './data'

const open = defineModel<boolean>({ required: true })
const TYPES: string[] = PAGE_TYPES.slice(1)
const name = ref('')
const pageType = ref('Manage Subscriptions')
const redirect = ref('Default')
const editor = ref('Drag & Drop')
const ready = computed(() => name.value.trim().length > 0)
watch(open, (isOpen) => {
  if (!isOpen) {
    name.value = ''
    pageType.value = 'Manage Subscriptions'
    redirect.value = 'Default'
    editor.value = 'Drag & Drop'
  }
})
</script>

<template>
  <MpDialog v-model="open" title="New Page" size="md">
    <v-text-field v-model="name" label="Name *" />
    <v-select v-model="pageType" :items="TYPES" label="Page Type *" />
    <div class="d-flex align-start ga-2">
      <v-select
        v-model="redirect"
        :items="REDIRECTS"
        label="Redirect *"
        hint="The page where user will be redirected after successfully submitting the form."
        persistent-hint
        class="flex-grow-1"
      />
      <v-btn icon="eye" variant="text" aria-label="Preview redirect page" />
    </div>
    <MpFormField label="Select Editor" required>
      <v-radio-group v-model="editor" hide-details>
        <v-radio label="Drag & Drop" value="Drag & Drop" />
        <v-radio label="WYSIWYG" value="WYSIWYG" />
        <v-radio label="HTML Code Editor" value="HTML Code Editor" />
      </v-radio-group>
    </MpFormField>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!ready" @click="open = false">Create</v-btn>
    </template>
  </MpDialog>
</template>
