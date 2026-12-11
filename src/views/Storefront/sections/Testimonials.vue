<script setup lang="ts">
import { computed } from 'vue'
import { quotesFor } from '@/storefront/productSections'
import type { ThemeSection } from '@/storefront/themeSections'
import StorefrontRating from '../StorefrontRating.vue'
import { useSectionProduct } from '../storefrontContext'
import SectionHead from './SectionHead.vue'
import { text } from './sectionSettings'

// Customers in their own words: the `testimonials` section. On a product page with
// `source: 'Product'` it shows the product's reviews (and its average beside the
// title), otherwise the section's `quote` blocks. As many as `count` (three unset),
// each a card with its stars, the words, the name and a line under it. One quote is
// drawn large, on its own.

const props = defineProps<{ section: ThemeSection }>()
const product = useSectionProduct()

const settings = computed(() => props.section.settings)
const quotes = computed(() => quotesFor(props.section, product?.value ?? null))
const title = computed(() => text(settings.value, 'title'))
const eyebrow = computed(() => text(settings.value, 'eyebrow'))
const tint = computed(() => text(settings.value, 'background') === 'Tint')
/** The product's average beside the title, when the quotes are its reviews. */
const rating = computed(() => (settings.value.source === 'Product' ? product?.value.rating : undefined))
const titleId = computed(() => `${props.section.id}-title`)
</script>

<template>
  <section v-if="quotes.length" class="sfs sfq" :class="{ 'sfs--tint': tint, 'sfq--single': quotes.length === 1 }" :aria-labelledby="title ? titleId : undefined">
    <SectionHead v-if="title || eyebrow" :title="title" :title-id="titleId" :eyebrow="eyebrow">
      <StorefrontRating v-if="rating" :average="rating.average" :count="rating.count" />
    </SectionHead>
    <ul class="sfq__list" :style="{ '--sfq-columns': Math.min(quotes.length, 3) }">
      <li v-for="quote in quotes" :key="quote.id" class="sfq__card">
        <StorefrontRating v-if="quote.rating" :average="quote.rating" size="sm" />
        <figure class="sfq__figure">
          <blockquote class="sfq__text">
            <p>“{{ quote.text }}”</p>
          </blockquote>
          <figcaption v-if="quote.author" class="sfq__by">
            <span class="sfq__author">{{ quote.author }}</span>
            <span v-if="quote.detail" class="sfq__detail">{{ quote.detail }}</span>
          </figcaption>
        </figure>
      </li>
    </ul>
  </section>
</template>

<style scoped src="./sections.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sfq__list {
  display: grid;
  grid-template-columns: repeat(var(--sfq-columns, 3), minmax(0, 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sfq__card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 28px;
  border: 1px solid var(--sf-divider, #e5e5e5);
  border-radius: var(--sf-card-radius, var(--sf-radius, 0));
  background: var(--sf-card, var(--sf-bg, #ffffff));
  color: var(--sf-text, #121011);
}

.sfq__figure {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  gap: 20px;
  margin: 0;
}

.sfq__text {
  margin: 0;
}

.sfq__text p {
  margin: 0;
  font-size: 17px;
  line-height: 27px;
}

.sfq__by {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sfq__author {
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
}

.sfq__detail {
  color: var(--sf-muted, #5f5f5f);
  font-size: 14px;
  line-height: 20px;
}

/* One quote: large, on the page's axis. */
.sfq--single .sfq__card {
  align-items: center;
  max-width: 820px;
  margin: 0 auto;
  border: 0;
  background: transparent;
  text-align: center;
}

.sfq--single .sfq__text p {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 28px;
  line-height: 1.35;
}

@media (max-width: 900px) {
  .sfq__list {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .sfq__card {
    padding: 20px;
  }

  .sfq--single .sfq__text p {
    font-size: 22px;
  }
}
</style>
