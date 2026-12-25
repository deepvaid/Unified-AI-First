<script setup lang="ts">
import { computed, useId } from 'vue'
import { featureLines } from '@/storeMaker/featureReplies'
import { STAGES, hasDraft, stageState, type Stage, type StageState, type StoreBrief } from '@/storeMaker/brief'
import MpStatusChip from '@/components/MpStatusChip.vue'
import DvBrandCard from './DvBrandCard.vue'
import DvStoreCatalog from './DvStoreCatalog.vue'

/**
 * DvStoreBrief — "Your brief": what Da Vinci knows about the store so far, as three steps. It
 * stays beside the conversation and fills in as the merchant answers: first the facts, then the
 * brand itself.
 */
const props = defineProps<{
  brief: StoreBrief
  /** The heading is said, not drawn: the row that opens the panel on a phone already shows it. */
  hideTitle?: boolean
  /** The products open to be changed. */
  editable?: boolean
}>()
const emit = defineEmits<{
  /** "Brand book", once there is a brand. */
  openBook: []
  /** A product in the catalog was pressed. */
  editProduct: [id: string]
}>()

const titleId = useId()
const TITLES: Readonly<Record<Stage, string>> = { brand: 'Brand', catalog: 'Catalog', store: 'Store' }
const WAITING: Readonly<Record<Exclude<Stage, 'brand'>, string>> = {
  catalog: 'Your products, with photos and prices.',
  store: 'Built from your brand and your catalog.',
}
const STATUS: Readonly<Record<StageState, string>> = { done: 'Completed', now: 'In progress', later: '' }

const steps = computed(() => STAGES.map((stage, index) => ({ stage, number: index + 1, title: TITLES[stage], state: stageState(props.brief, stage) })))
/** What the store does beyond selling: bookings, subscriptions, business accounts. */
const does = computed(() => featureLines(props.brief.features, props.brief.catalog, props.brief.currency))
/** What the merchant has said, while there is no brand to show for it yet. */
const facts = computed(() => [
  { label: 'Name', value: props.brief.name },
  { label: 'Sells', value: props.brief.product && props.brief.product.charAt(0).toUpperCase() + props.brief.product.slice(1) },
  { label: 'For', value: props.brief.audience },
].filter((fact): fact is { label: string; value: string } => !!fact.value))
</script>

<template>
  <section class="dv-store-brief" :aria-labelledby="titleId">
    <h2 :id="titleId" :class="hideTitle ? 'd-sr-only' : 'dv-store-brief__title'">Your brief</h2>
    <ol class="dv-store-brief__steps">
      <li v-for="step in steps" :key="step.stage" class="dv-store-brief__step" :class="`dv-store-brief__step--${step.state}`" :aria-current="step.state === 'now' ? 'step' : undefined">
        <span class="dv-store-brief__mark" aria-hidden="true">
          <v-icon v-if="step.state === 'done'" size="14">check</v-icon>
          <template v-else>{{ step.number }}</template>
        </span>
        <div class="dv-store-brief__body">
          <div class="dv-store-brief__head">
            <h3>{{ step.title }}</h3>
            <MpStatusChip v-if="STATUS[step.state]" :status="STATUS[step.state]" size="sm" />
          </div>

          <template v-if="step.stage === 'brand'">
            <template v-if="brief.brand">
              <DvBrandCard :brand="brief.brand" size="sm" />
              <v-btn variant="text" size="small" prepend-icon="book-open" class="dv-store-brief__book" @click="emit('openBook')">Brand book</v-btn>
            </template>
            <dl v-else-if="facts.length" class="dv-store-brief__facts">
              <div v-for="fact in facts" :key="fact.label">
                <dt>{{ fact.label }}</dt>
                <dd>{{ fact.value }}</dd>
              </div>
            </dl>
            <!-- Once there is a catalog, the photos are on its products. -->
            <ul v-if="brief.photos.length && !brief.catalog.length" class="dv-store-brief__photos" aria-label="Your photos">
              <li v-for="photo in brief.photos" :key="photo.id"><img :src="photo.url" :alt="photo.name"></li>
            </ul>
          </template>
          <DvStoreCatalog v-else-if="step.stage === 'catalog' && step.state !== 'later' && brief.catalog.length && brief.brand" size="sm" :items="brief.catalog" :photos="brief.photos" :brand="brief.brand" :currency="brief.currency" :editable="editable" @edit="emit('editProduct', $event)" />
          <p v-else class="dv-store-brief__waiting">{{ step.stage === 'store' && brief.store ? (step.state === 'done' ? (hasDraft(brief) ? 'Open to shoppers, with changes they see when you publish.' : 'Open to shoppers.') : 'Made from your brand and your catalog. Not open yet.') : WAITING[step.stage] }}</p>
          <dl v-if="step.stage === 'store' && does.length" class="dv-store-brief__facts dv-store-brief__does">
            <div v-for="line in does" :key="line.feature">
              <dt>{{ line.label }}</dt>
              <dd>{{ line.value }}</dd>
            </div>
          </dl>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.dv-store-brief {
  padding: var(--mp-component-card-padding);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dv-store-brief__title {
  margin: 0 0 var(--mp-space-16);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-normal);
}

.dv-store-brief__steps {
  margin: 0;
  padding: 0;
  list-style: none;
}

.dv-store-brief__step {
  position: relative;
  display: grid;
  grid-template-columns: var(--mp-space-24) minmax(0, 1fr);
  gap: var(--mp-space-12);
  padding-bottom: var(--mp-space-24);
}

.dv-store-brief__step:last-child {
  padding-bottom: 0;
}

/* The line that ties the three steps together, from one mark to the next. */
.dv-store-brief__step:not(:last-child)::before {
  content: '';
  position: absolute;
  top: var(--mp-space-28);
  bottom: var(--mp-space-4);
  left: calc(var(--mp-space-12) - 1px);
  width: 2px;
  background: var(--border-default);
}

.dv-store-brief__step--done:not(:last-child)::before {
  background: var(--pos);
}

.dv-store-brief__mark {
  display: grid;
  place-items: center;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border: 1px solid var(--border-strong);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-store-brief__step--now .dv-store-brief__mark {
  border-color: var(--on-surface);
  background: var(--on-surface);
  color: var(--surface-primary);
}

.dv-store-brief__step--done .dv-store-brief__mark {
  border-color: var(--pos);
  background: var(--pos);
  color: var(--on-pos);
}

.dv-store-brief__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-10);
  min-width: 0;
}

.dv-store-brief__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
  min-height: var(--mp-space-24);
}

.dv-store-brief__head h3 {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-normal);
}

.dv-store-brief__waiting {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-normal);
}

.dv-store-brief__facts {
  display: grid;
  gap: var(--mp-space-8);
  margin: 0;
}

.dv-store-brief__does {
  margin-top: var(--mp-space-12);
}

.dv-store-brief__facts dt {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
}

.dv-store-brief__facts dd {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  line-height: var(--mp-lineHeight-normal);
  overflow-wrap: anywhere;
}

.dv-store-brief__photos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dv-store-brief__photos img {
  display: block;
  width: var(--mp-space-48);
  height: var(--mp-space-48);
  border-radius: var(--mp-radius-8);
  object-fit: cover;
}

.dv-store-brief__book {
  align-self: flex-start;
  margin-left: calc(-1 * var(--mp-space-8));
}
</style>
