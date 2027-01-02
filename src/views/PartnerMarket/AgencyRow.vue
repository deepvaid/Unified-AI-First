<script setup lang="ts">
// One agency in the directory's list: a store it built and what that store says of it, then what it does, its rating, its
// price and where it works, and why it fits what was asked. Straight on the page, with no box around it. A press anywhere on
// it opens the agency; the link is its name, so that a screen reader says the name and reads the rest as text.
import { computed } from 'vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerRating from '@/components/partners/PartnerRating.vue'
import PartnerTierChip from '@/components/partners/PartnerTierChip.vue'
import type { ListedAgency } from '@/partners/directory'
import { fitsNeeds, workToShow } from '@/partners/directory'
import { ratingOf, slugOf } from '@/partners/model'
import { workPicture } from '@/partners/pictures'
import { formatCurrency } from '@/utils/formatCurrency'

const props = withDefaults(defineProps<{
  agency: ListedAgency
  /** What the merchant typed. */
  text: string
  /** It stands under a heading that names its tier. */
  underTier?: boolean
  /** `compact` leaves its picture out on a phone. */
  density?: 'default' | 'compact'
  /** 3 under another heading than a tier's. */
  headingLevel?: 2 | 3
}>(), {
  density: 'default',
  headingLevel: 2,
})

const company = computed(() => props.agency.company)
const fields = computed(() => props.agency.fields)
const rating = computed(() => ratingOf(props.agency.profile.reviews))
const fitting = computed(() => fitsNeeds(props.agency, props.text))
const shown = computed(() => workToShow(props.agency))
const services = computed(() => {
  const { services: all } = fields.value
  return all.length > 4 ? `${all.slice(0, 3).join(', ')} and ${all.length - 3} more` : all.join(', ')
})
</script>

<template>
  <div class="agency-row" :class="`agency-row--${density}`">
    <img v-if="shown" :src="workPicture(shown.work)" alt="" class="agency-row__picture" loading="lazy" width="640" height="400">
    <div class="agency-row__body">
      <div class="agency-row__head">
        <PartnerMark :look="company.look" :src="fields.logo || undefined" />
        <div class="min-width-0">
          <div class="agency-row__title">
            <component :is="underTier ? 'h3' : `h${headingLevel}`" class="agency-row__name"><RouterLink :to="{ name: 'PartnerAgency', params: { slug: slugOf(company.name) } }">{{ company.name }}</RouterLink></component>
            <PartnerTierChip v-if="!underTier" :tier="company.tier" />
          </div>
          <div class="agency-row__facts">
            <PartnerRating v-if="rating" :average="rating.average" :count="rating.count" />
            <span v-else>No reviews yet</span>
            <span v-if="fields.projectsFrom" class="agency-row__price">Projects from {{ formatCurrency(fields.projectsFrom) }}</span>
            <span>{{ fields.countries.join(', ') }}</span>
          </div>
        </div>
      </div>
      <p class="agency-row__line">{{ fields.summary }}</p>
      <blockquote v-if="shown?.said" class="agency-row__said">“{{ shown.said }}”<cite>{{ shown.work.store }}</cite></blockquote>
      <p v-else-if="shown" class="agency-row__said">Built {{ shown.work.store }}: {{ shown.work.what }}</p>
      <div v-if="fitting.length" class="d-flex flex-wrap gap-2" role="group" :aria-label="`Why ${company.name} fits`">
        <v-chip v-for="need in fitting" :key="need" size="small" variant="tonal" color="success" prepend-icon="check">{{ need }}</v-chip>
      </div>
      <p v-else class="agency-row__does">{{ services }}</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;

.agency-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 8fr);
  align-items: center;
  gap: var(--mp-space-28);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-14);

  p {
    margin: 0;
  }
}

/* The link covers the row. */
.agency-row__name a {
  color: inherit;
  text-decoration: none;
  /* Reached with the keyboard, its row stops under the bar and its tier's heading. */
  scroll-margin-top: calc(var(--mp-space-64) + var(--mp-space-48) + var(--mp-space-80));

  &::after {
    position: absolute;
    border-radius: var(--mp-component-card-radius);
    content: '';
    inset: 0;
  }

  &:focus-visible {
    outline: none;
  }

  &:focus-visible::after {
    outline: 2px solid var(--focus-ring);
    outline-offset: var(--mp-space-6);
  }
}

.agency-row__picture {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-secondary);
  object-fit: cover;
  /* A store with a white top still has an edge on a white page. */
  outline: 1px solid color-mix(in srgb, var(--on-surface) 10%, transparent);
  outline-offset: -1px;
}

.agency-row__body {
  display: grid;
  gap: var(--mp-space-10);
  min-width: 0;
}

/* No store to show: its words take the row. */
.agency-row__body:first-child {
  grid-column: 1 / -1;
}

.agency-row__head {
  display: flex;
  gap: var(--mp-space-14);
}

.agency-row__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-10);
}

.agency-row__name {
  margin: 0;
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-snug);
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.agency-row:hover .agency-row__name a {
  text-decoration: underline;
  text-underline-offset: var(--mp-space-4);
}

.agency-row__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-2) var(--mp-space-16);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.agency-row__price {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-medium);
}

.agency-row__line {
  font-size: var(--mp-fontSize-16);
  text-wrap: pretty;
}

.agency-row__said {
  margin: 0;
  color: var(--on-surface-muted);
  text-wrap: pretty;

  cite {
    margin-inline-start: var(--mp-space-8);
    color: var(--on-surface);
    font-size: var(--mp-fontSize-13);
    font-style: normal;
  }
}

.agency-row__does {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

/* The words are taller than the picture here: both start at the top. */
@media (max-width: 1180px) {
  .agency-row {
    align-items: start;
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .agency-row {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mp-space-16);
  }

  .agency-row--compact .agency-row__picture {
    display: none;
  }
}
</style>
