<script setup lang="ts">
// One agency in the directory's list: what it does, its rating, its price and where it works, and why it fits what was asked.
import { computed } from 'vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerRating from '@/components/partners/PartnerRating.vue'
import PartnerTierChip from '@/components/partners/PartnerTierChip.vue'
import { pictureSrc } from '@/partners/appArt'
import type { ListedAgency } from '@/partners/directory'
import { TIER_NOTE, fitsNeeds } from '@/partners/directory'
import { ratingOf, slugOf } from '@/partners/model'
import { formatCurrency } from '@/utils/formatCurrency'

const props = defineProps<{
  agency: ListedAgency
  /** What the merchant typed. */
  text: string
  /** It stands under a heading that names its tier. */
  underTier?: boolean
}>()

const company = computed(() => props.agency.company)
const fields = computed(() => props.agency.fields)
const rating = computed(() => ratingOf(props.agency.profile.reviews))
const fitting = computed(() => fitsNeeds(props.agency, props.text))
</script>

<template>
  <v-card flat border rounded="lg" class="agency-row" :to="{ name: 'PartnerAgency', params: { slug: slugOf(company.name) } }">
    <PartnerMark :look="company.look" :src="fields.logo || undefined" size="lg" />
    <div class="agency-row__body">
      <div class="agency-row__head">
        <component :is="underTier ? 'h3' : 'h2'" class="mp-section-title">{{ company.name }}</component>
        <v-tooltip v-if="!underTier" :text="TIER_NOTE" location="bottom">
          <template #activator="{ props: tip }"><PartnerTierChip v-bind="tip" :tier="company.tier" /></template>
        </v-tooltip>
      </div>
      <p class="mt-1 mb-0">{{ fields.summary }}</p>
      <div class="agency-row__facts">
        <PartnerRating v-if="rating" :average="rating.average" :count="rating.count" />
        <span v-else>No reviews yet</span>
        <span v-if="fields.projectsFrom" class="agency-row__price">Projects from {{ formatCurrency(fields.projectsFrom) }}</span>
        <span>{{ fields.countries.join(', ') }}</span>
      </div>
      <div v-if="fitting.length" class="d-flex flex-wrap gap-2 mt-3" role="group" :aria-label="`Why ${company.name} fits`">
        <v-chip v-for="need in fitting" :key="need" size="small" variant="tonal" color="success" prepend-icon="check">{{ need }}</v-chip>
      </div>
      <div v-else class="d-flex flex-wrap gap-2 mt-3">
        <v-chip v-for="service in fields.services.slice(0, 4)" :key="service" size="small" variant="tonal">{{ service }}</v-chip>
        <span v-if="fields.services.length > 4" class="agency-row__more">and {{ fields.services.length - 4 }} more</span>
      </div>
    </div>
    <div v-if="fields.work.length" class="agency-row__work">
      <img v-for="one in fields.work.slice(0, 2)" :key="one.store" :src="pictureSrc(one.picture, one.hue)" :alt="`${one.store}, a store it built`" loading="lazy">
    </div>
  </v-card>
</template>

<style scoped>
.agency-row {
  display: flex;
  gap: var(--mp-space-20);
  padding: var(--mp-component-card-padding);
  font-size: var(--mp-fontSize-14);
  /* Reached with the keyboard, it stops under the bar and its tier's heading. */
  scroll-margin-top: calc(var(--mp-space-64) + var(--mp-space-48));
}

.agency-row__price {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-medium);
}

.agency-row__work {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--mp-space-8);
}

.agency-row__work img {
  width: 148px;
  border-radius: var(--mp-radius-10);
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

/* Beside the words while there is room for them. */
@media (max-width: 1100px) {
  .agency-row__work {
    display: none;
  }
}

.agency-row__body {
  flex: 1 1 auto;
  min-width: 0;
}

.agency-row__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-10);
}

.agency-row__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-20);
  margin-top: var(--mp-space-8);
}

.agency-row__facts,
.agency-row__more {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.agency-row__more {
  line-height: var(--mp-component-chip-height-md);
}

@media (max-width: 600px) {
  .agency-row {
    flex-direction: column;
    gap: var(--mp-space-12);
  }
}
</style>
