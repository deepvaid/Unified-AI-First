<script setup lang="ts">
// Select Sales Channels, as live (docs/current-app/specs/promotion-new.md): one multiselect with
// a "Select All" row, then Cancel and Save. Used by the create and the edit form.
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const channels = defineModel<string[]>('channels', { required: true })

const CHANNELS: string[] = ['POS', 'Online Store']
const draft = ref<string[]>([])
const allChosen = computed(() => draft.value.length === CHANNELS.length)

watch(open, (isOpen) => {
  if (isOpen) draft.value = [...channels.value]
}, { immediate: true })

function toggleAll() {
  draft.value = allChosen.value ? [] : [...CHANNELS]
}

function save() {
  channels.value = [...draft.value]
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Select Sales Channels" size="sm">
    <v-select v-model="draft" :items="CHANNELS" label="Sales Channels" multiple chips closable-chips>
      <template #prepend-item>
        <v-list-item title="Select All" @click="toggleAll">
          <template #prepend>
            <v-checkbox-btn :model-value="allChosen" :indeterminate="!!draft.length && !allChosen" tabindex="-1" aria-label="Select All" />
          </template>
        </v-list-item>
      </template>
    </v-select>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDialog>
</template>
