<script setup lang="ts" generic="Value extends string">
// One choice in the builder's sentence: the words say what is chosen, and open the list it was chosen from
// (ChoiceMenu, whose props and default slot it passes on).
import { ref, watch } from 'vue'
import type { Choice } from './ChoiceList.vue'
import ChoiceMenu from './ChoiceMenu.vue'

const props = defineProps<{
  /** What is chosen, as the sentence says it: "net revenue". */
  text: string
  /** What the choice is, for a screen reader: "Figure". */
  name: string
  items?: () => Choice<Value>[]
  modelValue?: Value
  searchLabel?: string
  caption?: string
  removeLabel?: string
  autoOpen?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Value]
  remove: []
}>()

defineSlots<{ default?(): unknown }>()

/** What the word says holds still while its own controls are open: a longer one would move the menu from under the hand. */
const isOpen = ref(false)
const said = ref(props.text)
watch([isOpen, () => props.text], () => { if (!isOpen.value) said.value = props.text })
</script>

<template>
  <ChoiceMenu
    v-model:open="isOpen"
    :name="name"
    :items="items"
    :model-value="modelValue"
    :search-label="searchLabel"
    :caption="caption"
    :remove-label="removeLabel"
    :auto-open="autoOpen"
    @update:model-value="(value: Value) => emit('update:modelValue', value)"
    @remove="emit('remove')"
  >
    <template #activator="{ props: menu }">
      <button v-bind="menu" type="button" class="sentence-word__button" :aria-label="`${name}: ${said}`">
        {{ said }}<v-icon size="18" class="sentence-word__chevron">chevron-down</v-icon>
      </button>
    </template>
    <template v-if="$slots.default" #default><slot /></template>
  </ChoiceMenu>
</template>

<style scoped>
.sentence-word__button {
  max-width: 100%;
  /* Air for the underline and the focus ring, so neither touches the line above. */
  margin-block: var(--mp-space-2);
  padding: 0 0 var(--mp-space-2);
  border: 0;
  border-bottom: 2px solid var(--accent-default);
  border-radius: var(--mp-radius-4) var(--mp-radius-4) 0 0;
  background: none;
  color: var(--text-primary);
  font: inherit;
  letter-spacing: inherit;
  text-align: start;
  white-space: normal;
  cursor: pointer;
  transition: background var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.sentence-word__button:hover,
.sentence-word__button[aria-expanded='true'] {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.sentence-word__button:focus-visible {
  outline: 2px solid var(--focus-ring);
}

.sentence-word__chevron {
  margin-inline-start: var(--mp-space-4);
  color: var(--accent-default);
}
</style>
