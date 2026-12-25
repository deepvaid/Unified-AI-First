<script setup lang="ts">
// DvCatalogDraftCard — a Catalog Co-Pilot result in the Da Vinci thread, on DvAnswerCard.
//
// Create mode reads the way a shopper meets the product: its name, the price (or that there is none yet),
// its sizes and colours, the description. Where it is filed follows as one quiet group, and the search
// listing waits behind a line that opens. Enrich and field modes put what the product says now above what it
// would say, with a checkbox per row when there is more than one.
//
// The buttons are sticky inside the drawer's scroll body, so Apply stays in reach however long the draft is.
// Drafts that are no longer in play collapse to what became of them and expand at full contrast: never dimmed.
import { computed, nextTick, ref, useId, watch } from 'vue'
import DvAnswerCard from './DvAnswerCard.vue'
import MpListRow from '@/components/MpListRow.vue'
import { NEUTRAL_SWATCH, guessSwatch } from '@/components/products/swatchGuess'
import type { CatalogDraft, CatalogFieldKey } from '@/composables/useCatalogGenerator'
import {
  CATALOG_FIELD_LABELS,
  CATALOG_FIELD_TITLES,
  CREDITS_PER_ACTION,
  type CatalogField,
  type CatalogMode,
} from '@/composables/catalogCopilotConfig'
import type { CatalogDraftStatus } from '@/stores/useCopilot'

const props = withDefaults(defineProps<{
  mode: CatalogMode
  field?: CatalogField
  draft: CatalogDraft
  /** Current values for the drafted keys — enrich and field modes compare against them. */
  current?: CatalogDraft
  keys: CatalogFieldKey[]
  status?: CatalogDraftStatus
  appliedKeys?: CatalogFieldKey[]
  /** Fields left blank on purpose (create mode). */
  gaps?: CatalogFieldKey[]
  /** Assumptions to check (create mode). */
  notes?: string[]
  /** The button that persists on the target form. */
  commitLabel?: string
  /** Apply in flight (the drawer may be navigating to the form). */
  busy?: boolean
}>(), {
  field: undefined,
  current: undefined,
  status: 'draft',
  appliedKeys: undefined,
  gaps: () => [],
  notes: () => [],
  commitLabel: 'Save as Draft or Publish',
  busy: false,
})

const emit = defineEmits<{
  apply: [keys: CatalogFieldKey[]]
  discard: []
}>()

const SEO_LIMITS: Partial<Record<CatalogFieldKey, number>> = { seoTitle: 60, seoMetaDescription: 155 }

const uid = useId()
const isDiff = computed(() => props.mode !== 'create')
const isOpen = computed(() => props.status === 'draft')
const selectable = computed(() => isDiff.value && props.keys.length > 1 && isOpen.value)

const selected = ref<CatalogFieldKey[]>([...props.keys])
watch(() => props.keys, (keys) => { selected.value = [...keys] })

/** Collapsed drafts (applied, replaced, discarded, inactive) expand on request. */
const expanded = ref(false)
const showBody = computed(() => isOpen.value || expanded.value)
const descriptionOpen = ref(false)
const listingOpen = ref(false)
const listing = ref<HTMLElement | null>(null)
/** The buttons are over the end of the card: what opens behind them is brought into view. */
async function toggleListing() {
  listingOpen.value = !listingOpen.value
  await nextTick()
  if (listingOpen.value) listing.value?.scrollIntoView({ block: 'nearest' })
}

const heading = computed(() => {
  if (props.mode === 'create') return props.draft.title || 'New product'
  if (props.mode === 'enrich') return 'Suggestions'
  return CATALOG_FIELD_TITLES[props.field ?? 'description']
})

const ariaLabel = computed(() => (props.mode === 'create' ? `Product draft: ${heading.value}` : heading.value))

/** "Save" on the edit page; the stepper has two buttons that persist. */
const commitPhrase = computed(() => (props.commitLabel === 'Save' ? 'click Save' : 'Save or Publish'))

const applyLabel = computed(() => {
  if (!isDiff.value) return 'Apply to form'
  if (!selectable.value) return 'Apply'
  const all = props.keys.length
  return selected.value.length === all ? `Apply all ${all}` : `Apply ${selected.value.length} of ${all}`
})

