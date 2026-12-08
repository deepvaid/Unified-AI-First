<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import { normalizeVisitorName, visitorNameError } from '@/visitor/visitorName'

/**
 * DvVisitorWelcome — the one thing a first-time visitor is asked before Da Vinci greets them: what to
 * call them. A glass card over the orb, part of the Da Vinci page, not a dialog and not a page of its
 * own. The name is a stranger's, so it is only passed on once it has passed the check in
 * `src/visitor/visitorName.ts`.
 *
 * Both events are sent from inside the click or the Enter key, with nothing awaited first: a browser
 * lets a page play sound only from within such a gesture, and the greeting is spoken on the back of it.
 */
const emit = defineEmits<{
  /** A name that passed the check, tidied, ready to keep. */
  continue: [name: string]
  /** "Skip for now": carry on as a guest. */
  skip: []
}>()

const titleId = useId()
const name = ref('')
const error = computed(() => visitorNameError(name.value))
const kept = computed(() => normalizeVisitorName(name.value))
const field = ref<{ focus: () => void } | null>(null)

function submit() {
  if (kept.value) emit('continue', kept.value)
}

function focus() {
  field.value?.focus()
}

// `autofocus` covers the first paint; this covers the card being shown again ("Not you?").
onMounted(focus)
defineExpose({ focus })
</script>

<template>
  <section class="dv-visitor-welcome dv-glass-field" :aria-labelledby="titleId">
    <h1 :id="titleId" class="dv-visitor-welcome__title">Welcome to the future of Maropost</h1>
    <!-- A real form: Enter submits it, also while a name is being composed in an input method. -->
    <form class="dv-visitor-welcome__form" novalidate @submit.prevent="submit">
      <v-text-field
        ref="field"
        v-model="name"
        label="What should we call you?"
        placeholder="First name"
        autocomplete="given-name"
        autocapitalize="words"
        spellcheck="false"
        autofocus
        :error-messages="error ? [error] : []"
        @keydown.esc.prevent="name = ''"
      />
      <div class="dv-visitor-welcome__actions">
        <v-btn type="submit" color="primary" variant="flat" :disabled="!kept">Continue</v-btn>
        <button type="button" class="mp-link dv-visitor-welcome__skip" @click="emit('skip')">Skip for now</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
/* Sizing only — the frost comes from .dv-glass-field in src/styles/dv-diffusion.css. */
.dv-visitor-welcome {
  width: min(var(--mp-component-dialog-width-sm), 92vw);
  padding: var(--mp-component-card-paddingSpacious);
}

.dv-visitor-welcome__title {
  margin: 0 0 var(--mp-space-24);
  /* ink, as on the page's other glass cards */
  color: var(--dv-ink);
  font-size: clamp(var(--mp-fontSize-24), 5vw, var(--mp-fontSize-32));
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.15;
  letter-spacing: var(--mp-letterSpacing-tight);
}

.dv-visitor-welcome__form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-groupGap);
}

.dv-visitor-welcome__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-20);
}

/* A link that is a button: it does something here, it does not go anywhere. */
.dv-visitor-welcome__skip {
  min-height: var(--mp-component-control-height);
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
}

@media (max-width: 560px) {
  .dv-visitor-welcome {
    padding: var(--mp-component-dialog-padding);
  }
}
</style>
