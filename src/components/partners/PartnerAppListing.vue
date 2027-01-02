<script setup lang="ts">
import { computed } from 'vue'
import PartnerPictures from './PartnerPictures.vue'
import { bareAddress } from '@/partners/appStore'
import type { PartnerApp } from '@/partners/apps'
import { ACCESS_AREAS, priceText } from '@/partners/apps'
import { appPictures } from '@/partners/pictures'

// Everything an app's listing says: pictures, what it does, its plans, the store data it uses and where to get
// help. The app store shows it to merchants, and Maropost's reviewer reads the same.

const props = defineProps<{
  app: PartnerApp
  /** The plan of the store that reads it, when the app is on it: `side` then comes before the plans. */
  plan?: string
}>()
const slots = defineSlots<{
  /** After what the app does: its reviews. */
  default?(): unknown
  /** The way to get the app, in the card with its plans, which stays in view while the reviews are read. Without it
   *  (Maropost's review, which stands in a card) the plans have no card of their own. */
  side?(): unknown
}>()

/** In Maropost's review the listing is a part of a card with a title of its own. */
const title = computed(() => (slots.side ? 'listing__title' : 'mp-section-title mb-2'))
const pictures = computed(() => appPictures(props.app).map((one, index, all) => ({ ...one, alt: one.alt ?? `${props.app.name}, picture ${index + 1} of ${all.length}` })))
const access = computed(() => ACCESS_AREAS.filter((area) => props.app.access[area.id] !== 'none').map((area) => ({ ...area, edits: props.app.access[area.id] === 'edit' })))
</script>

<template>
  <div class="listing">
    <PartnerPictures v-if="pictures.length > 1" :pictures="pictures" />
    <div class="listing__body">
      <div class="listing__about">
        <PartnerPictures v-if="pictures.length === 1" :pictures="pictures" />
        <section>
          <h2 :class="title">What it does</h2>
          <p class="listing__text">{{ app.description }}</p>
          <ul class="listing__can">
            <li v-for="feature in app.features" :key="feature"><v-icon size="18" color="primary" aria-hidden="true">check</v-icon>{{ feature }}</li>
          </ul>
        </section>
      </div>

      <aside class="listing__side" aria-label="Plans">
        <div class="app-plans" :class="{ listing__card: $slots.side }" :tabindex="$slots.side ? -1 : undefined">
          <slot v-if="plan" name="side" />
          <section>
            <h2 class="mp-section-title">{{ app.plans.length === 1 ? 'Price' : 'Plans' }}</h2>
            <ul>
              <li v-for="one in app.plans" :key="one.id">
                <span class="app-plans__name">{{ one.name }}<v-chip v-if="one.id === plan" size="x-small" variant="tonal" color="success">Yours</v-chip></span>
                <span class="app-plans__price">{{ one.price ? priceText(one.price) : '$0 a month' }}</span>
                <span class="listing__muted">{{ one.includes }}</span>
              </li>
            </ul>
          </section>
          <slot v-if="!plan" name="side" />
        </div>
      </aside>

      <div class="listing__more">
        <div class="app-terms">
          <section>
            <h2 :class="title">Store data it uses</h2>
            <p v-if="!access.length" class="listing__muted mb-0">None of your store’s data.</p>
            <ul v-else class="app-terms__data">
              <li v-for="area in access" :key="area.id">
                <span class="font-weight-medium">{{ area.label }}</span>
                <span>{{ area.edits ? 'View and edit' : 'View' }}</span>
                <span class="listing__muted">{{ area.detail }}</span>
              </li>
            </ul>
          </section>
          <section>
            <h2 :class="title">{{ plan ? 'Privacy' : 'Help' }}</h2>
            <dl class="listing__facts">
              <!-- On a store that has the app, the card says both. -->
              <template v-if="!plan">
                <div><dt>Support</dt><dd><a :href="`mailto:${app.supportEmail}`" class="mp-link">{{ app.supportEmail }}</a></dd></div>
                <div><dt>Set-up guide</dt><dd>{{ bareAddress(app.docsUrl) }}</dd></div>
              </template>
              <div><dt>Privacy policy</dt><dd>{{ bareAddress(app.privacyUrl) }}</dd></div>
            </dl>
          </section>
        </div>
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use './listing';

.app-terms {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: var(--mp-space-32) var(--mp-space-40);
}

.app-terms__data,
.app-plans ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* A name, what it amounts to at the end of the line, and a word about it under both. */
.app-terms__data li,
.app-plans li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0 var(--mp-space-12);
  padding-block: var(--mp-space-10);
}

.app-terms__data li:first-child {
  padding-top: 0;
}

.app-terms__data li + li,
.app-plans li + li {
  border-top: 1px solid var(--border-subtle);
}

.app-terms__data .listing__muted,
.app-plans .listing__muted {
  grid-column: 1 / -1;
}

.app-plans {
  display: grid;
  gap: var(--mp-space-16);
}

.app-plans ul {
  margin-top: var(--mp-space-4);
}

.app-plans li:last-child {
  padding-bottom: 0;
}

.app-plans__name {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  font-weight: var(--mp-fontWeight-medium);
}

.app-plans__price {
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
