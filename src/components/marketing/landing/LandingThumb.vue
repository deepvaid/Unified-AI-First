<script setup lang="ts">
import { defaultLandingStyle, isDarkPage, type LandingPageBlock, type LandingPageStyle } from '@/stores/useLandingPages'
import LandingBlockView from './LandingBlockView.vue'

// The top of a landing page, drawn small from its own blocks and on its own background. A picture:
// its name is written beside it.

const props = defineProps<{ blocks: LandingPageBlock[]; pageStyle?: Partial<LandingPageStyle> }>()
const look = defaultLandingStyle(props.pageStyle)
const dark = isDarkPage(look.backgroundColor)
</script>

<template>
  <div class="landing-thumb" aria-hidden="true" inert>
    <v-theme-provider :theme="dark ? 'maropostDark' : 'maropostLight'">
      <div class="landing-thumb__page" :class="dark ? 'v-theme--maropostDark' : 'mp-force-light v-theme--maropostLight'" :style="{ background: look.backgroundColor, '--lp-accent': look.accentColor, '--lp-radius': `${look.buttonRadius}px` }">
        <LandingBlockView v-for="block in blocks" :key="block.id" :block="block" />
      </div>
    </v-theme-provider>
  </div>
</template>

<style scoped>
.landing-thumb {
  aspect-ratio: 16 / 11;
  overflow: hidden;
  border-top: 1px solid var(--border-subtle);
}

.landing-thumb__page {
  box-sizing: border-box;
  min-height: 100%;
  padding: 48px;
  zoom: 0.4;
}
</style>
