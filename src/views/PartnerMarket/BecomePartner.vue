<script setup lang="ts">
// Asking to become a partner. The fields are today's, and then its terms: who takes the standard ones, and whose details
// fit, is in at once. Everybody else waits for Maropost's partner team (Partners, Applied).
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import PublicForm from './PublicForm.vue'
import PartnerLeaveQuestion from '@/components/partners/PartnerLeaveQuestion.vue'
import PartnerTermRows from '@/components/partners/PartnerTermRows.vue'
import type { ApplicationForm } from '@/partners/applications'
import { APPLICANT_INDUSTRIES, PARTNER_TERMS, REGIONS, TYPE_MEANING, applicationProblems, blankApplication, whyWaits } from '@/partners/applications'
import type { PartnerType } from '@/partners/model'
import { PARTNER_TIERS, PARTNER_TYPE_LABELS } from '@/partners/model'
import { COUNTRIES } from '@/partners/profile'
import { ADVISOR_COMMISSION, commissionText, percent, termsOf } from '@/partners/rates'
import type { TermRow } from '@/partners/terms'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const router = useRouter()
const network = usePartnerNetwork()
const portal = usePartnerPortal()

const TYPES: { type: PartnerType; icon: string }[] = [{ type: 'advisor', icon: 'handshake' }, { type: 'agency', icon: 'store' }, { type: 'app', icon: 'blocks' }]
const form = ref(blankApplication())
/** Which of the two it chose, and what it would like instead: that stays while it looks at the other one again. */
const chosen = ref<'standard' | 'other' | null>(null)
const wish = ref('')
const sent = computed((): ApplicationForm => ({ ...form.value, terms: chosen.value === 'standard', wish: chosen.value === 'other' ? wish.value : null }))
/** Something is in the form that would be lost. */
const typed = computed(() => !done.value && (!!chosen.value || JSON.stringify(form.value) !== JSON.stringify(blankApplication())))
const tried = ref(false)
/** Who was refused may apply again: a person looks at it. */
const problems = computed(() => (tried.value ? applicationProblems(sent.value, network.companies.map((one) => one.name), network.applications.filter((one) => one.status === 'Waiting').map((one) => one.business)) : {}))
const toggle = (type: PartnerType) => { form.value.types = form.value.types.includes(type) ? form.value.types.filter((one) => one !== type) : [...form.value.types, type] }

/** What the first tier gives for what is ticked. An agency that also refers earns as an agency. */
const FIRST = PARTNER_TIERS[0]
const TOP = PARTNER_TIERS[PARTNER_TIERS.length - 1]!
const rows = computed((): TermRow[] => {
  const { types } = form.value
  const [first, top] = [termsOf({ types, tier: FIRST }), termsOf({ types, tier: TOP })]
  const commission = `${percent(first.commission)} of what each customer you bring pays a month, for ${first.months} months`
  return [
    ...(types.includes('agency') ? [{ label: 'Commission', text: commission, note: `${types.includes('advisor') ? 'As an agency you earn this, in place of what a Trusted Advisor earns. ' : ''}More at higher tiers, up to ${commissionText(top)}` }]
      : types.includes('advisor') ? [{ label: 'Commission', text: `${commission}, or $${ADVISOR_COMMISSION.once} once` }] : []),
    ...(types.includes('app') ? [{ label: 'Your part of app sales', text: `${percent(1 - first.share)} of what stores pay`, note: `More at higher tiers, up to ${percent(1 - top.share)}. A proposal, not decided yet.` }] : []),
  ]
})

/** A yes is to the terms it was given for. */
watch(() => rows.value.map(({ text }) => text).join(), () => { if (chosen.value === 'standard') chosen.value = null })

