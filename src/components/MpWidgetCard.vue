<script setup lang="ts">
// One dashboard widget card: the surface, a header (title, subtitle, controls, and a grip and kebab
// at its end), an optional headline figure with its change, the widget itself, and a footer. Every
// dashboard draws its widgets in this card, so a widget looks the same on all of them. It holds no
// data and moves nothing: the dashboard gives it its content and does the reordering.
import MpRowActionsMenu from './MpRowActionsMenu.vue'

export interface WidgetStat {
  label: string
  value: string
  tone?: 'warning'
}

withDefaults(defineProps<{
  /** The widget's name. It also names the kebab: "Widget actions for <title>". */
  title: string
  /** What the widget covers: a date range, "All time", a short description. */
  subtitle?: string
  /** A headline figure above the widget ("$48,210"), already formatted. */
  value?: string
  /** Words after the figure ("orders placed"). */
  valueCaption?: string
  /** The figure against the days it is compared with ("+4.2%"). */
  trend?: string
  /** Whether the move is good news: green when it is, red when it is not. */
  trendPositive?: boolean
  /** What the trend is against, for a screen reader ("the previous period"). */
  trendAgainst?: string
  /** Figures spread across the foot of the card. */
  stats?: WidgetStat[]
  /** The dashboard lets this card be moved: a grip shows on hover and the handle takes a grab cursor. */
  draggable?: boolean
  /** No header band and no body inset, for a widget that draws its own top row. The grip and kebab float over its top corner. */
  flush?: boolean
}>(), {
  trendPositive: true,
  draggable: false,
  flush: false,
})

defineSlots<{
  /** The widget: a chart, a table, a list. */
  default?(): unknown
  /** A mark before the title. */
  lead?(): unknown
  /** After the title: an ⓘ with its tooltip, a chip. */
  'title-append'?(): unknown
  /** Controls beside the title: a date range, a toggle. They wrap under the title when the two do not fit. */
  actions?(): unknown
  /** The kebab's `MpMenuItem`s. The kebab shows only when this slot is given. */
  menu?(): unknown
  /** Replaces the figure, its caption and its trend. */
  value?(): unknown
  /** Beside the figure: a sparkline. */
  'value-aside'?(): unknown
  /** Replaces the stats in the footer: where the data comes from, when it was updated. */
  footer?(): unknown
}>()
</script>

<template>
  <v-card
    flat
    border
    rounded="lg"
    class="mp-widget-card"
    :class="{ 'mp-widget-card--flush': flush, 'mp-widget-card--draggable': draggable }"
  >
    <!-- A flush widget draws its own top row, so its grip and kebab float over the corner. -->
    <div v-if="flush && (draggable || $slots.menu)" class="mp-widget-card__tools mp-widget-card__tools--floating">
      <v-icon v-if="draggable" size="18" class="mp-widget-card__grip mp-widget-card__handle" aria-hidden="true">grip-vertical</v-icon>
      <MpRowActionsMenu v-if="$slots.menu" ariaLabel="Widget actions" :itemLabel="title">
        <slot name="menu" />
      </MpRowActionsMenu>
    </div>

    <div
      v-if="!flush"
      class="mp-widget-card__header"
      :class="{ 'mp-widget-card__header--has-actions': $slots.actions, 'mp-widget-card__handle': draggable }"
    >
      <div class="mp-widget-card__heading">
        <div class="mp-widget-card__title-row">
          <slot name="lead" />
          <h2 class="mp-widget-card__title">{{ title }}</h2>
          <slot name="title-append" />
        </div>
        <p v-if="subtitle" class="mp-widget-card__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions || draggable || $slots.menu" class="mp-widget-card__actions">
        <slot name="actions" />
        <div v-if="draggable || $slots.menu" class="mp-widget-card__tools">
          <v-icon v-if="draggable" size="18" class="mp-widget-card__grip" aria-hidden="true">grip-vertical</v-icon>
          <MpRowActionsMenu v-if="$slots.menu" ariaLabel="Widget actions" :itemLabel="title">
            <slot name="menu" />
          </MpRowActionsMenu>
        </div>
      </div>
    </div>

    <div class="mp-widget-card__body">
      <div v-if="value || $slots.value" class="mp-widget-card__headline">
        <div class="mp-widget-card__figure">
          <slot name="value">
            <span class="mp-kpi-value">{{ value }}</span>
            <span v-if="valueCaption" class="mp-widget-card__caption">{{ valueCaption }}</span>
            <v-chip v-if="trend" size="small" variant="tonal" :color="trendPositive ? 'success' : 'error'" class="mp-widget-card__trend">
              {{ trend }}<span v-if="trendAgainst" class="d-sr-only"> against {{ trendAgainst }}</span>
            </v-chip>
          </slot>
        </div>
        <div v-if="$slots['value-aside']" class="mp-widget-card__aside">
          <slot name="value-aside" />
        </div>
      </div>

      <slot />
    </div>

    <footer v-if="stats?.length || $slots.footer" class="mp-widget-card__footer">
      <slot name="footer">
        <dl class="mp-label-value mp-widget-card__stats">
          <div v-for="stat in stats" :key="stat.label">
            <dt>{{ stat.label }}</dt>
            <dd :class="{ 'text-warning': stat.tone === 'warning' }">{{ stat.value }}</dd>
          </div>
        </dl>
      </slot>
    </footer>
  </v-card>
</template>

