<script setup lang="ts">
import { computed, ref } from 'vue'
import { pictureSrc } from '@/partners/appArt'
import type { PartnerApp } from '@/partners/apps'
import { ACCESS_AREAS, priceText } from '@/partners/apps'

// Everything an app's listing says: pictures, what it does, its plans, the store data it uses and where to get
// help. The app store shows it to merchants, and Maropost's reviewer reads the same.

const props = defineProps<{ app: PartnerApp }>()
defineSlots<{
  /** After what the app does: its reviews. */
  default?(): unknown
  /** At the end of the narrow column, which is as tall as the listing: what is here can stay in view. */
  side?(): unknown
}>()

const shown = ref(0)
const pictures = computed(() => props.app.pictures.map((picture) => pictureSrc(picture, props.app.look.hue)))
const access = computed(() => ACCESS_AREAS.filter((area) => props.app.access[area.id] !== 'none').map((area) => ({ ...area, edits: props.app.access[area.id] === 'edit' })))
/** "https://quillmark.example/set-up" without what nobody reads. */
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '')
</script>

<template>
  <div class="app-listing">
    <div class="app-listing__main">
      <div v-if="pictures.length">
        <img :src="pictures[shown] ?? pictures[0]" :alt="`${app.name}, picture ${shown + 1} of ${pictures.length}`" class="app-listing__picture">
        <div v-if="pictures.length > 1" class="app-listing__thumbs" role="group" aria-label="Pictures">
          <button v-for="(src, index) in pictures" :key="index" type="button" class="app-listing__thumb" :aria-pressed="index === shown" :aria-label="`Show picture ${index + 1}`" @click="shown = index">
            <img :src="src" alt="">
          </button>
        </div>
      </div>
      <section>
        <h2 class="mp-section-title mb-2">What it does</h2>
        <p class="app-listing__text">{{ app.description }}</p>
        <ul class="app-listing__features">
          <li v-for="feature in app.features" :key="feature"><v-icon size="18" color="primary" aria-hidden="true">check</v-icon>{{ feature }}</li>
        </ul>
      </section>
      <slot />
    </div>

    <aside class="app-listing__side" aria-label="Plans and details">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <h2 class="mp-section-title">Plans</h2>
        <ul class="app-listing__lines">
          <li v-for="plan in app.plans" :key="plan.id">
            <div class="d-flex justify-space-between gap-3">
              <span class="font-weight-medium">{{ plan.name }}</span>
              <span class="text-no-wrap">{{ priceText(plan.price) }}</span>
            </div>
            <div class="app-listing__muted">{{ plan.includes }}</div>
          </li>
        </ul>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <h2 class="mp-section-title">Store data it uses</h2>
        <p v-if="!access.length" class="app-listing__muted mt-2 mb-0">None of your store’s data.</p>
        <ul v-else class="app-listing__lines">
          <li v-for="area in access" :key="area.id">
            <div class="d-flex justify-space-between gap-3">
              <span class="font-weight-medium">{{ area.label }}</span>
              <span class="text-no-wrap">{{ area.edits ? 'View and edit' : 'View' }}</span>
            </div>
            <div class="app-listing__muted">{{ area.detail }}</div>
          </li>
        </ul>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <h2 class="mp-section-title mb-3">Help</h2>
        <dl class="app-listing__help">
          <div><dt>Support</dt><dd>{{ app.supportEmail }}</dd></div>
          <div><dt>Set-up guide</dt><dd>{{ bare(app.docsUrl) }}</dd></div>
          <div><dt>Privacy policy</dt><dd>{{ bare(app.privacyUrl) }}</dd></div>
        </dl>
      </v-card>
      <slot name="side" />
    </aside>
  </div>
</template>

<style scoped>
.app-listing {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--mp-space-32);
  font-size: var(--mp-fontSize-14);
}

.app-listing__main {
  display: flex;
  flex: 999 1 460px;
  flex-direction: column;
  gap: var(--mp-space-32);
  min-width: 0;
}

/* As tall as the listing, so that what is at its end can stay in view. */
.app-listing__side {
  display: flex;
  align-self: stretch;
  flex: 1 1 var(--mp-layout-detailSidebarWidth);
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  min-width: 0;
}

.app-listing__picture {
  display: block;
  width: 100%;
  border-radius: var(--mp-component-card-radius);
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.app-listing__thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-12);
}

.app-listing__thumb {
  width: 96px;
  padding: 0;
  overflow: hidden;
  border: 2px solid var(--border-default);
  border-radius: var(--mp-radius-10);
  background: none;
  cursor: pointer;
}

.app-listing__thumb[aria-pressed='true'] {
  border-color: var(--accent-default);
}

.app-listing__thumb:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.app-listing__thumb img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.app-listing__text {
  max-width: 72ch;
  margin: 0;
  white-space: pre-line;
}

.app-listing__features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--mp-space-10) var(--mp-space-24);
  margin: var(--mp-space-16) 0 0;
  padding: 0;
  list-style: none;
}

.app-listing__features li {
  display: flex;
  gap: var(--mp-space-8);
}

.app-listing__lines {
  margin: var(--mp-space-4) 0 0;
  padding: 0;
  list-style: none;
}

.app-listing__lines li {
  padding-block: var(--mp-space-12);
}

.app-listing__lines li + li {
  border-top: 1px solid var(--border-subtle);
}

.app-listing__lines li:last-child {
  padding-bottom: 0;
}

.app-listing__muted,
.app-listing__help dt {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.app-listing__help {
  display: grid;
  gap: var(--mp-space-12);
  margin: 0;
}

.app-listing__help dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
