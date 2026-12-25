<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ApexOptions } from 'apexcharts'
import type { FeatureCollection } from 'geojson'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { useToast } from '@/composables/useToast'
import { chartLegendOptions, useChartTheme } from '@/plugins/chartPalette'
import { formatCurrency } from '@/utils/formatCurrency'
import { splitWhole } from '@/utils/splitWhole'
import { useAccountsStore } from '@/stores/useAccounts'
import OwnLiveView from './OwnLiveView.vue'

const { palette, theme, applyChartTheme } = useChartTheme()
const toast = useToast()
// The visitors and sales below are the demo company's.
const accounts = useAccountsStore()

const ApexChart = defineAsyncComponent({
  loader: async () => (await import('vue3-apexcharts')).default,
  suspensible: false,
})

// ─── Live data state ────────────────────────────────────────────
const REFRESH_SECONDS = 60
const HISTORY_POINTS = 30

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function jitter(value: number, min: number, max: number, step: number): number {
  const next = value + rand(-step, step)
  return Math.min(max, Math.max(min, next))
}

// The last 30 minutes, a minute at a time. What was sold is one list, so the orders, the sales, the
// purchases and the top products are all counted from it and cannot disagree.
interface LiveProduct { name: string; price: number }
const LIVE_PRODUCTS: LiveProduct[] = [
  { name: 'Boltline Commuter Max Electric Scooter', price: 699 },
  { name: 'Boltline Glide 350 Electric Scooter', price: 449 },
  { name: 'Halocap Light-Up Commuter Helmet', price: 89.99 },
  { name: 'Village Heavy-Duty Folding Lock', price: 54.99 },
  { name: 'Brightbeam Front and Rear Light Set', price: 59.99 },
]
/** A minute's order, one product each; most minutes have none. */
function minuteOrder(): LiveProduct | null {
  return Math.random() < 0.12 ? LIVE_PRODUCTS[rand(0, LIVE_PRODUCTS.length - 1)]! : null
}

const now = ref(new Date())
const orderMinutes = ref<Array<LiveProduct | null>>(Array.from({ length: HISTORY_POINTS }, minuteOrder))
const placed = computed(() => orderMinutes.value.filter((order): order is LiveProduct => order !== null))
const orders = computed(() => placed.value.length)
const totalSales = computed(() => placed.value.reduce((sum, order) => sum + order.price, 0))
const ordersHistory = computed(() => orderMinutes.value.map((order) => (order ? 1 : 0)))
const salesHistory = computed(() => orderMinutes.value.map((order) => order?.price ?? 0))

const visitors = ref(rand(3, 9))
/** Everyone here now, and everyone who bought, had a session. */
const sessions = ref(Math.max(visitors.value, orders.value) + rand(3, 9))
const activeCarts = ref(rand(1, 5))
const checkingOut = ref(rand(0, activeCarts.value))

const visitorsHistory = ref<number[]>([...Array.from({ length: HISTORY_POINTS - 1 }, () => rand(2, 12)), visitors.value])
const sessionsHistory = ref<number[]>([...Array.from({ length: HISTORY_POINTS - 1 }, () => rand(8, 18)), sessions.value])

