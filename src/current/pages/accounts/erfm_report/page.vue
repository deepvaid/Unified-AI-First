<script setup lang="ts">
// eRFM Report — live /accounts/:accountId/erfm_report (docs/current-app/specs/erfm-report.md).
// The title with Groups and Settings, the two dates, then four blocks: the RFM × engagement grid with
// its Create Segment panel, the distribution chart, Group Change Over Time and Average Performance.
// Live draws the last three empty on this account, and so does the replica.
import { computed, ref } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import type { DashboardSeriesData } from '@/stores/dashboards/types'
import { mp_component_chart_height } from '@/design-tokens/generated/tokens'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { SAMPLE_TODAY, ago, isoDate } from '../../../kit/seed'
import GroupsDrawer from './GroupsDrawer.vue'
import RfmSettingsDrawer from './RfmSettingsDrawer.vue'
import {
  COLUMN_KEYS,
  DEFAULT_GROUPS,
  DISTRIBUTION_MODES,
  ENGAGEMENT,
  ENGAGEMENT_OPTIONS,
  gridRows,
  type ColumnKey,
  type GridCell,
  type GridRow,
} from './data'

const groups = ref<string[]>([...DEFAULT_GROUPS])
const groupsOpen = ref(false)
const settingsOpen = ref(false)

// ── The two dates: the base 90 days back, the comparison yesterday ──────────
const baseDate = ref(isoDate(ago(90)))
const comparisonDate = ref(isoDate(ago(1)))
const baseMenu = ref(false)
const comparisonMenu = ref(false)
const asDate = (iso: string) => new Date(`${iso}T00:00:00`)
const shift = (iso: string, days: number) => isoDate(new Date(asDate(iso).getTime() + days * 86_400_000))

function pick(which: 'base' | 'comparison', value: unknown) {
  if (!(value instanceof Date)) return
  if (which === 'base') {
    baseDate.value = isoDate(value)
    baseMenu.value = false
  } else {
    comparisonDate.value = isoDate(value)
    comparisonMenu.value = false
  }
}

// ── RFM & Engagement Insights ───────────────────────────────────────────────
const revenue = ref(false)
const rfmAttribute = ref<number | null>(null)
const engagementAttribute = ref<string | null>(null)
const groupItems = computed(() => groups.value.map((title, value) => ({ title, value })))
const engagementOf = (key: ColumnKey) => (key === 'total' ? 'Total' : ENGAGEMENT[COLUMN_KEYS.indexOf(key)])

/** Live greys the Total column and the Total row; the row names stay white. */
const totalFill = { class: 'bg-surface-variant' }
const gridHeaders = [
  { title: '', key: 'group', align: 'center' as const, sortable: false },
  ...COLUMN_KEYS.map((key) => ({
    title: engagementOf(key) ?? '',
    key,
    align: 'center' as const,
    sortable: false,
    cellProps: ({ item }: { item: GridRow }) => (key === 'total' || item.group === null ? totalFill : {}),
  })),
]

function select(row: GridRow, key: ColumnKey) {
  rfmAttribute.value = row.group
  engagementAttribute.value = engagementOf(key) ?? null
}
const isSelected = (row: GridRow, key: ColumnKey) =>
  row.group !== null && rfmAttribute.value === row.group && engagementAttribute.value === engagementOf(key)
const toneClass = (cell: GridCell) => (cell.tone === 'none' ? '' : `text-${cell.tone}`)
const cellName = (row: GridRow, key: ColumnKey) =>
  `${groups.value[row.group ?? 0]}, ${engagementOf(key)}: ${row.cells[key].count} ${row.cells[key].change}`

function resetSegment() {
  rfmAttribute.value = null
  engagementAttribute.value = null
}

// ── Compare Distribution Of Contacts: drawn empty, as live ──────────────────
const distributionMode = ref(DISTRIBUTION_MODES[0])
const distribution = computed<DashboardSeriesData>(() => ({ kind: 'series', unit: 'count', labels: groups.value, series: [] }))
const chartHeight = Number.parseInt(mp_component_chart_height, 10)

