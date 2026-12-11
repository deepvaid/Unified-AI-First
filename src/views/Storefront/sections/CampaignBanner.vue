<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { activeCampaign, campaignEnd, endsInText, messageUnder, timeLeft } from '@/storefront/campaigns'
import type { ThemeSection } from '@/storefront/themeSections'
import { useStoreCampaignsStore } from '@/stores/useStoreCampaigns'
import StorefrontAnchor from '../StorefrontAnchor.vue'
import { STOREFRONT } from '../storefrontContext'
import { text } from './sectionSettings'

// The store's running campaign with a countdown to its end: the `campaign-banner`
// section. It reads the store's own campaign (store editor › Campaigns), the one whose
// message the announcement bar shows: its name (or the section's title), its message,
// its code with a Copy button, and days, hours, minutes and seconds to its end time.
// While no campaign runs it draws nothing, so the page never shows a timer to nothing,
// and it goes once the campaign ends.
//
// The ticking figures are hidden from screen readers; one line says when it ends ("Ends
// in 11 days, on Monday, December 22"), and copying the code is said politely.
// `background: 'Solid'` (the default) paints the band in the button colour with the
// button's text colour; 'Tint' puts it on the theme's tint.

const props = defineProps<{ section: ThemeSection }>()
const storefront = inject(STOREFRONT)!
const campaigns = useStoreCampaignsStore()

const now = ref(new Date())
let tick: number | undefined
onMounted(() => {
  tick = window.setInterval(() => { now.value = new Date() }, 1000)
})
onBeforeUnmount(() => window.clearInterval(tick))

const campaign = computed(() => activeCampaign(campaigns.campaigns, storefront.channel.value.id, now.value))
const settings = computed(() => props.section.settings)
const eyebrow = computed(() => text(settings.value, 'eyebrow'))
const title = computed(() => text(settings.value, 'title', campaign.value?.name ?? ''))
/** The campaign's message, without the name the title already says. */
const message = computed(() => messageUnder(title.value, campaign.value?.offer?.message ?? ''))
const code = computed(() => campaign.value?.offer?.code.trim() ?? '')
const buttonLabel = computed(() => text(settings.value, 'buttonLabel'))
const buttonLink = computed(() => text(settings.value, 'buttonLink'))
const solid = computed(() => text(settings.value, 'background', 'Solid') !== 'Tint')
const titleId = computed(() => `${props.section.id}-title`)

const left = computed(() => (campaign.value ? timeLeft(campaign.value, now.value) : null))
const units = computed(() => (left.value
  ? [['Days', left.value.days], ['Hours', left.value.hours], ['Min', left.value.minutes], ['Sec', left.value.seconds]] as const
  : []))
/** "Ends in 11 days, on Monday, December 22": said once, not each second. */
const endsLine = computed(() => {
  if (!campaign.value) return ''
  const day = campaignEnd(campaign.value).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  return `${endsInText(campaign.value, now.value)}, on ${day}`
})

const copied = ref(false)
let copiedTimer: number | undefined
onBeforeUnmount(() => window.clearTimeout(copiedTimer))
async function copyCode(): Promise<void> {
  try {
    await navigator.clipboard.writeText(code.value)
  } catch {
    // No clipboard here (an older browser, a page without permission): the code stays on screen to type.
  }
  copied.value = true
  storefront.announce(`Code ${code.value} copied`)
  window.clearTimeout(copiedTimer)
  copiedTimer = window.setTimeout(() => { copied.value = false }, 2000)
}
</script>

