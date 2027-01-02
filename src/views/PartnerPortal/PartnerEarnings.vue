<script setup lang="ts">
// Earnings: the next payout and when it comes, what this month's money came from, and every month with its
// statement. An app partner sees app revenue, an agency or Trusted Advisor its commission, and a company
// that is both sees both (MEI-581). Every figure comes from src/partners/earnings.ts.
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerTermRows from '@/components/partners/PartnerTermRows.vue'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import type { Source, Statement, StatementLine } from '@/partners/earnings'
import { EARLIER, dueFor, dueOf, payoutMonths, sourcesOf, sumOf } from '@/partners/earnings'
import { percent, ratesNote } from '@/partners/rates'
import { refersCustomers, sellsApps } from '@/partners/model'
import { shopPicture } from '@/partners/pictures'
import { ownTermsSince } from '@/partners/office'
import { termsNow, termsOffered } from '@/partners/terms'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'

const portal = usePartnerPortal()
const network = usePartnerNetwork()

const hasApps = computed(() => sellsApps(portal.company))
const refers = computed(() => refersCustomers(portal.company))
const now = computed(() => portal.statements[portal.statements.length - 1]!)
/** Newest first, from the first month with earnings. */
const months = computed(() => portal.statements.filter((one) => one.total > 0).reverse())
const chart = computed(() => portal.statements.map((one) => ({ label: one.month.label, axis: one.month.short, value: one.total })))

const HEADERS = computed(() => [
  { title: 'Month', key: 'month.label', value: 'month.label', sortable: false },
  ...(hasApps.value ? [
    { title: 'App revenue', key: 'apps', align: 'end' as const, sortable: false, hideBelow: 'md' as const },
  ] : []),
  ...(refers.value ? [{ title: 'Commission', key: 'commission', align: 'end' as const, sortable: false, hideBelow: 'md' as const }] : []),
  { title: 'You earned', key: 'total', align: 'end' as const, sortable: false },
  { title: 'Payout', key: 'status', sortable: false },
])
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)

/* ── One month: `?open=2026-12` ── */
const { shown, drawer, open } = useOpenRecord((key) => months.value.find((one) => one.month.key === key))
const parts = computed(() => [
  { title: 'Apps', kind: 'app' as const },
  { title: 'Referred customers', kind: 'referral' as const },
].map((part) => ({ ...part, lines: shown.value?.lines.filter((line) => line.kind === part.kind) ?? [] })).filter((part) => part.lines.length))

/** The app or the customer behind an amount. Customers from before the portal have no page here. */
const whereFrom = (line: StatementLine): RouteLocationRaw | null =>
  line.kind === 'app' ? { name: 'PartnerApp', params: { appId: line.id } } : line.id === EARLIER ? null : { name: 'PartnerReferrals', query: { open: line.id } }

/** How a month was worked out: at the tier, or by the terms, the partner had then. */
const noteOf = (one: Statement) => ratesNote({ ...portal.company, tier: network.tierIn(portal.company.id, one.month.key) }, network.ownIn(portal.company.id, one.month.key))
const onHold = computed(() => (portal.suspended ? 'On hold until you are active again' : portal.payoutHeld ? `On hold. ${portal.payoutHeld.title} first` : 'On hold'))
const payoutLine = (one: Statement) => ({ Upcoming: `To be paid out on ${calendarDay(one.paidOn)}`, 'On hold': onHold.value, 'In transit': `On its way since ${calendarDay(one.paidOn)}`, 'Sent to bank': `Sent to your bank on ${calendarDay(one.paidOn)}` })[one.status]

