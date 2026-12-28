<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import DvAnswerCard from './DvAnswerCard.vue'
import DvProductPicture from './DvProductPicture.vue'
import type { JobAct, JobCardProps, JobItem } from '@/davinci/jobs/card'

/**
 * DvJobCard — a job Da Vinci does in the account, before and after: what it found or what will change, and
 * the one button: an order with its products, several orders or products to pick from, a coupon, a refund with
 * the amount to give back, a new price, stock before and after, a draft order, two campaigns side by side, a text
 * message as a phone shows it, support tickets and the reply to one. "Confirm" jobs happen when it is pressed, and can be undone here where the app can undo;
 * the others open the page that finishes them, with the form filled in. Nothing happens before the press.
 */
const props = defineProps<JobCardProps>()

const emit = defineEmits<{
  /** Do what the card says. */
  confirm: []
  /** Go to the page that shows or finishes it. */
  open: [act: JobAct]
  undo: []
}>()

const CLOSED = 'This was not confirmed. Ask again for up-to-date details.'
const outcome = computed(() => (props.state === 'closed' ? CLOSED : props.result))
const isUndone = computed(() => props.state === 'undone')

// Undo comes up where Confirm was, and a row can: the second click of a double-click took back what the first had
// just done, or left for the order on that row.
const SECOND_CLICK_MS = 700
let pressedAt = -SECOND_CLICK_MS
const isSecondClick = () => performance.now() - pressedAt < SECOND_CLICK_MS
/** Enter held down presses a button again and again: once is meant. */
const holdOnce = (event: KeyboardEvent) => { if (event.repeat) event.preventDefault() }

const undoButton = ref<{ $el: HTMLElement } | null>(null)
function press(event: MouseEvent) {
  if (props.button?.does === 'open') return emit('open', props.button.act)
  pressedAt = performance.now()
  emit('confirm')
  // What it did, and Undo, are at the foot: the rows can have grown and pushed them out of sight.
  void nextTick(() => {
    const undo = undoButton.value?.$el
    if (event.detail === 0) undo?.focus({ preventScroll: true }) // by keyboard
    undo?.scrollIntoView({ block: 'nearest' })
    // The voice page makes room for its "More below" once the card has grown.
    window.setTimeout(() => undo?.scrollIntoView({ block: 'nearest' }), 250)
  })
}
function openRow(act: JobAct) {
  if (!isSecondClick()) emit('open', act)
}

/** The row is one button: it is named by what it does, then what it says. */
const itemName = (item: JobItem) => [item.act.kind === 'answer' ? `Choose ${item.title}` : `Open ${item.title}`, item.figure, ...item.statuses.map(({ status }) => status), item.subtitle].filter(Boolean).join(', ')

function undoIt() {
  if (isSecondClick()) return
  pressedAt = performance.now()
  emit('undo')
}
</script>

