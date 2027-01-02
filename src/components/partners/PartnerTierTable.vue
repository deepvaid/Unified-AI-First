<script setup lang="ts">
import { ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import type { PartnerTier } from '@/partners/model'
import { PARTNER_TIERS } from '@/partners/model'
import type { BenefitGroup, BenefitValue } from '@/partners/tiers'

// What each tier gives, side by side, the partner's own column marked. On a phone one tier at a time, as five columns
// do not fit: it starts at the partner's own.

const props = defineProps<{
  groups: BenefitGroup[]
  /** The partner's own tier. Absent: nobody's, as for someone who is not a partner yet. */
  tier?: PartnerTier
  /** What the partner agreed on for itself, by the title of its row: the columns keep what the tiers give. */
  yours?: Record<string, string>
}>()
const { mdAndUp } = useDisplay()
const picked = ref<PartnerTier>(props.tier ?? 'Select')
watch(() => props.tier, (tier) => { if (tier) picked.value = tier })
const words = (value: BenefitValue) => (value === true ? 'Yes' : value === false ? 'Not yet' : value)
</script>

<template>
  <div v-if="mdAndUp" class="tier-table__scroll">
    <table class="tier-table">
      <caption class="d-sr-only">What each tier gives a partner</caption>
      <thead>
        <tr>
          <th scope="col">Benefit</th>
          <th v-for="one in PARTNER_TIERS" :key="one" scope="col" :class="{ 'is-own': one === tier }">{{ one }}<span v-if="one === tier" class="tier-table__you">You</span></th>
        </tr>
      </thead>
      <tbody v-for="group in groups" :key="group.title">
        <tr>
          <th scope="rowgroup" class="tier-table__group">{{ group.title }}</th>
          <td v-for="one in PARTNER_TIERS" :key="one" :class="{ 'is-own': one === tier }" />
        </tr>
        <tr v-for="row in group.rows" :key="row.title">
          <th scope="row">{{ row.title }}<span class="tier-table__detail">{{ row.detail }}</span><span v-if="yours?.[row.title]" class="tier-table__yours">Yours: {{ yours[row.title] }}</span></th>
          <td v-for="(one, index) in PARTNER_TIERS" :key="one" :class="{ 'is-own': one === tier }">
            <template v-if="typeof row.values[index] === 'boolean'">
              <v-icon size="18" :class="row.values[index] ? 'text-success' : 'tier-table__none'" aria-hidden="true">{{ row.values[index] ? 'check' : 'minus' }}</v-icon>
              <span class="d-sr-only">{{ words(row.values[index]!) }}</span>
            </template>
            <template v-else>{{ row.values[index] }}</template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <div v-else class="tier-list">
    <MpSegmentedControl v-model="picked" ariaLabel="Tier to show" :items="PARTNER_TIERS.map((one) => ({ value: one, label: one }))" />
    <section v-for="group in groups" :key="group.title">
      <h3 class="tier-table__group">{{ group.title }}</h3>
      <dl>
        <div v-for="row in group.rows" :key="row.title">
          <dt>{{ row.title }}<span class="tier-table__detail">{{ row.detail }}</span><span v-if="yours?.[row.title]" class="tier-table__yours">Yours: {{ yours[row.title] }}</span></dt>
          <dd :class="{ 'tier-table__none': row.values[PARTNER_TIERS.indexOf(picked)] === false }">{{ words(row.values[PARTNER_TIERS.indexOf(picked)]!) }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.tier-table__scroll {
  overflow-x: auto;
}

.tier-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--mp-fontSize-14);
}

.tier-table th,
.tier-table td {
  padding: var(--mp-space-12) var(--mp-space-12);
  border-bottom: 1px solid var(--border-subtle);
  font-weight: var(--mp-fontWeight-regular);
  text-align: start;
  vertical-align: top;
}

.tier-table thead th {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

.tier-table th:first-child {
  width: 34%;
  padding-inline-start: 0;
}

.tier-table tbody th[scope='row'] {
  font-weight: var(--mp-fontWeight-medium);
}

.tier-table td {
  width: 16.5%;
}

/* The partner's own column. */
.tier-table .is-own {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.tier-table thead .is-own {
  border-start-start-radius: var(--mp-radius-8);
  border-start-end-radius: var(--mp-radius-8);
}

.tier-table__you {
  margin-inline-start: var(--mp-space-6);
  font-weight: var(--mp-fontWeight-semibold);
}

.tier-table .tier-table__group,
.tier-list .tier-table__group {
  padding-block: var(--mp-space-20) var(--mp-space-8);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
}

.tier-table__detail {
  display: block;
  margin-top: var(--mp-space-2);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
}

.tier-table__yours {
  display: block;
  margin-top: var(--mp-space-2);
  font-size: var(--mp-fontSize-13);
}

.tier-table__none {
  color: var(--on-surface-muted);
}

.tier-list dl {
  margin: 0;
}

.tier-list dl > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr) fit-content(45%);
  gap: var(--mp-space-16);
  padding-block: var(--mp-space-10);
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--mp-fontSize-14);
}

.tier-list dt {
  font-weight: var(--mp-fontWeight-medium);
}

.tier-list dd {
  margin: 0;
  font-weight: var(--mp-fontWeight-medium);
  text-align: end;
}
</style>
