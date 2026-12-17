<script setup lang="ts">
// One Dashboard card in the target look (the prototype's widget card): its title and subtitle,
// controls on the right (and Marketing's "Remove Widget" kebab), an optional headline figure with
// something beside it (a sparkline), the widget, and a row of figures at its foot.
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'

export interface FooterStat {
  label: string
  value: string
  tone?: 'warning'
}

defineProps<{
  title: string
  subtitle?: string
  /** An ⓘ after the title (live's tooltip was not captured, so none is drawn). */
  info?: boolean
  /** Marketing's widgets have the kebab with "Remove Widget". */
  removable?: boolean
  headline?: string
  /** Words after the headline figure ("orders placed"). */
  headlineCaption?: string
  footerStats?: FooterStat[]
}>()

defineEmits<{ remove: [] }>()
</script>

<template>
  <v-card flat border rounded="lg" class="dash-card h-100">
    <div class="dash-card__head">
      <div class="dash-card__heading">
        <div class="d-flex align-center ga-2">
          <h2 class="dash-card__title">{{ title }}</h2>
          <v-icon v-if="info" size="16" class="text-medium-emphasis" aria-hidden="true">info</v-icon>
        </div>
        <p v-if="subtitle" class="dash-card__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.controls || removable" class="dash-card__controls">
        <slot name="controls" />
        <MpRowActionsMenu v-if="removable" ariaLabel="Widget actions" :itemLabel="title">
          <MpMenuItem title="Remove Widget" icon="trash-2" danger @click="$emit('remove')" />
        </MpRowActionsMenu>
      </div>
    </div>

    <div class="dash-card__body">
      <div v-if="headline || $slots.headline" class="dash-card__headline">
        <div class="dash-card__figure">
          <slot name="headline">
            <span class="mp-kpi-value">{{ headline }}</span>
            <span v-if="headlineCaption" class="dash-card__caption">{{ headlineCaption }}</span>
          </slot>
        </div>
        <div v-if="$slots['headline-aside']" class="dash-card__aside">
          <slot name="headline-aside" />
        </div>
      </div>

      <slot />

      <dl v-if="footerStats?.length" class="mp-label-value dash-card__footer">
        <div v-for="stat in footerStats" :key="stat.label">
          <dt>{{ stat.label }}</dt>
          <dd :class="{ 'text-warning': stat.tone === 'warning' }">{{ stat.value }}</dd>
        </div>
      </dl>
    </div>
  </v-card>
</template>

<style scoped>
.dash-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dash-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-component-card-gapCompact);
}

/* The title takes its own width, so a short title keeps its controls beside it; the controls
   wrap under it only when the two do not fit on one line. */
.dash-card__heading {
  flex: 1 1 auto;
  min-width: 0;
}

.dash-card__title {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-compact);
}

.dash-card__subtitle {
  margin: var(--mp-space-4) 0 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-compact);
}

.dash-card__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  margin-inline-start: auto;
}

.dash-card__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  min-width: 0;
  padding: 0 var(--mp-component-card-padding) var(--mp-component-card-padding);
}

.dash-card__headline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-16);
}

.dash-card__figure {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--mp-space-8);
  min-width: 0;
}

.dash-card__caption {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

/* Beside the figure while both fit; under it when the figure is long. */
.dash-card__aside {
  flex: 1 1 var(--mp-component-toolbar-titleMinWidth);
  min-width: 0;
  margin-inline-start: auto;
}

/* The figures at the foot, spread across it: the first at the start, the last at the end. A
   label never breaks inside a word; a row too narrow for them all wraps. */
.dash-card__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--mp-space-12) var(--mp-space-24);
  margin-top: auto;
  padding-top: var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);
}

.dash-card__footer > div {
  min-width: max-content;
}

.dash-card__footer > div:last-child:not(:first-child) {
  text-align: end;
}
</style>
