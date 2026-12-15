<script setup lang="ts">
// Merchandising (Unified) preview — live /preview/Merchandising (docs/current-app/specs/merchandising.md).
// The "No Product Access" upsell page: hero, trusted-by band, statement, three key capabilities and
// a closing banner. Both "Talk to Sales" buttons do nothing, as live. The live illustrations and the
// two brand logos have no design-system part: left out (see the spec's Deviations).
const CAPABILITIES = [
  { icon: 'search', title: 'Deliver more relevant search results and product discovery', line: 'Surface the right products using real shopper behavior' },
  { icon: 'shapes', title: 'Automatically optimize category pages based on performance', line: 'Continuously improve layouts and sorting based on engagement' },
  { icon: 'thumbs-up', title: 'Increase average order value with smarter recommendations', line: 'Recommend products that drive higher conversion and basket size' },
]
</script>

<template>
  <div class="cur-merch">
    <section class="cur-merch__hero">
      <v-chip color="primary" variant="tonal" size="small">Merchandising Cloud</v-chip>
      <h1 class="text-h3">Make product discovery a driver of <span class="text-primary">conversion</span></h1>
      <p class="text-body-1">Improve search, merchandising, and recommendations using real shopper behavior</p>
      <div><v-btn color="primary" variant="flat">Talk to Sales</v-btn></div>
    </section>

    <section class="cur-merch__trusted">
      <span class="text-body-2">Trusted by brands</span>
      <span class="text-h6">Luxottica</span>
      <span class="text-h6">Weber</span>
    </section>

    <section class="cur-merch__statement">
      <p class="text-h6 font-weight-regular">
        As catalogs grow, static search and manual merchandising make it harder for customers to <strong>find the right products.</strong>
      </p>
      <p class="text-body-1 text-medium-emphasis">
        Merchandising Cloud uses behavioral data to continuously improve search results, category pages, and recommendations — improving relevance, conversion, and order value.
      </p>
    </section>

    <section class="cur-merch__capabilities">
      <div class="cur-merch__center">
        <h2 class="text-h4">Key capabilities</h2>
        <p class="text-body-1 text-medium-emphasis">Capabilities designed to improve discovery, relevance, and conversion</p>
      </div>
      <div v-for="item in CAPABILITIES" :key="item.title" class="cur-merch__row">
        <v-avatar rounded="lg" color="primary" variant="tonal" size="48"><v-icon :icon="item.icon" /></v-avatar>
        <h3 class="text-h6">{{ item.title }}</h3>
        <p class="text-body-1 text-medium-emphasis">{{ item.line }}</p>
      </div>
    </section>

    <v-card flat rounded="lg" color="primary" variant="tonal" class="mp-card-inset--spacious cur-merch__banner">
      <h2 class="text-h4">Turn discovery into conversion</h2>
      <p class="text-body-1">Optimize search, merchandising, and recommendations to help customers find and buy faster</p>
      <div><v-btn color="primary" variant="flat">Talk to Sales</v-btn></div>
    </v-card>
  </div>
</template>

<style scoped>
.cur-merch {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-48);
}

.cur-merch__hero,
.cur-merch__banner {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-16);
  max-width: var(--mp-component-state-measureWide);
}

.cur-merch__banner {
  max-width: none;
}

.cur-merch__trusted {
  display: flex;
  align-items: center;
  gap: var(--mp-space-48);
}

.cur-merch__statement,
.cur-merch__center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-16);
  text-align: center;
}

.cur-merch__capabilities {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-32);
}

.cur-merch__row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-8);
}
</style>
