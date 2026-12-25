<script setup lang="ts">
import { computed, onMounted, onUpdated, ref } from 'vue'
import type { ThemeSection } from '@/storefront/themeSections'
import { blocksOf, text } from './sectionSettings'

// A band of short promises that scrolls sideways: the `marquee` section, from its
// `marquee-item` blocks ("Made in Sweden", "Third-party tested"). The phrases are a
// list read once; the copy that makes the loop seamless is hidden from screen readers.
// It stops while the pointer or focus is on it, and does not move at all for a shopper
// who asks for less motion: then the phrases sit still in one row, wrapping if need be.
// `style: 'Solid'` paints the band in the button colour with the button's text colour;
// 'Tint' (the default) puts it on the theme's tint. Straight under an image banner it
// runs along the banner's foot.

const props = defineProps<{ section: ThemeSection }>()

const items = computed(() => blocksOf(props.section, 'marquee-item').map((block) => ({ id: block.id, text: text(block.settings, 'text') })).filter((item) => item.text))
const solid = computed(() => text(props.section.settings, 'style') === 'Solid')
/** A few short phrases are said again until they span a wide screen: the loop is only seamless when each half does. */
const times = computed(() => Math.max(1, Math.ceil(12 / items.value.length)))
/** About four seconds per phrase, so a short strip does not race. */
const duration = computed(() => `${items.value.length * times.value * 4}s`)

/** Straight under the page's banner (an image banner), the strip runs along its foot with no gap. */
const root = ref<HTMLElement | null>(null)
const flush = ref(false)
const measure = () => { flush.value = !!root.value?.previousElementSibling?.classList.contains('sfb') }
onMounted(measure)
onUpdated(measure)
</script>

<template>
  <section v-if="items.length" ref="root" class="sfm" :class="{ 'sfm--solid': solid, 'sfm--flush': flush }" aria-label="Store promises">
    <div class="sfm__track" :style="{ '--sfm-duration': duration }">
      <ul class="sfm__list">
        <li v-for="item in items" :key="item.id" class="sfm__item">{{ item.text }}</li>
      </ul>
      <ul v-for="copy in times * 2 - 1" :key="copy" class="sfm__list sfm__list--copy" aria-hidden="true">
        <li v-for="item in items" :key="item.id" class="sfm__item">{{ item.text }}</li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. The band is the page's
 * width; every painted band sets its own text colour. */
.sfm {
  margin-top: 96px;
  overflow: hidden;
  background: var(--sf-tint, var(--sf-surface, #f4f4f4));
  color: var(--sf-text, #121011);
}

/* Straight under a banner the strip runs along its foot. */
.sfm--flush {
  margin-top: 0 !important;
}

.sfm--solid {
  background: var(--sf-button-bg, var(--sf-text, #121011));
  color: var(--sf-button-ink, var(--sf-bg, #ffffff));
}

.sfm__track {
  display: flex;
  width: max-content;
  animation: sfm-scroll var(--sfm-duration, 24s) linear infinite;
}

.sfm:hover .sfm__track,
.sfm:focus-within .sfm__track {
  animation-play-state: paused;
}

.sfm__list {
  display: flex;
  flex-shrink: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sfm__item {
  display: inline-flex;
  align-items: center;
  gap: 32px;
  padding: 18px 0 18px 32px;
  font-size: 15px;
  font-weight: 600;
  line-height: 24px;
  letter-spacing: 0.04em;
  text-transform: var(--sf-heading-case, none);
  white-space: nowrap;
}

/* A small mark between phrases, in the band's own text colour. */
.sfm__item::after {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: currentColor;
  content: '';
  opacity: 0.6;
}

@keyframes sfm-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

@media (max-width: 900px) {
  .sfm {
    margin-top: 64px;
  }

  .sfm__item {
    gap: 24px;
    padding-block: 14px;
    padding-left: 24px;
    font-size: 14px;
  }
}

/* Less motion: still, in one row that wraps, with no second copy. */
@media (prefers-reduced-motion: reduce) {
  .sfm__track {
    width: auto;
    animation: none;
    justify-content: center;
  }

  .sfm__list {
    flex-wrap: wrap;
    flex-shrink: 1;
    justify-content: center;
    padding-inline: var(--sf-gutter, 24px);
  }

  .sfm__list--copy {
    display: none;
  }

  .sfm__item {
    white-space: normal;
  }

  .sfm__item:last-child::after {
    display: none;
  }
}
</style>
