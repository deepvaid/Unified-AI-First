<script setup lang="ts">
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

// One thing to say, and who reads it: why an app should come back, what was fixed, what still has to change. What is
// typed is not lost to a click beside it.

const open = defineModel<boolean>({ required: true })
withDefaults(defineProps<{
  title: string
  subtitle?: string
  /** The question: "What did you change?" */
  label: string
  /** An answer as it could be, in the empty field. */
  example: string
  /** Who reads it. */
  hint?: string
  /** What the button says. */
  send: string
  rows?: number
  /** The most characters it takes. */
  most?: number
}>(), { subtitle: undefined, hint: undefined, rows: 3, most: undefined })
const emit = defineEmits<{ say: [text: string] }>()

const words = ref('')
watch(open, (on) => { if (on) words.value = '' })
function say() {
  const text = words.value.trim()
  if (!text) return
  open.value = false
  emit('say', text)
}
</script>

<template>
  <MpDialog v-model="open" :persistent="!!words.trim()" :title="title" :subtitle="subtitle">
    <v-textarea v-model="words" :label="`${label} *`" :rows="rows" auto-grow autofocus :placeholder="example" :hint="hint" :persistent-hint="!!hint" :counter="most" :maxlength="most" />
    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" :disabled="!words.trim()" @click="say">{{ send }}</v-btn>
    </template>
  </MpDialog>
</template>