<style scoped>
.mp-widget-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  /* !important: the `border` utility Vuetify stamps on the card sets its colour with !important. */
  border-color: var(--border-subtle) !important;
  background: var(--surface-primary);
  color: var(--on-surface);
  transition: box-shadow var(--mp-motion-duration-base) var(--mp-motion-easing-standard);
  /* The card's inset, for its own parts and for a widget that has to reach into it (one that
     clips its content at the body's edge, say). Narrow screens drop to the 16 primitive: there is
     no 16 role stop for a card inset. */
  --mp-widget-card-inset: var(--mp-component-card-padding);
}

@media (max-width: 768px) {
  .mp-widget-card {
    --mp-widget-card-inset: var(--mp-space-16);
  }
}

.mp-widget-card:hover {
  box-shadow: var(--elevation-raised);
}

/* The widget inset is the card's (`component.card.*`): header and body share one horizontal inset,
   and the header's short bottom edge is the gap to the body.
   The title's line is one control row (`control.height`): the title is padded to that height, and
   the controls beside it are centred on it. So a title sits at the same place in every card of a
   row, whether its header has a date range, only a kebab, a subtitle or nothing else. */
.mp-widget-card__header {
  --mp-widget-card-title-pad: calc((var(--mp-component-control-height) - var(--mp-fontSize-14) * var(--mp-lineHeight-snug)) / 2);
  display: flex;
  flex-wrap: wrap;
  align-items: start;
  justify-content: space-between;
  gap: var(--mp-space-8) var(--mp-space-12);
  padding: var(--mp-widget-card-inset) var(--mp-widget-card-inset) var(--mp-component-card-gapCompact);
}

/* With only the grip and kebab beside it the title gives way: they keep their place and a long
   title wraps. */
.mp-widget-card__heading {
  flex: 1 1 0;
  min-width: 0;
}

/* With controls the title takes its own width, so a short title keeps its controls beside it; the
   controls wrap under it only when the two do not fit on one line. */
.mp-widget-card__header--has-actions .mp-widget-card__heading {
  flex-basis: auto;
}

.mp-widget-card__title-row {
  display: flex;
  align-items: center;
  gap: var(--mp-component-card-gapCompact);
  min-width: 0;
}

.mp-widget-card__title {
  min-width: 0;
  margin: 0;
  padding-block: var(--mp-widget-card-title-pad);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  overflow-wrap: anywhere;
}

/* The subtitle hangs under the title's last line, inside the room the title's padding leaves. */
.mp-widget-card__subtitle {
  margin: calc(var(--mp-space-4) - var(--mp-widget-card-title-pad)) 0 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-snug);
}

.mp-widget-card__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
  margin-inline-start: auto;
}

/* The grip and the kebab, a tight pair at the end of the header. */
.mp-widget-card__tools {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-component-widget-actionGap);
}

/* `--mp-widget-card-tools-top` is the seam for a flush widget whose top row is shorter than the
   pair (a one-line banner): it sets where the pair sits. */
.mp-widget-card__tools--floating {
  position: absolute;
  top: var(--mp-widget-card-tools-top, var(--mp-component-widget-actionInset));
  inset-inline-end: var(--mp-component-widget-actionInset);
  z-index: 2;
}

.mp-widget-card__tools :deep(.mp-row-actions__trigger) {
  width: var(--mp-component-widget-actionSize);
  height: var(--mp-component-widget-actionSize);
}

.mp-widget-card__tools :deep(.mp-row-actions__trigger:hover) {
  background: var(--surface-secondary);
}

.mp-widget-card__tools :deep(.mp-row-actions__trigger .v-icon) {
  font-size: var(--mp-fontSize-18);
}

.mp-widget-card__tools :deep(.mp-row-actions__trigger svg) {
  stroke-width: 2.25;
}

/* The grip keeps its place and shows when the card is pointed at or holds the focus. */
.mp-widget-card__grip {
  color: var(--on-surface-muted);
  opacity: 0;
  transition: opacity var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.mp-widget-card:hover .mp-widget-card__grip,
.mp-widget-card:focus-within .mp-widget-card__grip {
  opacity: 1;
}

/* What a drag starts from: the header, or on a flush card the grip. Controls keep their own cursor. */
.mp-widget-card--draggable .mp-widget-card__handle {
  cursor: grab;
}

.mp-widget-card__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  min-width: 0;
  min-height: 0;
  padding: 0 var(--mp-widget-card-inset) var(--mp-widget-card-inset);
}

/* A flush card gives its widget the whole body. Its footer keeps the card's inset. */
.mp-widget-card--flush .mp-widget-card__body {
  gap: 0;
  padding: 0;
}

.mp-widget-card__headline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-16);
}

.mp-widget-card__figure {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--mp-space-8);
  min-width: 0;
}

.mp-widget-card__caption {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

/* The chip sits on the figure's line, not on its baseline. */
.mp-widget-card__trend {
  align-self: center;
}

/* Beside the figure while both fit; under it when the figure is long.
   `--mp-widget-card-aside-width` is the seam for what is narrower than a sparkline (a range pill). */
.mp-widget-card__aside {
  flex: 1 1 var(--mp-widget-card-aside-width, var(--mp-component-toolbar-titleMinWidth));
  min-width: 0;
  margin-inline-start: auto;
}

/* One band at the foot, its rule edge to edge and its content on the card's inset. */
.mp-widget-card__footer {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-component-card-gapCompact);
  min-height: var(--mp-component-control-height);
  padding: var(--mp-space-10) var(--mp-widget-card-inset);
  border-top: 1px solid var(--border-subtle);
}

/* The figures spread across the foot: the first at the start, the last at the end. A label never
   breaks inside a word; a row too narrow for them all wraps. */
.mp-widget-card__stats {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--mp-space-12) var(--mp-space-24);
}

.mp-widget-card__stats > div {
  min-width: max-content;
}

.mp-widget-card__stats > div:last-child:not(:first-child) {
  text-align: end;
}
</style>