/** Field names inside a sentence: "description", but "SEO title". */
function inSentence(key: CatalogFieldKey): string {
  const label = CATALOG_FIELD_LABELS[key]
  return /^[A-Z]{2}/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1)
}

/** What became of a draft that is out of play. Which fields it was stays behind "Show draft". */
const outcome = computed(() => {
  switch (props.status) {
    case 'applied': {
      if (!isDiff.value) return 'Applied. Save or Publish when it looks right.'
      const all = props.keys.length
      if (all === 1) return `Applied. Click ${props.commitLabel} to keep it.`
      const count = props.appliedKeys?.length ?? all
      return `Applied ${count === all ? `all ${all}` : `${count} of ${all}`}. Click ${props.commitLabel} to keep ${count === 1 ? 'it' : 'them'}.`
    }
    case 'discarded': return 'Discarded. Nothing was applied.'
    case 'superseded': return 'Replaced by a newer draft.'
    case 'inactive': return 'No longer active.'
    default: return undefined
  }
})

// ── Create ──────────────────────────────────────────────────────────────────

/** A dot only for a colour we know: a guess at any other name would be made up. */
function swatch(value: string): string | undefined {
  const colour = guessSwatch(value)
  return colour === NEUTRAL_SWATCH ? undefined : colour
}

/** Where the product is filed. What the merchant left out is said, never filled in. */
const filed = computed(() => [
  { label: 'Category', value: props.draft.categories?.join(', '), missing: props.gaps.includes('categories') },
  { label: 'Collection', value: props.draft.collection },
  { label: 'Tag', value: props.draft.tag },
  { label: 'Brand', value: props.draft.brand, missing: props.gaps.includes('brand') },
  { label: 'SKU', value: props.draft.sku },
].filter((fact) => fact.value || fact.missing))

const hasSeo = computed(() => props.keys.includes('seoTitle') || props.keys.includes('seoMetaDescription'))

// ── Enrich and field ────────────────────────────────────────────────────────

function asText(value: CatalogDraft[CatalogFieldKey]): string {
  if (value === undefined) return ''
  if (typeof value === 'string') return value
  return value.map((item) => (typeof item === 'string' ? item : `${item.name}: ${item.values.join(', ')}`)).join(', ')
}

function isLong(value: string | undefined): boolean {
  return (value?.length ?? 0) > 140
}

function counter(key: CatalogFieldKey): string | undefined {
  const limit = SEO_LIMITS[key]
  const value = props.draft[key]
  return limit && typeof value === 'string' ? `${value.length}/${limit}` : undefined
}

/** What the product says now, '' when it says nothing. */
function now(key: CatalogFieldKey): string {
  return asText(props.current?.[key]).trim()
}

/** Categories are only added to, so that row names the additions, not the whole set again. */
function suggestion(key: CatalogFieldKey): string {
  if (key !== 'categories' || !now(key)) return asText(props.draft[key])
  const has = (props.current?.categories ?? []).map((c) => c.toLowerCase())
  return (props.draft.categories ?? []).filter((c) => !has.includes(c.toLowerCase())).join(', ')
}

const replaced = computed(() => props.keys.filter((key) => key !== 'categories' && now(key)))

/** What applying would overwrite, once for the whole list. */
const overwrites = computed(() => {
  if (!replaced.value.length) return 'Nothing you wrote is replaced.'
  if (replaced.value.length === props.keys.length) return 'Each one replaces what is there now.'
  return `Replaces the ${replaced.value.map(inSentence).join(', ').replace(/, ([^,]*)$/, ' and $1')}. The rest is new.`
})

function skipped(key: CatalogFieldKey): boolean {
  return props.status === 'applied' && !!props.appliedKeys && !props.appliedKeys.includes(key)
}
</script>

