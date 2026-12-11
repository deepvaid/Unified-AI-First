<script setup lang="ts">
import { computed } from 'vue'
import type { ThemeSection } from '@/storefront/themeSections'
import StorefrontAnchor from '../StorefrontAnchor.vue'
import { blocksOf, text } from './sectionSettings'

// Questions shoppers ask, beside the section's head: the `faq` section, from its
// `faq-item` blocks. Each question is a native disclosure (<details>), so it opens
// with Enter or Space and a screen reader says whether it is open. The head may end
// with a link ("See all questions"). Without a question with an answer, nothing.

const props = defineProps<{ section: ThemeSection }>()

const settings = computed(() => props.section.settings)
const items = computed(() => blocksOf(props.section, 'faq-item')
  .map((block) => ({ id: block.id, question: text(block.settings, 'question'), answer: text(block.settings, 'answer') }))
  .filter((item) => item.question && item.answer))
const title = computed(() => text(settings.value, 'title'))
const eyebrow = computed(() => text(settings.value, 'eyebrow'))
const subtitle = computed(() => text(settings.value, 'subtitle'))
const linkLabel = computed(() => text(settings.value, 'linkLabel'))
const link = computed(() => text(settings.value, 'link'))
const titleId = computed(() => `${props.section.id}-title`)
</script>

<template>
  <section v-if="items.length" class="sfs sff" :aria-labelledby="title ? titleId : undefined">
    <div class="sff__head">
      <p v-if="eyebrow" class="sfs__eyebrow">{{ eyebrow }}</p>
      <h2 v-if="title" :id="titleId" class="sfs__title">{{ title }}</h2>
      <p v-if="subtitle" class="sfs__subtitle">{{ subtitle }}</p>
      <StorefrontAnchor v-if="linkLabel && link" :href="link" class="sfs__more">
        {{ linkLabel }}
        <v-icon size="16" aria-hidden="true">arrow-right</v-icon>
      </StorefrontAnchor>
    </div>
    <div class="sff__list">
      <details v-for="item in items" :key="item.id" class="sff__item">
        <summary class="sff__question">
          <span>{{ item.question }}</span>
          <v-icon size="20" class="sff__chevron" aria-hidden="true">plus</v-icon>
        </summary>
        <p class="sff__answer">{{ item.answer }}</p>
      </details>
    </div>
  </section>
</template>

<style scoped src="./sections.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sff {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  align-items: start;
  gap: 56px;
}

.sff__head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.sff__list {
  border-top: 1px solid var(--sf-divider, #e5e5e5);
}

.sff__item {
  border-bottom: 1px solid var(--sf-divider, #e5e5e5);
}

.sff__question {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 64px;
  padding: 16px 0;
  color: var(--sf-text, #121011);
  font-size: 17px;
  font-weight: 600;
  line-height: 24px;
  cursor: pointer;
  list-style: none;
}

.sff__question::-webkit-details-marker {
  display: none;
}

.sff__question:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sff__chevron {
  flex-shrink: 0;
  color: var(--sf-text, #121011);
  transition: transform 0.2s ease;
}

.sff__item[open] .sff__chevron {
  transform: rotate(45deg);
}

.sff__answer {
  max-width: 62ch;
  margin: 0;
  padding: 0 40px 20px 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: 16px;
  line-height: 26px;
}

@media (max-width: 900px) {
  .sff {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .sff__question {
    min-height: 56px;
    font-size: 16px;
  }

  .sff__answer {
    padding-right: 0;
    font-size: 15px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sff__chevron {
    transition: none;
  }
}
</style>
