<script setup lang="ts">
// Your tier: how far the next one is, what it adds, and all four side by side. Some of it is still a proposal
// (src/partners/tiers.ts), and the page says what.
import { computed } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerTierSteps from '@/components/partners/PartnerTierSteps.vue'
import PartnerTierTable from '@/components/partners/PartnerTierTable.vue'
import { PARTNER_TIERS } from '@/partners/model'
import { SAME_FOR_ALL, TIERS_NOTE, TIER_RULE, changesAt, ownBenefits, tierAbove, tierTable } from '@/partners/tiers'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const portal = usePartnerPortal()
const company = computed(() => portal.company)
const next = computed(() => tierAbove(company.value.tier))
/** Its own terms: no tier adds to those. */
const yours = computed(() => ownBenefits(company.value, portal.ownTerms))
const added = computed(() => (next.value ? changesAt(company.value, next.value).filter((one) => !(one.title in yours.value)) : []))
const ready = computed(() => portal.tierPaths.some((path) => path.met))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Your tier" :subtitle="`${company.name} is at ${company.tier}, tier ${PARTNER_TIERS.indexOf(company.tier) + 1} of ${PARTNER_TIERS.length}`" />
    <MpAlert v-if="portal.suspended" live="off" title="You are suspended">Your tier stays as it is.{{ next ? ' You can reach the next one again once you are active.' : '' }}</MpAlert>
    <MpAlert live="off">{{ TIERS_NOTE }}</MpAlert>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <PartnerTierSteps :tier="company.tier" />
      <p class="tier-standing">{{ portal.tierStanding }}</p>
      <p class="text-body-2 text-medium-emphasis mb-0">Maropost sets your tier by hand. {{ TIER_RULE }}{{ portal.ownTerms ? ' Your own terms stay the same at every tier.' : '' }}</p>
    </v-card>

    <div v-if="next" class="pp-two">
      <MpWidgetCard :title="`What ${next} takes`" :subtitle="portal.tierPaths.length > 1 ? 'One kind of partner is enough' : undefined">
        <div class="tier-paths">
          <section v-for="path in portal.tierPaths" :key="path.type">
            <h3 v-if="portal.tierPaths.length > 1" class="tier-paths__title">{{ path.title }}</h3>
            <div v-for="mark in path.marks" :key="mark.title" class="tier-mark">
              <div class="tier-mark__line">
                <span>{{ mark.title }}</span>
                <span class="tier-mark__count"><v-icon v-if="mark.met" size="16" class="text-success" aria-hidden="true">check</v-icon><strong>{{ mark.value }}</strong><template v-if="mark.note"> · {{ mark.note }}</template></span>
              </div>
              <v-progress-linear :model-value="mark.part * 100" :color="mark.met ? 'success' : 'primary'" rounded height="6" :aria-label="`${mark.title}: ${mark.value}${mark.note && `, ${mark.note}`}`" />
            </div>
            <p v-if="path.act && !ready" class="text-body-2 mb-0"><RouterLink :to="path.act.to" class="mp-link">{{ path.act.label }}</RouterLink></p>
          </section>
        </div>
      </MpWidgetCard>

      <MpWidgetCard :title="`What ${next} adds`">
        <ul class="pp-history tier-adds">
          <li v-for="one in added" :key="one.title">
            <span>{{ one.title }}<span class="tier-adds__now">Now: {{ one.before || 'not yet' }}</span></span>
            <span class="tier-adds__value"><v-icon v-if="one.value === true" size="18" class="text-success" aria-label="Yes">check</v-icon><template v-else>{{ one.value }}</template></span>
          </li>
        </ul>
      </MpWidgetCard>
    </div>

    <MpWidgetCard title="All four tiers" :subtitle="next ? undefined : 'You are at the top: you have everything in the last column'">
      <PartnerTierTable :groups="tierTable(company)" :tier="company.tier" :yours="yours" />
      <p class="text-body-2 text-medium-emphasis mt-5 mb-0">{{ SAME_FOR_ALL }}</p>
    </MpWidgetCard>
  </div>
</template>

<style scoped lang="scss">
@use './portal';

/* The one line to take away. */
.tier-standing {
  margin: var(--mp-space-20) 0 var(--mp-space-4);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
}

.tier-paths {
  display: grid;
  gap: var(--mp-space-24);
}

.tier-paths section {
  display: grid;
  gap: var(--mp-space-16);
}

.tier-paths__title {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

.tier-mark__line {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--mp-space-2) var(--mp-space-16);
  margin-bottom: var(--mp-space-6);
  font-size: var(--mp-fontSize-14);
}

.tier-mark__count {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-variant-numeric: tabular-nums;
}

.tier-mark__count strong {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-medium);
}

/* A long value wraps too: it never takes the room its name needs. */
.tier-adds li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) fit-content(55%);
}

.tier-adds__now {
  display: block;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.tier-adds__value {
  font-weight: var(--mp-fontWeight-medium);
  text-align: end;
}
</style>
