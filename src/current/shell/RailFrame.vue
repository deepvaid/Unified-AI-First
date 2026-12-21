<script setup lang="ts">
// The frame of a rail and its page, as the target's Settings and store editor lay it out: the rail
// and the page scroll apart, each page opens at its top and its item is scrolled into the rail's view
// (Settings' rail is longer than the window). At 900px and below they stack.
import { nextTick, onMounted, provide, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { TABLE_FITS_CONTAINER } from '@/composables/useResponsiveTableHeaders'

provide(TABLE_FITS_CONTAINER, true)
const route = useRoute()
const frame = ref<HTMLElement>()
const content = ref<HTMLElement>()
async function showItem(block: ScrollLogicalPosition) {
  await nextTick()
  frame.value?.querySelector('.mp-section-rail [aria-current="page"]')?.scrollIntoView({ block })
}
onMounted(() => showItem('center'))
watch(() => route.path, () => {
  content.value?.scrollTo({ top: 0 })
  void showItem('nearest')
})
</script>

<template>
  <div ref="frame" class="rail-frame mp-frame-fill d-flex">
    <slot name="rail" />
    <!-- A div, not <main>: v-main is already the page's main landmark. -->
    <div ref="content" class="rail-frame__content"><slot /></div>
  </div>
</template>

<style scoped lang="scss">
.rail-frame {
  align-items: stretch;
}

.rail-frame__content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--mp-space-24) var(--mp-layout-shellInsetInline) var(--mp-layout-shellInsetBlock) var(--mp-layout-shellInsetBlock);
}

/* The width at which MpSectionRail becomes one row above the page (900). */
@media (max-width: $mp-layout-tableColumnsLg) {
  .rail-frame {
    flex-direction: column;
    height: auto;
    overflow: visible;
  }

  .rail-frame__content {
    overflow: visible;
    padding: var(--mp-space-20) var(--mp-layout-shellInsetMedium) var(--mp-layout-shellInsetMedium);
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .rail-frame__content {
    padding: var(--mp-space-16) var(--mp-layout-shellInsetCompact) var(--mp-layout-shellInsetCompact);
  }
}
</style>