<template>
  <DvAnswerCard class="dv-catalog-draft" :class="{ 'dv-catalog-draft--bare': isDiff && !showBody }" flush :aria-label="ariaLabel" :outcome="outcome">
    <!-- What a shopper would see first: the name, and the price or that there is none yet. -->
    <template v-if="!isDiff" #head>
      <h3 class="dv-catalog-draft__title">{{ heading }}</h3>
      <template v-if="showBody">
        <p v-if="draft.subtitle" class="dv-catalog-draft__subtitle">{{ draft.subtitle }}</p>
        <p v-if="draft.price" class="dv-catalog-draft__price">${{ draft.price }}</p>
        <p v-else class="dv-catalog-draft__price dv-catalog-draft__missing">No price yet</p>
      </template>
    </template>
    <template v-else-if="selectable" #head>
      <p class="dv-catalog-draft__overwrites">{{ overwrites }}</p>
    </template>

    <!-- Create -->
    <template v-if="showBody && !isDiff" #default>
      <div class="dv-catalog-draft__body">
        <div v-for="option in draft.options ?? []" :key="option.name" class="dv-catalog-draft__option">
          <span :id="`${uid}-${option.name}`" class="dv-catalog-draft__label">{{ option.name }}</span>
          <ul class="dv-catalog-draft__values" :aria-labelledby="`${uid}-${option.name}`">
            <li v-for="value in option.values" :key="value" class="dv-catalog-draft__value">
              <span v-if="swatch(value)" class="dv-catalog-draft__swatch" :style="{ background: swatch(value) }" aria-hidden="true" />
              {{ value }}
            </li>
          </ul>
        </div>

        <div v-if="draft.description" class="dv-catalog-draft__block">
          <p class="dv-catalog-draft__prose" :class="{ 'is-clamped': !descriptionOpen }">{{ draft.description }}</p>
          <button
            v-if="isLong(draft.description)"
            type="button"
            class="dv-catalog-draft__link"
            :aria-expanded="descriptionOpen"
            @click="descriptionOpen = !descriptionOpen"
          >
            {{ descriptionOpen ? 'Show less' : 'Show all' }}
          </button>
        </div>

        <dl v-if="filed.length" class="dv-catalog-draft__filed">
          <div v-for="fact in filed" :key="fact.label">
            <dt>{{ fact.label }}</dt>
            <dd :class="{ 'dv-catalog-draft__missing': !fact.value }">{{ fact.value || 'None yet' }}</dd>
          </div>
        </dl>

        <p v-for="note in notes" :key="note" class="dv-catalog-draft__note">{{ note }}</p>
      </div>

      <!-- The search listing says the name and the description again: it waits behind its line. -->
      <template v-if="hasSeo">
        <MpListRow
          class="dv-catalog-draft__fold"
          title="Search listing"
          clickable
          :aria-expanded="listingOpen"
          :aria-controls="`${uid}-listing`"
          @click="toggleListing"
        >
          <template #trailing>
            <v-icon size="16" aria-hidden="true">{{ listingOpen ? 'chevron-up' : 'chevron-down' }}</v-icon>
          </template>
        </MpListRow>
        <div v-show="listingOpen" :id="`${uid}-listing`" ref="listing" class="dv-catalog-draft__listing">
          <span class="dv-catalog-draft__listing-title">{{ draft.seoTitle }}</span>
          <span class="dv-catalog-draft__listing-url">/products/{{ draft.handle || 'product-handle' }}</span>
          <span>{{ draft.seoMetaDescription }}</span>
        </div>
      </template>
    </template>

    <!-- Enrich and field: what it says now, then what it would say. -->
    <template v-else-if="showBody" #default>
      <MpListRow v-for="key in keys" :key="key" variant="divided" class="dv-catalog-draft__diff">
        <template v-if="selectable" #lead>
          <v-checkbox-btn
            :id="`${uid}-${key}`"
            v-model="selected"
            :value="key"
            density="compact"
            :aria-label="`Apply ${CATALOG_FIELD_LABELS[key]}`"
          />
        </template>
        <!-- One field asked for: the message has named it. -->
        <span v-if="keys.length > 1 || mode === 'enrich'" class="dv-catalog-draft__diff-head">
          <component :is="selectable ? 'label' : 'span'" :for="selectable ? `${uid}-${key}` : undefined" class="dv-catalog-draft__field">{{ CATALOG_FIELD_LABELS[key] }}</component>
          <span v-if="skipped(key)" class="dv-catalog-draft__label">Not applied</span>
          <span v-else-if="counter(key)" class="dv-catalog-draft__label dv-catalog-draft__count">{{ counter(key) }}</span>
        </span>
        <span class="dv-catalog-draft__compare" :class="{ 'dv-catalog-draft__compare--both': now(key) }">
          <span v-if="now(key)" class="dv-catalog-draft__side dv-catalog-draft__side--now">
            <span class="dv-catalog-draft__label">Now</span>
            <span class="dv-catalog-draft__prose" :class="{ 'is-clamped': key === 'description' && !descriptionOpen }">{{ now(key) }}</span>
          </span>
          <span class="dv-catalog-draft__side" :class="{ 'dv-catalog-draft__side--skipped': skipped(key) }">
            <span v-if="now(key)" class="dv-catalog-draft__label">{{ key === 'categories' ? 'Adds' : 'New' }}</span>
            <span class="dv-catalog-draft__prose" :class="{ 'is-clamped': key === 'description' && !descriptionOpen }">{{ suggestion(key) }}</span>
          </span>
        </span>
        <button
          v-if="key === 'description' && (isLong(draft.description) || isLong(current?.description))"
          type="button"
          class="dv-catalog-draft__link"
          :aria-expanded="descriptionOpen"
          @click="descriptionOpen = !descriptionOpen"
        >
          {{ descriptionOpen ? 'Show less' : 'Show all' }}
        </button>
      </MpListRow>
      <p v-for="note in notes" :key="note" class="dv-catalog-draft__note dv-catalog-draft__note--diff">{{ note }}</p>
    </template>

    <template #actions>
      <template v-if="isOpen">
        <v-btn color="primary" variant="flat" size="small" :loading="busy" :disabled="!selected.length" @click="emit('apply', [...selected])">
          {{ applyLabel }}
        </v-btn>
        <v-btn variant="text" size="small" :disabled="busy" @click="emit('discard')">Discard</v-btn>
        <span class="dv-catalog-draft__cost">{{ CREDITS_PER_ACTION }} credits</span>
        <p class="dv-catalog-draft__note dv-catalog-draft__promise">Nothing saves until you {{ commitPhrase }}.</p>
      </template>
      <button v-else type="button" class="dv-catalog-draft__link" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? 'Hide draft' : 'Show draft' }}
      </button>
    </template>
  </DvAnswerCard>