function download(statement: Statement) {
  downloadCsv(`maropost-partner-statement-${statement.month.key}`, statement.lines, [
    { title: 'Type', value: (line) => (line.kind === 'app' ? 'App' : 'Referred customer') },
    { title: 'Name', value: 'name' },
    { title: 'Detail', value: 'detail' },
    { title: 'Stores paid', value: (line) => line.sales?.toFixed(2) },
    { title: 'You earned', value: (line) => line.earned.toFixed(2) },
  ])
}
const exportAll = () => downloadCsv('maropost-partner-earnings', months.value, [
  { title: 'Month', value: (one) => one.month.label },
  ...(hasApps.value ? [{ title: 'Stores paid', value: (one: Statement) => one.sales.toFixed(2) }, { title: 'Maropost share', value: (one: Statement) => one.maropostShare.toFixed(2) }, { title: 'App revenue', value: (one: Statement) => one.apps.toFixed(2) }] : []),
  ...(refers.value ? [{ title: 'Commission', value: (one: Statement) => one.commission.toFixed(2) }] : []),
  { title: 'You earned', value: (one) => one.total.toFixed(2) },
  { title: 'Payout', value: 'status' },
  { title: 'Payout day', value: (one) => (one.status === 'On hold' ? '' : one.paidOn) },
])

/* ── The next payout ── */
const bank = computed(() => network.recordOf(portal.company.id).details.bankEnding)
const toBank = computed(() => (bank.value ? `to your bank account ending ${bank.value}` : 'to your bank account'))
const lead = computed(() => {
  const { payout, payoutHeld, suspended, statements } = portal
  // What is on its way arrives, whatever holds the next one.
  if ((suspended || payoutHeld) && payout?.status !== 'In transit') {
    const due = dueOf(statements, true)
    return {
      title: due ? `${formatCurrencyCents(due)} is on hold` : 'Your payouts are on hold',
      text: [
        due ? `What you earned ${dueFor(statements, true)} waits.` : '',
        suspended ? 'Payouts go out on the first payout day after you are active again.' : `${payoutHeld!.title}, and ${due ? 'it goes' : 'they go'} out on the next payout day.`,
      ].filter(Boolean).join(' '),
      // Above every page of a suspended partner stands why, with a way to it.
      ...(suspended ? { button: '', to: undefined } : { button: payoutHeld!.button, to: payoutHeld!.to }),
      months: [] as Statement[],
    }
  }
  const paid = payoutMonths(statements)
  if (!paid.length) return { title: 'Nothing to pay out now', text: `Your last payout went out on ${calendarDay(months.value[0]!.paidOn)}. A month is paid out on the 15th of the next one.`, button: '', to: undefined, months: paid }
  const { status, paidOn } = paid[0]!
  const sum = formatCurrencyCents(sumOf(paid, 'total'))
  const which = `${paid.length === 1 ? paid[0]!.month.label : `${paid.length} months`}${paid.some((one) => one.month.ago === 0) ? ' so far' : ''}`
  const sent = status === 'In transit'
  return {
    title: sent ? `${sum} is on its way` : `${sum} comes on ${calendarDay(paidOn)}`,
    text: sent ? `Sent on ${calendarDay(paidOn)} ${toBank.value}, for ${which}. It takes about three days.` : `For ${which}, ${toBank.value}.`,
    button: paid.length === 1 ? 'See what is in it' : '',
    to: undefined,
    months: paid,
  }
})
/** What the payout is made of, for a company that earns both ways. */
const split = computed(() => {
  const { months: paid } = lead.value
  const [fromApps, fromCustomers] = [sumOf(paid, 'apps'), sumOf(paid, 'commission')]
  return fromApps && fromCustomers ? [{ label: 'From your apps', value: fromApps }, { label: 'From your customers', value: fromCustomers }] : []
})
const lastYear = computed(() => sumOf(portal.statements, 'total'))

/** Before the first sale: its terms, or the ones its first agreement brings. */
const willEarn = computed(() => (portal.firstOffer
  ? termsOffered(portal.company, portal.firstOffer, null, network.today(), true).rows
  : termsNow(portal.company, portal.ownTerms, ownTermsSince(network.recordOf(portal.company.id).agreement))))

