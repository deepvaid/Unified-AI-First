<script setup lang="ts">
import { computed } from 'vue'
import { cancelTermsText, deliverySummary } from '@/subscriptions/plans'
import type { SubscriptionPlan } from '@/subscriptions/plans'
import StorefrontAnchor from './StorefrontAnchor.vue'

// How subscribing works, above the grid of a store's Subscription collection
// (/collections/subscription): what each of the store's plans saves, three steps,
// and when a shopper can skip, pause or cancel (cancelTermsText, the one place that
// wording lives). Drawn from the plans it is given, so it follows the store's
// plans as the merchant edits them.

const props = defineProps<{
  /** The store's active plans, the preselected one first. */
  plans: SubscriptionPlan[]
  /** Whether subscribers may skip and pause themselves (the store's self-service settings). */
  can?: { skip: boolean; pause: boolean }
}>()

const terms = computed(() => cancelTermsText(props.plans, props.can))
</script>

<template>
  <section v-if="plans.length" class="sf-subsave" aria-labelledby="sf-subsave-title">
    <h2 id="sf-subsave-title" class="sf-subsave__title">Subscribe and save</h2>
    <ul class="sf-subsave__plans" aria-label="Plans">
      <li v-for="plan in plans" :key="plan.id" class="sf-subsave__plan">
        <span v-if="plan.discountPct > 0" class="sf-subsave__save">Save {{ plan.discountPct }}%</span>
        <span class="sf-subsave__name">{{ plan.name }}</span>
        <span class="sf-subsave__meta">{{ deliverySummary(plan) }}</span>
      </li>
    </ul>
    <ol class="sf-subsave__steps">
      <li>
        <span class="sf-subsave__step">Choose a plan</span>
        <span class="sf-subsave__text">Pick a product below, then the plan that suits you.</span>
      </li>
      <li>
        <span class="sf-subsave__step">Get it delivered</span>
        <span class="sf-subsave__text">Each delivery comes on your plan’s schedule, at its price.</span>
      </li>
      <li>
        <span class="sf-subsave__step">Change or cancel from <StorefrontAnchor href="/account">your account</StorefrontAnchor></span>
        <span class="sf-subsave__text">{{ terms }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. The saving takes the
 * theme's custom badge colour with the ink picked for it, as the claim badges do. */
.sf-subsave {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin: 32px 0 40px;
  padding: 32px;
  border-radius: var(--sf-radius, 8px);
  /* The classic drawing sets no surface: mix one from the theme's own text and background, as the sections drawing does. */
  background: var(--sf-surface, color-mix(in srgb, var(--sf-text, #121011) 4%, var(--sf-bg, #ffffff)));
  color: var(--sf-text, #121011);
}

.sf-subsave__title {
  margin: 0;
  font-family: var(--sf-heading-font, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 25px;
  line-height: 1.2;
  font-weight: 700;
}

.sf-subsave__plans {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-subsave__plan {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 16px;
  border-radius: var(--sf-radius, 8px);
  background: var(--sf-bg, #ffffff);
  color: var(--sf-text, #121011);
}

.sf-subsave__save {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--sf-badge-custom, #f0f0f0);
  color: var(--sf-on-badge-custom, #121011);
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
}

.sf-subsave__name {
  font-size: 16px;
  font-weight: 700;
  line-height: 22px;
}

.sf-subsave__meta,
.sf-subsave__text {
  color: var(--sf-muted, #5f5f5f);
  font-size: 14px;
  line-height: 20px;
}

.sf-subsave__steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: sf-step;
}

.sf-subsave__steps li {
  display: flex;
  flex-direction: column;
  gap: 4px;
  counter-increment: sf-step;
}

/* The step's number, drawn. The list is an <ol>, so a screen reader counts the steps
   itself: the second declaration gives the number no spoken text where that is supported. */
.sf-subsave__step::before {
  content: counter(sf-step) '. ';
  content: counter(sf-step) '. ' / '';
}

.sf-subsave__step {
  font-size: 16px;
  font-weight: 700;
  line-height: 22px;
}

.sf-subsave__step a {
  text-decoration: underline;
}

@media (max-width: 900px) {
  .sf-subsave {
    padding: 24px 16px;
  }

  .sf-subsave__steps {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}
</style>
