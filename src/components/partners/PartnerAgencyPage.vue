<script setup lang="ts">
import { computed } from 'vue'
import PartnerMark from './PartnerMark.vue'
import PartnerRating from './PartnerRating.vue'
import PartnerReviews from './PartnerReviews.vue'
import PartnerTierChip from './PartnerTierChip.vue'
import { TIER_NOTE } from '@/partners/directory'
import type { PartnerCompany, PartnerReview } from '@/partners/model'
import { ratingOf, siteHost } from '@/partners/model'
import type { ProfileFields } from '@/partners/profile'
import { pictureSrc } from '@/partners/appArt'
import { formatCurrency } from '@/utils/formatCurrency'

// An agency's page in the partner directory, as a merchant sees it: who it is, what it does and for
// whom, how to reach it, and what its customers say. The agency's own preview draws it from the form.

const props = withDefaults(defineProps<{
  company: PartnerCompany
  fields: ProfileFields
  reviews: PartnerReview[]
  /** 1 where it is the page itself, 2 as a preview on another. */
  headingLevel?: 1 | 2
}>(), {
  headingLevel: 2,
})
defineSlots<{
  /** At the end of the head: Email the agency. */
  actions?(): unknown
  /** Beside the average of the reviews: Write a review. */
  review?(): unknown
}>()

const rating = computed(() => ratingOf(props.reviews))
/** A store without a name is still being typed. */
const built = computed(() => props.fields.work.filter((one) => one.store.trim()))
const facts = computed(() => [
  { label: 'Works with', values: props.fields.products },
  { label: 'Industries', values: props.fields.industries },
  { label: 'Countries', values: props.fields.countries },
  { label: 'Languages', values: props.fields.languages },
].filter((fact) => fact.values.length))
const website = computed(() => siteHost(props.fields.website))
</script>

<template>
  <v-card flat border rounded="lg" class="partner-agency">
    <header class="partner-agency__head">
      <PartnerMark :look="company.look" :src="fields.logo || undefined" size="lg" />
      <div class="partner-agency__who">
        <div class="d-flex flex-wrap align-center gap-2">
          <component :is="`h${headingLevel}`" class="partner-agency__name">{{ company.name }}</component>
          <v-tooltip :text="TIER_NOTE" location="bottom">
            <template #activator="{ props: tip }"><PartnerTierChip v-bind="tip" :tier="company.tier" /></template>
          </v-tooltip>
        </div>
        <p class="mb-0 mt-1">{{ fields.summary || 'Your one-line summary shows here.' }}</p>
        <div class="partner-agency__meta">
          <PartnerRating v-if="rating" :average="rating.average" :count="rating.count" />
          <span v-if="fields.projectsFrom" class="partner-agency__price">Projects from {{ formatCurrency(fields.projectsFrom) }}</span>
          <span>Partner since {{ company.since }}</span>
        </div>
      </div>
      <div v-if="$slots.actions" class="partner-agency__actions"><slot name="actions" /></div>
    </header>

    <div class="partner-agency__body">
      <div class="partner-agency__main">
        <section>
          <component :is="`h${headingLevel + 1}`" class="mp-section-title mb-2">About</component>
          <p class="partner-agency__text">{{ fields.description || 'Your description shows here.' }}</p>
        </section>
        <section v-if="built.length">
          <component :is="`h${headingLevel + 1}`" class="mp-section-title mb-3">Stores they built</component>
          <ul class="partner-agency__work">
            <li v-for="(one, index) in built" :key="index">
              <img :src="pictureSrc(one.picture, one.hue)" alt="" loading="lazy">
              <div class="font-weight-medium">{{ one.store }}</div>
              <div class="partner-agency__muted">{{ one.what }}</div>
            </li>
          </ul>
        </section>
        <section v-if="fields.services.length">
          <component :is="`h${headingLevel + 1}`" class="mp-section-title mb-3">Services</component>
          <div class="d-flex flex-wrap gap-2">
            <v-chip v-for="service in fields.services" :key="service" size="small" variant="tonal">{{ service }}</v-chip>
          </div>
        </section>
        <section>
          <component :is="`h${headingLevel + 1}`" class="mp-section-title mb-3">Reviews</component>
          <PartnerReviews :reviews="reviews" :subject="company.name" readonly>
            <template v-if="$slots.review" #action><slot name="review" /></template>
          </PartnerReviews>
        </section>
      </div>
      <aside class="partner-agency__side" aria-label="Contact and facts">
        <dl class="partner-agency__facts">
          <div v-if="fields.email"><dt>Email</dt><dd><a :href="`mailto:${fields.email}`" class="mp-link">{{ fields.email }}</a></dd></div>
          <div v-if="fields.phone"><dt>Phone</dt><dd><a :href="`tel:${fields.phone.replace(/[^+\d]/g, '')}`" class="mp-link">{{ fields.phone }}</a></dd></div>
          <div v-if="website"><dt>Website</dt><dd>{{ website }}</dd></div>
          <div v-for="fact in facts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.values.join(', ') }}</dd></div>
        </dl>
      </aside>
    </div>
  </v-card>
</template>

<style scoped>
.partner-agency {
  font-size: var(--mp-fontSize-14);
  padding: var(--mp-component-card-paddingSpacious);
  container-type: inline-size;
}

.partner-agency__head {
  display: flex;
  gap: var(--mp-space-20);
}

.partner-agency__who {
  flex: 1 1 auto;
  min-width: 0;
}

.partner-agency__actions {
  flex: none;
}

.partner-agency__name {
  margin: 0;
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.25;
}

.partner-agency__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-16);
  margin-top: var(--mp-space-8);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.partner-agency__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: var(--mp-space-40);
  margin-top: var(--mp-space-32);
}

.partner-agency__main {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-32);
  min-width: 0;
}

.partner-agency__text {
  margin: 0;
  max-width: 68ch;
  white-space: pre-line;
}

.partner-agency__price {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-medium);
}

.partner-agency__work {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: var(--mp-space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

.partner-agency__work img {
  display: block;
  width: 100%;
  margin-bottom: var(--mp-space-8);
  border-radius: var(--mp-radius-12);
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.partner-agency__muted {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.partner-agency__facts {
  display: grid;
  gap: var(--mp-space-16);
  margin: 0;
}

.partner-agency__facts dt {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.partner-agency__facts dd {
  margin: 0;
  overflow-wrap: anywhere;
}

/* On a phone each store is a line: its picture small, the words beside it. */
@container (max-width: 480px) {
  .partner-agency__work {
    grid-template-columns: minmax(0, 1fr);
  }

  .partner-agency__work li {
    display: grid;
    grid-template-columns: 104px minmax(0, 1fr);
    column-gap: var(--mp-space-12);
    align-content: center;
  }

  .partner-agency__work img {
    grid-row: span 2;
    margin-bottom: 0;
    border-radius: var(--mp-radius-10);
  }
}

@container (max-width: 640px) {
  .partner-agency__head {
    flex-wrap: wrap;
  }

  .partner-agency__body {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mp-space-28);
  }
}
</style>