function buildTimeLabels(): string[] {
  const labels: string[] = []
  const base = Date.now()
  for (let i = HISTORY_POINTS - 1; i >= 0; i--) {
    const d = new Date(base - i * 60_000)
    labels.push(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
  }
  return labels
}

const activityLabels = ref<string[]>(buildTimeLabels())

const secondsLeft = ref(REFRESH_SECONDS)
const isRefreshing = ref(false)
let countdownTimer: number | undefined

function tick(): void {
  visitors.value = jitter(visitors.value, 0, 24, 5)
  orderMinutes.value = [...orderMinutes.value.slice(1), minuteOrder()]
  sessions.value = jitter(sessions.value, Math.max(visitors.value, orders.value), 40, 6)
  activeCarts.value = jitter(activeCarts.value, 0, 14, 3)
  checkingOut.value = jitter(checkingOut.value, 0, activeCarts.value, 2)

  visitorsHistory.value = [...visitorsHistory.value.slice(1), visitors.value]
  sessionsHistory.value = [...sessionsHistory.value.slice(1), sessions.value]
  activityLabels.value = buildTimeLabels()
  now.value = new Date()
}

async function refreshNow(): Promise<void> {
  if (isRefreshing.value) return
  isRefreshing.value = true
  tick()
  await new Promise((resolve) => setTimeout(resolve, 450))
  isRefreshing.value = false
  secondsLeft.value = REFRESH_SECONDS
}

onMounted(() => {
  if (accounts.signedUp) return
  countdownTimer = window.setInterval(() => {
    if (isRefreshing.value) return
    if (secondsLeft.value <= 1) {
      void refreshNow()
    } else {
      secondsLeft.value -= 1
    }
  }, 1000)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onBeforeUnmount(() => {
  if (countdownTimer != null) window.clearInterval(countdownTimer)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})

// ─── Chart-ready (defer mount for smoother perf) ───────────────
const chartReady = ref(false)
let deferredHandle: number | undefined
onMounted(() => {
  if (typeof window === 'undefined') {
    chartReady.value = true
    return
  }
  const reveal = () => { chartReady.value = true }
  if (typeof requestIdleCallback === 'function') {
    deferredHandle = requestIdleCallback(reveal, { timeout: 500 }) as unknown as number
    return
  }
  deferredHandle = setTimeout(reveal, 0) as unknown as number
})
onBeforeUnmount(() => {
  if (deferredHandle == null) return
  if (typeof cancelIdleCallback === 'function') {
    cancelIdleCallback(deferredHandle)
    return
  }
  clearTimeout(deferredHandle)
})

// ─── Derived display ───────────────────────────────────────────
const justNowLabel = computed(() => {
  const seconds = Math.floor((Date.now() - now.value.getTime()) / 1000)
  if (seconds < 5) return 'Just now'
  if (seconds < 60) return `${seconds}s ago`
  return `${Math.floor(seconds / 60)}m ago`
})

const formattedSales = computed(() => formatCurrency(totalSales.value))

// ─── Full screen ───────────────────────────────────────────────
const rootRef = ref<HTMLElement | null>(null)
const isFullscreen = ref(false)

async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await rootRef.value?.requestFullscreen()
  } catch {
    toast.error('Full screen is not available in this browser')
  }
}

function onFullscreenChange(): void {
  isFullscreen.value = document.fullscreenElement === rootRef.value
}

// ─── Sparkline factory ─────────────────────────────────────────
function sparklineOptions(color: string): ApexOptions {
  return {
    chart: {
      type: 'area',
      sparkline: { enabled: true },
      animations: { enabled: false },
    },
    stroke: { curve: 'smooth', width: 2 },
    fill: {
      type: 'gradient',
      gradient: { opacityFrom: 0.4, opacityTo: 0, stops: [0, 100] },
    },
    colors: [color],
    tooltip: { enabled: false },
  }
}

// visitors=cyan, sales=emerald, sessions=indigo, orders=magenta
const visitorsSparkOptions = computed(() => sparklineOptions(palette.value[0]!))
const salesSparkOptions = computed(() => sparklineOptions(palette.value[3]!))
const sessionsSparkOptions = computed(() => sparklineOptions(palette.value[5]!))
const ordersSparkOptions = computed(() => sparklineOptions(palette.value[1]!))

// ─── Activity area chart ─────────────────────────────────────── cyan + magenta
const activityOptions = computed<ApexOptions>(() => {
  const base = applyChartTheme.value()
  const chrome = theme.value.chrome
  const activePalette = palette.value

  return {
    ...base,
    colors: [activePalette[0]!, activePalette[1]!],
    chart: {
      ...base.chart,
      zoom: { enabled: false },
      animations: { enabled: false },
      redrawOnParentResize: true,
    },
    stroke: { curve: 'smooth', width: [3, 2], dashArray: [0, 6] },
    fill: {
      type: 'gradient',
      gradient: { shadeIntensity: 0.18, opacityFrom: 0.36, opacityTo: 0.02, stops: [0, 96, 100] },
    },
    dataLabels: { enabled: false },
    legend: chartLegendOptions([activePalette[0]!, activePalette[1]!], chrome, 'top'),
    xaxis: {
      ...base.xaxis,
      categories: activityLabels.value,
      labels: {
        ...base.xaxis?.labels,
        style: { colors: chrome.axisLabel, fontSize: '11px' },
        rotate: 0,
        hideOverlappingLabels: true,
      },
      tickAmount: 6,
    },
    yaxis: {
      labels: {
        style: { colors: chrome.axisLabel, fontSize: '11px' },
        formatter: (v: number) => `${Math.round(v)}`,
      },
    },
    tooltip: { ...base.tooltip },
  }
})

const activitySeries = computed(() => [
  { name: 'Visitors', data: visitorsHistory.value },
  { name: 'Orders', data: ordersHistory.value },
])

// ─── Donut: New vs returning ───────────────────────────────────
const customerMixSeries = computed(() => {
  const returning = Math.round(sessions.value * 0.38)
  return [sessions.value - returning, returning]
})

// donut: cyan (new) + purple (returning)
const donutOptions = computed<ApexOptions>(() => {
  const chrome = theme.value.chrome
  const activePalette = palette.value

  return {
    ...applyChartTheme.value(),
    chart: { fontFamily: 'Inter, system-ui, sans-serif', toolbar: { show: false } },
    labels: ['New', 'Returning'],
    colors: [activePalette[0]!, activePalette[2]!],
    legend: chartLegendOptions([activePalette[0]!, activePalette[2]!], chrome, 'bottom'),
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    plotOptions: {
      pie: {
        donut: {
          size: '70%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Sessions',
              fontSize: '12px',
              color: chrome.axisLabel,
              formatter: () => `${(customerMixSeries.value[0] ?? 0) + (customerMixSeries.value[1] ?? 0)}`,
            },
            value: {
              fontSize: '20px',
              fontWeight: 700,
              color: chrome.legendLabel,
            },
          },
        },
      },
    },
  }
})

