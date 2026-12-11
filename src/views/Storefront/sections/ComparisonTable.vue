<script setup lang="ts">
import { computed, inject } from 'vue'
import { comparisonMark, comparisonRows } from '@/storefront/productSections'
import type { ThemeSection } from '@/storefront/themeSections'
import { STOREFRONT, useSectionProduct } from '../storefrontContext'
import { text } from './sectionSettings'

// The store beside two typical alternatives, a row per point: the `comparison-table`
// section, from its `comparison-row` blocks. A real table: the points are row headers,
// the three columns are column headers, so a screen reader says "Third-party tested,
// Vitaheal, Yes". "Yes" and "No" are a tick and a cross with the word beside them (never
// colour alone); anything else is shown as typed. The store's column is framed and
// carries a badge ("Our pick") and, on a product page, the product's pack shot; the
// others are drawn as a plain jar, as they are no one in particular.
//
// The head sits beside the table on a desktop and above it on a phone, where the table
// scrolls sideways with the points held in place.

const props = defineProps<{ section: ThemeSection }>()
const storefront = inject(STOREFRONT, null)
const product = useSectionProduct()

const settings = computed(() => props.section.settings)
const rows = computed(() => comparisonRows(props.section))
const title = computed(() => text(settings.value, 'title'))
const eyebrow = computed(() => text(settings.value, 'eyebrow'))
const subtitle = computed(() => text(settings.value, 'subtitle'))
const badge = computed(() => text(settings.value, 'badge'))
const columns = computed(() => [
  text(settings.value, 'ourLabel', storefront?.chrome.value.wordmark ?? 'Us'),
  text(settings.value, 'firstLabel', 'Typical brand'),
  text(settings.value, 'secondLabel', 'Another brand'),
])
const packShot = computed(() => product?.value.imageUrls?.[0] ?? '')
const titleId = computed(() => `${props.section.id}-title`)
</script>

<template>
  <section v-if="rows.length" class="sfs sfc" :aria-labelledby="title ? titleId : undefined">
    <div class="sfc__head">
      <p v-if="eyebrow" class="sfs__eyebrow">{{ eyebrow }}</p>
      <h2 v-if="title" :id="titleId" class="sfs__title">{{ title }}</h2>
      <p v-if="subtitle" class="sfs__subtitle">{{ subtitle }}</p>
    </div>

    <div class="sfc__scroll" role="region" :aria-label="title ? `${title}, scrolls sideways` : 'Comparison, scrolls sideways'" tabindex="0">
      <table class="sfc__table">
        <caption class="sfs-hidden">{{ title || 'Comparison' }}</caption>
        <thead>
          <tr>
            <td class="sfc__corner" />
            <th v-for="(column, index) in columns" :key="index" scope="col" class="sfc__col" :class="{ 'sfc__col--ours': index === 0 }">
              <span v-if="index === 0 && badge" class="sfc__badge">
                <v-icon size="14" aria-hidden="true">star</v-icon>
                {{ badge }}
              </span>
              <span class="sfc__pack" :class="{ 'sfc__pack--jar': index > 0 || !packShot }" aria-hidden="true">
                <img v-if="index === 0 && packShot" :src="packShot" alt="">
                <span v-else class="sfc__jar"><span class="sfc__lid" /><span class="sfc__body">{{ index === 0 ? column.charAt(0) : '' }}</span></span>
              </span>
              <span class="sfc__name">{{ column }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <th scope="row" class="sfc__feature">{{ row.feature }}</th>
            <td v-for="(value, index) in row.values" :key="index" class="sfc__cell" :class="{ 'sfc__cell--ours': index === 0 }">
              <span v-if="comparisonMark(value) === 'yes'" class="sfc__mark sfc__mark--yes">
                <v-icon size="18" aria-hidden="true">check</v-icon>Yes
              </span>
              <span v-else-if="comparisonMark(value) === 'no'" class="sfc__mark sfc__mark--no">
                <v-icon size="18" aria-hidden="true">x</v-icon>No
              </span>
              <span v-else-if="value">{{ value }}</span>
              <span v-else class="sfc__none">—<span class="sfs-hidden">Not stated</span></span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped src="./sections.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sfc {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
  align-items: start;
  gap: 56px;
}

