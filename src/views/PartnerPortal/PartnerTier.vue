<script setup lang="ts">
// Your tier: how far the next one is and the one thing that gets you there, what it adds and is worth, where merchants see
// you now, and all four side by side. Some of it is still a proposal (src/partners/tiers.ts), and the page says what.
import { computed } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import PartnerTierSteps from '@/components/partners/PartnerTierSteps.vue'
import PartnerTierTable from '@/components/partners/PartnerTierTable.vue'
import { listedAgencies, placeOf } from '@/partners/directory'
import { PARTNER_TIERS, isAgency } from '@/partners/model'
import { SAME_FOR_ALL, TIERS_NOTE, TIER_RULE, addsMoney, addsProposed, changesAt, missingText, ownBenefits, tierAbove, tierTable } from '@/partners/tiers'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { formatCurrency } from '@/utils/formatCurrency'
import AgencyRow from '@/views/PartnerMarket/AgencyRow.vue'

const portal = usePartnerPortal()
const network = usePartnerNetwork()
const company = computed(() => portal.company)
const next = computed(() => tierAbove(company.value.tier))
/** Its own terms: no tier adds to those. */
const yours = computed(() => ownBenefits(company.value, portal.ownTerms))
const added = computed(() => (next.value ? changesAt(company.value, next.value).filter((one) => !(one.title in yours.value)) : []))
/** One kind of partner is enough: the nearest way is shown, and another in a line. */
const nearest = computed(() => portal.tierPaths[0])
const other = computed(() => (nearest.value?.met ? undefined : portal.tierPaths[1]))
/** What it can do about it; nobody can be referred while nothing can be sent. */
const act = computed(() => (portal.locked && nearest.value?.act?.to.name === 'PartnerReferrals' ? undefined : nearest.value?.act))

/** As merchants see it in the directory, for an agency that is in it. */
const listed = computed(() => listedAgencies(network.agencies).find((one) => one.company.id === company.value.id))
const place = computed(() => {
  const now = placeOf(network.agencies, company.value.id)
  const { value: tier } = next
  const then = tier ? placeOf(network.agencies.map((one) => (one.company.id === company.value.id ? { ...one, company: { ...one.company, tier } } : one)), company.value.id) : now
  return `Number ${now} of ${listedAgencies(network.agencies).length} in the agency directory.${then < now ? ` ${tier} would put you at number ${then} today.` : ''}`
})
</script>

<template>
  <div class="tier">
    <MpPageHeader title="Your tier" :subtitle="`${company.name} is at ${company.tier}, tier ${PARTNER_TIERS.indexOf(company.tier) + 1} of ${PARTNER_TIERS.length}`" />
    <MpAlert v-if="portal.suspended" live="off" title="You are suspended">Your tier stays as it is.{{ next ? ' You can reach the next one again once you are active.' : '' }}</MpAlert>

    <section class="tier-now" aria-labelledby="tier-now">
      <PartnerTierSteps :tier="company.tier" />
      <div class="tier-now__words">
        <h2 id="tier-now">{{ portal.tierStanding }}</h2>
        <p>Maropost sets your tier by hand. {{ TIER_RULE }}{{ portal.ownTerms ? ' Your own terms stay the same at every tier.' : '' }}</p>
        <v-btn v-if="act" color="primary" :to="act.to">{{ act.label }}</v-btn>
      </div>
      <div v-if="nearest" class="tier-now__way">
        <div v-for="mark in nearest.marks" :key="mark.title">
          <div class="tier-mark">
            <span>{{ mark.title }}</span>
            <span class="tier-mark__count"><v-icon v-if="mark.met" size="16" class="text-success" aria-hidden="true">check</v-icon><strong>{{ mark.value }}</strong><template v-if="mark.note"> · {{ mark.note }}</template></span>
          </div>
          <v-progress-linear :model-value="mark.part * 100" :color="mark.met ? 'success' : 'primary'" rounded height="6" :aria-label="`${mark.title}: ${mark.value}${mark.note && `, ${mark.note}`}`" />
        </div>
        <p v-if="other">Or {{ other.title.replace('As', other.type === 'advisor' ? 'as a' : 'as an') }} you still need {{ missingText(other) }}. <RouterLink v-if="other.act" :to="other.act.to" class="mp-link">{{ other.act.label }}</RouterLink></p>
      </div>
    </section>

    <section v-if="next" aria-labelledby="tier-adds">
      <h2 id="tier-adds" class="tier__title">What {{ next }} adds</h2>
      <p class="tier__line"><template v-if="portal.tierGain > 0"><strong>{{ formatCurrency(portal.tierGain) }} more this month</strong>, with the customers and sales you have now.<template v-if="addsProposed(added)"> The part of app sales is a proposal, not decided yet.</template></template><template v-else>{{ addsMoney(added) ? '' : 'It pays the same. ' }}This gets better:</template></p>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <dl class="tier-adds">
          <div v-for="one in added" :key="one.title">
            <dt>{{ one.title }}</dt>
            <dd><strong>{{ one.value === true ? 'Yes' : one.value }}</strong><span>{{ one.before ? `Now: ${one.before === true ? 'yes' : one.before}` : 'Not yet' }}</span></dd>
          </div>
        </dl>
      </v-card>
    </section>

    <section v-if="isAgency(company) && !company.suspended" aria-labelledby="tier-seen">
      <h2 id="tier-seen" class="tier__title">How merchants see you</h2>
      <template v-if="listed">
        <p class="tier__line">{{ place }}</p>
        <v-card flat border rounded="lg" class="mp-card-inset"><AgencyRow :agency="listed" text="" :heading-level="3" /></v-card>
      </template>
      <p v-else class="tier__line mb-0">They do not see you yet: your agency profile is not in the directory. <RouterLink :to="{ name: 'PartnerProfile' }" class="mp-link">Open the profile</RouterLink></p>
    </section>

    <section aria-labelledby="tier-all">
      <h2 id="tier-all" class="tier__title">All four tiers</h2>
      <p class="tier__line">{{ next ? '' : 'You are at the top: you have everything in the last column. ' }}{{ TIERS_NOTE }}</p>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <PartnerTierTable :groups="tierTable(company)" :tier="company.tier" :yours="yours" />
        <p class="text-body-2 text-medium-emphasis mt-5 mb-0">{{ SAME_FOR_ALL }}</p>
      </v-card>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.tier {
  display: grid;
  gap: var(--mp-space-40);
  font-size: var(--mp-fontSize-14);
  container-type: inline-size;
}

