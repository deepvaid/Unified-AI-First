<script setup lang="ts">
import { computed } from 'vue'
import PartnerMark from './PartnerMark.vue'
import type { PartnerApp } from '@/partners/apps'
import { storePicture } from '@/partners/pictures'

// An app in a table: small, at work in a store, with its logo. Decorative: its name is always written beside it.

/** `logoOnPhone`: in a list of many, where the names need the room. */
const props = defineProps<{ app: PartnerApp; logoOnPhone?: boolean }>()
const picture = computed(() => storePicture(props.app))
</script>

<template>
  <span class="app-picture" :class="{ 'app-picture--logo': logoOnPhone }">
    <img v-if="picture" :src="picture" alt="" width="640" height="400" loading="lazy">
    <PartnerMark :look="app.look" size="sm" />
  </span>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;

/* The app at work, with its logo on the corner that none of the apps' screens reach. One without a picture yet is its logo
   on an empty frame. */
.app-picture {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: var(--mp-space-80);
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-radius-10);
  background: var(--surface-secondary);

  img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    object-fit: cover;
  }

  img + :deep(.partner-mark) {
    position: absolute;
    inset: calc(-1 * var(--mp-space-6)) auto auto calc(-1 * var(--mp-space-6));
    width: var(--mp-space-24);
    height: var(--mp-space-24);
    border-radius: var(--mp-radius-8);
    box-shadow: 0 0 0 2px var(--surface-primary);
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .app-picture--logo {
    width: auto;
    aspect-ratio: auto;
    background: none;

    > img {
      display: none;
    }

    > img + :deep(.partner-mark) {
      position: static;
      width: var(--mp-space-32);
      height: var(--mp-space-32);
      box-shadow: none;
    }
  }
}
</style>
