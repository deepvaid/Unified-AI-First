<script setup lang="ts">
import { computed } from 'vue'
import { haloPaths, type ClearPatch } from '@/assets/illustrations/halo'
import noResults from '@/assets/illustrations/no-results.svg?raw'
import notFound from '@/assets/illustrations/not-found.svg?raw'
import noAccess from '@/assets/illustrations/no-access.svg?raw'
import emptyOrders from '@/assets/illustrations/empty-orders.svg?raw'
import emptyContacts from '@/assets/illustrations/empty-contacts.svg?raw'
import emptyCampaigns from '@/assets/illustrations/empty-campaigns.svg?raw'
import emptyContent from '@/assets/illustrations/empty-content.svg?raw'
import emptyProducts from '@/assets/illustrations/empty-products.svg?raw'
import emptyPayments from '@/assets/illustrations/empty-payments.svg?raw'
import emptyMessages from '@/assets/illustrations/empty-messages.svg?raw'
import emptyReports from '@/assets/illustrations/empty-reports.svg?raw'
import emptyGeneric from '@/assets/illustrations/empty-generic.svg?raw'
import startHere from '@/assets/illustrations/start-here.svg?raw'
import connect from '@/assets/illustrations/connect.svg?raw'
import error from '@/assets/illustrations/error.svg?raw'
import noMatches from '@/assets/illustrations/no-matches.svg?raw'
import widgetMissing from '@/assets/illustrations/widget-missing.svg?raw'
import smallScreen from '@/assets/illustrations/small-screen.svg?raw'
import buildChart from '@/assets/illustrations/build-chart.svg?raw'
import askDaVinci from '@/assets/illustrations/ask-davinci.svg?raw'
import moreForLess from '@/assets/illustrations/more-for-less.svg?raw'

export type IllustrationName =
  | 'no-results'
  | 'not-found'
  | 'no-access'
  | 'empty-orders'
  | 'empty-contacts'
  | 'empty-campaigns'
  | 'empty-content'
  | 'empty-products'
  | 'empty-payments'
  | 'empty-messages'
  | 'empty-reports'
  | 'empty-generic'
  | 'start-here'
  | 'connect'
  | 'error'
  | 'no-matches'
  | 'widget-missing'
  | 'small-screen'
  | 'build-chart'
  | 'ask-davinci'
  | 'more-for-less'

const props = withDefaults(defineProps<{
  name: IllustrationName
  /** Rendered width on `component.illustration.size` (120 / 160 / 180); height follows the 4:3 viewBox. */
  size?: 'sm' | 'md' | 'lg'
  /** Without the ring of dots: a picture that stands beside others on a card. */
  plain?: boolean
}>(), {
  size: 'md',
  plain: false,
})

const registry: Record<IllustrationName, string> = {
  'no-results': noResults,
  'not-found': notFound,
  'no-access': noAccess,
  'empty-orders': emptyOrders,
  'empty-contacts': emptyContacts,
  'empty-campaigns': emptyCampaigns,
  'empty-content': emptyContent,
  'empty-products': emptyProducts,
  'empty-payments': emptyPayments,
  'empty-messages': emptyMessages,
  'empty-reports': emptyReports,
  'empty-generic': emptyGeneric,
  'start-here': startHere,
  'connect': connect,
  'error': error,
  'no-matches': noMatches,
  'widget-missing': widgetMissing,
  'small-screen': smallScreen,
  'build-chart': buildChart,
  'ask-davinci': askDaVinci,
  'more-for-less': moreForLess,
}

/** Where a dot of the ring would read as dirt: under the pin's tip, behind the tag's string, in the key's ring. */
const CLEAR: Partial<Record<IllustrationName, ClearPatch>> = {
  'not-found': { x: 129, y: 68, r: 20 },
  'empty-products': { x: 128, y: 57, r: 7 },
  'no-access': { x: 117, y: 72, r: 12 },
}

const markup = computed(() => registry[props.name] ?? '')
const halo = computed(() => haloPaths(CLEAR[props.name]))
</script>

<template>
  <span v-if="markup" class="mp-illustration" :class="`mp-illustration--${size}`" aria-hidden="true">
    <!-- The ring of dots every drawing sits in: Da Vinci's mark, drawn here for the whole set. -->
    <svg v-if="!plain" class="mp-illustration__halo" viewBox="0 0 160 120" fill="none">
      <path v-for="path in halo" :key="path.opacity" :d="path.d" :opacity="path.opacity" />
    </svg>
    <span class="mp-illustration__drawing" v-html="markup" />
  </span>
</template>

<style scoped>
/* The set's paint box. A drawing names a surface (paper, accent, tint…), never a colour, so the
   same file is right in both themes. */
.mp-illustration {
  --il-paper: var(--surface-overlay);
  --il-shine: var(--surface-overlay);
  --il-edge: var(--border-default);
  --il-line: color-mix(in srgb, var(--on-surface-muted) 26%, var(--surface-overlay));
  --il-soft: color-mix(in srgb, var(--accent-default) 16%, var(--surface-overlay));
  --il-mid: color-mix(in srgb, var(--accent-default) 42%, var(--surface-overlay));
  --il-accent: var(--accent-default);
  --il-deep: var(--accent-active);
  --il-tint: color-mix(in srgb, var(--mp-color-light-moduleTile-amber-accent) 44%, var(--warn-soft));
  --il-shade: var(--scroll-shade);
  --il-side: color-mix(in srgb, var(--accent-on-container) 24%, transparent);

  display: inline-grid;
  aspect-ratio: 4 / 3;
  color: var(--icon-secondary);
}

/* The dark accent is a light: at full strength in shapes this large it glares, and its own active
   step is as bright, so the lit side is eased and the shaded side mixed down to the page. */
.v-theme--maropostDark .mp-illustration {
  --il-paper: color-mix(in srgb, var(--accent-default) 6%, color-mix(in srgb, var(--on-surface) 10%, var(--surface-overlay)));
  --il-shine: color-mix(in srgb, var(--on-surface) 64%, var(--il-soft));
  --il-edge: color-mix(in srgb, var(--on-surface) 18%, var(--surface-overlay));
  --il-line: color-mix(in srgb, var(--on-surface-muted) 48%, var(--surface-overlay));
  --il-accent: color-mix(in srgb, var(--accent-default) 86%, var(--surface-canvas));
  --il-deep: color-mix(in srgb, var(--accent-default) 46%, var(--surface-canvas));
  --il-soft: color-mix(in srgb, var(--accent-default) 34%, var(--surface-overlay));
  --il-mid: color-mix(in srgb, var(--accent-default) 52%, var(--surface-overlay));
  --il-tint: color-mix(in srgb, var(--warn) 92%, var(--surface-canvas));
  --il-side: color-mix(in srgb, var(--surface-canvas) 32%, transparent);
}

.mp-illustration > * {
  grid-area: 1 / 1;
  min-width: 0;
}

.mp-illustration--sm {
  width: var(--mp-component-illustration-size-sm);
}

.mp-illustration--md {
  width: var(--mp-component-illustration-size-md);
}

.mp-illustration--lg {
  width: var(--mp-component-illustration-size-lg);
}

.mp-illustration__halo,
.mp-illustration__drawing,
.mp-illustration :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}

.mp-illustration__halo {
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
}
</style>