// ── Group Change Over Time and Average Performance ─────────────────────────
const tableMode = ref(false)
const performanceDate = ref('base')
const PERFORMANCE_TABS = [
  { label: 'Base Date', key: 'base' },
  { label: 'Comparison Date', key: 'comparison' },
]
const performanceHeaders = [
  { title: 'Group', key: 'group' },
  { title: 'Days since purchase', key: 'daysSincePurchase' },
  { title: 'Total orders', key: 'totalOrders' },
  { title: 'Placed order revenue', key: 'placedOrderRevenue' },
  { title: 'Abandoned carts', key: 'abandonedCarts' },
  { title: 'Site visit', key: 'siteVisits' },
  { title: 'Click rate', key: 'clickRate' },
]
const performanceRows: Record<string, string>[] = []
</script>

<template>
  <CurPage title="eRFM Report (Engagement, Recency, Frequency, and Monetary)">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="list" @click="groupsOpen = true">Groups</v-btn>
      <v-btn variant="outlined" prepend-icon="settings" @click="settingsOpen = true">Settings</v-btn>
    </template>

    <div class="erfm-dates">
      <span class="erfm-dates__text text-subtitle-1 font-weight-bold">Compare RFM group as of</span>
      <v-menu v-model="baseMenu" :close-on-content-click="false">
        <template #activator="{ props: menu }">
          <v-text-field v-bind="menu" :model-value="baseDate" label="Base Date" readonly append-inner-icon="calendar" class="erfm-dates__field" />
        </template>
        <v-date-picker :model-value="asDate(baseDate)" :max="shift(comparisonDate, -1)" hide-header @update:model-value="pick('base', $event)" />
      </v-menu>
      <span class="erfm-dates__text text-subtitle-1 font-weight-bold">vs</span>
      <v-menu v-model="comparisonMenu" :close-on-content-click="false">
        <template #activator="{ props: menu }">
          <v-text-field v-bind="menu" :model-value="comparisonDate" label="Comparison Date" readonly append-inner-icon="calendar" class="erfm-dates__field" />
        </template>
        <v-date-picker
          :model-value="asDate(comparisonDate)"
          :min="shift(baseDate, 1)"
          :max="isoDate(SAMPLE_TODAY)"
          hide-header
          @update:model-value="pick('comparison', $event)"
        />
      </v-menu>
    </div>
    <p class="d-flex align-center justify-center ga-2 text-body-2">
      <v-icon icon="info" size="small" />
      Use these specific dates to see the number of contacts in segment groups and compare changes.
    </p>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="erfm-insights">
        <MpSectionHeader title="RFM & Engagement Insights" icon="info" class="erfm-insights__head">
          <template #actions>
            <!-- A toggle in a card header: no message line under it. -->
            <v-switch v-model="revenue" label="Revenue" hide-details />
          </template>
        </MpSectionHeader>

        <div class="erfm-insights__grid">
          <CurTable :headers="gridHeaders" :items="gridRows" hide-default-footer :items-per-page="-1">
            <template #item.group="{ item }">
              <span class="font-weight-bold">{{ item.group === null ? 'Total' : groups[item.group] }}</span>
            </template>
            <template v-for="key in COLUMN_KEYS" :key="key" #[`item.${key}`]="{ item }">
              <v-btn
                v-if="item.group !== null"
                :variant="isSelected(item, key) ? 'tonal' : 'text'"
                :color="isSelected(item, key) ? 'primary' : undefined"
                height="auto"
                block
                class="py-2"
                :aria-label="cellName(item, key)"
                :aria-pressed="isSelected(item, key)"
                @click="select(item, key)"
              >
                <span class="d-flex flex-column align-center" :class="toneClass(item.cells[key])">
                  <span class="d-inline-flex align-center ga-1 font-weight-medium">
                    <v-icon v-if="item.cells[key].direction !== 'none'" :icon="item.cells[key].direction === 'up' ? 'arrow-up' : 'arrow-down'" size="x-small" />
                    {{ item.cells[key].count.toLocaleString('en-US') }}
                  </span>
                  <span class="text-caption">{{ item.cells[key].change }}</span>
                </span>
              </v-btn>
              <span v-else class="d-flex flex-column align-center py-2" :class="toneClass(item.cells[key])">
                <span class="d-inline-flex align-center ga-1 font-weight-medium">
                  <v-icon v-if="item.cells[key].direction !== 'none'" :icon="item.cells[key].direction === 'up' ? 'arrow-up' : 'arrow-down'" size="x-small" />
                  {{ item.cells[key].count.toLocaleString('en-US') }}
                </span>
                <span class="text-caption">{{ item.cells[key].change }}</span>
              </span>
            </template>
          </CurTable>
        </div>

        <v-card flat border rounded="lg" class="mp-card-inset erfm-insights__segment">
          <MpSectionHeader title="Create Segment" icon="info" :heading-level="3" />
          <MpFormGrid>
            <p class="text-body-2">Click a cell or select from the dropdowns below to create a segment.</p>
            <v-select v-model="rfmAttribute" :items="groupItems" label="Select RFM Attribute *" />
            <v-select v-model="engagementAttribute" :items="ENGAGEMENT_OPTIONS" label="Select Engagement Attribute *" />
            <div class="d-flex ga-2">
              <v-btn variant="outlined" @click="resetSegment">Reset</v-btn>
              <v-btn color="primary" variant="flat" :disabled="rfmAttribute === null || !engagementAttribute">Create</v-btn>
            </div>
          </MpFormGrid>
        </v-card>
      </div>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Compare Distribution Of Contacts" icon="info">
        <template #actions>
          <!-- A select in a card header: no label, no message line, as live. -->
          <v-select v-model="distributionMode" :items="DISTRIBUTION_MODES" aria-label="Compare distribution by" hide-details class="erfm-mode" />
        </template>
      </MpSectionHeader>
      <DashboardChartWidget :data="distribution" widget-type="bar" chart-variant="horizontal" :height="chartHeight" />
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Group Change Over Time" icon="info">
        <template #actions>
          <!-- A toggle in a card header: no message line under it. -->
          <v-switch v-model="tableMode" label="Table Mode" hide-details />
        </template>
      </MpSectionHeader>
      <MpEmptyState icon="inbox" title="No data available" :heading-level="3" />
    </v-card>

    <section>
      <MpSectionHeader title="Average Performance" icon="info" />
      <MpFilterTabs v-model="performanceDate" :tabs="PERFORMANCE_TABS" aria-label="Average Performance date" />
      <CurTable :headers="performanceHeaders" :items="performanceRows" item-value="group" empty-text="No records found" hide-default-footer />
    </section>

    <GroupsDrawer v-model="groupsOpen" :names="groups" @save="groups = $event" />
    <RfmSettingsDrawer v-model="settingsOpen" />
  </CurPage>
</template>

<style scoped>
.erfm-dates {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: var(--mp-space-16);
}

/* The words sit on the fields' boxes, not on their labels. */
.erfm-dates__text {
  display: flex;
  align-items: center;
  min-height: var(--mp-component-control-height);
}

.erfm-dates__field {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
}

/* The grid and its Create Segment panel share one card: the header over the grid, the panel beside it. */
.erfm-insights {
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--mp-component-card-gridMin);
  grid-template-areas:
    'head .'
    'grid segment';
  column-gap: var(--mp-component-card-gap);
  align-items: start;
}

.erfm-insights__head {
  grid-area: head;
}

.erfm-insights__grid {
  grid-area: grid;
  min-width: 0;
}

.erfm-insights__segment {
  grid-area: segment;
}

.erfm-mode {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