<template>
  <DvAnswerCard
    class="dv-job-card"
    :class="{ 'dv-job-card--coupon': coupon, 'dv-job-card--undone': state === 'undone', 'dv-job-card--linked': state === 'done' && link }"
    :title="coupon ? undefined : title"
    :aria-label="title"
    :meta="coupon ? undefined : subtitle"
    :flush="!!items?.length"
    :outcome="outcome"
  >
    <template v-if="total" #trailing>
      <span class="dv-job-card__total"><span class="d-sr-only">Total </span>{{ total }}</span>
    </template>

    <template v-if="coupon || figure || statuses?.length || products?.length || message || bubbles?.length || compare || rows?.length || items?.length" #default>
      <div v-if="coupon" class="dv-job-card__coupon">
        <div class="dv-job-card__offer">
          <div class="dv-job-card__off">
            <span class="dv-job-card__big">{{ coupon.off }}</span>
            <MpStatusChip v-for="entry in statuses" :key="entry.type" :status="entry.status" :type="entry.type" size="sm" />
          </div>
          <div>{{ coupon.of }}</div>
        </div>
        <div class="dv-job-card__code"><span class="d-sr-only">Code </span>{{ coupon.code }}</div>
      </div>
      <p v-if="coupon" class="dv-job-card__terms">
        <!-- Once it is made, the line at the foot says until when. -->
        <template v-if="state !== 'done'">{{ coupon.runs }}<br></template>
        {{ coupon.where }} · {{ coupon.uses }}
      </p>


      <p v-if="figure && !figure.was" class="dv-job-card__figure"><span class="dv-job-card__big">{{ figure.value }}</span> {{ figure.note }}</p>

      <div v-if="!coupon && statuses?.length" class="dv-job-card__statuses">
        <span v-for="entry in statuses" :key="entry.type" class="dv-job-card__status">
          <template v-if="entry.label">{{ entry.label }}</template>
          <MpStatusChip :status="entry.status" :type="entry.type" size="sm" />
        </span>
      </div>

      <div v-if="products?.length" class="dv-job-card__products">
        <MpListRow v-for="(product, i) in products" :key="i" density="compact" :title="product.name" :subtitle="product.variant" class="dv-job-card__product">
          <template #lead><DvProductPicture :product-id="product.productId" :sku="product.sku" :variant-title="product.variantTitle" /></template>
          <template v-if="product.qty" #trailing><span class="dv-job-card__qty"><span class="d-sr-only">Quantity </span><span aria-hidden="true">× </span>{{ product.qty }}</span></template>
        </MpListRow>
        <div v-if="more" class="dv-job-card__more">and {{ more }} more</div>
      </div>

      <!-- A new price stands under the product it is for. Taken back, the one before it counts again. -->
      <p v-if="figure?.was" class="dv-job-card__figure dv-job-card__figure--new">
        <span class="dv-job-card__big">{{ isUndone ? figure.was : figure.value }}</span>
        <span><span class="d-sr-only">instead of </span><s class="dv-job-card__was">{{ isUndone ? figure.value : figure.was }}</s></span>
        <span v-if="!isUndone">{{ figure.note }}</span>
      </p>

      <MpChatBubble v-if="message" class="dv-job-card__message"><span class="d-sr-only">{{ isReply ? 'The reply: ' : 'The text message: ' }}</span>{{ message }}</MpChatBubble>
      <!-- What the customer wrote last, and what the team answered. -->
      <MpChatBubble v-for="(bubble, i) in bubbles" :key="`bubble-${i}`" :author="bubble.author" :time="bubble.time" class="dv-job-card__message">{{ bubble.body }}</MpChatBubble>

      <table v-if="compare" class="dv-job-card__compare">
        <thead>
          <tr>
            <td></td>
            <th v-for="(column, i) in compare.columns" :key="i" scope="col">
              <button type="button" class="mp-link dv-job-card__compared" @click="openRow(column.act)"><span class="d-sr-only">Open </span>{{ column.title }}</button>
              <span class="dv-job-card__when">{{ column.subtitle }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in compare.rows" :key="row.label">
            <th scope="row">{{ row.label }}</th>
            <td v-for="(value, i) in row.values" :key="i" :class="{ 'dv-job-card__best': row.best === i }">{{ value }}<span v-if="row.best === i" class="d-sr-only">, better</span></td>
          </tr>
        </tbody>
      </table>

      <dl v-if="rows?.length" class="mp-label-value mp-label-value--inline dv-job-card__rows" :class="{ 'dv-job-card__rows--inset': items?.length }">
        <div v-for="row in rows" :key="row.label">
          <dt>{{ row.label }}</dt>
          <dd>
            <template v-if="row.was !== undefined"><span class="d-sr-only">from </span><s class="dv-job-card__was">{{ isUndone ? row.value : row.was }}</s> <v-icon size="12" class="dv-job-card__to">arrow-right</v-icon><span class="d-sr-only"> to </span> <span class="dv-job-card__new">{{ isUndone ? row.was : row.value }}</span></template>
            <template v-else>{{ row.value }}</template>
          </dd>
        </div>
      </dl>

      <MpListRow
        v-for="item in items"
        :key="item.id"
        variant="divided"
        clickable
        class="dv-job-card__item"
        :title="item.title"
        :subtitle="item.subtitle || undefined"
        :aria-label="itemName(item)"
        @keydown.enter="holdOnce"
        @click="openRow(item.act)"
      >
        <template v-if="item.picture" #lead><DvProductPicture v-bind="item.picture" /></template>
        <template #trailing>
          <span class="dv-job-card__item-end">
            <span v-if="item.figure" class="dv-job-card__item-figure">{{ item.figure }}</span>
            <MpStatusChip v-for="entry in item.statuses" :key="entry.type" :status="entry.status" :type="entry.type" size="sm" />
          </span>
          <v-icon size="16">chevron-right</v-icon>
        </template>
      </MpListRow>
    </template>

    <template v-if="(state === 'open' && button) || (state === 'done' && (undo || link))" #actions>
      <v-btn v-if="state === 'open' && button" color="primary" variant="flat" size="small" class="text-none" @keydown.enter="holdOnce" @click="press">{{ button.label }}</v-btn>
      <template v-else>
        <v-btn v-if="link" variant="outlined" size="small" class="text-none" @keydown.enter="holdOnce" @click="openRow(link.act)">{{ link.label }}</v-btn>
        <v-btn v-if="undo" ref="undoButton" variant="text" size="small" prepend-icon="undo-2" class="text-none" @keydown.enter="holdOnce" @click="undoIt">Undo</v-btn>
      </template>
    </template>
  </DvAnswerCard>
</template>

<style scoped>
.dv-job-card {
  container-type: inline-size;
}

/* On the narrowest phones the picture gives way, so that an order's number stays whole. */
@container (max-width: 260px) {
  .dv-job-card__item :deep(.mp-list-row__lead) {
    display: none;
  }
}

.dv-job-card :deep(.dv-answer__foot) .v-btn {
  scroll-margin-block: var(--mp-space-48);
}

.dv-job-card__total,
.dv-job-card__item-figure {
  display: block;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface);
  white-space: nowrap;
}

