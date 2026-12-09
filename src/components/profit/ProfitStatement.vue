<script setup lang="ts">
import { computed } from 'vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { formatCurrency } from '@/utils/formatCurrency'
import { shareOf, type LineKey, type Provenance, type Statement, type StatementLine } from '@/profit/statement'

/**
 * ProfitStatement — from revenue to net income, one line at a time, for the whole business or for one
 * sales channel or store. Every line says where its figure comes from (counted from the account's data,
 * estimated, typed in, or still needed), draws its step of the waterfall, shows its amount and its
 * share of net revenue, and offers one thing to do: see the working, improve an estimate, or give what
 * is missing.
 */
const props = defineProps<{
  statement: Statement
  /** Whose statement it is: "Whole business", "Amazon", "SoHo Flagship". */
  title: string
  /** The period in words: "9 Nov – 8 Dec 2026". */
  period: string
}>()

const emit = defineEmits<{
  /** The line whose button was pressed. */
  act: [key: LineKey]
}>()

const OVERHEADS: readonly LineKey[] = ['operating', 'tax']
const TONE: Record<Provenance, string | undefined> = { data: 'success', estimated: 'warning', entered: 'info', needed: undefined }
const ACTION = { view: 'View', refine: 'Refine', add: 'Add' } as const

/** A minus sign, not a hyphen, and a dash for what is not known yet. */
function money(amount: number | null): string {
  if (amount === null) return '—'
  return amount < 0 ? `−${formatCurrency(-amount)}` : formatCurrency(amount)
}

interface Row {
  line: StatementLine
  /** Where the line's step sits on the waterfall, in percent of revenue. Null: nothing to draw. */
  bar: { left: string; width: string } | null
}

/** Each cost steps down from where the line above it ended. */
function steps(lines: readonly StatementLine[], from: number): Row[] {
  const scale = Math.max(props.statement.revenue, 1)
  const percent = (amount: number) => `${Math.max(0, Math.min(100, (amount / scale) * 100))}%`
  let running = from
  return lines.map((line) => {
    if (line.amount === null) return { line, bar: null }
    if (line.key === 'revenue') return { line, bar: { left: '0%', width: percent(line.amount) } }
    const end = running
    running += line.amount
    return { line, bar: { left: percent(Math.max(0, running)), width: percent(end - Math.max(0, running)) } }
  })
}

const sold = computed(() => steps(props.statement.lines.filter((line) => !OVERHEADS.includes(line.key)), props.statement.revenue))
const overheads = computed(() => steps(props.statement.lines.filter((line) => OVERHEADS.includes(line.key)), props.statement.contribution))
const whole = computed(() => overheads.value.length > 0)

const total = (amount: number) => `${Math.max(0, Math.min(100, (amount / Math.max(props.statement.revenue, 1)) * 100))}%`

/**
 * An amount as a share of net revenue: "60.0%". A cost reads as its size, since its amount already
 * carries the minus; a total keeps its sign, so a loss shows as one.
 */
function share(amount: number | null, signed = false): string {
  const part = shareOf(props.statement, amount)
  if (part === null) return '—'
  const size = `${(Math.abs(part) * 100).toFixed(1)}%`
  return signed && part < 0 ? `−${size}` : size
}

/** One segment per line: confirmed first, then estimated, then needed. */
const segments = computed(() => {
  const { confirmed, estimated, needed } = props.statement.progress
  return [...Array(confirmed).fill('confirmed'), ...Array(estimated).fill('estimated'), ...Array(needed).fill('needed')] as string[]
})
const progressLabel = computed(() => {
  const { total: lines, confirmed, estimated, needed } = props.statement.progress
  return [`${confirmed} of ${lines} lines confirmed`, estimated ? `${estimated} estimated` : '', needed ? `${needed} needed` : ''].filter(Boolean).join(' · ')
})
</script>

