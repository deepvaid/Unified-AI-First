<script setup lang="ts">
import { ref, watch } from 'vue'
import { finishedColour, wholeColour } from '@/storefront/checkoutSettings'

/**
 * A colour for the checkout builder: its hex, typed or picked from the well, or empty for
 * the store theme's own colour ("Theme" in the field). A typed value counts once it is a
 * whole #rrggbb, and a short #rgb once the field is left or Enter is pressed; until then the
 * field keeps what is typed, and says why on blur when it is no colour.
 */
const props = defineProps<{
  label: string
  /** #RRGGBB, or '' for the theme's colour. */
  modelValue: string
  hint?: string
  /** A warning to show under the field (a contrast problem), when the colour itself is fine. */
  warning?: string | null
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const typed = ref(props.modelValue)
const problem = ref<string | null>(null)
watch(() => props.modelValue, (value) => {
  if (value.toLowerCase() !== typed.value.toLowerCase()) typed.value = value
  problem.value = null
})

function onType(text: string | null): void {
  typed.value = text ?? ''
  problem.value = null
  const colour = wholeColour(typed.value)
  if (colour || !typed.value.trim()) emit('update:modelValue', colour ?? '')
}

/** The field is left, or Enter pressed. */
function onDone(): void {
  if (!typed.value.trim()) return
  const colour = finishedColour(typed.value)
  if (!colour) {
    problem.value = 'Enter a colour like #1A2B3C, or leave it empty for the theme’s.'
    return
  }
  typed.value = colour
  if (colour !== props.modelValue) emit('update:modelValue', colour)
}

/** Back to the theme's colour. The button goes with the colour, so the keyboard goes on in the field. */
const field = ref<{ focus: () => void } | null>(null)
function onClear(): void {
  emit('update:modelValue', '')
  field.value?.focus()
}

function onPick(event: Event): void {
  const colour = wholeColour((event.target as HTMLInputElement).value)
  if (colour) emit('update:modelValue', colour)
}
</script>

<template>
  <v-text-field
    ref="field"
    :model-value="typed"
    :label="label"
    :hint="hint"
    :persistent-hint="!!hint"
    :messages="!problem && warning ? warning : undefined"
    placeholder="Theme"
    spellcheck="false"
    autocomplete="off"
    :error-messages="problem ?? undefined"
    :class="{ 'cb-color--warn': !problem && !!warning }"
    @update:model-value="onType"
    @blur="onDone"
    @keydown.enter="onDone"
  >
    <template #prepend-inner>
      <!-- The well shows the colour; pressing it opens the browser's own colour picker. -->
      <label class="cb-color__well" :class="{ 'cb-color__well--theme': !modelValue }" :style="modelValue ? { background: modelValue } : undefined">
        <input type="color" class="cb-color__picker" :value="modelValue || '#FFFFFF'" :aria-label="`${label}: pick a colour`" @input="onPick">
      </label>
    </template>
    <template v-if="modelValue" #append-inner>
      <v-btn icon="x" variant="text" size="small" density="comfortable" :aria-label="`${label}: use the theme’s colour`" @click="onClear" />
    </template>
  </v-text-field>
</template>

<style scoped>
.cb-color__well {
  position: relative;
  flex-shrink: 0;
  width: var(--mp-space-20);
  height: var(--mp-space-20);
  border-radius: var(--mp-radius-full);
  box-shadow: inset 0 0 0 1px var(--mp-border-subtle);
  cursor: pointer;
}

/* No colour of its own: a diagonal says "the theme's". */
.cb-color__well--theme {
  background: linear-gradient(135deg, transparent 45%, var(--mp-border-subtle) 45%, var(--mp-border-subtle) 55%, transparent 55%);
}

.cb-color__well:focus-within {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.cb-color__picker {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

/* A contrast warning reads as advice, not as an error: the field stays as it is. */
.cb-color--warn :deep(.v-messages__message) {
  color: var(--warn-ink);
}
</style>
