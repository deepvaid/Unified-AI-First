<script setup lang="ts">
import { nextTick, ref } from 'vue'

// A file to attach, in the store's own controls: the browser's file input until a
// file is chosen, then the file's name and size with Remove. The page that uses it
// keeps the file (`chosen`) and says what is wrong with it (`error`); this only
// reports what the shopper picked or took away, and keeps the keyboard's place:
// after choosing, focus is on Remove; after removing, back on the input.

const props = defineProps<{
  /** The input's id: the label points at it, and the hint and error take theirs from it. */
  id: string
  label: string
  /** The file chosen so far: its name, and its size as people read it ("403 KB"). */
  chosen: { name: string; size: string } | null
  /** MIME types the picker offers, comma-separated. */
  accept?: string
  hint?: string
  error?: string | null
}>()

const emit = defineEmits<{
  pick: [file: File]
  remove: []
}>()

const input = ref<HTMLInputElement | null>(null)
const removeButton = ref<HTMLButtonElement | null>(null)

async function picked(event: Event): Promise<void> {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  emit('pick', file)
  await nextTick()
  removeButton.value?.focus()
}

async function remove(): Promise<void> {
  emit('remove')
  await nextTick()
  input.value?.focus()
}

const describedBy = (): string | undefined =>
  [props.error ? `${props.id}-err` : '', props.hint ? `${props.id}-hint` : ''].filter(Boolean).join(' ') || undefined
</script>

<template>
  <div class="sf-field sf-file">
    <label :for="id">{{ label }}</label>
    <div v-if="chosen" class="sf-file__chosen" :class="{ 'sf-file__chosen--invalid': !!error }">
      <v-icon size="18" aria-hidden="true">file-text</v-icon>
      <span class="sf-file__name">{{ chosen.name }}</span>
      <span class="sf-file__size">{{ chosen.size }}</span>
      <button :id="id" ref="removeButton" type="button" class="sf-file__remove" :aria-label="`Remove ${chosen.name}`" :aria-describedby="describedBy()" @click="remove">Remove</button>
    </div>
    <input
      v-else
      :id="id"
      ref="input"
      class="sf-file__input"
      type="file"
      :accept="accept"
      :aria-invalid="!!error"
      :aria-describedby="describedBy()"
      @change="picked"
    >
    <span v-if="error" :id="`${id}-err`" class="sf-field__error">{{ error }}</span>
    <span v-if="hint" :id="`${id}-hint`" class="sf-file__hint sf-muted">{{ hint }}</span>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. The storefront's own
   control, sized and bordered like its text inputs. */
.sf-file__input,
.sf-file__chosen {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 8px 12px;
  border: 1px dashed var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-corner, 8px);
  font-size: 14px;
}

.sf-file__input {
  width: 100%;
  cursor: pointer;
}

.sf-file__input::file-selector-button {
  margin-right: 12px;
  padding: 6px 14px;
  border: 1px solid currentColor;
  border-radius: var(--sf-corner, 8px);
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.sf-file__input:focus-visible,
.sf-file__remove:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-file__chosen {
  border-style: solid;
}

.sf-file__input[aria-invalid='true'],
.sf-file__chosen--invalid {
  border-color: #c62828;
}

.sf-file__name {
  min-width: 0;
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sf-file__size {
  flex-shrink: 0;
  opacity: 0.75;
}

.sf-file__remove {
  flex-shrink: 0;
  margin-left: auto;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.sf-file__hint {
  font-size: 13px;
  font-weight: 400;
}
</style>
