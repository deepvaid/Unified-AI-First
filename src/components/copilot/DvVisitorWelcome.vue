<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { firstNameOf, normalizeVisitorName, visitorNameError } from '@/visitor/visitorName'

/**
 * DvVisitorWelcome — the first screen of the shared link: what to call the visitor, and how they want to
 * start: talk to Da Vinci, or open Maropost. A glass card over the orb, part of the Da Vinci page, not a
 * dialog and not a page of its own. The name is needed for either way in: Da Vinci greets every visitor
 * by it. It is a stranger's, so it is only passed on once it has passed the check in
 * `src/visitor/visitorName.ts`.
 *
 * The two ways in are not drawn as equals: Talk to Da Vinci is the solid accent card, Open Maropost the
 * quiet one. The line under the field says the greeting back as the name is typed.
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
const name = ref(props.initialName)
// Said only once a way in was chosen with the field empty: a screen that opens on an error reads as a fault.
const asked = ref(false)
const error = computed(() => visitorNameError(name.value) ?? (asked.value && !name.value.trim() ? 'Tell us what to call you first.' : null))
const kept = computed(() => normalizeVisitorName(name.value))
/** What Da Vinci will call them, said back once the field holds a name. */
const hint = computed(() => (kept.value ? `Da Vinci will say “Hi ${firstNameOf(kept.value)}”.` : 'Da Vinci greets you by name.'))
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
    <h1 :id="titleId" class="dv-visitor-welcome__title">
      <span class="dv-visitor-welcome__lead">Welcome to the future of</span>
      Maropost
    </h1>
    <p class="dv-visitor-welcome__intro">Tell us your name and Da Vinci, your AI agent, will greet you with it.</p>
    <!-- A real form: Enter talks to Da Vinci, the recommended way in, also while a name is being composed. -->
    <form novalidate @submit.prevent="choose('talk')">
      <v-text-field
        ref="field"
        v-model="name"
        label="What should we call you? *"
        placeholder="First name"
        density="default"
        :hint="hint"
        persistent-hint
        required
        autocomplete="given-name"
        autocapitalize="words"
        spellcheck="false"
        :error-messages="error ? [error] : []"
        @keydown.esc.prevent="name = ''"
      />
    </form>

    <div class="dv-visitor-welcome__options" role="group" aria-label="How would you like to start?">
      <MpOptionCard
        ref="talkCard"
        emphasis="prominent"
        title="Talk to Da Vinci"
        description="Ask how sales are going, out loud or by typing."
        icon="audio-lines"
        class="dv-visitor-welcome__option dv-visitor-welcome__option--recommended"
        @click="choose('talk')"
      >
        <!-- Under the words, not beside the title: beside it, the title wrapped at the card's width. -->
        <span class="dv-visitor-welcome__tag">Recommended</span>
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
    <!-- For someone at a keyboard: a phone has no Enter to press on a card. -->
    <p class="dv-visitor-welcome__enter">Press <kbd>Enter</kbd> to talk to Da Vinci</p>
  </section>
</template>

<style scoped>
/* Sizing only — the frost comes from .dv-glass-field in src/styles/dv-diffusion.css. */
.dv-visitor-welcome {
  width: min(var(--mp-component-dialog-width-md), 92vw);
  padding: var(--mp-component-card-paddingSpacious);
}

/* Two tones on the display scale: the lead in the page's secondary ink, the name in ink. */
.dv-visitor-welcome__title {
  margin: 0;
  color: var(--dv-ink);
  font-size: clamp(var(--mp-display-sm-fontSize), 8vw, var(--mp-display-md-fontSize));
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-display-md-lineHeight);
  letter-spacing: var(--mp-display-md-letterSpacing);
  text-align: center;
  text-wrap: balance;
}

.dv-visitor-welcome__lead {
  display: block;
  color: var(--dv-text-secondary);
}

.dv-visitor-welcome__intro {
  max-width: var(--mp-component-state-measure);
  margin: var(--mp-space-12) auto var(--mp-component-field-sectionGap);
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-15);
  line-height: var(--mp-lineHeight-normal);
  text-align: center;
}

/* Side by side while each card has room for its words; stacked on a phone. */
.dv-visitor-welcome__options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-searchMinWidth)), 1fr));
  gap: var(--mp-space-12);
  margin-top: var(--mp-component-field-groupGap);
}

/* On the accent card: the pair turned round, the accent's foreground as the pill and the accent as its words. */
.dv-visitor-welcome__tag {
  align-self: flex-start;
  margin-top: var(--mp-space-12);
  padding: var(--mp-space-2) var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--accent-on);
  color: var(--accent-default);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-normal);
}

.dv-visitor-welcome__arrow {
  color: var(--on-surface-muted);
}

.dv-visitor-welcome__enter {
  margin: var(--mp-component-field-groupGap) 0 0;
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-13);
  text-align: center;
}

.dv-visitor-welcome__enter kbd {
  padding: var(--mp-space-2) var(--mp-space-6);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-4);
  background: var(--surface-overlay);
  color: var(--on-surface);
  font: inherit;
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
}

@media (pointer: coarse) {
  .dv-visitor-welcome__enter {
    display: none;
  }
}

@media (max-width: 560px) {
  .dv-visitor-welcome {
    padding: var(--mp-component-dialog-padding);
  }
}
</style>