/* Two buttons stand on a line of their own, under what happened. */
.dv-job-card--linked :deep(.dv-answer__outcome) {
  flex-basis: 100%;
}

/* The figure the job is about: an amount to give back, a discount, a new price. */
.dv-job-card__big {
  font-size: var(--mp-fontSize-28);
  font-weight: var(--mp-fontWeight-bold);
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--mp-letterSpacing-tight);
  line-height: var(--mp-lineHeight-tight);
  color: var(--on-surface);
}

.dv-job-card__figure,
.dv-job-card__terms,
.dv-job-card__offer,
.dv-job-card__more,
.dv-job-card__status {
  margin: 0;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-compact);
  color: var(--on-surface-muted);
}

/* ── A coupon ── */
.dv-job-card--coupon :deep(.dv-answer__body) {
  padding-top: var(--mp-space-14);
}

.dv-job-card__off {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-8);
}

.dv-job-card__coupon {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-12) var(--mp-space-28);
}

.dv-job-card__code {
  padding: var(--mp-space-8) var(--mp-space-14);
  border: 1px dashed var(--border-strong);
  border-radius: var(--mp-radius-8);
  font-family: var(--mp-fontFamily-mono);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-wide);
  overflow-wrap: anywhere;
}

.dv-job-card__terms {
  margin-top: var(--mp-space-12);
}

/* Taken back: what it was, crossed out. A price before and after says so itself. */
.dv-job-card--undone .dv-job-card__figure:not(.dv-job-card__figure--new) .dv-job-card__big,
.dv-job-card--undone .dv-job-card__off .dv-job-card__big,
.dv-job-card--undone .dv-job-card__code {
  color: var(--on-surface-muted);
  text-decoration: line-through;
}

/* ── An order ── */
/* Under the names, past the picture and the row's gap. */
.dv-job-card__more {
  padding-inline-start: calc(var(--mp-space-40) + var(--mp-component-listItem-gap));
}

.dv-job-card__statuses {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6) var(--mp-space-14);
}

.dv-job-card__status {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
}

.dv-job-card__figure + .dv-job-card__statuses,
.dv-job-card__statuses + .dv-job-card__products,
.dv-job-card__statuses + .dv-job-card__message,
.dv-job-card__statuses + .dv-job-card__rows,
.dv-job-card__products + .dv-job-card__rows {
  margin-top: var(--mp-space-10);
}

.dv-job-card__product :deep(.mp-list-row__title) {
  white-space: normal;
}

.dv-job-card__qty {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.dv-job-card__rows {
  row-gap: var(--mp-space-4);
}

/* Above rows that run from edge to edge, these keep the card's inset. */
.dv-job-card__rows--inset {
  padding: 0 var(--mp-space-16) var(--mp-space-10);
}

.dv-job-card__rows dd {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
}

.dv-job-card__was,
.dv-job-card__to {
  color: var(--on-surface-muted);
}

.dv-job-card__new {
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-job-card__figure--new {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--mp-space-2) var(--mp-space-8);
  margin-top: var(--mp-space-10);
}

.dv-job-card__figure + .dv-job-card__rows,
.dv-job-card__message + .dv-job-card__message {
  margin-top: var(--mp-space-10);
}

.dv-job-card__message + .dv-job-card__rows {
  margin-top: var(--mp-space-10);
}

/* ── Two side by side ── */
/* The labels take what they need, and the two share the rest. */
.dv-job-card__compare {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-compact);
}
.dv-job-card__compare :is(th, td) {
  padding: var(--mp-space-6) 0 var(--mp-space-6) var(--mp-space-8);
  border-top: 1px solid var(--border-subtle);
  text-align: end;
  vertical-align: top;
  font-weight: var(--mp-fontWeight-regular);
  font-variant-numeric: tabular-nums;
  color: var(--on-surface);
}
.dv-job-card__compare :is(th, td):first-child {
  padding-inline-start: 0;
  text-align: start;
  white-space: nowrap;
  color: var(--on-surface-muted);
}
.dv-job-card__compare thead :is(th, td) {
  padding-top: 0;
  border-top: 0;
}
.dv-job-card__compare thead th {
  width: 50%;
  font-size: var(--mp-fontSize-12);
}
.dv-job-card__compared {
  text-align: end;
  font-weight: var(--mp-fontWeight-semibold);
  hyphens: auto;
  overflow-wrap: anywhere;
}
.dv-job-card__when {
  display: block;
  margin-top: var(--mp-space-2);
  color: var(--on-surface-muted);
}
.dv-job-card__compare .dv-job-card__best {
  font-weight: var(--mp-fontWeight-bold);
}

/* ── Several to pick from: rows from edge to edge ── */
.mp-list-row.dv-job-card__item {
  gap: var(--mp-space-10);
}

.dv-job-card__item :deep(.mp-list-row__title) {
  font-size: var(--mp-fontSize-14);
  white-space: normal;
}

.dv-job-card__item :deep(.mp-list-row__trailing) {
  gap: var(--mp-space-6);
}

.dv-job-card__item-end {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mp-space-2);
}
</style>
