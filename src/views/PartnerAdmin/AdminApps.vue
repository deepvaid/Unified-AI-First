<script setup lang="ts">
// Every app from the day a partner sends it, with its stage and what is next: what waits for Maropost on top, by when it is due. A row
// opens the app's review, where it is moved on. The review agent takes the first look at each. `?tab=sales` is what each app brings in.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminAppSales from './AdminAppSales.vue'
import AdminTurn from './AdminTurn.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerAppPicture from '@/components/partners/PartnerAppPicture.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useQuickFilter } from '@/composables/useQuickFilter'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { storesAt, storesText } from '@/partners/apps'
import { monthsTo, sumOf } from '@/partners/earnings'
import { PIPELINE, approvedByAgent, daysText } from '@/partners/maropost'
import { ratingOf } from '@/partners/model'
import { storePicture } from '@/partners/pictures'
import { shownStatus } from '@/partners/suspension'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const toast = useToast()

const TABS = computed(() => [{ key: 'review', label: 'Review', count: admin.waiting.apps || undefined }, { key: 'sales', label: 'Sales' }])
const tab = computed({
  get: () => (route.query.tab === 'sales' ? 'sales' : 'review'),
  set: (key) => void router.replace({ query: key === 'sales' ? { tab: key } : {} }),
})
/** In the address too, so that Back from an app finds it again. */
const months = monthsTo(network.now).reverse()
const month = computed({
  get: () => months.find((one) => one.key === route.query.month)?.key ?? months[0]!.key,
  set: (key) => void router.replace({ query: { tab: 'sales', ...(key !== months[0]!.key && { month: key }) } }),
})
const sales = ref<InstanceType<typeof AdminAppSales> | null>(null)

