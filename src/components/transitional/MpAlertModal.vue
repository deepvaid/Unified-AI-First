<script setup lang="ts">
// A notice that asks for one decision: an icon in the tone's colour, a title, a line under it,
// a sentence or two, and a call to action beside Dismiss. It sits in a corner of the window
// with the page still usable behind it, or in the centre over a scrim.
//
// Transitional: the current app raises these ("Upgrade required"). Future Maropost says the
// same things with MpAlert in the page, MpBanner across it, or MpConfirmDialog for a decision.
//
// It composes MpDialog, so the card, the header band and the footer are the dialog's. What it
// adds is the tone, the place on screen and whether the page behind stays usable.
import { computed } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

type Tone = 'info' | 'success' | 'warning' | 'error'
type Position = 'center' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'

const model = defineModel<boolean>({ default: false })

const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  /** The message. The default slot replaces it for richer content. */
  description?: string
  tone?: Tone
  /** Lucide icon; the tone's own icon by default, `false` for none. */
  icon?: string | false
  /** Where it sits in the window. */
  position?: Position
  /** A scrim behind it, which also keeps focus inside. By default only in the centre; off, the page stays usable. */
  scrim?: boolean
  size?: 'sm' | 'md'
  /** The call to action. Without it there is only the dismiss button. */
  confirmLabel?: string
  /** The dismiss button. An empty string leaves only the close button in the header. */
  cancelLabel?: string
}>(), {
  tone: 'info',
  icon: undefined,
  position: 'bottom-end',
  scrim: undefined,
  size: 'sm',
  cancelLabel: 'Dismiss',
})

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const TONE_ICON: Record<Tone, string> = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  error: 'circle-alert',
}

const PLACE: Record<Position, { alignItems: string; justifyContent: string }> = {
  'center': { alignItems: 'center', justifyContent: 'center' },
  'top-start': { alignItems: 'flex-start', justifyContent: 'flex-start' },
  'top-end': { alignItems: 'flex-start', justifyContent: 'flex-end' },
  'bottom-start': { alignItems: 'flex-end', justifyContent: 'flex-start' },
  'bottom-end': { alignItems: 'flex-end', justifyContent: 'flex-end' },
}

const leadIcon = computed(() => (props.icon === false ? null : props.icon ?? TONE_ICON[props.tone]))
const hasScrim = computed(() => props.scrim ?? props.position === 'center')

function confirm() {
  emit('confirm')
  model.value = false
}

function cancel() {
  emit('cancel')
  model.value = false
}
</script>

<template>
  <!-- With no scrim the page behind stays usable: a click outside does not close the notice,
       focus is not held in it and the page still scrolls. Its own buttons close it. -->
  <MpDialog
    v-model="model"
    class="mp-alert-modal"
    :style="PLACE[position]"
    :title="title"
    :subtitle="subtitle"
    :size="size"
    :persistent="!hasScrim"
    :scrim="hasScrim"
    :retain-focus="hasScrim"
    :scroll-strategy="hasScrim ? 'block' : 'none'"
    no-click-animation
    :role="tone === 'error' || tone === 'warning' ? 'alertdialog' : 'dialog'"
  >
    <template v-if="leadIcon" #lead>
      <v-icon :color="tone" size="20">{{ leadIcon }}</v-icon>
    </template>

    <slot>
      <p v-if="description" class="mp-alert-modal__description">{{ description }}</p>
    </slot>

    <template v-if="confirmLabel || cancelLabel" #footer>
      <v-btn v-if="cancelLabel" variant="text" class="text-none" @click="cancel">{{ cancelLabel }}</v-btn>
      <v-btn
        v-if="confirmLabel"
        :color="tone === 'error' ? 'error' : 'primary'"
        variant="flat"
        class="text-none"
        @click="confirm"
      >{{ confirmLabel }}</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.mp-alert-modal__description {
  margin: 0;
  color: var(--muted);
  line-height: var(--mp-lineHeight-normal);
}
</style>