// ─── Map + locations (mock) ────────────────────────────────────
/** Each market's share of the sessions. */
const LOCATIONS = [
  { flag: '🇺🇸', name: 'United States', city: 'New York', share: 0.44, lat: 40.71, lng: -74.01 },
  { flag: '🇬🇧', name: 'United Kingdom', city: 'London', share: 0.2, lat: 51.51, lng: -0.13 },
  { flag: '🇨🇦', name: 'Canada', city: 'Toronto', share: 0.16, lat: 43.65, lng: -79.38 },
  { flag: '🇦🇺', name: 'Australia', city: 'Sydney', share: 0.12, lat: -33.87, lng: 151.21 },
  { flag: '🇩🇪', name: 'Germany', city: 'Berlin', share: 0.08, lat: 52.52, lng: 13.41 },
]
const topLocations = computed(() => {
  const counts = splitWhole(sessions.value, LOCATIONS.map((location) => location.share))
  return LOCATIONS.map((location, index) => ({ ...location, sessions: counts[index]! }))
})

function pinSize(sessions: number): number {
  if (sessions >= 15) return 16
  if (sessions >= 8) return 13
  if (sessions >= 3) return 11
  return 9
}

// ─── Leaflet map instance ──────────────────────────────────────
const mapContainer = ref<HTMLDivElement | null>(null)
let leafletMap: L.Map | null = null
let markers: L.Marker[] = []

function buildMarkerIcon(size: number, sessions: number, label: string): L.DivIcon {
  const container = size + 24
  return L.divIcon({
    className: 'live-map__marker',
    html: `
      <div class="live-map__pin" style="--pin-size: ${size}px;">
        <span class="live-map__pin-pulse"></span>
        <span class="live-map__pin-dot" role="img" aria-label="${label}: ${sessions} sessions"></span>
      </div>
    `,
    iconSize: [container, container],
    iconAnchor: [container / 2, container / 2],
    popupAnchor: [0, -size / 2 - 4],
  })
}

function buildPopupHtml(loc: { flag: string; city: string; name: string; sessions: number }): string {
  return `
    <div class="live-map__popup">
      <div class="live-map__popup-title">
        <span class="live-map__popup-flag">${loc.flag}</span>
        <span>${loc.city}</span>
      </div>
      <div class="live-map__popup-meta">${loc.name} · ${loc.sessions} sessions</div>
    </div>
  `
}