/* ── Review ── */
/** A draft is the partner's own. */
const rows = computed(() => admin.stages.flatMap(({ cards }) => cards).map(({ app, company }) => {
  const turn = admin.turnOfApp({ app })
  const since = app.frozen?.on ?? app.events[0]?.date ?? ''
  return { id: app.id, app, name: app.name, partner: company.name, suspended: !!company.suspended, status: shownStatus(app.status, !!company.suspended), stage: PIPELINE.indexOf(app.status), since, turn, next: turn.text, when: turn.when ?? '', order: admin.work.findIndex((work) => work.to === turn.to) }
}).sort((a, b) => a.turn.rank - b.turn.rank || a.order - b.order || (a.turn.rank === 2 ? a.since.localeCompare(b.since) : b.since.localeCompare(a.since))))
type Row = (typeof rows.value)[number]
const HEADERS = [
  { title: 'App', key: 'name', minWidth: '240px' },
  { title: 'Stage', key: 'stage', hideBelow: 'sm' as const },
  { title: 'What is next', key: 'next', sortable: false, hideBelow: 'md' as const, minWidth: '200px' },
  { title: 'By when', key: 'when', sortable: false, hideBelow: 'md' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const { chosen: stages, kept, toolbar, clear } = useQuickFilter('Stage', rows, (row) => [row.status], PIPELINE)
const narrowed = computed(() => !!search.value.trim() || !!stages.value.length)
const shown = computed(() => matchingRows(kept.value, ['name', 'partner', 'status', 'next', 'id'].map((key) => ({ key })), search.value))
/** What is live and waits for nobody is no work: it stands by itself, the newest first. */
const inStore = (row: Row) => row.status === 'Live' && row.turn.rank === 3
const working = computed(() => shown.value.filter((row) => !inStore(row)))
const live = computed(() => shown.value.filter(inStore).map((row) => ({ ...row, rating: ratingOf(row.app.reviews)?.average, stores: storesAt(row.app) })))
const LIVE_SHOWN = 8
/** `?all=1`, so that it is still open on the way back from one of them. */
const everyLive = computed(() => route.query.all === '1')
const appRoute = (id: string) => ({ name: 'PartnerAdminApp', params: { appId: id } })

/** What the switch does the moment it is on. */
const atOnce = computed(() => {
  const names = admin.agentApproves ? [] : network.apps.filter(({ app }) => app.status === 'Submitted' && approvedByAgent(app, network.today()).status === 'Approved').map(({ app }) => app.name)
  return !names.length ? '' : names.length > 2 ? `This approves ${names.length} apps now.` : `This approves ${names.join(' and ')} now.`
})
function letAgent(on: boolean) {
  const approved = admin.letAgentApprove(on)
  if (approved.length) toast.success(`The review agent approved ${approved.map((app) => app.name).join(' and ')}.`, { action: { label: 'Undo', onClick: () => admin.undoAgent(approved) } })
}

/* ── In a line ── */
/** Counted from the rows that wait, so that it says what the list shows. */
const summary = computed(() => {
  const ours = rows.value.filter((row) => row.turn.rank === 0)
  const [decide, late] = [ours.filter((row) => row.turn.to?.name === 'PartnerAdminApprovals').length, ours.filter((row) => row.turn.late).length]
  const review = ours.length - decide
  const { daysToApprove } = admin.figures
  if (!ours.length) return ['No app waits for us', daysToApprove && `Usually approved in ${daysText(daysToApprove)}`].filter(Boolean).join(' · ')
  const apps = (count: number) => `${count} ${count === 1 ? 'app' : 'apps'}`
  if (review && decide) return `${apps(ours.length)} wait for you: ${review} to review, ${decide} to decide about${!late ? '' : ` · ${late === ours.length ? 'All' : late} ${late === 1 ? 'is' : 'are'} late`}`
  return `${review ? `${apps(review)} to review` : `${apps(decide)} to decide about`}${!late ? '' : ours.length === 1 ? ', and it is late' : late === ours.length ? ', all late' : `, ${late} of them late`}`
})
const salesLine = computed(() => {
  const at = months.findIndex((one) => one.key === month.value)
  const sum = (key?: string) => sumOf(admin.accounts.flatMap(({ statements }) => statements.filter((one) => one.month.key === key)), 'sales')
  const [now, last] = [sum(month.value), months[at + 1]]
  if (!now) return 'What stores paid for each app, and our share of it'
  const by = Math.round(now - sum(last?.key))
  return `Stores paid ${formatCurrency(now)} in ${months[at]!.label}${at ? '' : ' so far'}${last ? `, ${by ? `${formatCurrency(Math.abs(by))} ${by > 0 ? 'more' : 'less'} than` : 'the same as'} in ${last.label.split(' ')[0]}` : ''}`
})
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Apps" :subtitle="tab === 'sales' ? salesLine : summary">
      <template v-if="tab === 'sales'" #actions>
        <v-select v-model="month" :items="months" item-title="label" item-value="key" aria-label="Month" hide-details class="sales-month" />
        <v-btn variant="outlined" prepend-icon="download" class="text-none" :disabled="!sales?.count" @click="sales?.download()">Download CSV</v-btn>
      </template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="TABS" aria-label="Review or sales" /></template>
    </MpPageHeader>

    <AdminAppSales v-if="tab === 'sales'" ref="sales" :month="month" />
    <template v-else>
      <v-card flat border rounded="lg" class="overflow-hidden">
        <MpDataTableToolbar v-model:search="search" v-model:quick-filter-value="stages" v-bind="toolbar" search-placeholder="Search apps" :total-count="working.length" @remove-filter="clear" @clear-filters="clear" />
        <v-data-table :headers="visibleHeaders" :items="working" item-value="id" no-filter hover density="comfortable" :items-per-page="25" :hide-default-footer="working.length <= 25" @click:row="(_: Event, { item }: { item: Row }) => router.push(appRoute(item.id))">
          <template #item.name="{ item }">
            <div class="app-cell">
              <PartnerAppPicture :app="item.app" logo-on-phone />
              <div class="min-width-0">
                <RouterLink :to="appRoute(item.id)" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
                <div class="text-caption text-medium-emphasis">{{ item.partner }}{{ item.suspended ? ', suspended' : '' }}</div>
                <template v-if="!isVisible('next')">
                  <AdminTurn :turn="item.turn" />
                  <div v-if="item.when && !item.turn.late" class="text-caption text-medium-emphasis">{{ item.when }}</div>
                </template>
                <MpStatusChip v-if="!isVisible('stage')" :status="item.status" type="partner" size="sm" class="mt-1" />
              </div>
            </div>
          </template>
          <template #item.stage="{ item }"><MpStatusChip :status="item.status" type="partner" size="sm" /><div class="text-caption text-medium-emphasis text-no-wrap">Since {{ calendarDay(item.since) }}</div></template>
          <template #item.next="{ item }"><AdminTurn :turn="{ ...item.turn, late: false }" detail /></template>
          <template #item.when="{ item }"><span class="text-no-wrap" :class="item.turn.late ? 'is-late' : 'text-medium-emphasis'">{{ item.when }}</span></template>
          <template #no-data>
            <MpEmptyState v-if="live.length && !narrowed" icon="circle-check" title="No app is on its way" description="New ones show here the moment a partner sends them." />
            <p v-else-if="live.length" class="text-body-2 text-medium-emphasis py-4 mb-0">Nothing on its way fits. {{ live.length === 1 ? 'The app below does.' : 'The apps below do.' }}</p>
            <MpEmptyState v-else-if="rows.length" icon="search" title="No apps here" description="Try another filter or search." />
            <MpEmptyState v-else icon="blocks" title="No app was sent yet" description="New apps show here the moment a partner sends them." />
          </template>
        </v-data-table>
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset agent">
        <v-icon size="24" color="primary" aria-hidden="true">bot</v-icon>
        <div class="agent__body">
          <div class="font-weight-medium">The review agent checks every app the moment it arrives</div>
          <div class="agent__muted">It passes what a rule can settle and leaves changes to store data and personal data to a person.</div>
        </div>
        <v-switch :model-value="admin.agentApproves" label="Let it approve apps that leave nothing to a person" :hint="atOnce" :persistent-hint="!!atOnce" hide-details="auto" class="agent__switch" @update:model-value="(on) => letAgent(!!on)" />
      </v-card>

      <section v-if="live.length" aria-labelledby="apps-live">
        <h2 id="apps-live" class="live-title">In the app store</h2>
        <p class="live-line">Live, with nothing to decide. The newest first.</p>
        <ul class="live">
          <li v-for="item in everyLive ? live : live.slice(0, LIVE_SHOWN)" :key="item.id">
            <RouterLink :to="appRoute(item.id)">
              <img v-if="storePicture(item.app)" :src="storePicture(item.app)" alt="" width="640" height="400" loading="lazy">
              <span v-else class="live__empty" />
              <span class="live__words">
                <PartnerMark :look="item.app.look" size="sm" />
                <span class="min-width-0"><strong>{{ item.name }}</strong><span>{{ item.partner }}</span><span>{{ [storesText(item.stores), item.rating && `${item.rating.toFixed(1)} stars`].filter(Boolean).join(' · ') }}</span></span>
              </span>
            </RouterLink>
          </li>
        </ul>
        <v-btn v-if="live.length > LIVE_SHOWN" variant="text" color="primary" class="text-none live-more" @click="router.replace({ query: { ...route.query, all: everyLive ? undefined : '1' } })">{{ everyLive ? 'Show fewer' : `Show ${live.length - LIVE_SHOWN} more` }}</v-btn>
      </section>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;
@use '../PartnerPortal/portal';

.sales-month {
  width: var(--mp-component-menu-minWidth);
}

.agent {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-16);
  font-size: var(--mp-fontSize-14);
}

.agent__body {
  flex: 1 1 320px;
}

.agent__muted {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.agent__switch {
  flex: 0 1 auto;
}

/* What is done, as the app store shows it: each at work, four in a row. */
.live-title {
  margin: var(--mp-space-16) 0 0;
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-snug);
}

.live-line {
  margin: var(--mp-space-2) 0 var(--mp-space-16);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

.live {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-24) var(--mp-space-20);
  margin: 0;
  padding: 0;
  list-style: none;

  a {
    display: grid;
    gap: var(--mp-space-10);
    border-radius: var(--mp-radius-12);
    color: var(--on-surface);
    font-size: var(--mp-fontSize-14);
    text-decoration: none;
  }

  a:hover strong {
    text-decoration: underline;
    text-underline-offset: var(--mp-space-4);
  }

  a:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: var(--mp-space-4);
  }

  img,
  .live__empty {
    display: block;
    width: 100%;
    height: auto;
    border-radius: var(--mp-radius-12);
    background: var(--surface-secondary);
    aspect-ratio: 16 / 10;
    object-fit: cover;
  }

  strong {
    font-weight: var(--mp-fontWeight-semibold);
  }
}

.live__words {
  display: flex;
  gap: var(--mp-space-10);

  span span {
    display: block;
    color: var(--on-surface-muted);
    font-size: var(--mp-fontSize-13);
  }
}

.live-more {
  margin: var(--mp-space-16) 0 0 calc(-1 * var(--mp-space-16));
}

@media (max-width: $mp-layout-breakpointSplit) {
  .live {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* On a phone a name and its logo are enough. */
@media (max-width: $mp-layout-breakpointCompact) {
  .live {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mp-space-16);

    img,
    .live__empty {
      display: none;
    }
  }
}

.app-cell {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}
</style>
