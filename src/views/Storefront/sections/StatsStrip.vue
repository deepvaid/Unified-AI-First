<script setup lang="ts">
import { computed } from 'vue'
import type { ThemeSection } from '@/storefront/themeSections'
import SectionHead from './SectionHead.vue'
import { blocksOf, text } from './sectionSettings'

// Up to three big figures in a row ("100%" over "Third-party tested"): the
// `stats-strip` section, from its `stat` blocks. On the theme's tint by default. The
// figures are a description list, so each figure is read with what it counts.

const props = defineProps<{ section: ThemeSection }>()

const settings = computed(() => props.section.settings)
const stats = computed(() => blocksOf(props.section, 'stat')
  .map((block) => ({ id: block.id, value: text(block.settings, 'value'), label: text(block.settings, 'label') }))
  .filter((stat) => stat.value)
  .slice(0, 3))
const title = computed(() => text(settings.value, 'title'))
const eyebrow = computed(() => text(settings.value, 'eyebrow'))
const tint = computed(() => text(settings.value, 'background', 'Tint') === 'Tint')
const titleId = computed(() => `${props.section.id}-title`)
</script>

<template>
  <section v-if="stats.length" class="sfs sft" :class="{ 'sfs--tint': tint }" :aria-labelledby="title ? titleId : undefined" :aria-label="title ? undefined : eyebrow || 'In numbers'">
    <SectionHead v-if="title || eyebrow" :title="title" :title-id="titleId" :eyebrow="eyebrow" alignment="Center" />
    <dl class="sft__list" :style="{ '--sft-columns': stats.length }">
      <div v-for="stat in stats" :key="stat.id" class="sft__item">
        <dt class="sft__label">{{ stat.label }}</dt>
        <dd class="sft__value">{{ stat.value }}</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped src="./sections.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sft__list {
  display: grid;
  grid-template-columns: repeat(var(--sft-columns, 3), minmax(0, 1fr));
  margin: 0;
}

.sft__item {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  gap: 10px;
  padding: 16px 24px;
  text-align: center;
}

.sft__item + .sft__item {
  border-left: 1px solid var(--sf-divider, #e5e5e5);
}

.sft__value {
  margin: 0;
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 64px;
  font-weight: var(--sf-heading-weight, 700);
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--sf-text, #121011);
}

.sft__label {
  max-width: 24ch;
  color: var(--sf-muted, #5f5f5f);
  font-size: 15px;
  line-height: 22px;
  text-transform: var(--sf-heading-case, none);
  letter-spacing: 0.02em;
}

@media (max-width: 900px) {
  .sft__list {
    grid-template-columns: minmax(0, 1fr);
  }

  .sft__item {
    padding: 20px 0;
  }

  .sft__item + .sft__item {
    border-left: 0;
    border-top: 1px solid var(--sf-divider, #e5e5e5);
  }

  .sft__value {
    font-size: 48px;
  }
}
</style>
