<script setup lang="ts">
import { computed } from 'vue'
import PartnerPageHead from './PartnerPageHead.vue'
import PartnerPictures from './PartnerPictures.vue'
import PartnerRating from './PartnerRating.vue'
import PartnerReviews from './PartnerReviews.vue'
import PartnerTierChip from './PartnerTierChip.vue'
import { TIER_NOTE } from '@/partners/directory'
import type { PartnerCompany, PartnerReview } from '@/partners/model'
import { ratingOf, siteHost } from '@/partners/model'
import { workPicture } from '@/partners/pictures'
import type { ProfileFields } from '@/partners/profile'
import { formatCurrency } from '@/utils/formatCurrency'

// An agency's page in the partner directory, as a merchant sees it: who it is, the stores it built, what it does and
// for whom, how to reach it, and what its customers say. The agency's own preview draws it from the form, in a card.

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
  /** At the end of the head, and in the card: Email the agency. */
  actions?(): unknown
  /** Beside the average of the reviews: Write a review. */
  review?(): unknown
}>()

const under = computed(() => `h${props.headingLevel + 1}`)
const rating = computed(() => ratingOf(props.reviews))
/** A store without a name is still being typed. */
const built = computed(() => props.fields.work.filter((one) => one.store.trim())
  .map((one) => ({ src: workPicture(one), alt: `Work for ${one.store}`, title: one.store, line: one.what })))
const facts = computed(() => [
  { label: 'Works with', values: props.fields.products },
  { label: 'Industries', values: props.fields.industries },
  { label: 'Languages', values: props.fields.languages },
].filter((fact) => fact.values.length))
const website = computed(() => siteHost(props.fields.website))
</script>

<template>
  <div class="partner-agency" :class="{ 'partner-agency--preview': headingLevel === 2 }">
    <PartnerPageHead :look="company.look" :logo="fields.logo || undefined" :name="company.name" :line="fields.summary || 'Your one-line summary shows here.'" :heading-level="headingLevel">
      <template #title-append><PartnerTierChip :tier="company.tier" /></template>
      <template #facts>
        <PartnerRating v-if="rating" :average="rating.average" :count="rating.count" />
        <strong v-if="fields.projectsFrom">Projects from {{ formatCurrency(fields.projectsFrom) }}</strong>
        <span v-if="fields.countries.length">{{ fields.countries.join(', ') }}</span>
        <span>Partner since {{ company.since }}</span>
      </template>
      <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    </PartnerPageHead>

    <div class="listing">
      <section v-if="built.length > 1">
        <component :is="under" class="listing__title">Stores they built</component>
        <PartnerPictures :pictures="built" />
      </section>

      <div class="listing__body">
        <div class="listing__about">
          <!-- One store by itself stands over the words, beside the card. -->
          <section v-if="built.length === 1">
            <component :is="under" class="listing__title">A store they built</component>
            <PartnerPictures :pictures="built" />
          </section>
          <section>
            <component :is="under" class="listing__title">What they do</component>
            <p class="listing__text">{{ fields.description || 'Your description shows here.' }}</p>
            <ul v-if="fields.services.length" class="listing__can" aria-label="Services">
              <li v-for="service in fields.services" :key="service"><v-icon size="18" color="primary" aria-hidden="true">check</v-icon>{{ service }}</li>
            </ul>
          </section>
        </div>

        <aside class="listing__side" aria-label="Contact and facts">
          <div class="partner-agency__card" :class="{ listing__card: headingLevel === 1 }">
            <div v-if="fields.projectsFrom" class="partner-agency__price">
              <span class="listing__muted">Projects from</span>
              <strong>{{ formatCurrency(fields.projectsFrom) }}</strong>
            </div>
            <div v-if="$slots.actions" class="partner-agency__do"><slot name="actions" /></div>
            <dl class="listing__facts">
              <div v-if="fields.email"><dt>Email</dt><dd><a :href="`mailto:${fields.email}`" class="mp-link">{{ fields.email }}</a></dd></div>
              <div v-if="fields.phone"><dt>Phone</dt><dd><a :href="`tel:${fields.phone.replace(/[^+\d]/g, '')}`" class="mp-link">{{ fields.phone }}</a></dd></div>
              <div v-if="website"><dt>Website</dt><dd>{{ website }}</dd></div>
              <div v-for="fact in facts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.values.join(', ') }}</dd></div>
              <div><dt>Partner tier</dt><dd>{{ company.tier }}. <span class="listing__muted">{{ TIER_NOTE }}</span></dd></div>
            </dl>
          </div>
        </aside>

        <section class="listing__more">
          <div>
            <component :is="under" class="listing__title">Reviews</component>
            <PartnerReviews :reviews="reviews" :subject="company.name" readonly>
              <template v-if="$slots.review" #action><slot name="review" /></template>
            </PartnerReviews>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;
@use './listing';

.partner-agency {
  display: grid;
  gap: var(--mp-space-40);
}

.partner-agency--preview {
  padding: var(--mp-component-card-paddingSpacious);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.partner-agency__card {
  display: grid;
  gap: var(--mp-space-16);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .partner-agency--preview {
    padding: var(--mp-component-card-paddingCompact);
  }
}

/* As wide as the page, its facts stand beside each other. */
@container (max-width: 800px) {
  .partner-agency__card .listing__facts {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  }
}

/* Taller than an app's card, it needs a taller window to show its foot. */
@media (max-height: 719px) {
  .partner-agency__card.listing__card {
    position: static;
  }
}

.partner-agency__do {
  padding-bottom: var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);

  :deep(.v-btn) {
    width: 100%;
  }
}

.partner-agency__price {
  display: grid;

  strong {
    font-size: var(--mp-fontSize-24);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-tight);
    line-height: 1.25;
  }
}
</style>
