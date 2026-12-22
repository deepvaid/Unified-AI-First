<script setup lang="ts">
import { computed, useId } from 'vue'
import { deliveryLines, ingredientItems, rowIcon, rowSummary, sentencesOf } from '@/storefront/productPage'
import type { ProductRow, RowPlan } from '@/storefront/productPage'
import StorefrontAnchor from '../StorefrontAnchor.vue'

// The collapsible rows under the buy box (the product template's `collapsible-row`
// blocks, read by `productRows` in src/storefront/productPage.ts): Description, Fit
// and sizing, Fabric and care, Delivery and returns, a part's Specifications,
// Vehicle fit and Warranty, and a supplement's Supplement facts, Other ingredients,
// How to use, Warnings and FAQ. Each is a native <details>/<summary>, so it opens with
// Enter or Space and a screen reader hears whether it is expanded. The fit row ends
// with "Open the size guide". Specifications are a two-column table; Vehicle fit is
// the compatibility table (Make, Model, Years, Position), the shopper's vehicle
// highlighted and labelled "Your vehicle" in words. Supplement facts are a table as
// the label prints it: the serving in its caption, a column each for the ingredient,
// the amount per serving and the % Daily Value, and the footnote under it, which the
// table names as its description. The FAQ is a list of questions and answers. The
// Quality and testing row lists the store's claim badges the product carries, each with
// what it means and a link to its section of the store's quality page.
//
// `rich` (the section's `rowStyle: 'Rich'`, Vitaheal): the rows are one card, each with
// an icon in a tinted circle and, while closed, a line on what it holds (rowSummary). Open,
// a supplement's facts lead with the serving as two figures; other ingredients are chips;
// how to use it is numbered steps beside the product's photo (`photo`); how subscriptions
// work shows the plans offered on this product (`plans`) as cards over three steps, then
// the store's own words; warnings sit in a tinted panel; the FAQ is questions that open one
// by one; delivery and returns are lines with icons. Plain, the rows are as they always were.

const props = withDefaults(defineProps<{
  rows: ProductRow[]
  /** Cards with icons, summaries and richer bodies. */
  rich?: boolean
  /** The product's photo beside How to use, in the rich style. */
  photo?: string
  /** The plans offered on this product, for the subscription row in the rich style. */
  plans?: RowPlan[]
  /** What subscribers do from their account page, the last of the three steps in the rich style (manageText). */
  manage?: string
}>(), { rich: false, photo: '', plans: () => [], manage: 'Skip, pause or change it from your account' })
const uid = useId()

/** What the subscription row says while closed: the saving across the plans offered. */
const plansSummary = computed(() => {
  const saves = props.plans.map((plan) => plan.save).filter((save) => save > 0)
  if (!saves.length) return ''
  const low = Math.min(...saves)
  const high = Math.max(...saves)
  return low === high ? `Save ${low}% on every delivery` : `Save ${low}–${high}% on every delivery`
})
const summaryOf = (row: ProductRow) => (row.plans && plansSummary.value ? plansSummary.value : rowSummary(row))
/** How to use it, as steps: its sentences, numbered. */
const stepsOf = (row: ProductRow) => row.paragraphs.flatMap(sentencesOf)
const subscriptionSteps = computed(() => [
  { icon: 'mouse-pointer-click', text: 'Choose a plan above' },
  { icon: 'package', text: 'It arrives on schedule, with the saving on every delivery' },
  { icon: 'calendar-clock', text: props.manage },
])
const emit = defineEmits<{
  /** "Open the size guide" in the fit row. */
  'size-guide': []
}>()
</script>

