<script lang="ts">
export interface Figure {
  label: string
  value: string | number
  icon: string
  period?: string
  trend?: string
  trendPositive?: boolean
  subStat?: string
}
</script>

<script setup lang="ts">
import { useDisplay } from 'vuetify'
import MpKpiCard from '@/components/MpKpiCard.vue'

// A page's main figures: cards side by side, as many as fit. On a phone they are lines of one card, so the page's
// own work is not a screen further down.

defineProps<{ figures: Figure[] }>()
const { xs } = useDisplay()
</script>

<template>
  <v-card v-if="xs" flat border rounded="lg" class="mp-card-inset">
    <dl class="partner-figures-list">
      <div v-for="figure in figures" :key="figure.label">
        <dt>{{ figure.label }}<span v-if="figure.period || figure.subStat" class="partner-figures-list__more">{{ figure.period ?? figure.subStat }}</span></dt>
        <dd>{{ figure.value }}<span v-if="figure.trend" class="partner-figures-list__more" :class="figure.trendPositive ? 'is-up' : 'is-down'">{{ figure.trend }}</span></dd>
      </div>
    </dl>
  </v-card>
  <div v-else class="partner-figures">
    <MpKpiCard v-for="figure in figures" :key="figure.label" :label="figure.label" :value="figure.value" :icon="figure.icon" :period="figure.period" :trend="figure.trend" :trend-positive="figure.trendPositive" :sub-stat="figure.subStat" />
  </div>
</template>

<style scoped>
.partner-figures {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--mp-component-card-gap);
}

.partner-figures-list {
  margin: 0;
  font-size: var(--mp-fontSize-14);
}

.partner-figures-list > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mp-space-16);
  padding-block: var(--mp-space-10);
}

.partner-figures-list > div + div {
  border-top: 1px solid var(--border-subtle);
}

.partner-figures-list > div:first-child {
  padding-top: 0;
}

.partner-figures-list > div:last-child {
  padding-bottom: 0;
}

.partner-figures-list dd {
  margin: 0;
  font-size: var(--mp-fontSize-18);
  font-variant-numeric: tabular-nums;
  font-weight: var(--mp-fontWeight-semibold);
  text-align: end;
}

.partner-figures-list__more {
  display: block;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-regular);
}

.partner-figures-list__more.is-up {
  color: var(--pos-ink);
}

.partner-figures-list__more.is-down {
  color: var(--neg-ink);
}
</style>