.tier__title {
  margin: 0;
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-snug);
}

.tier__line {
  margin: var(--mp-space-2) 0 var(--mp-space-20);
  color: var(--on-surface-muted);
  text-wrap: pretty;

  strong {
    color: var(--on-surface);
    font-weight: var(--mp-fontWeight-semibold);
  }
}

/* Where it stands, and the one thing to do about it. */
.tier-now {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-28) var(--mp-space-48);
  margin-top: calc(-1 * var(--mp-space-16));
  padding: var(--mp-space-28) var(--mp-space-32);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);

  > :first-child {
    grid-column: 1 / -1;
  }
}

.tier-now__words {
  h2 {
    margin: 0;
    font-size: var(--mp-fontSize-24);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-tight);
    line-height: 1.25;
    text-wrap: balance;
  }

  p {
    margin: var(--mp-space-10) 0 var(--mp-space-20);
    color: var(--on-surface-muted);
    text-wrap: pretty;
  }
}

.tier-now__way {
  display: grid;
  align-content: center;
  gap: var(--mp-space-16);

  p {
    margin: 0;
    color: var(--on-surface-muted);
    font-size: var(--mp-fontSize-13);
    text-wrap: pretty;
  }

  a {
    margin-inline-start: var(--mp-space-8);
  }
}

.tier-mark {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--mp-space-2) var(--mp-space-16);
  margin-bottom: var(--mp-space-6);
}

.tier-mark__count {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-variant-numeric: tabular-nums;

  strong {
    color: var(--on-surface);
    font-weight: var(--mp-fontWeight-medium);
  }
}

/* What it becomes, and under it what it is now. */
.tier-adds {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 var(--mp-space-48);
  margin: 0;

  /* The first of each column: the card's own edge is above it. */
  > :nth-child(-n + 2) {
    padding-top: 0;
    border-top: 0;
  }

  > div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) fit-content(55%);
    gap: var(--mp-space-16);
    padding-block: var(--mp-space-12);
    border-top: 1px solid var(--border-subtle);
  }

  dd {
    margin: 0;
    text-align: end;
  }

  strong {
    display: block;
    font-weight: var(--mp-fontWeight-semibold);
  }

  span {
    color: var(--on-surface-muted);
    font-size: var(--mp-fontSize-13);
  }
}

@container (max-width: 760px) {
  .tier-now {
    grid-template-columns: minmax(0, 1fr);
    padding: var(--mp-space-20);
  }

  .tier-adds {
    grid-template-columns: minmax(0, 1fr);

    > :nth-child(2) {
      padding-top: var(--mp-space-12);
      border-top: 1px solid var(--border-subtle);
    }
  }
}
</style>
