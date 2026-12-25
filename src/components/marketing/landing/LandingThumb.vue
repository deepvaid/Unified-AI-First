<script setup lang="ts">
import { defaultLandingStyle, isDarkPage, type LandingPageBlock, type LandingPageStyle } from '@/stores/useLandingPages'
import LandingBlockView from './LandingBlockView.vue'

// The top of a landing page, drawn small from its own blocks and on its own background. A picture:
// its name is written beside it.

const props = withDefaults(defineProps<{
  blocks: LandingPageBlock[]
  pageStyle?: Partial<LandingPageStyle>
  /** `sm` stands beside a name in a table; `md` fills the top of a card. */
  size?: 'sm' | 'md'
}>(), {
  pageStyle: undefined,
  size: 'md',
})
const look = defaultLandingStyle(props.pageStyle)
const dark = isDarkPage(look.backgroundColor)
</script>

<template>
  <div class="landing-thumb" :class="`landing-thumb--${size}`" aria-hidden="true" inert>
    <v-theme-provider :theme="dark ? 'maropostDark' : 'maropostLight'">
      <div class="landing-thumb__page" :class="dark ? 'v-theme--maropostDark' : 'mp-force-light v-theme--maropostLight'" :style="{ background: look.backgroundColor, '--lp-accent': look.accentColor, '--lp-radius': `${look.buttonRadius}px` }">
        <LandingBlockView v-for="block in blocks" :key="block.id" :block="block" />
      </div>
    </v-theme-provider>
  </div>
</template>

<style scoped>
.landing-thumb {
  overflow: hidden;
}

.landing-thumb--md {
  aspect-ratio: 16 / 11;
  border-top: 1px solid var(--border-subtle);
}

.landing-thumb--sm {
  flex-shrink: 0;
  width: var(--mp-space-64);
  height: var(--mp-space-48);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-4);
}

.landing-thumb__page {
  box-sizing: border-box;
  min-height: 100%;
  padding: 48px;
  zoom: 0.4;
}

.landing-thumb--sm .landing-thumb__page {
  padding: var(--mp-space-24);
  zoom: 0.12;
}
</style>