function renderMarkers(): void {
  if (!leafletMap) return
  const locs = topLocations.value
  for (let i = 0; i < locs.length; i++) {
    const loc = locs[i]!
    const size = pinSize(loc.sessions)
    const icon = buildMarkerIcon(size, loc.sessions, loc.name)
    const popupHtml = buildPopupHtml(loc)
    const existing = markers[i]
    if (existing) {
      existing.setIcon(icon)
      existing.setPopupContent(popupHtml)
    } else {
      const marker = L.marker([loc.lat, loc.lng], { icon, keyboard: false })
        .addTo(leafletMap)
        .bindPopup(popupHtml, { closeButton: false, className: 'live-map__popup-wrap' })
      marker.on('mouseover', () => marker.openPopup())
      marker.on('mouseout', () => marker.closePopup())
      markers.push(marker)
    }
  }
}

// The countries are drawn from an outline kept in the app (Natural Earth, 1:110m), not from a tile
// server: the map needs no key and no network, and its colours follow the theme (see the styles).
const WORLD_BOUNDS: L.LatLngBoundsExpression = [[-60, -180], [84, 180]]
/** What the card opens on: the inhabited world, about as wide as the card is (2 to 1). */
const OPENING_BOUNDS: L.LatLngBoundsExpression = [[-50, -170], [74, 180]]

onMounted(async () => {
  if (!mapContainer.value) return
  leafletMap = L.map(mapContainer.value, {
    center: [25, 10],
    zoom: 1,
    // A narrow card is smaller than the world at zoom 1; let it zoom out far enough to show every market.
    minZoom: 0,
    maxZoom: 5,
    zoomSnap: 0.25,
    maxBounds: WORLD_BOUNDS,
    maxBoundsViscosity: 1,
    attributionControl: true,
    zoomControl: true,
  })
  renderMarkers()

  // The markets are spread over the world, so the card opens on all of it, whatever its width.
  leafletMap.fitBounds(OPENING_BOUNDS, { animate: false })

  const world = (await import('@/assets/geo/world-110m.json')).default as FeatureCollection
  // The page may have been left while the outline loaded.
  if (!leafletMap) return
  L.geoJSON(world, {
    interactive: false,
    attribution: 'Map data: <a href="https://www.naturalearthdata.com">Natural Earth</a>',
    style: { className: 'live-map__land' },
  }).addTo(leafletMap)
})

onBeforeUnmount(() => {
  markers.forEach((m) => m.remove())
  markers = []
  if (leafletMap) {
    leafletMap.remove()
    leafletMap = null
  }
})

watch(topLocations, () => {
  renderMarkers()
}, { deep: true })

const topProducts = computed(() => LIVE_PRODUCTS
  .map((product) => ({ name: product.name, revenue: placed.value.filter((order) => order.name === product.name).length * product.price }))
  .filter((product) => product.revenue > 0)
  .sort((a, b) => b.revenue - a.revenue))

/** Minutes since the last order, or null with none in the last 30. */
const lastOrderAgo = computed(() => {
  const index = ordersHistory.value.lastIndexOf(1)
  return index < 0 ? null : HISTORY_POINTS - 1 - index
})

const recentActivity = computed(() => [
  { icon: 'shopping-cart', color: 'primary', label: 'Cart updated', meta: `Toronto, CA · ${rand(1, 30)}s ago` },
  ...(lastOrderAgo.value === null ? [] : [{ icon: 'credit-card', color: 'success', label: 'Order placed', meta: `New York, US · ${lastOrderAgo.value ? `${lastOrderAgo.value}m ago` : 'just now'}` }]),
  { icon: 'eye', color: 'info', label: 'Viewing product', meta: `Berlin, DE · ${rand(20, 80)}s ago` },
  { icon: 'user-plus', color: 'secondary', label: 'New visitor', meta: `Sydney, AU · ${rand(30, 90)}s ago` },
  { icon: 'shopping-cart', color: 'warning', label: 'Cart abandoned', meta: `London, UK · ${rand(40, 120)}s ago` },
])
</script>

