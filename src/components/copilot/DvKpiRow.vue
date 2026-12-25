<script setup lang="ts">
/**
 * DvKpiRow — the figures of an answer, inside its card: the one that was asked about large, with its change,
 * and the others on one line beside or under it. The card's title says what the first one is; where it names
 * something else, `label-first` does.
 */
defineProps<{
  kpis: Array<{
    label: string
    value: string
    trend?: string
    /** Unset: neither good nor bad. */
    trendUp?: boolean
    /** Drawn no more: on a card of an older conversation. */
    icon?: string
  }>
  /** Show the first figure's name too. */
  labelFirst?: boolean
}>()

const tone = (up?: boolean) => (up === undefined ? 'is-flat' : up ? 'is-up' : 'is-down')
</script>

<template>
  <dl class="dv-kpi-row">
    <div v-for="(kpi, i) in kpis" :key="i" class="dv-kpi" :class="{ 'dv-kpi--main': i === 0 }">
      <dt :class="{ 'd-sr-only': i === 0 && !labelFirst }">{{ kpi.label }}</dt>
      <dd>
        {{ kpi.value }}
        <span v-if="kpi.trend" class="dv-kpi__trend" :class="tone(kpi.trendUp)">
          <v-icon v-if="i === 0 && kpi.trendUp !== undefined" size="14">{{ kpi.trendUp ? 'trending-up' : 'trending-down' }}</v-icon>{{ kpi.trend }}
        </span>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.dv-kpi-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--mp-space-8) var(--mp-space-28);
  margin: 0;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  white-space: nowrap;
}

.dv-kpi dt {
  color: var(--on-surface-muted);
}

.dv-kpi dd {
  margin: 0;
  font-weight: var(--mp-fontWeight-medium);
  font-variant-numeric: tabular-nums;
}

.dv-kpi__trend {
  font-weight: var(--mp-fontWeight-regular);
}

/* The figure asked about. In a narrow panel it has the line to itself, in a wide card the others follow it. */
.dv-kpi--main {
  margin-inline-end: var(--mp-space-32);
}

.dv-kpi--main dd {
  display: flex;
  align-items: baseline;
  gap: var(--mp-space-8);
  font-size: var(--mp-fontSize-28);
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: var(--mp-letterSpacing-tight);
  line-height: var(--mp-lineHeight-tight);
}

.dv-kpi--main .dv-kpi__trend {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: var(--mp-letterSpacing-normal);
}

.is-up {
  color: rgb(var(--v-theme-success));
}

.is-down {
  color: rgb(var(--v-theme-error));
}

.is-flat {
  color: var(--on-surface-muted);
}
</style>
