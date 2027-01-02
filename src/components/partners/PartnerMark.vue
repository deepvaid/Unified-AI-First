<script setup lang="ts">
import type { PartnerLook } from '@/partners/model'

// The square tile of a partner company or one of its apps: the logo it uploaded, or its own, or its colour with a
// glyph or initials. The colours are the tag pairs (`--tag-<hue>-container` / `-on-container`), so the
// tile keeps its contrast in both themes. Decorative: the name is always written beside it.

withDefaults(defineProps<{
  look: PartnerLook
  /** A logo that was uploaded: it goes before the look's own. */
  src?: string
  size?: 'sm' | 'md' | 'lg'
}>(), {
  size: 'md',
})
</script>

<template>
  <span
    class="partner-mark"
    :class="`partner-mark--${size}`"
    :style="{ background: `var(--tag-${look.hue}-container)`, color: `var(--tag-${look.hue}-on-container)` }"
    aria-hidden="true"
  >
    <img v-if="src || look.logo" :src="src || look.logo" alt="" class="partner-mark__image">
    <v-icon v-else-if="look.icon" class="partner-mark__glyph">{{ look.icon }}</v-icon>
    <span v-else class="partner-mark__initials">{{ look.initials }}</span>
  </span>
</template>

<style scoped lang="scss">
.partner-mark {
  display: inline-grid;
  flex: none;
  place-items: center;
  overflow: hidden;
  line-height: 1;
}

@each $size in sm, md, lg {
  .partner-mark--#{$size} {
    width: var(--mp-component-appMark-size-#{$size});
    height: var(--mp-component-appMark-size-#{$size});
    border-radius: var(--mp-component-appMark-radius-#{$size});
    font-size: var(--mp-component-appMark-glyphSize-#{$size});
  }
}

.partner-mark__glyph {
  font-size: inherit;
  color: inherit;
}

.partner-mark__initials {
  font-size: 0.8em;
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: -0.02em;
}

.partner-mark__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
