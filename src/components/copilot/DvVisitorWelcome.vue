<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { normalizeVisitorName, visitorNameError } from '@/visitor/visitorName'

/**
 * DvVisitorWelcome — the first screen of the shared link: what to call the visitor, and how they want to
 * start: talk to Da Vinci, or open Maropost. A glass card over the orb, part of the Da Vinci page, not a
 * dialog and not a page of its own. The name is needed for either way in: Da Vinci greets every visitor
 * by it. It is a stranger's, so it is only passed on once it has passed the check in
 * `src/visitor/visitorName.ts`.
 *
 * Both events are sent from inside the click or the Enter key, with nothing awaited first: a browser
 * lets a page play sound only from within such a gesture, and the greeting is spoken on the back of it.
 */
const props = withDefaults(defineProps<{
  /** The name the visitor already gave (a `?name=` link, an earlier visit): filled in, and can be changed. */
  initialName?: string
}>(), {
  initialName: '',
})

const emit = defineEmits<{
  /** "Talk to Da Vinci": the name that passed the check, tidied. */
  talk: [name: string]
  /** "Open Maropost": the same, then the dashboard. */
  openApp: [name: string]
}>()

const titleId = useId()
const questionId = useId()
const name = ref(props.initialName)
// Said only once a way in was chosen with the field empty: a screen that opens on an error reads as a fault.
const asked = ref(false)
const error = computed(() => visitorNameError(name.value) ?? (asked.value && !name.value.trim() ? 'Tell us what to call you first.' : null))
const kept = computed(() => normalizeVisitorName(name.value))
const field = ref<{ focus: () => void } | null>(null)
const talkCard = ref<{ $el: HTMLElement } | null>(null)

function choose(way: 'talk' | 'openApp') {
  // No name yet, or something that is not one: the reason goes under the field, and so does the cursor.
  // The cards stay clickable for this: a card that is switched off cannot say why.
  if (!kept.value) {
    asked.value = true
    field.value?.focus()
    return
  }
  if (way === 'talk') emit('talk', kept.value)
  else emit('openApp', kept.value)
}

/** The field while there is no name yet; with one, the recommended way in. */
function focus() {
  if (name.value.trim()) talkCard.value?.$el.focus()
  else field.value?.focus()
}

// This covers the first paint and the card being shown again ("Not you?").
onMounted(focus)
defineExpose({ focus })
</script>

<template>
  <section class="dv-visitor-welcome dv-glass-field" :aria-labelledby="titleId">
    <h1 :id="titleId" class="dv-visitor-welcome__title">Welcome to the future of Maropost</h1>
    <!-- A real form: Enter talks to Da Vinci, the recommended way in, also while a name is being composed. -->
    <form novalidate @submit.prevent="choose('talk')">
      <v-text-field
        ref="field"
        v-model="name"
        label="What should we call you? *"
        placeholder="First name"
        hint="Da Vinci greets you by name."
        persistent-hint
        required
        autocomplete="given-name"
        autocapitalize="words"
        spellcheck="false"
        :error-messages="error ? [error] : []"
        @keydown.esc.prevent="name = ''"
      />
    </form>

    <h2 :id="questionId" class="dv-visitor-welcome__question">How would you like to start?</h2>
    <div class="dv-visitor-welcome__options" role="group" :aria-labelledby="questionId">
      <MpOptionCard
        ref="talkCard"
        title="Talk to Da Vinci"
        description="Your AI agent for Maropost. Ask how sales are going, out loud or by typing."
        icon="audio-lines"
        class="dv-visitor-welcome__option dv-visitor-welcome__option--recommended"
        @click="choose('talk')"
      >
        <!-- Under the words, not beside the title: beside it, the title wrapped at the card's width. -->
        <v-chip size="x-small" color="primary" variant="tonal" label class="dv-visitor-welcome__tag">Recommended</v-chip>
      </MpOptionCard>
      <MpOptionCard
        title="Open Maropost"
        description="Go straight to the dashboard and the full application."
        icon="layout-dashboard"
        class="dv-visitor-welcome__option"
        @click="choose('openApp')"
      >
        <template #title-append>
          <v-icon size="16" class="ml-auto dv-visitor-welcome__arrow" aria-hidden="true">arrow-right</v-icon>
        </template>
      </MpOptionCard>
    </div>
  </section>
</template>

<style scoped>
/* Sizing only — the frost comes from .dv-glass-field in src/styles/dv-diffusion.css. */
.dv-visitor-welcome {
  width: min(var(--mp-component-dialog-width-md), 92vw);
  padding: var(--mp-component-card-paddingSpacious);
}

.dv-visitor-welcome__title {
  margin: 0 0 var(--mp-component-field-sectionGap);
  /* ink, as on the page's other glass cards */
  color: var(--dv-ink);
  font-size: clamp(var(--mp-fontSize-24), 5vw, var(--mp-fontSize-32));
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-tight);
  letter-spacing: var(--mp-letterSpacing-tight);
}

.dv-visitor-welcome__question {
  margin: var(--mp-component-field-sectionGap) 0 var(--mp-space-12);
  color: var(--dv-ink);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

/* Side by side while each card has room for its words; stacked on a phone. */
.dv-visitor-welcome__options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-searchMinWidth)), 1fr));
  gap: var(--mp-space-12);
}

/* The recommended way in carries the accent, so the two cards are not read as equals. */
.dv-visitor-welcome__option--recommended {
  border-color: var(--accent-default);
}

.dv-visitor-welcome__tag {
  align-self: flex-start;
  margin-top: var(--mp-space-12);
}

.dv-visitor-welcome__arrow {
  color: var(--on-surface-muted);
}

@media (max-width: 560px) {
  .dv-visitor-welcome {
    padding: var(--mp-component-dialog-padding);
  }
}
</style>