const done = ref<{ title: string; text: string } | null>(null)
/** The new partner, when it is in at once. */
const joined = ref('')
const card = ref<HTMLElement | null>(null)
function send() {
  tried.value = true
  if (Object.keys(problems.value).length) {
    // The first field that still needs something can be far up.
    requestAnimationFrame(() => card.value?.querySelector('.v-input--error, .mp-form-field--error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
    return
  }
  const { id, business, email, status, wish: asked } = network.apply(sent.value)
  if (status === 'Approved') joined.value = id
  done.value = joined.value
    ? { title: 'You are in', text: `${business} is a Maropost partner now, at the first tier, ${FIRST}. Your signed agreement is in Settings.` }
    : { title: 'We have your application', text: asked ? `A person reads what you would like to change, and writes to ${email}. Once we agree, you are in.` : `${whyWaits(sent.value, network.checksOf(sent.value, id))} We write to ${email}.` }
  window.scrollTo({ top: 0 })
}
function openPortal() {
  portal.openCompany(joined.value)
  void router.push({ name: 'PartnerHome' })
}
</script>

<template>
  <PublicForm title="Become a Maropost partner" subtitle="Tell us who you are. With our standard terms you are usually in at once." :done="done">
    <form ref="card" novalidate @submit.prevent="send">
      <MpFormGrid :cols="2">
        <MpFormField class="mp-form-grid__full" label="What would you like to do? Choose all that fit" required :error="problems.types">
          <template #default="{ labelId, descriptionId }">
            <div class="apply-types" role="group" :aria-labelledby="labelId" :aria-describedby="descriptionId">
              <MpOptionCard v-for="{ type, icon } in TYPES" :key="type" :selected="form.types.includes(type)" :title="PARTNER_TYPE_LABELS[type]" :description="TYPE_MEANING[type]" :icon="icon" :heading-level="2" @click="toggle(type)" />
            </div>
          </template>
        </MpFormField>
        <v-select v-model="form.regions" :items="REGIONS" multiple chips closable-chips label="Where are your customers? *" placeholder="Choose" :error-messages="problems.regions" />
        <v-select v-model="form.industries" :items="APPLICANT_INDUSTRIES" multiple chips closable-chips label="Industries you know *" placeholder="Choose" :error-messages="problems.industries" />
        <MpFormSection title="You" />
        <v-text-field v-model="form.name" label="Your name *" placeholder="Maya Osei" autocomplete="name" :error-messages="problems.name" />
        <v-text-field v-model="form.email" type="email" label="Work email *" placeholder="maya@harbourstudio.com" autocomplete="email" hint="Best at your own website, so that we know it is you" persistent-hint :error-messages="problems.email" />
        <MpFormSection title="Your business" />
        <v-text-field v-model="form.business" label="Business name *" placeholder="Harbour Studio" hint="Maropost customers see this name" persistent-hint :error-messages="problems.business" />
        <v-text-field v-model="form.website" label="Website *" placeholder="harbourstudio.com" autocomplete="url" :error-messages="problems.website" />
        <v-text-field v-model="form.address" label="Address *" placeholder="48 Spadina Road" autocomplete="street-address" :error-messages="problems.address" />
        <v-text-field v-model="form.city" label="City, state and postal code *" placeholder="Toronto, ON M5R 2S9" :error-messages="problems.city" />
        <v-select :model-value="form.country || null" :items="COUNTRIES" label="Country *" placeholder="Choose" :error-messages="problems.country" @update:model-value="(country: string) => { form.country = country }" />
        <v-text-field v-model="form.phone" type="tel" label="Phone" placeholder="+1 416 555 0100" autocomplete="tel" />
        <MpFormSection title="Your terms" />
        <PartnerTermRows v-if="rows.length" :rows="rows" class="mp-form-grid__full" />
        <v-radio-group v-model="chosen" aria-label="Which terms would you like?" class="mp-form-grid__full apply-terms ms-n2" :error-messages="problems.terms">
          <v-radio value="standard">
            <template #label><span>I accept these terms and the <a :href="PARTNER_TERMS" target="_blank" rel="noopener" class="mp-link" @click.stop>partner agreement</a>, and can sign for my business</span></template>
          </v-radio>
          <v-radio value="other">
            <template #label><span>I would like other terms<span class="apply-terms__note">We answer first, and then you are in. You can also join now and ask later.</span></span></template>
          </v-radio>
        </v-radio-group>
        <v-textarea v-if="chosen === 'other'" v-model="wish" class="mp-form-grid__full" label="What would you like to change, and why? *" rows="3" auto-grow placeholder="10% from the first customer. We bring about ten stores a year." counter="500" maxlength="500" :error-messages="problems.wish" />
      </MpFormGrid>
      <v-btn type="submit" color="primary" variant="flat" size="large" block class="text-none mt-6">Send application</v-btn>
    </form>
    <PartnerLeaveQuestion :typed="typed" />
    <template v-if="joined" #done><v-btn color="primary" variant="flat" class="text-none mt-4" @click="openPortal">Open your portal</v-btn></template>
    <template #foot>Already a partner? <RouterLink :to="{ name: 'PartnerHome' }" class="mp-link">Go to the partner portal</RouterLink></template>
  </PublicForm>
</template>

<style scoped>
.apply-types {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: var(--mp-space-12);
}

/* In line with the fields: a button brings room of its own. */
.apply-terms :deep(.v-input__details) {
  padding-inline: var(--mp-space-8);
}

/* Each button beside the first line of its words. */
.apply-terms :deep(.v-selection-control) {
  align-items: flex-start;
}

.apply-terms :deep(.v-label) {
  padding-block: var(--mp-space-8);
}

.apply-terms__note {
  display: block;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