<template>
  <v-card flat border rounded="lg" class="profit-statement">
    <div class="profit-statement__head">
      <MpSectionHeader :title="title" :description="`From revenue to ${whole ? 'net income' : 'contribution profit'} · ${period}`" />
      <div class="profit-statement__progress">
        <span class="profit-statement__progress-label">{{ progressLabel }}</span>
        <span class="profit-statement__segments" aria-hidden="true">
          <span v-for="(kind, i) in segments" :key="i" class="profit-statement__segment" :class="`profit-statement__segment--${kind}`" />
        </span>
      </div>
    </div>

    <div class="profit-statement__rows">
      <!-- Names the two figure columns; each share also says what it is a share of, for a screen reader and a phone. -->
      <div class="ps-row ps-row--head" aria-hidden="true">
        <div />
        <div />
        <div class="ps-row__figures">
          <div class="ps-row__heading">Amount</div>
          <div class="ps-row__heading">% of revenue</div>
        </div>
        <div />
      </div>

      <div v-for="row in sold" :key="row.line.key" class="ps-row">
        <div class="ps-row__label">
          <span class="ps-row__name">{{ row.line.label }}</span>
          <v-chip size="x-small" variant="tonal" :color="TONE[row.line.provenance]">{{ row.line.source }}</v-chip>
        </div>
        <div class="ps-row__track" aria-hidden="true">
          <div v-if="row.bar" class="ps-row__bar" :class="`ps-row__bar--${row.line.provenance}`" :style="row.bar" />
        </div>
        <div class="ps-row__figures">
          <div class="ps-row__amount num">{{ money(row.line.amount) }}</div>
          <div class="ps-row__share num">{{ share(row.line.amount) }}<span class="ps-row__of"> of revenue</span></div>
        </div>
        <v-btn size="small" variant="outlined" class="ps-row__action" :aria-label="`${ACTION[row.line.action]}: ${row.line.label}`" @click="emit('act', row.line.key)">
          {{ ACTION[row.line.action] }}
        </v-btn>
      </div>

      <div class="ps-row ps-row--total">
        <div class="ps-row__label"><span class="ps-row__name">Contribution profit</span></div>
        <div class="ps-row__track" aria-hidden="true">
          <div class="ps-row__bar ps-row__bar--total" :style="{ left: '0%', width: total(statement.contribution) }" />
        </div>
        <div class="ps-row__figures">
          <div class="ps-row__amount num">{{ money(statement.contribution) }}</div>
          <div class="ps-row__share num">{{ share(statement.contribution, true) }}<span class="ps-row__of"> of revenue</span></div>
        </div>
        <div />
      </div>

      <template v-if="whole">
        <div v-for="row in overheads" :key="row.line.key" class="ps-row" :class="{ 'ps-row--needed': row.line.provenance === 'needed' }">
          <div class="ps-row__label">
            <span class="ps-row__name">{{ row.line.label }}</span>
            <v-chip size="x-small" variant="tonal" :color="TONE[row.line.provenance]">{{ row.line.source }}</v-chip>
          </div>
          <div class="ps-row__track" :class="{ 'ps-row__track--needed': row.line.provenance === 'needed' }" aria-hidden="true">
            <span v-if="row.line.provenance === 'needed'" class="ps-row__empty">Not added yet</span>
            <div v-else-if="row.bar" class="ps-row__bar" :class="`ps-row__bar--${row.line.provenance}`" :style="row.bar" />
          </div>
          <div class="ps-row__figures">
            <div class="ps-row__amount num">{{ money(row.line.amount) }}</div>
            <div class="ps-row__share num">{{ share(row.line.amount) }}<span v-if="row.line.amount !== null" class="ps-row__of"> of revenue</span></div>
          </div>
          <v-btn
            size="small"
            :variant="row.line.action === 'add' ? 'flat' : 'outlined'"
            :color="row.line.action === 'add' ? 'primary' : undefined"
            :prepend-icon="row.line.action === 'add' ? 'plus' : undefined"
            class="ps-row__action"
            :aria-label="`${ACTION[row.line.action]}: ${row.line.label}`"
            @click="emit('act', row.line.key)"
          >
            {{ ACTION[row.line.action] }}
          </v-btn>
        </div>

        <div class="ps-row ps-row--total">
          <div class="ps-row__label"><span class="ps-row__name">Net income</span></div>
          <template v-if="statement.netIncome !== null">
            <div class="ps-row__track" aria-hidden="true">
              <div class="ps-row__bar ps-row__bar--total" :style="{ left: '0%', width: total(statement.netIncome) }" />
            </div>
            <div class="ps-row__figures">
              <div class="ps-row__amount num">{{ money(statement.netIncome) }}</div>
              <div class="ps-row__share num">{{ share(statement.netIncome, true) }}<span class="ps-row__of"> of revenue</span></div>
            </div>
            <div />
          </template>
          <template v-else>
            <div class="ps-row__waiting">Add {{ statement.missing }} more {{ statement.missing === 1 ? 'input' : 'inputs' }} to see net income</div>
            <div class="ps-row__figures">
              <div class="ps-row__amount num">—</div>
              <div class="ps-row__share num">—</div>
            </div>
            <div />
          </template>
        </div>
      </template>
    </div>

    <p v-if="!whole" class="profit-statement__shared">
      Operating costs and tax belong to the whole business, so one sales channel or store stops at contribution profit.
    </p>

    <ul class="profit-statement__legend" aria-label="Where each figure comes from">
      <li><span class="ps-swatch ps-swatch--data" aria-hidden="true" />From your data</li>
      <li><span class="ps-swatch ps-swatch--estimated" aria-hidden="true" />Estimated</li>
      <li><span class="ps-swatch ps-swatch--entered" aria-hidden="true" />Entered by you</li>
      <li><span class="ps-swatch ps-swatch--needed" aria-hidden="true" />Needed</li>
    </ul>
  </v-card>
</template>

<style scoped lang="scss">
.profit-statement {
  display: flex;
  flex-direction: column;
  /* The stripes of an estimated bar, shared by the bar and its legend swatch. */
  --ps-estimated: repeating-linear-gradient(
    135deg,
    var(--warn) 0 var(--mp-space-4),
    var(--warn-soft) var(--mp-space-4) var(--mp-space-8)
  );
}