/* ── What this month came from ── */
const before = computed(() => portal.statements[portal.statements.length - 2])
const SHOWN = 5
const sources = computed(() => {
  const all = sourcesOf(now.value, before.value)
  return [
    { kind: 'app' as const, title: 'Your apps', value: now.value.apps, one: 'app', all: { name: 'PartnerApps' } },
    { kind: 'referral' as const, title: 'Your customers', value: now.value.commission, one: 'customer', all: { name: 'PartnerReferrals' } },
  ].map((part) => {
    const lines = all.filter((line) => line.kind === part.kind)
    const many = lines.filter((line) => line.id !== EARLIER)
    const rest = many.slice(SHOWN)
    // The customers from before the portal stay last, whatever is left out above them.
    return { ...part, lines: [...many.slice(0, SHOWN), ...lines.filter((line) => line.id === EARLIER)], more: rest.length ? `${rest.length} more ${part.one}${rest.length === 1 ? '' : 's'}, ${formatCurrencyCents(rest.reduce((sum, line) => sum + line.earned, 0))}` : '' }
  }).filter((part) => part.lines.length)
})
/** The chart fills the room beside the longer of the two lists. */
const chartUnder = computed(() => (sources.value.length < 2 ? '' : sources.value[0]!.lines.length > sources.value[1]!.lines.length ? 'customers' : 'apps'))
const change = (line: Source) => {
  const by = line.earned - line.before
  return !line.before && line.id !== EARLIER ? 'New this month' : Math.abs(by) < 0.5 ? `As in ${before.value?.month.short}` : `${by > 0 ? '+' : '−'}${formatCurrency(Math.abs(by))} on ${before.value?.month.short}`
}
/** An app's logo, or what a customer's store sells. */
const lookOf = (line: StatementLine) => (line.kind === 'app' ? portal.appById(line.id)?.look : undefined)
const pictureOf = (line: StatementLine) => (line.kind === 'referral' ? shopPicture(line.name) : undefined)
</script>