.sfc__head {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 24px;
}

.sfc__scroll {
  min-width: 0;
  /* Room above the table for the badge on the store's column, which a sideways scroll would clip. */
  padding-top: 16px;
  overflow-x: auto;
}

.sfc__scroll:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 3px;
}

.sfc__table {
  width: 100%;
  min-width: 560px;
  border-collapse: separate;
  border-spacing: 0;
  color: var(--sf-text, #121011);
  font-size: 15px;
  line-height: 22px;
  table-layout: fixed;
}

.sfc__corner {
  width: 32%;
}

.sfc__col {
  position: relative;
  padding: 20px 12px 16px;
  font-weight: 600;
  text-align: center;
  vertical-align: bottom;
}

/* The store's column: framed top to bottom, on the card colour. */
.sfc__col--ours,
.sfc__cell--ours {
  border-inline: 2px solid var(--sf-accent, var(--sf-text, #121011));
  background: var(--sf-card, var(--sf-bg, #ffffff));
}

.sfc__col--ours {
  border-top: 2px solid var(--sf-accent, var(--sf-text, #121011));
  border-radius: var(--sf-card-radius, 8px) var(--sf-card-radius, 8px) 0 0;
}

tbody tr:last-child .sfc__cell--ours {
  border-bottom: 2px solid var(--sf-accent, var(--sf-text, #121011));
  border-radius: 0 0 var(--sf-card-radius, 8px) var(--sf-card-radius, 8px);
}

.sfc__badge {
  position: absolute;
  top: -14px;
  left: 50%;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--sf-accent, var(--sf-text, #121011));
  color: var(--sf-on-brand, var(--sf-bg, #ffffff));
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
  transform: translateX(-50%);
}

.sfc__pack {
  display: block;
  width: 88px;
  height: 88px;
  margin: 0 auto 12px;
  overflow: hidden;
  border-radius: var(--sf-card-radius, 8px);
  background: var(--sf-surface, #f4f4f4);
}

.sfc__pack img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* A plain jar for a column that is no one in particular. */
.sfc__pack--jar {
  display: flex;
  align-items: center;
  justify-content: center;
}

.sfc__jar {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 40px;
}

.sfc__lid {
  width: 30px;
  height: 9px;
  border-radius: 3px 3px 0 0;
  background: var(--sf-muted, #8a8a8a);
  opacity: 0.55;
}

.sfc__body {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 46px;
  border: 2px solid var(--sf-muted, #8a8a8a);
  border-radius: 6px;
  color: var(--sf-muted, #8a8a8a);
  font-weight: 700;
  opacity: 0.7;
}

.sfc__name {
  display: block;
}

.sfc__feature {
  padding: 16px 16px 16px 0;
  border-top: 1px solid var(--sf-divider, #e5e5e5);
  font-weight: 500;
  text-align: left;
}

.sfc__cell {
  padding: 16px 12px;
  border-top: 1px solid var(--sf-divider, #e5e5e5);
  text-align: center;
}

.sfc__mark {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.sfc__mark--yes {
  font-weight: 600;
}

.sfc__mark--yes .v-icon {
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sfc__mark--no {
  color: var(--sf-muted, #5f5f5f);
}

.sfc__none {
  color: var(--sf-muted, #5f5f5f);
}

@media (max-width: 900px) {
  .sfc {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }

  .sfc__head {
    padding-top: 0;
  }

  /* The points stay in view while the columns scroll. */
  .sfc__corner,
  .sfc__feature {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--sf-bg, #ffffff);
  }

  .sfc__corner {
    width: 150px;
  }

  .sfc__table {
    min-width: 520px;
    font-size: 14px;
  }

  .sfc__pack {
    width: 64px;
    height: 64px;
  }
}
</style>
