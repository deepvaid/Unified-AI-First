<script setup lang="ts">
// The frame of a form anybody can fill in: Maropost's name, one card, and what happens next once it is sent.
import maropostLogo from '@/assets/maropost-logo.svg?raw'
import { useKeepClickedField } from '@/composables/useKeepClickedField'
import { setPageTitle } from '@/composables/usePageTitle'

const props = defineProps<{
  title: string
  subtitle: string
  /** Set once the form is sent: the card says so in place of the fields. */
  done?: { title: string; text: string } | null
}>()

setPageTitle(props.title)
useKeepClickedField()
</script>

<template>
  <div class="public-form">
    <header class="public-form__bar"><span class="public-form__logo" role="img" aria-label="Maropost" v-html="maropostLogo" /></header>
    <div id="portal-page" tabindex="-1" class="public-form__main">
      <v-card flat border rounded="lg" class="mp-card-inset--spacious mp-card-inset">
        <div v-if="done" class="public-form__done" role="status">
          <v-icon size="40" color="success" aria-hidden="true">circle-check</v-icon>
          <h1 class="public-form__title">{{ done.title }}</h1>
          <p class="text-body-1 text-medium-emphasis mb-0">{{ done.text }}</p>
          <slot name="done" />
        </div>
        <template v-else>
          <h1 class="public-form__title">{{ title }}</h1>
          <p class="text-body-1 text-medium-emphasis mb-6">{{ subtitle }}</p>
          <slot />
        </template>
      </v-card>
      <p v-if="!done" class="public-form__foot"><slot name="foot" /></p>
    </div>
  </div>
</template>

<style scoped>
.public-form {
  min-height: 100vh;
  background: var(--mp-canvas-bed);
}

.public-form__bar {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 64px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.public-form__logo :deep(svg) {
  display: block;
  width: auto;
  height: var(--mp-space-20);
}

.public-form__main {
  width: 100%;
  max-width: 640px;
  margin-inline: auto;
  padding: var(--mp-space-40) var(--mp-space-16) var(--mp-space-64);
}

.public-form__title {
  margin: 0 0 var(--mp-space-4);
  font-size: var(--mp-fontSize-28);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.2;
}

.public-form__done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-24);
  text-align: center;
}

/* What somebody called their company can be one long word. */
.public-form__done > * {
  max-width: 100%;
  overflow-wrap: break-word;
}

.public-form__foot {
  margin: var(--mp-space-20) 0 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  text-align: center;
}
</style>
