<script setup lang="ts">
import { computed } from 'vue'
import { ingredientsFor, withProductName } from '@/storefront/productSections'
import type { ThemeSection } from '@/storefront/themeSections'
import { useSectionProduct } from '../storefrontContext'
import SectionHead from './SectionHead.vue'
import { text } from './sectionSettings'

// A card for each ingredient of a supplement, read off its facts panel: the
// `ingredient-cards` section of a product template. Each card is the amount per
// serving, large, then the ingredient, the form the label names and its Daily Value
// where one is established. The line under the title is the serving the amounts are
// per. A product without a facts panel shows nothing here.

const props = defineProps<{ section: ThemeSection }>()
const product = useSectionProduct()

const settings = computed(() => props.section.settings)
const cards = computed(() => ingredientsFor(product?.value ?? null))
const serving = computed(() => product?.value.detail?.supplementFacts?.servingSize?.trim() ?? '')
const title = computed(() => withProductName(text(settings.value, 'title'), product?.value.name))
const eyebrow = computed(() => withProductName(text(settings.value, 'eyebrow'), product?.value.name))
const tint = computed(() => text(settings.value, 'background') === 'Tint')
/** Four to a row when there are four, or seven and more; three otherwise, so five or six make even rows. */
const columns = computed(() => (cards.value.length === 4 || cards.value.length >= 7 ? 4 : 3))
const titleId = computed(() => `${props.section.id}-title`)
</script>

<template>
  <section v-if="cards.length" class="sfs sfg" :class="{ 'sfs--tint': tint }" :aria-labelledby="title ? titleId : undefined">
    <SectionHead
      :title="title"
      :title-id="titleId"
      :eyebrow="eyebrow"
      :subtitle="serving ? `Amounts per serving: ${serving}.` : ''"
    />
    <ul class="sfg__list" :style="{ '--sfg-columns': columns }">
      <li v-for="(card, index) in cards" :key="`${index}-${card.name}`" class="sfg__card">
        <p class="sfg__amount">{{ card.amount }}</p>
        <component :is="title ? 'h3' : 'p'" class="sfg__name">{{ card.name }}</component>
        <p v-if="card.form" class="sfg__form">{{ card.form }}</p>
        <p v-if="card.dailyValue" class="sfg__dv">{{ card.dailyValue }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped src="./sections.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sfg__list {
  display: grid;
  grid-template-columns: repeat(var(--sfg-columns, 3), minmax(0, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sfg__card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 180px;
  padding: 24px;
  border-radius: var(--sf-card-radius, var(--sf-radius, 0));
  background: var(--sf-surface, #f4f4f4);
  color: var(--sf-text, #121011);
}

.sfs--tint .sfg__card {
  background: var(--sf-card, var(--sf-bg, #ffffff));
}

.sfg__amount {
  margin: 0 0 auto;
  padding-bottom: 20px;
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 32px;
  font-weight: var(--sf-heading-weight, 700);
  line-height: 1.1;
}

.sfg__name {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  line-height: 24px;
}

.sfg__form {
  margin: 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: 14px;
  line-height: 20px;
}

.sfg__dv {
  align-self: flex-start;
  margin: 8px 0 0;
  padding: 2px 10px;
  border: 1px solid var(--sf-divider, #e5e5e5);
  border-radius: 999px;
  color: var(--sf-text, #121011);
  font-size: 13px;
  line-height: 20px;
}

@media (max-width: 900px) {
  .sfg__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .sfg__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .sfg__card {
    min-height: 150px;
    padding: 16px;
  }

  .sfg__amount {
    padding-bottom: 12px;
    font-size: 24px;
  }

  .sfg__name {
    font-size: 15px;
    line-height: 21px;
  }
}
</style>
