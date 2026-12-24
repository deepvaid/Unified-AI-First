<script setup lang="ts">
import { computed } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import { swatchesOf, type Brand, type Swatch } from '@/storeMaker/brand'
import { brandVars } from './brandVars'

/**
 * DvBrandBook — the whole brand on one sheet: the name and its line, the five colors with their
 * jobs, the lettering, how it talks, and the three set together on a bag, a bar and a button. To
 * read, not to edit: a change is asked for in the conversation, and shows here.
 */
const open = defineModel<boolean>({ default: false })
const props = defineProps<{ brand: Brand }>()

const JOBS: Readonly<Record<Swatch, string>> = {
  main: 'The brand’s own. Headers and buttons.',
  pop: 'Stands out. Badges and small details.',
  soft: 'Bands behind a section.',
  ink: 'Words.',
  paper: 'The page itself.',
}
const colors = computed(() => swatchesOf(props.brand).map((swatch) => ({ ...swatch, does: JOBS[swatch.job] })))
const lettering = computed(() => [
  { role: 'Headings', font: props.brand.headingFont, sample: props.brand.tagline, heading: true },
  { role: 'Text', font: props.brand.bodyFont, sample: `${props.brand.name} is for ${props.brand.audience.charAt(0).toLowerCase()}${props.brand.audience.slice(1)}.`, heading: false },
])
</script>

<template>
  <MpDialog v-model="open" :title="`${brand.name} brand book`" subtitle="To change anything, tell Da Vinci." size="lg" flush>
    <!-- Focusable: there is nothing in it to press, and a keyboard has to be able to scroll it. -->
    <div class="dv-book" :style="brandVars(brand)" role="region" tabindex="0" :aria-label="`${brand.name}: colors, lettering and voice`">
      <div class="dv-book__cover">
        <p class="dv-book__name">{{ brand.name }}</p>
        <p class="dv-book__tagline">{{ brand.tagline }}</p>
      </div>

      <section class="dv-book__part">
        <h3>Colors</h3>
        <ul class="dv-book__colors">
          <li v-for="color in colors" :key="color.job">
            <span class="dv-book__chip" :class="`dv-book__chip--${color.job}`" aria-hidden="true" />
            <strong>{{ color.name }}</strong>
            <code>{{ color.hex }}</code>
            <span>{{ color.does }}</span>
          </li>
        </ul>
      </section>

      <section class="dv-book__part">
        <h3>Lettering</h3>
        <div class="dv-book__letters">
          <div v-for="face in lettering" :key="face.role">
            <p class="dv-book__role">{{ face.role }} · {{ face.font }}</p>
            <p :class="face.heading ? 'dv-book__heading' : 'dv-book__text'">{{ face.sample }}</p>
          </div>
        </div>
      </section>

      <section class="dv-book__part">
        <h3>How it talks</h3>
        <p class="dv-book__voice">{{ brand.voice }}</p>
        <dl class="dv-book__lines">
          <div>
            <dt><v-icon size="16" color="success">check</v-icon>It would say</dt>
            <dd>“{{ brand.says }}”</dd>
          </div>
          <div>
            <dt><v-icon size="16" color="error">x</v-icon>It never says</dt>
            <dd>“{{ brand.avoids }}”</dd>
          </div>
        </dl>
      </section>

      <section class="dv-book__part">
        <h3>Together</h3>
        <!-- A picture of the brand in use, not controls. -->
        <div class="dv-book__use" role="img" :aria-label="`The ${brand.name} brand on a shopping bag, a notice bar and a button`">
          <div class="dv-book__bag"><span>{{ brand.name }}</span></div>
          <div class="dv-book__page">
            <p class="dv-book__bar">{{ brand.says }}</p>
            <div class="dv-book__scene">
              <span class="dv-book__badge">New</span>
              <p class="dv-book__scene-title">{{ brand.tagline }}</p>
              <span class="dv-book__button">Shop now</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  </MpDialog>
</template>

<style scoped>
.dv-book {
  color: var(--on-surface);
}

.dv-book:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

.dv-book__cover {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: var(--mp-space-12);
  min-height: calc(var(--mp-component-brandBoard-minHeight) + var(--mp-space-64));
  padding: var(--mp-component-card-paddingSpacious);
  background: var(--bk-main);
  color: var(--bk-on-main);
}

.dv-book__cover p {
  margin: 0;
}

.dv-book__name {
  font-family: var(--bk-heading);
  font-size: clamp(var(--mp-display-md-fontSize), 11vw, var(--mp-display-xl-fontSize));
  font-weight: var(--bk-heading-weight);
  line-height: 0.98;
  letter-spacing: -0.03em;
  overflow-wrap: anywhere;
}

.dv-book__tagline {
  font-family: var(--bk-body);
  font-size: var(--mp-fontSize-18);
}

.dv-book__part {
  padding: var(--mp-component-card-paddingSpacious) var(--mp-component-card-paddingSpacious) 0;
}

