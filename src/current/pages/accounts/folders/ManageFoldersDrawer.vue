<script setup lang="ts">
// "Manage folders", as live (docs/current-app/specs/image-library.md): a new-folder form, the list of
// folders (none yet) and Done. Add folder stays off until a name is typed; nothing persists.
import { computed, ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'

const open = defineModel<boolean>({ required: true })
const name = ref('')
const parent = ref<string | null>(null)
// The account has no folders to nest under yet.
const NO_FOLDERS: string[] = []
const canAdd = computed(() => name.value.trim().length > 0)
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Manage folders" size="sm">
    <p class="text-body-2 text-medium-emphasis">Organize items into folders your whole team can use.</p>
    <MpFormSection title="New folder" />
    <MpFormGrid :cols="1">
      <v-text-field v-model="name" label="Folder name" />
      <v-select v-model="parent" :items="NO_FOLDERS" label="Nest under (optional)" placeholder="No parent (top level)" clearable />
    </MpFormGrid>
    <div>
      <v-btn variant="tonal" prepend-icon="plus" :disabled="!canAdd">Add folder</v-btn>
    </div>
    <v-divider />
    <MpFormSection title="Folders" />
    <p class="text-body-2 text-medium-emphasis">No folders yet. Create one above to start organizing.</p>
    <template #footer>
      <v-btn color="primary" variant="flat" @click="open = false">Done</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
