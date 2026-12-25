<script setup lang="ts">
// The pins that no longer work, above the pinned products: why, and what to do about each. Nothing is
// changed by itself (rules in src/merchandising/pinHealth.ts).
import MpAlert from '@/components/MpAlert.vue'

export interface PinToCheck {
  id: string
  title: string
  why: string
  /** The product to pin in its place. */
  replacement?: { id: string; title: string }
}

defineProps<{ pins: PinToCheck[] }>()
defineEmits<{ unpin: [id: string]; replace: [id: string, by: string] }>()
</script>

<template>
  <MpAlert tone="warning" live="off" :title="`${pins.length} ${pins.length === 1 ? 'pin needs' : 'pins need'} a look`">
    {{ pins.length === 1 ? 'It does' : 'They do' }} not work as {{ pins.length === 1 ? 'a pin' : 'pins' }} now. Replace or unpin {{ pins.length === 1 ? 'it' : 'them' }}, or leave {{ pins.length === 1 ? 'it' : 'one' }} as it is until it works again.
    <ul class="pin-issues">
      <li v-for="pin in pins" :key="pin.id" class="pin-issues__row">
        <div class="pin-issues__text">
          <div class="font-weight-medium">{{ pin.title }}</div>
          <div class="text-caption">{{ pin.why }}</div>
        </div>
        <div class="d-flex flex-wrap ga-2">
          <v-btn v-if="pin.replacement" variant="outlined" size="small" class="text-none pin-issues__btn" :aria-label="`Replace ${pin.title} with ${pin.replacement.title}`" @click="$emit('replace', pin.id, pin.replacement.id)">Replace with {{ pin.replacement.title }}</v-btn>
          <v-btn variant="text" size="small" class="text-none" :aria-label="`Unpin ${pin.title}`" @click="$emit('unpin', pin.id)">Unpin</v-btn>
        </div>
      </li>
    </ul>
  </MpAlert>
</template>

<style scoped>
.pin-issues {
  list-style: none;
  padding: 0;
  margin-top: var(--mp-space-8);
}

.pin-issues__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-4) var(--mp-space-12);
  padding-block: var(--mp-space-6);
}

.pin-issues__text {
  flex: 1 1 220px;
  min-width: 0;
}

/* A long product name wraps inside its button instead of widening the page. */
.pin-issues__btn {
  max-width: 100%;
  height: auto;
  min-height: var(--mp-component-field-height-sm);
}

.pin-issues__btn :deep(.v-btn__content) {
  white-space: normal;
}
</style>
