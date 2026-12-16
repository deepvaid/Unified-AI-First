<script setup lang="ts">
// "Select Sales Channels", as live (docs/current-app/specs/gift-card-create.md): one multi-select of
// channels shown as chips; the create page's list also starts with "Select All". Cancel and ✕ close;
// Save keeps the choice and closes.
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const props = defineProps<{ selectAll?: boolean }>()
const open = defineModel<boolean>({ required: true })
const channels = defineModel<string[]>('channels', { required: true })

const ALL: string[] = ['POS']
const draft = ref<string[]>([])
watch(open, (isOpen) => {
  if (isOpen) draft.value = [...channels.value]
})

const allOn = computed(() => draft.value.length === ALL.length)
function toggleAll() {
  draft.value = allOn.value ? [] : [...ALL]
}

function save() {
  channels.value = [...draft.value]
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Select Sales Channels" size="sm">
    <v-select v-model="draft" :items="ALL" label="Sales Channels" multiple chips closable-chips>
      <template v-if="props.selectAll" #prepend-item>
        <v-list-item title="Select All" @click="toggleAll">
          <template #prepend><v-checkbox-btn :model-value="allOn" :indeterminate="!allOn && draft.length > 0" /></template>
        </v-list-item>
      </template>
    </v-select>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDialog>
</template>
