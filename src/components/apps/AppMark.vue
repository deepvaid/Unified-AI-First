<script setup lang="ts">
import type { AppListing } from '@/navigation/apps'

// A partner app's tile: its own colour with a glyph or initials in place of its artwork, which the
// prototype doesn't carry (as MaropayMethodMark does for payment methods). Colours are tokens
// (`color.appMark.<id>`). Decorative: the app's name is always written beside it.

withDefaults(defineProps<{
  app: Pick<AppListing, 'mark' | 'icon' | 'initials'>
  size?: 'sm' | 'md' | 'lg'
}>(), {
  size: 'md',
})
</script>

<template>
  <span class="app-mark" :class="[`app-mark--${app.mark}`, `app-mark--${size}`]" aria-hidden="true">
    <span v-if="app.initials" class="app-mark__initials">{{ app.initials }}</span>
    <v-icon v-else class="app-mark__glyph">{{ app.icon }}</v-icon>
  </span>
</template>

<style scoped lang="scss">
.app-mark {
  display: inline-grid;
  flex: none;
  place-items: center;
  line-height: 1;
}

@each $size in sm, md, lg {
  .app-mark--#{$size} {
    width: var(--mp-component-appMark-size-#{$size});
    height: var(--mp-component-appMark-size-#{$size});
    border-radius: var(--mp-component-appMark-radius-#{$size});
    font-size: var(--mp-component-appMark-glyphSize-#{$size});
  }
}

@each $id in reviewsIo, lootly, shipstation, quickbooks, zapier, googleWorkspace {
  .app-mark--#{$id} {
    background: var(--mp-color-appMark-#{$id}-tile);
    color: var(--mp-color-appMark-#{$id}-onTile);
  }
}

/* A white tile keeps its shape on a white page. */
.app-mark--googleWorkspace {
  box-shadow: inset 0 0 0 1px var(--border-default);
}

.app-mark__glyph {
  font-size: inherit;
  color: inherit;
}

.app-mark__initials {
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: -0.02em;
}
</style>
