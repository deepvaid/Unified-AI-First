<script setup lang="ts">
// Asking to become a partner. The fields are today's; what is sent waits for Maropost's partner team (Partners,
// Applied), and an approved applicant can be signed in as at once.
import { computed, ref } from 'vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import PublicForm from './PublicForm.vue'
import { APPLICANT_INDUSTRIES, PARTNER_TERMS, REGIONS, TYPE_MEANING, applicationProblems, blankApplication, newApplication } from '@/partners/applications'
import type { PartnerType } from '@/partners/model'
import { PARTNER_TYPE_LABELS } from '@/partners/model'
import { COUNTRIES } from '@/partners/profile'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const network = usePartnerNetwork()

const TYPES: { type: PartnerType; icon: string }[] = [{ type: 'advisor', icon: 'handshake' }, { type: 'agency', icon: 'store' }, { type: 'app', icon: 'blocks' }]
const form = ref(blankApplication())
const tried = ref(false)
const taken = computed(() => [...network.companies.map((one) => one.name), ...network.applications.map((one) => one.business)])
const problems = computed(() => (tried.value ? applicationProblems(form.value, taken.value) : {}))
const toggle = (type: PartnerType) => { form.value.types = form.value.types.includes(type) ? form.value.types.filter((one) => one !== type) : [...form.value.types, type] }

const done = ref<{ title: string; text: string } | null>(null)
const card = ref<HTMLElement | null>(null)
function send() {
  tried.value = true
  if (Object.keys(problems.value).length) {
    // The first field that still needs something can be far up.
    requestAnimationFrame(() => card.value?.querySelector('.v-input--error, .mp-form-field--error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
    return
  }
  network.setApplications([newApplication(form.value, network.today(), [...network.companies, ...network.applications].map((one) => one.id)), ...network.applications])
  done.value = { title: 'We have your application', text: `Our partner team reads it and writes to ${form.value.email.trim()}.` }
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <PublicForm title="Become a Maropost partner" subtitle="Tell us who you are and what you would like to do with us." :done="done">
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
        <v-text-field v-model="form.email" type="email" label="Work email *" placeholder="maya@harbourstudio.com" autocomplete="email" :error-messages="problems.email" />
        <MpFormSection title="Your business" />
        <v-text-field v-model="form.business" label="Business name *" placeholder="Harbour Studio" hint="Maropost customers see this name" persistent-hint :error-messages="problems.business" />
        <v-text-field v-model="form.website" label="Website *" placeholder="harbourstudio.com" autocomplete="url" :error-messages="problems.website" />
        <v-text-field v-model="form.address" label="Address *" placeholder="48 Spadina Road" autocomplete="street-address" :error-messages="problems.address" />
        <v-text-field v-model="form.city" label="City, state and postal code *" placeholder="Toronto, ON M5R 2S9" :error-messages="problems.city" />
        <v-select :model-value="form.country || null" :items="COUNTRIES" label="Country *" placeholder="Choose" :error-messages="problems.country" @update:model-value="(country: string) => { form.country = country }" />
        <v-text-field v-model="form.phone" type="tel" label="Phone" placeholder="+1 416 555 0100" autocomplete="tel" />
        <v-checkbox v-model="form.terms" class="mp-form-grid__full ms-n2" :error-messages="problems.terms">
          <template #label><span>I accept the <a :href="PARTNER_TERMS" target="_blank" rel="noopener" class="mp-link" @click.stop>partner terms</a></span></template>
        </v-checkbox>
      </MpFormGrid>
      <v-btn type="submit" color="primary" variant="flat" size="large" block class="text-none mt-6">Send application</v-btn>
    </form>
    <template #foot>Already a partner? <RouterLink :to="{ name: 'PartnerHome' }" class="mp-link">Go to the partner portal</RouterLink></template>
  </PublicForm>
</template>

<style scoped>
.apply-types {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: var(--mp-space-12);
}
</style>
