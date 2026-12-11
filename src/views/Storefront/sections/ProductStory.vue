<script setup lang="ts">
import { computed } from 'vue'
import { storyFor, withProductName } from '@/storefront/productSections'
import type { ThemeSection } from '@/storefront/themeSections'
import { useSectionProduct } from '../storefrontContext'
import { text } from './sectionSettings'

// The product's own story beside its second photo: the `product-story` section of a
// product template ("Unwind, explained"). The heading and paragraph are the product's
// Story field; the line above them is the section's eyebrow, where `{product}` is the
// product's name. A product without a story shows nothing here. The photo goes on the
// left or the right (`imageSide`); on a phone it leads.

const props = defineProps<{ section: ThemeSection }>()
const product = useSectionProduct()

const story = computed(() => storyFor(product?.value ?? null))
const eyebrow = computed(() => withProductName(text(props.section.settings, 'eyebrow'), product?.value.name))
const flip = computed(() => text(props.section.settings, 'imageSide') === 'Right')
const titleId = computed(() => `${props.section.id}-title`)
</script>

<template>
  <section v-if="story" class="sfs sfp" :class="{ 'sfp--flip': flip, 'sfp--text-only': !story.image }" :aria-labelledby="titleId">
    <div v-if="story.image" class="sfp__media">
      <img :src="story.image" alt="" loading="lazy">
    </div>
    <div class="sfp__copy">
      <p v-if="eyebrow" class="sfs__eyebrow">{{ eyebrow }}</p>
      <h2 :id="titleId" class="sfs__title sfp__title">{{ story.title }}</h2>
      <p v-if="story.body" class="sfp__body">{{ story.body }}</p>
    </div>
  </section>
</template>

<style scoped src="./sections.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sfp {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 72px;
}

.sfp--flip .sfp__media {
  order: 2;
}

.sfp--text-only {
  grid-template-columns: minmax(0, 1fr);
  max-width: 820px;
}

.sfp__media {
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: var(--sf-card-radius, var(--sf-radius, 0));
  background: var(--sf-surface, #f1f1f1);
}

.sfp__media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sfp__copy {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 520px;
}

.sfp__body {
  margin: 8px 0 0;
  color: var(--sf-text, #121011);
  font-size: 18px;
  line-height: 1.65;
}

@media (max-width: 900px) {
  .sfp {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
  }

  .sfp--flip .sfp__media {
    order: 0;
  }

  .sfp__media {
    aspect-ratio: 4 / 3;
  }

  .sfp__copy {
    gap: 12px;
  }

  .sfp__body {
    font-size: 16px;
  }
}
</style>