<template>
  <div class="pp-page d-flex flex-column gap-5">
    <MpPageHeader title="Earnings" :subtitle="hasApps && refers ? 'What your apps and referrals bring in, and when it is paid out' : hasApps ? 'What your apps bring in, and when it is paid out' : 'What your referrals bring in, and when it is paid out'">
      <template v-if="months.length" #actions><v-btn variant="outlined" prepend-icon="download" class="text-none" @click="exportAll">Export</v-btn></template>
    </MpPageHeader>

    <!-- Nothing yet: what it will earn, and where that starts. -->
    <section v-if="!months.length" class="pp-lead" aria-labelledby="earn-lead">
      <div class="pp-lead__words">
        <h2 id="earn-lead">Nothing earned yet</h2>
        <p>{{ hasApps ? 'Your earnings start with the first store that pays for an app.' : 'Your earnings start with the first referral that becomes a customer.' }} A month is paid out on the 15th of the next one.</p>
        <v-btn color="primary" variant="flat" class="text-none" :to="{ name: hasApps ? 'PartnerApps' : 'PartnerReferrals' }">{{ hasApps ? 'Go to your apps' : 'Go to your referrals' }}</v-btn>
      </div>
      <div>
        <h3 class="mp-section-title mb-2">What you will earn</h3>
        <PartnerTermRows :rows="willEarn" />
      </div>
    </section>

    <template v-else>
      <section class="pp-lead" aria-labelledby="earn-lead">
        <div class="pp-lead__words">
          <h2 id="earn-lead">{{ lead.title }}</h2>
          <p>{{ lead.text }}</p>
          <v-btn v-if="lead.button" color="primary" variant="flat" class="text-none" :to="lead.to" v-on="lead.to ? {} : { click: () => open(lead.months[0]!.month.key) }">{{ lead.button }}</v-btn>
        </div>
        <div class="earn-beside">
          <div v-if="split.length" class="earn-split" aria-hidden="true"><span v-for="part in split" :key="part.label" :style="{ flexGrow: part.value }" /></div>
          <dl>
            <div v-for="(part, index) in split" :key="part.label" class="earn-beside__part"><dt><span class="earn-key" :class="`earn-key--${index}`" aria-hidden="true" />{{ part.label }}</dt><dd class="pp-number">{{ formatCurrencyCents(part.value) }}</dd></div>
            <div v-if="!lead.months.includes(now)"><dt>{{ now.month.label }} so far</dt><dd class="pp-number">{{ formatCurrencyCents(now.total) }}</dd></div>
            <div><dt>The last 12 months</dt><dd class="pp-number">{{ formatCurrencyCents(lastYear) }}</dd></div>
          </dl>
        </div>
      </section>

      <section :aria-labelledby="sources.length ? 'earn-from' : undefined">
        <template v-if="sources.length">
          <h2 id="earn-from" class="earn-title">What earns you money this month</h2>
          <p class="earn-line">{{ now.month.label }} so far, with the change on the month before</p>
        </template>
        <div class="pp-two earn-parts" :class="chartUnder && `earn-parts--${chartUnder}`">
          <v-card v-for="part in sources" :key="part.kind" flat border rounded="lg" class="mp-card-inset">
            <div class="earn-part"><h3 class="mp-section-title">{{ part.title }}</h3><strong class="pp-number">{{ formatCurrencyCents(part.value) }}</strong></div>
            <ul class="earn-lines">
              <li v-for="line in part.lines" :key="line.id">
                <img v-if="pictureOf(line)" :src="pictureOf(line)" alt="" width="160" height="160" loading="lazy">
                <PartnerMark v-else :look="lookOf(line) ?? (line.id === EARLIER ? { hue: 'slate', icon: 'users' } : { hue: 'slate', initials: line.name.slice(0, 1) })" />
                <div class="earn-lines__name">
                  <RouterLink v-if="whereFrom(line)" class="mp-link" :to="whereFrom(line)!">{{ line.name }}</RouterLink><template v-else>{{ line.name }}</template>
                  <span>{{ line.detail }}{{ line.sales ? (line.detail.startsWith('1 ') ? ' pays' : ' pay') : '' }}</span>
                </div>
                <div class="earn-lines__sum"><span class="pp-number">{{ formatCurrencyCents(line.earned) }}</span><span>{{ change(line) }}</span></div>
              </li>
            </ul>
            <p v-if="part.more" class="mt-3 mb-0"><RouterLink class="mp-link" :to="part.all">{{ part.more }}</RouterLink></p>
          </v-card>
          <MpWidgetCard title="Earned each month" subtitle="Last 12 months" class="earn-parts__chart">
            <MpColumnChart :columns="chart" :format="formatCurrency" series-label="Earned" ariaLabel="Earned each month, last 12 months" />
          </MpWidgetCard>
        </div>
      </section>

      <v-card flat border rounded="lg" class="overflow-hidden">
        <div class="mp-card-inset"><h2 class="mp-section-title">Statements</h2></div>
        <v-data-table
          :headers="visibleHeaders"
          :items="months"
          item-value="month.key"
          hover
          density="comfortable"
          :items-per-page="-1"
          hide-default-footer
          @click:row="(_: Event, { item }: { item: Statement }) => open(item.month.key)"
        >
          <template #[`item.month.label`]="{ item }"><button type="button" class="mp-link pp-open" @click.stop="open(item.month.key)">{{ item.month.label }}</button></template>
          <template #item.apps="{ item }"><span class="pp-number">{{ formatCurrencyCents(item.apps) }}</span></template>
          <template #item.commission="{ item }"><span class="pp-number">{{ formatCurrencyCents(item.commission) }}</span></template>
          <template #item.total="{ item }"><span class="pp-number font-weight-medium">{{ formatCurrencyCents(item.total) }}</span></template>
          <template #item.status="{ item }">
            <div class="d-flex flex-wrap align-center gap-2 py-1">
              <MpStatusChip :status="item.status" type="payout" size="sm" />
              <span v-if="item.status !== 'On hold'" class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(item.paidOn) }}</span>
            </div>
          </template>
        </v-data-table>
      </v-card>
      <p class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company, portal.ownTerms) }}</p>
    </template>

    <MpDrawerWrapper v-model="drawer" :title="shown?.month.label ?? ''" :subtitle="shown ? payoutLine(shown) : ''">
      <template v-if="shown">
        <section v-for="part in parts" :key="part.kind">
          <h3 class="mp-section-title">{{ part.title }}</h3>
          <ul class="pp-history">
            <li v-for="line in part.lines" :key="line.id">
              <span><RouterLink v-if="whereFrom(line)" class="mp-link" :to="whereFrom(line)!">{{ line.name }}</RouterLink><template v-else>{{ line.name }}</template><span class="text-caption text-medium-emphasis d-block">{{ line.detail }}<template v-if="line.sales !== null">, paid {{ formatCurrencyCents(line.sales) }}</template></span></span>
              <span class="pp-number">{{ formatCurrencyCents(line.earned) }}</span>
            </li>
          </ul>
          <p v-if="part.kind === 'app' && shown.sales" class="text-caption text-medium-emphasis mt-3 mb-0">In all, stores paid {{ formatCurrencyCents(shown.sales) }}. Maropost kept {{ percent(shown.maropostShare / shown.sales) }} of it, {{ formatCurrencyCents(shown.maropostShare) }}.</p>
        </section>
        <div class="pp-total">
          <span>You earned</span>
          <span class="pp-number">{{ formatCurrencyCents(shown.total) }}</span>
        </div>
        <p class="text-caption text-medium-emphasis mb-0">{{ noteOf(shown) }}</p>
      </template>
      <template #footer>
        <v-btn variant="outlined" prepend-icon="download" class="text-none" @click="shown && download(shown)">Download CSV</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>
