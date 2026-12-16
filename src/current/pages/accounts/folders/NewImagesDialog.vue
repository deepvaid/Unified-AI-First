<script setup lang="ts">
// "New Images", as live (docs/current-app/specs/image-library.md): the note, a drop box with Upload,
// and cancel / save (save stays off until a file is chosen; nothing uploads).
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
</script>

<template>
  <MpDialog v-model="open" title="New Images" size="md">
    <p class="text-body-2">
      To add new images, upload from your computer or drag and drop them into the box below. Please note the suggested file size is upto 2MB and the expected extensions are: PNG, JPG, GIF, JPEG.
    </p>
    <div class="cur-drop">
      <span class="text-body-1">Drag and Drop</span>
      <span class="text-body-2 text-medium-emphasis">or</span>
      <v-btn variant="outlined">Upload</v-btn>
    </div>
    <template #footer>
      <v-btn variant="text" @click="open = false">cancel</v-btn>
      <v-btn color="primary" variant="flat" disabled>save</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.cur-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-32);
  border: 1px dashed var(--border-default, currentColor);
  border-radius: var(--mp-component-card-radius);
}
</style>