.profit-statement__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mp-space-12) var(--mp-space-24);
  padding: var(--mp-component-card-padding);
}

.profit-statement__progress {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mp-space-6);
}

.profit-statement__progress-label {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.profit-statement__segments {
  display: flex;
  gap: var(--mp-space-4);
}

.profit-statement__segment {
  width: var(--mp-space-28);
  height: var(--mp-space-4);
  border-radius: var(--mp-radius-full);
  background: var(--surface-secondary);
}

.profit-statement__segment--confirmed {
  background: var(--pos);
}

.profit-statement__segment--estimated {
  background: var(--warn);
}

/* One grid for every row (rows are `display: contents`), so labels, bars, amounts and buttons line up
   down the card without a fixed width per column. */
.profit-statement__rows {
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto auto auto;
  align-items: center;
  column-gap: var(--mp-space-20);
}

/* The amount and its share of revenue: two columns of the grid here, one stacked cell on a phone. */
.ps-row__figures {
  display: contents;
}

.ps-row--head {
  min-height: 0;
  padding-block: 0 var(--mp-space-8);
}

.ps-row__heading {
  text-align: right;
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
  white-space: nowrap;
}

.ps-row {
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
  align-items: center;
  min-height: var(--mp-space-64);
  padding: var(--mp-space-8) var(--mp-component-card-padding);
}

.ps-row + .ps-row {
  border-top: 1px solid var(--border-subtle);
}

.ps-row--total {
  background: var(--surface-secondary);
}

.ps-row--total .ps-row__name,
.ps-row--total .ps-row__amount {
  font-weight: var(--mp-fontWeight-bold);
}

.ps-row__label {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-4);
  min-width: 0;
}

.ps-row__name {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--on-surface);
}

.ps-row__track {
  position: relative;
  height: var(--mp-space-12);
  border-radius: var(--mp-radius-4);
  background: var(--surface-secondary);
}

.ps-row--total .ps-row__track {
  background: transparent;
}

/* Still needed: an empty, dashed slot that says so. */
.ps-row__track--needed {
  display: flex;
  align-items: center;
  height: var(--mp-space-28);
  padding-inline: var(--mp-space-12);
  border: 1px dashed var(--border-strong);
  background: transparent;
}

.ps-row__empty {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.ps-row__bar {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: var(--mp-space-2);
  border-radius: var(--mp-radius-4);
  transition:
    left var(--mp-motion-duration-entrance) var(--mp-motion-easing-standard),
    width var(--mp-motion-duration-entrance) var(--mp-motion-easing-standard);
}

.ps-row__bar--data {
  background: var(--pos);
}

.ps-row__bar--estimated {
  background: var(--ps-estimated);
}

.ps-row__bar--entered {
  background: var(--accent-default);
}

.ps-row__bar--total {
  background: var(--on-surface);
}

.ps-row__amount {
  text-align: right;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
  white-space: nowrap;
}

.ps-row__share {
  text-align: right;
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
  white-space: nowrap;
}

.ps-row--total .ps-row__share {
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}

/* "of revenue": the column heading says it where there is one, so here it is for a screen reader only. */
.ps-row__of {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.ps-row__action {
  justify-self: end;
}

.ps-row__waiting {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.profit-statement__shared {
  margin: 0;
  padding: var(--mp-space-12) var(--mp-component-card-padding);
  border-top: 1px solid var(--border-subtle);
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.profit-statement__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8) var(--mp-space-20);
  margin: 0;
  padding: var(--mp-space-12) var(--mp-component-card-padding);
  border-top: 1px solid var(--border-subtle);
  list-style: none;
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.profit-statement__legend li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
}

.ps-swatch {
  width: var(--mp-space-16);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-4);
}

.ps-swatch--data {
  background: var(--pos);
}

.ps-swatch--estimated {
  background: var(--ps-estimated);
}

.ps-swatch--entered {
  background: var(--accent-default);
}

.ps-swatch--needed {
  border: 1px dashed var(--border-strong);
}

/* A phone: the label and the amount share the first line, the bar and the button the second. */
@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  .profit-statement__progress {
    align-items: flex-start;
  }

  .profit-statement__rows {
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--mp-space-12);
  }

  .ps-row {
    row-gap: var(--mp-space-8);
    padding-block: var(--mp-space-12);
  }

  .ps-row__label {
    grid-column: 1;
    grid-row: 1;
  }

  .ps-row--head {
    display: none;
  }

  .ps-row__figures {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--mp-space-2);
    grid-column: 2;
    grid-row: 1;
  }

  /* No column heading on a phone: each share says what it is a share of. */
  .ps-row__of {
    position: static;
    width: auto;
    height: auto;
    clip-path: none;
  }

  .ps-row__track,
  .ps-row__waiting {
    grid-column: 1;
    grid-row: 2;
  }

  .ps-row__action {
    grid-column: 2;
    grid-row: 2;
  }
}
</style>
