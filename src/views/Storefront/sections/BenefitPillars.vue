<script setup lang="ts">
import { computed } from 'vue'
import { benefitsFor, withProductName } from '@/storefront/productSections'
import type { ThemeSection } from '@/storefront/themeSections'
import { useSectionProduct } from '../storefrontContext'
import SectionHead from './SectionHead.vue'
import { text } from './sectionSettings'

// Three numbered reasons to choose a product, or the store: the `benefit-pillars`
// section. On a product page with `source: 'Product'` they are the product's own
// benefits; otherwise the section's `feature` blocks (an icon, a title, a line). Each
// pillar is numbered (01, 02, 03) over its icon. `{product}` in the title is the
// product's name ("Why Unwind"). Nothing to show, nothing drawn.

const props = defineProps<{ section: ThemeSection }>()
const product = useSectionProduct()

const settings = computed(() => props.section.settings)
const pillars = computed(() => benefitsFor(props.section, product?.value ?? null))
const title = computed(() => withProductName(text(settings.value, 'title'), product?.value.name))
const eyebrow = computed(() => withProductName(text(settings.value, 'eyebrow'), product?.value.name))
const tint = computed(() => text(settings.value, 'background') === 'Tint')
const titleId = computed(() => `${props.section.id}-title`)
</script>

<template>
  <section v-if="pillars.length" class="sfs sfbp" :class="{ 'sfs--tint': tint }" :aria-labelledby="title ? titleId : undefined">
    <SectionHead v-if="title || eyebrow" :title="title" :title-id="titleId" :eyebrow="eyebrow" />
    <ol class="sfbp__list" :style="{ '--sfbp-columns': pillars.length }">
      <li v-for="(pillar, index) in pillars" :key="`${index}-${pillar.title}`" class="sfbp__item">
        <div class="sfbp__top">
          <span class="sfbp__number" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
          <v-icon size="28" class="sfbp__icon" aria-hidden="true">{{ pillar.icon }}</v-icon>
        </div>
        <component :is="title ? 'h3' : 'p'" class="sfbp__title">{{ pillar.title }}</component>
        <p v-if="pillar.text" class="sfbp__text">{{ pillar.text }}</p>
      </li>
    </ol>
  </section>
</template>

<style scoped src="./sections.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sfbp__list {
  display: grid;
  grid-template-columns: repeat(var(--sfbp-columns, 3), minmax(0, 1fr));
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sfbp__item {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 32px 28px;
  border: 1px solid var(--sf-divider, #e5e5e5);
  border-radius: var(--sf-card-radius, var(--sf-radius, 0));
  background: var(--sf-card, var(--sf-bg, #ffffff));
  color: var(--sf-text, #121011);
}

.sfbp__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.sfbp__number {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 40px;
  font-weight: var(--sf-heading-weight, 700);
  line-height: 1;
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sfbp__icon {
  color: var(--sf-muted, #5f5f5f);
}

.sfbp__title {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  line-height: 26px;
}

.sfbp__text {
  margin: 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: 15px;
  line-height: 23px;
}

@media (max-width: 900px) {
  .sfbp__list {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .sfbp__item {
    padding: 24px 20px;
  }

  .sfbp__top {
    margin-bottom: 4px;
  }

  .sfbp__number {
    font-size: 32px;
  }
}
</style>