</template>

<style scoped lang="scss">
@use './portal';

/* ── Beside the payout: what it is made of, and how the year went ── */
.earn-beside {
  display: grid;
  align-content: center;
  gap: var(--mp-space-12);

  dl {
    margin: 0;
  }

  dl > div {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 var(--mp-space-16);
    padding-block: var(--mp-space-6);
  }

  dt {
    color: var(--on-surface-muted);
  }

  dd {
    margin: 0;
    font-weight: var(--mp-fontWeight-medium);
  }
}

/* What follows the parts of the payout is no part of it. */
.earn-beside__part + div:not(.earn-beside__part) {
  margin-top: var(--mp-space-6);
  padding-top: var(--mp-space-12) !important; /* over the row's own */
  border-top: 1px solid var(--border-subtle);
}

.earn-split {
  display: flex;
  gap: var(--mp-space-2);
  height: var(--mp-space-10);
  overflow: hidden;
  border-radius: var(--mp-radius-full);

  span {
    flex-basis: 0;
    background: var(--accent-default);
  }

  span + span {
    background: var(--pos);
  }
}

.earn-key {
  display: inline-block;
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  margin-inline-end: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--accent-default);
}

.earn-key--1 {
  background: var(--pos);
}

/* ── What earned it ── */
.earn-title {
  margin: var(--mp-space-16) 0 0;
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-snug);
}

.earn-line {
  margin: var(--mp-space-2) 0 var(--mp-space-20);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

/* Each card is as tall as what is in it, and the chart stands under the shorter one. */
.earn-parts {
  align-items: start;
}

.earn-parts__chart {
  grid-column: 1 / -1;
}

@container (min-width: 900px) {
  .earn-parts--apps,
  .earn-parts--customers {
    grid-template-rows: auto 1fr;
  }

  .earn-parts--apps > :nth-child(2),
  .earn-parts--customers > :nth-child(1) {
    grid-row: 1 / span 2;
  }

  .earn-parts--apps > .earn-parts__chart {
    grid-area: 2 / 1;
  }

  .earn-parts--customers > .earn-parts__chart {
    grid-area: 2 / 2;
  }
}

.earn-part {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mp-space-16);
  margin-bottom: var(--mp-space-8);

  strong {
    font-size: var(--mp-fontSize-16);
    font-weight: var(--mp-fontWeight-semibold);
  }
}

.earn-lines {
  margin: 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: var(--mp-space-12);
    padding-block: var(--mp-space-10);
  }

  li + li {
    border-top: 1px solid var(--border-subtle);
  }

  li:last-child {
    padding-bottom: 0;
  }

  img {
    flex: none;
    width: var(--mp-component-appMark-size-md);
    height: var(--mp-component-appMark-size-md);
    border-radius: var(--mp-component-appMark-radius-md);
    object-fit: cover;
  }
}

.earn-lines__name {
  flex: 1;
  min-width: 0;

  a {
    font-weight: var(--mp-fontWeight-medium);
  }
}

.earn-lines__sum {
  flex: none;
  text-align: end;

  > :first-child {
    display: block;
    font-weight: var(--mp-fontWeight-medium);
  }
}

/* The quiet second line on both sides. */
.earn-lines__name > span,
.earn-lines__sum > :last-child {
  display: block;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.pp-total {
  display: flex;
  justify-content: space-between;
  padding-top: var(--mp-space-12);
  border-top: 1px solid var(--border-default);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