<template>
  <OwnLiveView v-if="accounts.signedUp" />
  <div v-else ref="rootRef" class="live-view d-flex flex-column gap-5">
    <!-- Header -->
    <MpPageHeader title="Live View" subtitle="Store activity over the last 30 minutes">
      <template #actions>
        <div class="d-flex align-center gap-2 mr-1">
          <span class="live-dot" />
          <span class="text-caption text-medium-emphasis">{{ justNowLabel }}</span>
        </div>
        <v-tooltip location="bottom" :text="isRefreshing ? 'Refreshing…' : `Auto-refresh in ${secondsLeft}s`">
          <template #activator="{ props: tipProps }">
            <v-btn
              v-bind="tipProps"
              variant="text"
              icon="refresh-cw"
              :loading="isRefreshing"
              aria-label="Refresh now"
              @click="refreshNow"
            />
          </template>
        </v-tooltip>
        <!-- Toolbar search: compact and detail-free on purpose, labelled the same
             way MpDataTableToolbar labels its own search. -->
        <v-text-field
          hide-details
          placeholder="Search location"
          aria-label="Search location"
          prepend-inner-icon="search"
          class="live-view__search"
        />
        <v-tooltip location="bottom" :text="isFullscreen ? 'Exit full screen' : 'View full screen'">
          <template #activator="{ props: tipProps }">
            <v-btn
              v-bind="tipProps"
              variant="text"
              :icon="isFullscreen ? 'minimize' : 'maximize'"
              :aria-label="isFullscreen ? 'Exit full screen' : 'View full screen'"
              @click="toggleFullscreen"
            />
          </template>
        </v-tooltip>
      </template>
    </MpPageHeader>

    <!-- KPI strip -->
    <v-row dense>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Visitors right now"
          :value="visitors"
          icon="users"
          color="primary"
        >
          <div class="mt-3 live-spark">
            <ApexChart
              v-if="chartReady"
              type="area"
              height="48"
              width="100%"
              :options="visitorsSparkOptions"
              :series="[{ name: 'Visitors', data: visitorsHistory }]"
            />
          </div>
        </MpKpiCard>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Total sales"
          :value="formattedSales"
          icon="receipt"
          color="success"
        >
          <div class="mt-3 live-spark">
            <ApexChart
              v-if="chartReady"
              type="area"
              height="48"
              width="100%"
              :options="salesSparkOptions"
              :series="[{ name: 'Sales', data: salesHistory }]"
            />
          </div>
        </MpKpiCard>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Sessions"
          :value="sessions"
          icon="laptop"
          color="info"
        >
          <div class="mt-3 live-spark">
            <ApexChart
              v-if="chartReady"
              type="area"
              height="48"
              width="100%"
              :options="sessionsSparkOptions"
              :series="[{ name: 'Sessions', data: sessionsHistory }]"
            />
          </div>
        </MpKpiCard>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Orders"
          :value="orders"
          icon="package"
          color="secondary"
        >
          <div class="mt-3 live-spark">
            <ApexChart
              v-if="chartReady"
              type="area"
              height="48"
              width="100%"
              :options="ordersSparkOptions"
              :series="[{ name: 'Orders', data: ordersHistory }]"
            />
          </div>
        </MpKpiCard>
      </v-col>
    </v-row>

    <!-- Customer behavior funnel -->
    <v-card variant="flat" border rounded="lg" class="live-card">
      <h2 class="mp-section-title">Customer behavior</h2>
      <div class="d-flex align-center gap-4 funnel">
        <div class="funnel__step">
          <div class="text-caption text-medium-emphasis">Active carts</div>
          <div class="funnel__value">{{ activeCarts }}</div>
        </div>
        <v-icon size="18" class="funnel__arrow">chevron-right</v-icon>
        <div class="funnel__step">
          <div class="text-caption text-medium-emphasis">Checking out</div>
          <div class="funnel__value">{{ checkingOut }}</div>
        </div>
        <v-icon size="18" class="funnel__arrow">chevron-right</v-icon>
        <div class="funnel__step">
          <div class="text-caption text-medium-emphasis">Purchased</div>
          <div class="funnel__value">{{ orders }}</div>
        </div>
      </div>
    </v-card>

    <!-- Two-column body -->
    <v-row dense>
      <v-col cols="12" md="5">
        <div class="d-flex flex-column gap-4">
          <!-- Sessions by location (map) -->
          <v-card variant="flat" border rounded="lg" class="live-card">
            <div>
              <h2 class="mp-section-title">Sessions by location</h2>
              <div class="text-caption text-medium-emphasis">Top markets right now</div>
            </div>

            <div class="live-map">
              <div ref="mapContainer" class="live-map__leaflet" />
            </div>

            <div class="d-flex flex-column">
              <MpListRow
                v-for="loc in topLocations"
                :key="`leg-${loc.name}`"
                density="compact"
              >
                <template #lead>
                  <span class="live-flag">{{ loc.flag }}</span>
                </template>
                <span class="text-body-2">{{ loc.name }}</span>
                <template #trailing>
                  <span class="text-body-2 font-weight-medium">{{ loc.sessions }}</span>
                </template>
              </MpListRow>
            </div>
          </v-card>

          <!-- New vs returning -->
          <v-card variant="flat" border rounded="lg" class="live-card">
            <h2 class="mp-section-title">New vs returning customers</h2>
            <ApexChart
              v-if="chartReady"
              type="donut"
              height="220"
              width="100%"
              :options="donutOptions"
              :series="customerMixSeries"
            />
          </v-card>

          <!-- Top products -->
          <v-card variant="flat" border rounded="lg" class="live-card">
            <div class="d-flex align-center justify-space-between">
              <h2 class="mp-section-title">Top products by sales</h2>
              <span class="text-caption text-medium-emphasis">Revenue</span>
            </div>
            <div class="d-flex flex-column">
              <MpListRow
                v-for="(p, i) in topProducts"
                :key="p.name"
              >
                <template #lead>
                  <span class="live-rank">{{ i + 1 }}</span>
                </template>
                <span class="text-body-2">{{ p.name }}</span>
                <template #trailing>
                  <span class="text-body-2 font-weight-medium">{{ formatCurrency(p.revenue) }}</span>
                </template>
              </MpListRow>
              <p v-if="!topProducts.length" class="text-body-2 text-medium-emphasis mb-0">No sales in the last 30 minutes.</p>
            </div>
          </v-card>
        </div>
      </v-col>

      <v-col cols="12" md="7">
        <div class="d-flex flex-column gap-4 h-100">
          <!-- Real-time activity chart -->
          <v-card variant="flat" border rounded="lg" class="live-card flex-grow-1">
            <div>
              <h2 class="mp-section-title">Real-time activity</h2>
              <div class="text-caption text-medium-emphasis">Last 30 minutes</div>
            </div>
            <div class="flex-grow-1 live-activity__chart">
              <ApexChart
                v-if="chartReady"
                type="area"
                height="100%"
                width="100%"
                :options="activityOptions"
                :series="activitySeries"
              />
            </div>
          </v-card>

          <!-- Recent activity feed -->
          <v-card variant="flat" border rounded="lg" class="live-card">
            <h2 class="mp-section-title">Recent activity</h2>
            <div class="d-flex flex-column">
              <MpListRow
                v-for="(a, i) in recentActivity"
                :key="`${a.label}-${i}`"
              >
                <template #lead>
                  <v-avatar size="32" :color="a.color" variant="tonal">
                    <v-icon size="18">{{ a.icon }}</v-icon>
                  </v-avatar>
                </template>
                <span class="text-body-2 font-weight-medium">{{ a.label }}</span>
                <span class="text-caption text-medium-emphasis">{{ a.meta }}</span>
              </MpListRow>
            </div>
          </v-card>
        </div>
      </v-col>
    </v-row>
  </div>
