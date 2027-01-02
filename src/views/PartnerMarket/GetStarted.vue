<script setup lang="ts">
// The page behind a partner's referral link (`?ref=`, and `&campaign=` for a campaign's own): a business says who it
// is and what it needs, and becomes a referral of that partner. Today's form asks the same.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import PublicForm from './PublicForm.vue'
import PartnerLeaveQuestion from '@/components/partners/PartnerLeaveQuestion.vue'
import { slugOf } from '@/partners/model'
import { COMPANY_SIZES, LINK, blankLead, leadProblems, leadToReferral, nextReferralId, sameCustomer } from '@/partners/referrals'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const route = useRoute()
const network = usePartnerNetwork()

/** The link has the partner's name; its ID, often shorter, works too. While a partner is suspended its link is Maropost's own form. */
const partner = computed(() => {
  const active = network.companies.filter((one) => !one.suspended)
  return active.find((one) => slugOf(one.name) === route.query.ref) ?? active.find((one) => one.id === route.query.ref)
})
/** The campaign, when it is one of the partner's own; an old or mistyped one still counts for the partner. */
const via = computed(() => {
  const asked = String(route.query.campaign ?? '')
  return partner.value && network.recordOf(partner.value.id).campaigns.some((one) => one.name === asked) ? asked : LINK
})

const form = ref(blankLead())
const tried = ref(false)
const problems = computed(() => (tried.value ? leadProblems(form.value) : {}))
const done = ref<{ title: string; text: string } | null>(null)
/** Something is in the form that would be lost. */
const typed = computed(() => !done.value && JSON.stringify(form.value) !== JSON.stringify(blankLead()))
function send() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  if (partner.value) {
    const { id } = partner.value
    const { referrals } = network.recordOf(id)
    // A customer the partner sent already is not a second one.
    if (!sameCustomer(referrals, form.value.website)) {
      const referral = leadToReferral(nextReferralId(network.referrals.map((one) => one.referral)), form.value, via.value, network.today())
      network.change(id, { referrals: [referral, ...referrals] })
    }
  }
  done.value = { title: 'Thank you', text: `We have your message, ${form.value.name.trim().split(' ')[0]}. Somebody from Maropost will write to ${form.value.email.trim()}.` }
}
</script>

<template>
  <PublicForm title="Get started with Maropost" :subtitle="partner ? `${partner.name} suggested us. Tell us about your business and we will be in touch.` : 'Tell us about your business and we will be in touch.'" :done="done">
    <form novalidate @submit.prevent="send">
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.name" label="Your name *" placeholder="Maya Osei" autocomplete="name" :error-messages="problems.name" />
        <v-text-field v-model="form.email" type="email" label="Work email *" placeholder="maya@harbourlanebooks.com" autocomplete="email" :error-messages="problems.email" />
        <v-text-field v-model="form.company" label="Company *" placeholder="Harbour Lane Books" autocomplete="organization" :error-messages="problems.company" />
        <v-text-field v-model="form.website" label="Website *" placeholder="harbourlanebooks.com" autocomplete="url" :error-messages="problems.website" />
        <v-select :model-value="form.size || null" :items="COMPANY_SIZES" label="How big is it? *" placeholder="Choose" :error-messages="problems.size" @update:model-value="(size: string) => { form.size = size }" />
        <v-text-field v-model="form.phone" type="tel" label="Phone" placeholder="+1 416 555 0100" autocomplete="tel" />
        <v-textarea v-model="form.needs" class="mp-form-grid__full" label="What do you need?" rows="3" placeholder="We want to move our shop before spring" />
      </MpFormGrid>
      <v-btn type="submit" color="primary" variant="flat" size="large" block class="text-none mt-6">Send</v-btn>
    </form>
    <PartnerLeaveQuestion :typed="typed" />
  </PublicForm>
</template>
