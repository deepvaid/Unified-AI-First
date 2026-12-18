<script setup lang="ts">
// "Images", as live (docs/current-app/specs/product-editor.md): a full-screen dialog with Cancel and
// Save at the top right and a table of the product's pictures, whose title and alt text are fields.
// The trash button takes a picture off the list; Save keeps the list for this visit, Cancel drops
// the changes. Escape does not close it (live).
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import CurTable from '../../../../kit/CurTable.vue'
import type { ImageRow } from './data'

const open = defineModel<boolean>({ required: true })
const images = defineModel<ImageRow[]>('images', { required: true })
const rows = ref<ImageRow[]>([])

watch(open, (isOpen) => {
  if (isOpen) rows.value = images.value.map((row) => ({ ...row }))
}, { immediate: true })

function save() {
  images.value = rows.value
  open.value = false
}

const headers = [
  { title: 'Image', key: 'image', sortable: false },
  { title: 'Image Title', key: 'title', sortable: false },
  { title: 'Alt Text', key: 'alt', sortable: false },
  { title: 'Format', key: 'format', sortable: false },
  { title: 'Size', key: 'size', sortable: false },
  { title: 'Media Type', key: 'mediaType', sortable: false },
  { title: 'Published', key: 'published', sortable: false },
  { title: 'Action', key: 'action', sortable: false },
]
</script>

<template>
  <MpDialog v-model="open" title="Images" fullscreen persistent>
    <template #headerActions>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
    <CurTable :headers="headers" :items="rows" hide-default-footer>
      <template #item.image>
        <v-avatar rounded="lg" color="surface-variant"><v-icon icon="image" /></v-avatar>
      </template>
      <template #item.title="{ item }">
        <!-- Cell editors: no label of their own, no message line. -->
        <v-text-field v-model="item.title" :aria-label="`Image Title for picture ${item.id}`" hide-details />
      </template>
      <template #item.alt="{ item }">
        <v-text-field v-model="item.alt" :aria-label="`Alt Text for picture ${item.id}`" hide-details />
      </template>
      <template #item.size="{ item }"><span class="text-no-wrap">{{ item.size }}</span></template>
      <template #item.published="{ item }"><span class="text-no-wrap">{{ item.published }}</span></template>
      <template #item.action="{ item }">
        <v-btn
          icon="trash-2"
          variant="text"
          size="small"
          :aria-label="`Delete ${item.title}`"
          @click="rows = rows.filter((row) => row.id !== item.id)"
        />
      </template>
    </CurTable>
  </MpDialog>
</template>