</template>

<style scoped lang="scss">
.live-view {
  width: 100%;
}

.live-view__search {
  width: var(--mp-component-toolbar-searchMinWidth);
}

/* Card insets and the gap between a card's blocks come from component.card.* —
   no pa-* on a card root, no mb-* on its children. */
.live-card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

.live-activity__chart {
  min-height: 320px;
}

.live-dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--pos);
  box-shadow: 0 0 0 0 rgba(var(--v-theme-success), 0.6);
  animation: live-pulse 1.6s ease-out infinite;
}

@keyframes live-pulse {
  0%   { box-shadow: 0 0 0 0 rgba(var(--v-theme-success), 0.55); }
  70%  { box-shadow: 0 0 0 10px rgba(var(--v-theme-success), 0); }
  100% { box-shadow: 0 0 0 0 rgba(var(--v-theme-success), 0); }
}

.live-spark {
  margin-left: calc(-1 * var(--mp-space-8));
  margin-right: calc(-1 * var(--mp-space-8));
  overflow: hidden;
  width: calc(100% + var(--mp-space-16));
}

.funnel {
  flex-wrap: wrap;
}

.funnel__step {
  flex: 1 1 0;
  min-width: 140px;
  padding: var(--mp-space-16) var(--mp-space-20);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.funnel__value {
  font-size: var(--mp-text-kpiValue-fontSize);
  font-weight: var(--mp-text-kpiValue-fontWeight);
  letter-spacing: var(--mp-text-kpiValue-letterSpacing);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.funnel__arrow {
  color: var(--on-surface-muted);
}

.live-flag {
  font-size: var(--mp-fontSize-20);
  line-height: 1;
}

.live-rank {
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border-radius: var(--mp-radius-full);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-secondary);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

// ─── Full screen ───────────────────────────────────────────────
.live-view:fullscreen {
  background: var(--surface-canvas);
  padding: var(--mp-space-24);
  overflow-y: auto;
}

// ─── Map widget ────────────────────────────────────────────────
.live-map {
  position: relative;
  width: 100%;
  aspect-ratio: 2 / 1;
  border-radius: var(--mp-radius-12);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
}

.live-map__leaflet {
  width: 100%;
  height: 100%;
  z-index: 0;
  background: var(--surface-secondary);
}

:deep(path.live-map__land) {
  fill: var(--surface-primary);
  fill-opacity: 1;
  stroke: var(--border-default);
  stroke-width: 1px;
}

:deep(.live-map__marker) {
  background: transparent !important;
  border: none !important;
}

:deep(.live-map__marker .live-map__pin) {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.live-map__pin-dot) {
  position: relative;
  display: block;
  width: var(--pin-size, 10px);
  height: var(--pin-size, 10px);
  border-radius: 999px;
  background: rgb(var(--v-theme-primary));
  border: 2px solid rgb(var(--v-theme-surface));
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);
  z-index: 1;
}

:deep(.live-map__pin-pulse) {
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--pin-size, 10px);
  height: var(--pin-size, 10px);
  border-radius: 999px;
  background: rgb(var(--v-theme-primary));
  transform: translate(-50%, -50%);
  opacity: 0.5;
  animation: live-map-pulse 2.2s ease-out infinite;
  pointer-events: none;
}

