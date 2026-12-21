<script setup lang="ts">
import { ref } from 'vue'
import MpFormField from '@/components/MpFormField.vue'

/**
 * A picture for the checkout builder (a logo, the tab's icon, a background). The file
 * chosen is shrunk to `maxSize` pixels on its longest side and kept in this browser with
 * the rest of the store, so it shows in the preview at once and on the checkout after a
 * Publish. Empty means none: the store's wordmark, the usual icon, the colour alone.
 */
const props = withDefaults(defineProps<{
  label: string
  /** A data URL, or '' for none. */
  modelValue: string
  hint?: string
  /** What an empty field means, said in the well ("The store's wordmark"). */
  emptyText?: string
  /** The longest side kept, in pixels. */
  maxSize?: number
}>(), { hint: undefined, emptyText: 'No picture', maxSize: 400 })

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const input = ref<HTMLInputElement | null>(null)
const problem = ref<string | null>(null)
const reading = ref(false)
/** Kept in the browser twice (draft and published): a picture bigger than this would crowd out the store. */
const MAX_CHARS = 450_000

function read(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** The picture, shrunk to fit `maxSize`, as WebP (which keeps a transparent logo transparent). */
async function shrunk(src: string): Promise<string> {
  const image = new Image()
  image.src = src
  await image.decode()
  const scale = Math.min(1, props.maxSize / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/webp', 0.85)
}

async function onPicked(event: Event): Promise<void> {
  const file = (event.target as HTMLInputElement).files?.[0]
  ;(event.target as HTMLInputElement).value = ''
  if (!file) return
  problem.value = null
  if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) {
    problem.value = 'Choose a PNG, JPEG, WebP, GIF or SVG picture.'
    return
  }
  reading.value = true
  try {
    const original = await read(file)
    // An SVG stays as drawn; every other picture is shrunk to the size the checkout shows it at.
    const kept = file.type === 'image/svg+xml' ? original : await shrunk(original)
    if (kept.length > MAX_CHARS) problem.value = 'That picture is too detailed to keep in this browser. Try a smaller or simpler one.'
    else emit('update:modelValue', kept)
  } catch {
    problem.value = 'That picture couldn’t be read. Try another file.'
  } finally {
    reading.value = false
  }
}
</script>

<template>
  <MpFormField :label="label" :hint="hint" :error="problem ?? undefined">
    <template #default>
      <div class="cb-image">
        <div class="cb-image__well" :class="{ 'cb-image__well--empty': !modelValue }">
          <img v-if="modelValue" :src="modelValue" alt="" class="cb-image__picture">
          <span v-else class="text-body-2 text-medium-emphasis">{{ emptyText }}</span>
        </div>
        <div class="d-flex ga-2">
          <v-btn variant="outlined" size="small" prepend-icon="upload" :loading="reading" @click="input?.click()">
            {{ modelValue ? 'Replace' : 'Upload' }}<span class="d-sr-only"> {{ label.toLowerCase() }}</span>
          </v-btn>
          <v-btn v-if="modelValue" variant="text" size="small" @click="emit('update:modelValue', '')">
            Remove<span class="d-sr-only"> {{ label.toLowerCase() }}</span>
          </v-btn>
        </div>
        <input ref="input" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" class="d-none" @change="onPicked">
      </div>
    </template>
  </MpFormField>
</template>

<style scoped>
.cb-image {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.cb-image__well {
  display: flex;
  align-items: center;
  justify-content: center;
  height: calc(var(--mp-space-80) + var(--mp-space-8));
  padding: var(--mp-space-8);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.cb-image__well--empty {
  border: 1px dashed var(--mp-border-subtle);
  background: transparent;
}

.cb-image__picture {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
</style>