<template>
  <section v-if="campaign && left" class="sfcb" :class="{ 'sfcb--solid': solid }" :aria-labelledby="titleId">
    <div class="sfcb__inner">
      <p v-if="eyebrow" class="sfcb__eyebrow">{{ eyebrow }}</p>
      <h2 :id="titleId" class="sfcb__title">{{ title }}</h2>
      <p v-if="message" class="sfcb__message">{{ message }}</p>

      <div class="sfcb__clock" aria-hidden="true">
        <span v-for="[label, value] in units" :key="label" class="sfcb__unit">
          <span class="sfcb__figure">{{ String(value).padStart(2, '0') }}</span>
          <span class="sfcb__label">{{ label }}</span>
        </span>
      </div>
      <p class="sfcb__ends">{{ endsLine }}</p>

      <div class="sfcb__actions">
        <button v-if="code" type="button" class="sfcb__code" @click="copyCode">
          <span>Code <strong>{{ code }}</strong></span>
          <v-icon size="16" aria-hidden="true">{{ copied ? 'check' : 'copy' }}</v-icon>
          <span class="sfcb__copy">{{ copied ? 'Copied' : 'Copy' }}</span>
        </button>
        <StorefrontAnchor v-if="buttonLabel && buttonLink" :href="buttonLink" class="sfcb__button">{{ buttonLabel }}</StorefrontAnchor>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. A band the width of the
 * page; every painted surface sets its own text colour. */
.sfcb {
  margin-top: 96px;
  padding: 72px var(--sf-gutter, 24px);
  background: var(--sf-tint, var(--sf-surface, #f4f4f4));
  color: var(--sf-text, #121011);
}

.sfcb--solid {
  background: var(--sf-button-bg, var(--sf-text, #121011));
  color: var(--sf-button-ink, var(--sf-bg, #ffffff));
}

.sfcb__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  max-width: 760px;
  margin: 0 auto;
  text-align: center;
}

.sfcb__eyebrow {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  letter-spacing: 0.04em;
  text-transform: var(--sf-heading-case, none);
}

.sfcb__title {
  margin: 0;
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: var(--sf-section-title, 44px);
  font-weight: var(--sf-heading-weight, 700);
  line-height: 1.08;
  text-transform: var(--sf-heading-case, none);
  text-wrap: balance;
}

.sfcb__message {
  margin: 0;
  font-size: 17px;
  line-height: 26px;
  opacity: 0.9;
}

.sfcb__clock {
  display: flex;
  gap: 12px;
  margin-top: 12px;
}

.sfcb__unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 76px;
  padding: 14px 8px 10px;
  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
  border-radius: var(--sf-card-radius, 8px);
}

.sfcb__figure {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 40px;
  font-weight: var(--sf-heading-weight, 700);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.sfcb__label {
  font-size: 12px;
  line-height: 16px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.85;
}

.sfcb__ends {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  opacity: 0.9;
}

.sfcb__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 12px;
}

/* The code: a dashed ticket that copies itself. */
.sfcb__code {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 20px;
  border: 1.5px dashed currentColor;
  border-radius: var(--sf-button-radius, 999px);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 15px;
  cursor: pointer;
}

.sfcb__code strong {
  letter-spacing: 0.06em;
}

.sfcb__copy {
  font-size: 13px;
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* The button: the theme's own, or inverted on the solid band. */
.sfcb__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 28px;
  border: 1.5px solid var(--sf-button-bg, var(--sf-text, #121011));
  border-radius: var(--sf-button-radius, 999px);
  background: var(--sf-button-bg, var(--sf-text, #121011));
  color: var(--sf-button-ink, var(--sf-bg, #ffffff)) !important;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  text-transform: var(--sf-button-case, none);
}

.sfcb--solid .sfcb__button {
  border-color: var(--sf-button-ink, var(--sf-bg, #ffffff));
  background: var(--sf-button-ink, var(--sf-bg, #ffffff));
  color: var(--sf-button-bg, var(--sf-text, #121011)) !important;
}

.sfcb__code:focus-visible,
.sfcb__button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}

@media (max-width: 900px) {
  .sfcb {
    margin-top: 64px;
    padding-block: 56px;
  }

  .sfcb__title {
    font-size: var(--sf-section-title-sm, 32px);
  }
}

@media (max-width: 600px) {
  .sfcb__clock {
    gap: 8px;
  }

  .sfcb__unit {
    min-width: 0;
    flex: 1;
  }

  .sfcb__figure {
    font-size: 30px;
  }
}
</style>