</template>

<style scoped lang="scss">
/* clip, not the card's own hidden: `hidden` makes a scroll container, which would trap the sticky
   buttons inside the card instead of the drawer's scroll body. */
.v-card.dv-catalog-draft {
  overflow: clip;
  container-type: inline-size;
}

/* The buttons stay in reach. The host scroll body publishes its bottom padding, so they meet its edge
   instead of leaving a strip of scrolled content under them. */
.dv-catalog-draft :deep(.dv-answer__foot) {
  position: sticky;
  bottom: var(--dv-sticky-bottom, 0px);
  z-index: 1;
  row-gap: var(--mp-space-4);
  background: rgb(var(--v-theme-surface));
}

/* Suggestions out of play are one line, under no head. */
.dv-catalog-draft--bare :deep(.dv-answer__foot) {
  padding-top: var(--mp-space-14);
}

.dv-catalog-draft__title {
  margin: 0;
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  overflow-wrap: anywhere;
}

.dv-catalog-draft__subtitle {
  margin: var(--mp-space-2) 0 0;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
}

.dv-catalog-draft__price {
  margin: var(--mp-space-8) 0 0;
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  font-variant-numeric: tabular-nums;
}

/* Left out by the merchant, so left out here. */
.dv-catalog-draft__price.dv-catalog-draft__missing,
.dv-catalog-draft__filed .dv-catalog-draft__missing {
  font-weight: var(--mp-fontWeight-regular);
  color: var(--on-surface-muted);
}

.dv-catalog-draft__price.dv-catalog-draft__missing {
  font-size: var(--mp-fontSize-14);
}

.dv-catalog-draft__overwrites {
  margin: 0;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
}

.dv-catalog-draft__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-14);
  padding: 0 var(--mp-space-16) var(--mp-space-14);
}

.dv-catalog-draft__label {
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-compact);
  color: var(--on-surface-muted);
}