<template>
  <div v-if="rows.length" class="sf-rows" :class="{ 'sf-rows--rich': rich }">
    <details v-for="row in rows" :key="row.id" class="sf-row" :open="row.open">
      <summary v-if="rich" class="sf-row__summary">
        <span class="sf-row__chip" aria-hidden="true"><v-icon size="18">{{ rowIcon(row) }}</v-icon></span>
        <span class="sf-row__heading">
          <span class="sf-row__title">{{ row.title }}</span>
          <span v-if="summaryOf(row)" class="sf-row__sub">{{ summaryOf(row) }}</span>
        </span>
        <span class="sf-row__toggle" aria-hidden="true"><v-icon class="sf-row__icon" size="16">chevron-down</v-icon></span>
      </summary>
      <summary v-else class="sf-row__summary">
        <span>{{ row.title }}</span>
        <v-icon class="sf-row__icon" size="18" aria-hidden="true">chevron-down</v-icon>
      </summary>
      <div class="sf-row__body">
        <!-- Rich bodies: chips, steps beside a photo, plan cards, a warning panel, lines with icons. -->
        <ul v-if="rich && row.source === 'ingredients'" class="sf-row__chips" aria-label="Other ingredients">
          <li v-for="item in ingredientItems(row.paragraphs)" :key="item">{{ item }}</li>
        </ul>
        <div v-else-if="rich && row.source === 'directions'" class="sf-row__howto" :class="{ 'sf-row__howto--photo': photo }">
          <ol class="sf-row__steps">
            <li v-for="(step, index) in stepsOf(row)" :key="index">
              <span class="sf-row__step-number" aria-hidden="true">{{ index + 1 }}</span>
              <span>{{ step }}</span>
            </li>
          </ol>
          <img v-if="photo" class="sf-row__photo" :src="photo" alt="" loading="lazy">
        </div>
        <template v-else-if="rich && row.plans && plans.length">
          <ul class="sf-row__plans" aria-label="Plans for this product">
            <li v-for="plan in plans" :key="plan.id" class="sf-row__plan">
              <span class="sf-row__plan-name">{{ plan.name }}</span>
              <span class="sf-row__plan-every">{{ plan.every }}</span>
              <span class="sf-row__plan-price"><strong>{{ plan.price }}</strong> per delivery</span>
              <span class="sf-row__plan-tags">
                <span v-if="plan.save" class="sf-row__tag">Save {{ plan.save }}%</span>
                <span v-if="plan.freeShipping" class="sf-row__tag sf-row__tag--quiet">Free shipping</span>
              </span>
            </li>
          </ul>
          <ol class="sf-row__how">
            <li v-for="step in subscriptionSteps" :key="step.text">
              <v-icon size="18" aria-hidden="true">{{ step.icon }}</v-icon>
              <span>{{ step.text }}</span>
            </li>
          </ol>
          <p v-for="(paragraph, index) in row.paragraphs" :key="index" class="sf-row__small">{{ paragraph }}</p>
        </template>
        <div v-else-if="rich && row.source === 'warnings'" class="sf-row__panel" role="note">
          <v-icon size="18" aria-hidden="true">triangle-alert</v-icon>
          <div class="sf-row__panel-text">
            <p v-for="(paragraph, index) in row.paragraphs" :key="index">{{ paragraph }}</p>
          </div>
        </div>
        <ul v-else-if="rich && row.source === 'delivery-returns'" class="sf-row__lines">
          <li v-for="(line, index) in deliveryLines(row.paragraphs)" :key="index">
            <v-icon size="18" aria-hidden="true">{{ line.icon }}</v-icon>
            <span>{{ line.text }}</span>
          </li>
        </ul>
        <template v-else>
          <p v-for="(paragraph, index) in row.paragraphs" :key="index">{{ paragraph }}</p>
        </template>
        <ul v-if="row.badges.length" class="sf-row__badges">
          <li v-for="badge in row.badges" :key="badge.id">
            <v-icon size="18" class="sf-row__badge-icon" aria-hidden="true">badge-check</v-icon>
            <span>
              <StorefrontAnchor :href="badge.href" class="sf-row__badge-link">{{ badge.label }}</StorefrontAnchor>
              <span v-if="badge.note" class="sf-row__badge-note">{{ badge.note }}</span>
            </span>
          </li>
        </ul>
        <dl v-if="row.facts.length" class="sf-row__facts">
          <div v-for="fact in row.facts" :key="fact.label" class="sf-row__fact">
            <dt>{{ fact.label }}</dt>
            <dd>{{ fact.value }}</dd>
          </div>
        </dl>
        <table v-if="row.specs.length" class="sf-row__table sf-row__table--specs">
          <caption class="sf-row__hidden">{{ row.title }}</caption>
          <tbody>
            <tr v-for="spec in row.specs" :key="spec.label">
              <th scope="row">{{ spec.label }}</th>
              <td>{{ spec.value }}</td>
            </tr>
          </tbody>
        </table>
        <table v-if="row.fitment.length" class="sf-row__table sf-row__table--fit">
          <caption class="sf-row__hidden">Vehicles this part fits</caption>
          <thead>
            <tr>
              <th scope="col">Make</th>
              <th scope="col">Model</th>
              <th scope="col">Years</th>
              <th v-if="row.fitment.some((r) => r.detail)" scope="col">Details</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(fit, index) in row.fitment" :key="index" :class="{ 'is-yours': fit.yours }">
              <td>{{ fit.make }}</td>
              <td>
                {{ fit.model }}
                <span v-if="fit.yours" class="sf-row__yours">
                  <v-icon size="14" aria-hidden="true">circle-check</v-icon>
                  Your vehicle
                </span>
              </td>
              <td class="sf-row__years">{{ fit.years }}</td>
              <td v-if="row.fitment.some((r) => r.detail)">{{ fit.detail }}</td>
            </tr>
          </tbody>
        </table>
        <template v-if="row.supplementFacts">
          <dl v-if="rich" class="sf-row__figures">
            <div><dt>Serving size</dt><dd>{{ row.supplementFacts.servingSize }}</dd></div>
            <div><dt>Servings per container</dt><dd>{{ row.supplementFacts.servingsPerContainer }}</dd></div>
          </dl>
          <table class="sf-row__table sf-row__table--supplement" :aria-describedby="row.supplementFacts.footnote ? `${uid}-${row.id}-footnote` : undefined">
            <caption class="sf-row__caption" :class="{ 'sf-row__caption--rich': rich }">
              <span class="sf-row__hidden">Supplement facts. </span>
              <span class="sf-row__serving" :class="{ 'sf-row__hidden': rich }">Serving size <strong>{{ row.supplementFacts.servingSize }}</strong></span>
              <span class="sf-row__serving" :class="{ 'sf-row__hidden': rich }">Servings per container <strong>{{ row.supplementFacts.servingsPerContainer }}</strong></span>
            </caption>
            <thead>
              <tr>
                <th scope="col">Ingredient</th>
                <th scope="col">Amount per serving</th>
                <th scope="col">% Daily Value</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fact in row.supplementFacts.rows" :key="fact.ingredient">
                <th scope="row">{{ fact.ingredient }}</th>
                <td>{{ fact.amount }}</td>
                <td>{{ fact.dailyValue }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="row.supplementFacts.footnote" :id="`${uid}-${row.id}-footnote`" class="sf-row__footnote">{{ row.supplementFacts.footnote }}</p>
        </template>
        <div v-if="rich && row.faq.length" class="sf-row__qa">
          <details v-for="entry in row.faq" :key="entry.question" class="sf-row__q">
            <summary>
              <span>{{ entry.question }}</span>
              <v-icon size="16" aria-hidden="true">plus</v-icon>
            </summary>
            <p>{{ entry.answer }}</p>
          </details>
        </div>
        <dl v-else-if="row.faq.length" class="sf-row__faq">
          <div v-for="entry in row.faq" :key="entry.question">
            <dt>{{ entry.question }}</dt>
            <dd>{{ entry.answer }}</dd>
          </div>
        </dl>
        <p v-if="row.sizeGuide">
          <button type="button" class="sf-row__link" @click="emit('size-guide')">
            <v-icon size="16" aria-hidden="true">ruler</v-icon>
            Open the size guide
          </button>
        </p>
      </div>
    </details>
  </div>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. The hairlines are the
 * theme's text colour, faded, so they show on any page colour. */
.sf-rows {
  border-bottom: 1px solid color-mix(in srgb, var(--sf-text, #121011) 14%, transparent);
}

.sf-row {
  border-top: 1px solid color-mix(in srgb, var(--sf-text, #121011) 14%, transparent);
}

.sf-row__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 56px;
  padding: 0;
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
  list-style: none;
  cursor: pointer;
}

.sf-row__summary::-webkit-details-marker {
  display: none;
}

.sf-row__summary:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-row__icon {
  flex: none;
  transition: transform 160ms ease;
}

.sf-row[open] .sf-row__icon {
  transform: rotate(180deg);
}

.sf-row__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 0 20px;
  font-size: 15px;
  line-height: 24px;
}

.sf-row__body p {
  margin: 0;
}

.sf-row__facts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
}

.sf-row__fact {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 12px;
}

.sf-row__fact dt {
  color: var(--sf-muted, #66625c);
}

.sf-row__fact dd {
  margin: 0;
}

/* Underlined like a link; at least 24px tall, 44px of hit area. */
.sf-row__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-row__link::after {
  content: '';
  position: absolute;
  inset: -10px -4px;
}

.sf-row__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

/* Tables: specifications and vehicle fit. Figures line up (years, sizes). */
.sf-row__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
}

.sf-row__table th,
.sf-row__table td {
  padding: 9px 12px 9px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--sf-text, #121011) 12%, transparent);
  text-align: left;
  vertical-align: top;
}

.sf-row__table th:last-child,
.sf-row__table td:last-child {
  padding-right: 0;
}

.sf-row__table--specs th {
  width: 45%;
  color: var(--sf-muted, #66625c);
  font-weight: 400;
}

.sf-row__table--fit thead th {
  color: var(--sf-muted, #66625c);
  font-size: 13px;
  font-weight: 600;
}

.sf-row__years {
  white-space: nowrap;
}

/* Supplement facts: the serving over the table, amounts and % Daily Value lined up at the right. */
.sf-row__caption {
  padding-bottom: 8px;
  border-bottom: 2px solid var(--sf-text, #121011);
  text-align: left;
}

.sf-row__serving {
  display: block;
}

.sf-row__serving strong {
  font-weight: 600;
}

.sf-row__table--supplement thead th {
  color: var(--sf-muted, #66625c);
  font-size: 13px;
  font-weight: 600;
}

.sf-row__table--supplement tbody th {
  font-weight: 400;
}

.sf-row__table--supplement thead th:not(:first-child),
.sf-row__table--supplement td {
  text-align: right;
}

/* An amount stays on one line ("400 mcg DFE"); the headers over them may wrap on a phone. */
.sf-row__table--supplement td {
  white-space: nowrap;
}

.sf-row__footnote {
  color: var(--sf-muted, #66625c);
  font-size: 13px;
  line-height: 18px;
}

/* FAQ: each question in bold over its answer. */
.sf-row__faq {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
}

.sf-row__faq dt {
  font-weight: 600;
}

.sf-row__faq dd {
  margin: 4px 0 0;
}

/* The shopper's vehicle: a green wash with its own ink (#17191c on #e6f4ea, 15.5:1; the tag #146c2e, 5.75:1), and the words "Your vehicle". */
.sf-row__table--fit tr.is-yours td {
  background: #e6f4ea;
  color: #17191c;
  font-weight: 600;
}

.sf-row__table--fit tr.is-yours td:first-child {
  padding-left: 8px;
  box-shadow: inset 3px 0 0 #146c2e;
}

.sf-row__yours {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
  color: #146c2e;
  font-size: 12px;
  font-weight: 700;
  line-height: 16px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.sf-row__hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* ── Rich rows (rowStyle: 'Rich'): one card, an icon and a summary on each row ── */
.sf-rows--rich {
  overflow: hidden;
  border: 1px solid var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 14%, transparent));
  border-radius: var(--sf-card-radius, 12px);
  background: var(--sf-card, var(--sf-bg, #ffffff));
  color: var(--sf-text, #121011);
}

.sf-rows--rich .sf-row {
  border-top: 1px solid var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 12%, transparent));
}

.sf-rows--rich .sf-row:first-child {
  border-top: 0;
}

.sf-rows--rich .sf-row[open] {
  background: color-mix(in srgb, var(--sf-tint, var(--sf-surface, #f4f4f4)) 55%, transparent);
}

.sf-rows--rich .sf-row__summary {
  justify-content: flex-start;
  gap: 14px;
  min-height: 72px;
  padding: 12px 16px;
}

.sf-rows--rich .sf-row__summary:focus-visible {
  outline-offset: -2px;
}

.sf-row__chip {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 999px;
  background: var(--sf-tint, var(--sf-surface, #f4f4f4));
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sf-row[open] .sf-row__chip {
  background: var(--sf-button-bg, var(--sf-text, #121011));
  color: var(--sf-button-ink, var(--sf-bg, #ffffff));
}

.sf-row__heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.sf-row__title {
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
}

.sf-row__sub {
  overflow: hidden;
  color: var(--sf-muted, #66625c);
  font-size: 13px;
  font-weight: 400;
  line-height: 19px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sf-row[open] .sf-row__sub {
  display: none;
}

.sf-row__toggle {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 18%, transparent));
  border-radius: 999px;
}

.sf-rows--rich .sf-row__body {
  padding: 0 16px 20px 70px;
}

/* A supplement's serving as two figures over its table. */
.sf-row__figures {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
}

.sf-row__figures div {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--sf-card, var(--sf-bg, #ffffff));
  box-shadow: inset 0 0 0 1px var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 12%, transparent));
}

.sf-row__figures dt {
  color: var(--sf-muted, #66625c);
  font-size: 12px;
  line-height: 16px;
}

.sf-row__figures dd {
  margin: 2px 0 0;
  font-size: 15px;
  font-weight: 600;
}

.sf-row__caption--rich {
  padding-bottom: 0;
}

/* Other ingredients as chips. */
.sf-row__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-row__chips li {
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--sf-card, var(--sf-bg, #ffffff));
  box-shadow: inset 0 0 0 1px var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 14%, transparent));
  font-size: 14px;
  line-height: 20px;
}

/* How to use: numbered steps beside the product's photo. */
.sf-row__howto {
  display: grid;
  gap: 16px;
}

.sf-row__howto--photo {
  grid-template-columns: minmax(0, 1fr) 112px;
  align-items: start;
}

.sf-row__steps {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-row__steps li {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.sf-row__step-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: var(--sf-button-bg, var(--sf-text, #121011));
  color: var(--sf-button-ink, var(--sf-bg, #ffffff));
  font-size: 13px;
  font-weight: 700;
}

.sf-row__photo {
  width: 112px;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  background: var(--sf-surface, #f4f4f4);
  object-fit: cover;
}

/* How subscriptions work: the plans as cards, then three steps, then the store's words. */
.sf-row__plans {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-row__plan {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px;
  border-radius: 10px;
  background: var(--sf-card, var(--sf-bg, #ffffff));
  box-shadow: inset 0 0 0 1px var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 14%, transparent));
}

.sf-row__plan-name {
  font-weight: 600;
}

.sf-row__plan-every,
.sf-row__plan-price {
  color: var(--sf-muted, #66625c);
  font-size: 13px;
  line-height: 19px;
}

.sf-row__plan-price strong {
  color: var(--sf-text, #121011);
  font-size: 15px;
}

.sf-row__plan-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.sf-row__tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--sf-button-bg, var(--sf-text, #121011));
  color: var(--sf-button-ink, var(--sf-bg, #ffffff));
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
}

.sf-row__tag--quiet {
  background: var(--sf-tint, var(--sf-surface, #f4f4f4));
  color: var(--sf-text, #121011);
}

.sf-row__how {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.sf-row__how li {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  line-height: 19px;
}

.sf-row__how .v-icon {
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sf-row__small {
  color: var(--sf-muted, #66625c);
  font-size: 13px;
  line-height: 20px;
}

/* Warnings in a tinted panel. */
.sf-row__panel {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
  gap: 12px;
  padding: 14px 16px;
  border-radius: 10px;
  background: var(--sf-card, var(--sf-bg, #ffffff));
  box-shadow: inset 3px 0 0 var(--sf-accent, var(--sf-text, #121011)), inset 0 0 0 1px var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 12%, transparent));
}

.sf-row__panel .v-icon {
  margin-top: 3px;
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sf-row__panel-text {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 14px;
  line-height: 22px;
}

/* The FAQ as questions that open one by one. */
.sf-row__qa {
  border-top: 1px solid var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 12%, transparent));
}

.sf-row__q {
  border-bottom: 1px solid var(--sf-divider, color-mix(in srgb, var(--sf-text, #121011) 12%, transparent));
}

.sf-row__q summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  padding: 8px 0;
  font-weight: 600;
  list-style: none;
  cursor: pointer;
}

.sf-row__q summary::-webkit-details-marker {
  display: none;
}

.sf-row__q summary:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-row__q[open] summary .v-icon {
  transform: rotate(45deg);
}

.sf-row__q p {
  padding-bottom: 12px;
  color: var(--sf-muted, #66625c);
}

/* Delivery and returns as lines with icons; the Quality and testing badges likewise. */
.sf-row__lines,
.sf-row__badges {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-row__lines li,
.sf-row__badges li {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.sf-row__lines .v-icon,
.sf-row__badge-icon {
  margin-top: 3px;
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sf-row__badge-link {
  font-weight: 600;
  text-decoration: underline !important;
  text-underline-offset: 3px;
}

.sf-row__badge-note {
  display: block;
  color: var(--sf-muted, #66625c);
  font-size: 14px;
  line-height: 21px;
}

@media (max-width: 600px) {
  .sf-rows--rich .sf-row__summary {
    gap: 12px;
    padding-inline: 12px;
  }

  .sf-rows--rich .sf-row__body {
    padding: 0 12px 18px;
  }

  .sf-row__howto--photo {
    grid-template-columns: minmax(0, 1fr) 88px;
  }

  .sf-row__photo {
    width: 88px;
  }

  .sf-row__how {
    grid-template-columns: minmax(0, 1fr);
  }

  .sf-row__how li {
    flex-direction: row;
    align-items: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sf-row__icon {
    transition: none;
  }
}
</style>
