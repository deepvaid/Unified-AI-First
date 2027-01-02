<script setup lang="ts" generic="Value extends string">
// What opens from a word of the builder's sentence, or from a button under it: a list to choose from, or
// controls of its own in the default slot. The activator is the consumer's.
import { onMounted, ref, useTemplateRef, watch } from 'vue'
import ChoiceList, { type Choice } from './ChoiceList.vue'

const props = defineProps<{
  /** What is being chosen, for a screen reader: "Figure". */
  name: string
  /** Worked out when the list opens, since it shows figures. */
  items?: () => Choice<Value>[]
  modelValue?: Value
  /** Searched, by name or by what a row says, where a list can grow long: "Search figures". */
  searchLabel?: string
  /** What the end of each row is: "Last 30 days". */
  caption?: string
  /** Names the way to take an optional part out of the sentence: "Remove orders". */
  removeLabel?: string
  /** Opens by itself when it is new: a filter that is not filled in yet. */
  autoOpen?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Value]
  remove: []
}>()

defineSlots<{
  activator(slot: { props: Record<string, unknown> }): unknown
  default?(): unknown
}>()

const open = defineModel<boolean>('open', { default: false })
const search = ref('')
const body = useTemplateRef('body')

watch(open, () => { search.value = '' })
onMounted(() => { if (props.autoOpen) open.value = true })

/** The keyboard goes to the search, the list or the first control, whichever it opens with. */
const focusFirst = () => body.value?.querySelector<HTMLElement>('input:not([type="checkbox"]), [tabindex="0"], button')?.focus()

/** Letters typed while the list is still opening start the search, where they would be lost. */
function typeAhead(event: KeyboardEvent) {
  if (!open.value || !props.searchLabel || event.key.length !== 1 || event.key === ' ' || event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  search.value += event.key
}
function choose(value: Value) {
  open.value = false
  if (value !== props.modelValue) emit('update:modelValue', value)
}
function remove() {
  open.value = false
  emit('remove')
}
</script>

<template>
  <v-menu v-model="open" location="bottom start" :close-on-content-click="false" @after-enter="focusFirst">
    <template #activator="{ props: menu }">
      <slot name="activator" :props="{ ...menu, 'aria-haspopup': 'dialog', onKeydown: [menu.onKeydown, typeAhead].filter(Boolean) }" />
    </template>

    <v-card class="choice-menu" role="dialog" :aria-label="name">
      <div ref="body" class="choice-menu__body">
        <slot>
          <ChoiceList v-if="items" v-model:search="search" :items="items()" :name="name" :model-value="modelValue" :search-label="searchLabel" :caption="caption" @choose="choose" />
        </slot>
      </div>
      <div v-if="removeLabel" class="choice-menu__remove">
        <v-btn variant="text" prepend-icon="x" class="text-none" @click="remove">{{ removeLabel }}</v-btn>
      </div>
    </v-card>
  </v-menu>
</template>

<style scoped>
/* One width for every list, so it does not change while it is searched. A list of ten fits without scrolling
   in a laptop's window; a lower window scrolls it. */
.choice-menu {
  --choice-rule: color-mix(in srgb, var(--text-muted) 22%, transparent);

  display: flex;
  flex-direction: column;
  width: var(--mp-component-menu-listWidth);
  max-width: 90vw;
  max-height: min(560px, 75vh);
}

.choice-menu__body {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.choice-menu__remove {
  flex: none;
  padding: var(--mp-space-4);
  border-top: 1px solid var(--choice-rule);
}
</style>
