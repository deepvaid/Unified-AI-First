<script setup lang="ts" generic="Value extends string">
// One choice in the builder's sentence: the words say what is chosen, and open the list it was chosen from.
// The default slot takes the place of the list, for a choice that needs more than one.
import { computed, onMounted, ref, useId, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  /** What is chosen, as the sentence says it: "net revenue". */
  text: string
  /** What the choice is, for a screen reader: "Figure". */
  name: string
  items?: Array<{ value: Value; title: string; subtitle?: string; icon?: string }>
  modelValue?: Value
  /** A list that can grow long is searched, by name or by what it says under it. */
  searchable?: boolean
  /** Names the way to take an optional part out of the sentence: "Remove orders". */
  removeLabel?: string
  /** Opens by itself when it is new: a filter that is not filled in yet. */
  autoOpen?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Value]
  remove: []
}>()

defineSlots<{ default?(): unknown }>()

const open = ref(false)
const search = ref('')
const listId = useId()
const field = useTemplateRef<{ focus: () => void }>('field')
const list = useTemplateRef<{ focus: (place: 'first') => void }>('list')

/** What the word says holds still while its own controls are open: a longer one would move the menu from under the hand. */
const said = ref(props.text)
watch([open, () => props.text], () => { if (!open.value) said.value = props.text })

const shown = computed(() => {
  const asked = search.value.trim().toLowerCase()
  return (props.items ?? []).filter((item) => !asked || `${item.title} ${item.subtitle ?? ''}`.toLowerCase().includes(asked))
})

watch(open, () => { search.value = '' })
onMounted(() => { if (props.autoOpen) open.value = true })

/** Letters typed while the list is still opening start the search, where they would be lost. */
function typeAhead(event: KeyboardEvent) {
  if (!open.value || !props.searchable || event.key.length !== 1 || event.key === ' ' || event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  search.value += event.key
}
function choose(value: Value) {
  open.value = false
  if (value !== props.modelValue) emit('update:modelValue', value)
}
function takeFirst() {
  if (shown.value[0]) choose(shown.value[0].value)
}
function remove() {
  open.value = false
  emit('remove')
}
</script>

<template>
  <span class="sentence-word">
    <v-menu v-model="open" location="bottom start" :close-on-content-click="false" class="sentence-word__menu" @after-enter="field?.focus()">
      <template #activator="{ props: menu }">
        <button v-bind="menu" type="button" class="sentence-word__button" :aria-label="`${name}: ${said}`" :aria-haspopup="$slots.default || searchable ? 'dialog' : 'listbox'" @keydown="typeAhead">
          {{ said }}<v-icon size="18" class="sentence-word__chevron">chevron-down</v-icon>
        </button>
      </template>

      <v-card class="sentence-word__panel" :class="{ 'sentence-word__panel--padded': $slots.default }" :role="$slots.default || searchable ? 'dialog' : undefined" :aria-label="$slots.default || searchable ? name : undefined">
        <slot>
          <!-- A search, not a form field: its name is read out, and its place says the rest. -->
          <div v-if="searchable" class="sentence-word__search">
            <v-text-field
              ref="field"
              v-model="search"
              density="compact"
              prepend-inner-icon="search"
              placeholder="Search"
              :aria-label="`Search ${name.toLowerCase()}`"
              :aria-controls="listId"
              hide-details
              @keydown.enter.prevent="takeFirst"
              @keydown.down.prevent="list?.focus('first')"
            />
          </div>
          <v-list :id="listId" ref="list" role="listbox" :aria-label="name" class="sentence-word__list">
            <v-list-item
              v-for="item in shown"
              :key="item.value"
              role="option"
              :aria-selected="item.value === modelValue"
              :active="item.value === modelValue"
              :title="item.title"
              :subtitle="item.subtitle"
              :prepend-icon="item.icon"
              @click="choose(item.value)"
            />
          </v-list>
          <p v-if="searchable && !shown.length" class="sentence-word__none" role="status">Nothing matches “{{ search }}”.</p>
        </slot>
        <div v-if="removeLabel" class="sentence-word__remove">
          <v-btn variant="text" prepend-icon="x" class="text-none" @click="remove">{{ removeLabel }}</v-btn>
        </div>
      </v-card>
    </v-menu>
  </span>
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

.sentence-word__panel {
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: 240px;
  max-width: min(400px, 90vw);
  max-height: 420px;
}

.sentence-word__panel--padded {
  width: 360px;
  padding: var(--mp-component-card-padding);
}

.sentence-word__search {
  padding: var(--mp-space-8) var(--mp-space-8) 0;
}

.sentence-word__list {
  min-height: 0;
  overflow-y: auto;
}

.sentence-word__none {
  margin: 0;
  padding: var(--mp-space-4) var(--mp-space-16) var(--mp-space-16);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.sentence-word__remove {
  padding: var(--mp-space-4);
  border-top: 1px solid var(--border-subtle);
}

.sentence-word__panel--padded .sentence-word__remove {
  margin: var(--mp-space-16) calc(var(--mp-component-card-padding) * -1) calc(var(--mp-component-card-padding) * -1);
}
</style>