@keyframes live-map-pulse {
  0%   { transform: translate(-50%, -50%) scale(1);   opacity: 0.5; }
  80%  { transform: translate(-50%, -50%) scale(3.2); opacity: 0; }
  100% { transform: translate(-50%, -50%) scale(3.2); opacity: 0; }
}

// Leaflet controls & popup styling to match the UI
:deep(.leaflet-control-attribution) {
  font-size: 10px;
  background: rgb(var(--v-theme-surface)) !important;
  color: var(--on-surface-muted);
}

// Leaflet's own link blue does not read on the dark surface.
:deep(.leaflet-control-attribution a) {
  color: var(--accent-default);
}

:deep(.leaflet-control-zoom) {
  border: 1px solid var(--border-subtle) !important;
  border-radius: var(--mp-radius-12) !important;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06) !important;
}

:deep(.leaflet-control-zoom a) {
  background: rgb(var(--v-theme-surface)) !important;
  color: var(--on-surface-muted) !important;
  border-bottom: 1px solid var(--border-subtle) !important;

  &:hover {
    background: var(--surface-secondary) !important;
    color: rgb(var(--v-theme-on-surface)) !important;
  }
}

:deep(.leaflet-popup-content-wrapper) {
  border-radius: var(--mp-radius-12) !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14) !important;
  padding: 2px 4px !important;
  background: rgb(var(--v-theme-surface)) !important;
}

:deep(.leaflet-popup-content) {
  margin: 8px 10px !important;
  font-size: var(--mp-fontSize-11);
  line-height: 1.35;
  color: rgb(var(--v-theme-on-surface));
}

:deep(.leaflet-popup-tip) {
  background: rgb(var(--v-theme-surface)) !important;
  box-shadow: none !important;
}

:deep(.live-map__popup-title) {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-weight: var(--mp-fontWeight-semibold);
}

:deep(.live-map__popup-flag) {
  font-size: var(--mp-fontSize-16);
  line-height: 1;
}

:deep(.live-map__popup-meta) {
  color: var(--on-surface-muted);
  margin-top: var(--mp-space-2);
}
</style>