.dv-catalog-draft__option {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
}

.dv-catalog-draft__option + .dv-catalog-draft__option {
  margin-top: calc(-1 * var(--mp-space-4));
}

.dv-catalog-draft__values {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dv-catalog-draft__value {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-6);
  min-width: var(--mp-space-32);
  height: var(--mp-component-chip-height-md);
  padding-inline: var(--mp-component-chip-paddingInline);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-chip-radius);
  font-size: var(--mp-fontSize-12);
}

.dv-catalog-draft__swatch {
  width: var(--mp-space-12);
  height: var(--mp-space-12);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-full);
}

.dv-catalog-draft__block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-4);
}

.dv-catalog-draft__prose {
  margin: 0;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-normal);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

/* Clamped, the paragraphs run on: a blank line between two of them left "…" on a line of its own. */
.dv-catalog-draft__prose.is-clamped {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: normal;
}

/* Where it is filed, as one quiet run of names and values. */
.dv-catalog-draft__filed {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-16);
  margin: 0;
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-compact);
}

.dv-catalog-draft__filed > div {
  display: flex;
  gap: var(--mp-space-6);
  min-width: 0;
}

.dv-catalog-draft__filed dt {
  flex: none;
  color: var(--on-surface-muted);
}

.dv-catalog-draft__filed dd {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
}

.dv-catalog-draft__note {
  margin: 0;
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-compact);
  color: var(--on-surface-muted);
}

.dv-catalog-draft__note--diff {
  padding: 0 var(--mp-space-16) var(--mp-space-12);
}

/* The line that opens the search listing, edge to edge. */
.dv-catalog-draft__fold.mp-list-row {
  width: 100%;
  margin-inline: 0;
  border-top: 1px solid var(--border-default);
  border-radius: 0;
}

.dv-catalog-draft__listing {
  /* Clear of the buttons' band. */
  scroll-margin-block-end: calc(var(--mp-component-control-height) + var(--mp-space-64));
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
  padding: var(--mp-space-8) var(--mp-space-16) var(--mp-space-14);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-compact);
  overflow-wrap: anywhere;
}

.dv-catalog-draft__listing-title {
  font-size: var(--mp-fontSize-14);
  color: rgb(var(--v-theme-primary));
}

.dv-catalog-draft__listing-url {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.dv-catalog-draft__link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-component-field-labelHeight);
  color: rgb(var(--v-theme-primary));
  cursor: pointer;
}

.dv-catalog-draft__link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: var(--mp-radius-4);
}

/* Rows of the comparison: the checkbox lines up with the field's name, not the row's middle. */
.dv-catalog-draft__diff.mp-list-row {
  align-items: flex-start;
  padding-block: var(--mp-space-12);
}

.dv-catalog-draft__diff :deep(.mp-list-row__lead) {
  margin-top: calc((var(--mp-component-field-labelHeight) - var(--mp-space-28)) / 2);
}

.dv-catalog-draft__diff :deep(.mp-list-row__body) {
  align-items: stretch;
  gap: var(--mp-space-4);
}

.dv-catalog-draft__diff .dv-catalog-draft__link {
  align-self: flex-start;
}

.dv-catalog-draft__diff-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mp-space-8);
}

.dv-catalog-draft__field {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-component-field-labelHeight);
}

label.dv-catalog-draft__field {
  cursor: pointer;
}

.dv-catalog-draft__count {
  font-variant-numeric: tabular-nums;
}

.dv-catalog-draft__compare,
.dv-catalog-draft__side {
  display: grid;
  min-width: 0;
}

.dv-catalog-draft__compare {
  gap: var(--mp-space-8) var(--mp-space-24);
}

.dv-catalog-draft__side {
  align-content: start;
}

.dv-catalog-draft__side--now,
.dv-catalog-draft__side--skipped {
  color: var(--on-surface-muted);
}

/* Room for it: now and new side by side. */
@container (min-width: #{$mp-layout-tableColumnsSm}) {
  .dv-catalog-draft__compare--both {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.dv-catalog-draft__cost {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
  white-space: nowrap;
}

.dv-catalog-draft__promise {
  flex-basis: 100%;
}
</style>