.dv-book__part:last-child {
  padding-bottom: var(--mp-component-card-paddingSpacious);
}

.dv-book__part h3 {
  margin: 0 0 var(--mp-space-16);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-book__colors {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--mp-component-brandBoard-chipWidth), 1fr));
  gap: var(--mp-space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dv-book__colors li {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
  font-size: var(--mp-fontSize-13);
}

.dv-book__colors strong {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-book__colors code,
.dv-book__colors span {
  color: var(--text-muted);
}

.dv-book__chip {
  height: var(--mp-component-brandBoard-minHeightCompact);
  margin-bottom: var(--mp-space-8);
  border-radius: var(--mp-radius-12);
}

.dv-book__chip--main { background: var(--bk-main); }
.dv-book__chip--pop { background: var(--bk-pop); }
.dv-book__chip--soft { background: var(--bk-soft); }
.dv-book__chip--ink { background: var(--bk-ink); }
/* The page is near white on a white sheet: its edge is what shows it. */
.dv-book__chip--paper { border: 1px solid var(--border-default); background: var(--bk-paper); }

.dv-book__letters {
  display: grid;
  gap: var(--mp-space-24);
}

.dv-book__letters p {
  margin: 0;
}

.dv-book__role {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.dv-book__heading {
  font-family: var(--bk-heading);
  font-size: var(--mp-fontSize-32);
  font-weight: var(--bk-heading-weight);
  line-height: 1.15;
  letter-spacing: -0.015em;
  text-wrap: balance;
}

.dv-book__text {
  font-family: var(--bk-body);
  font-size: var(--mp-fontSize-16);
  line-height: 1.6;
}

.dv-book__voice {
  margin: 0 0 var(--mp-space-16);
  font-size: var(--mp-fontSize-15);
}

.dv-book__lines {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-searchMinWidth)), 1fr));
  gap: var(--mp-space-16);
  margin: 0;
}

.dv-book__lines dt {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.dv-book__lines dd {
  margin: var(--mp-space-4) 0 0;
  font-size: var(--mp-fontSize-15);
}

/* The bag beside a scrap of page, on the brand's quiet band. */
.dv-book__use {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: var(--mp-space-32);
  align-items: end;
  padding: var(--mp-space-48) var(--mp-space-32) 0;
  border-radius: var(--mp-component-card-radius);
  background: var(--bk-soft);
  color: var(--bk-ink);
}

.dv-book__bag {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 5;
  padding: var(--mp-space-16);
  border-radius: var(--mp-radius-4) var(--mp-radius-4) 0 0;
  background: var(--bk-main);
  color: var(--bk-on-main);
  font-family: var(--bk-heading);
  font-size: clamp(var(--mp-fontSize-16), 3.4vw, var(--mp-fontSize-28));
  font-weight: var(--bk-heading-weight);
  line-height: 1.05;
  text-align: center;
  overflow-wrap: anywhere;
}

/* Its handle. */
.dv-book__bag::before {
  content: '';
  position: absolute;
  bottom: 100%;
  left: 50%;
  width: 38%;
  height: var(--mp-space-32);
  border: 3px solid var(--bk-ink);
  border-bottom: 0;
  border-radius: var(--mp-radius-full) var(--mp-radius-full) 0 0;
  transform: translateX(-50%);
}

.dv-book__page {
  overflow: hidden;
  border-radius: var(--mp-radius-12) var(--mp-radius-12) 0 0;
  background: var(--bk-paper);
}

.dv-book__bar {
  margin: 0;
  padding: var(--mp-space-8) var(--mp-space-12);
  background: var(--bk-ink);
  color: var(--bk-on-ink);
  font-family: var(--bk-body);
  font-size: var(--mp-fontSize-12);
  text-align: center;
}

.dv-book__scene {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-12);
  padding: var(--mp-space-24);
}

.dv-book__badge {
  padding: var(--mp-space-2) var(--mp-space-8);
  border-radius: min(var(--bk-corner), var(--mp-radius-8));
  background: var(--bk-pop);
  color: var(--bk-on-pop);
  font-family: var(--bk-body);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-book__scene-title {
  margin: 0;
  font-family: var(--bk-heading);
  font-size: var(--mp-fontSize-24);
  font-weight: var(--bk-heading-weight);
  line-height: 1.15;
  text-wrap: balance;
}

.dv-book__button {
  padding: var(--mp-space-10) var(--mp-space-20);
  border-radius: var(--bk-corner);
  background: var(--bk-main);
  color: var(--bk-on-main);
  font-family: var(--bk-body);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

@media (max-width: 600px) {
  .dv-book__part {
    padding-inline: var(--mp-component-card-padding);
  }

  .dv-book__cover {
    padding: var(--mp-component-card-padding);
  }

  .dv-book__use {
    gap: var(--mp-space-16);
    padding: var(--mp-space-48) var(--mp-space-16) 0;
  }

  .dv-book__scene {
    padding: var(--mp-space-16);
  }
}
</style>
