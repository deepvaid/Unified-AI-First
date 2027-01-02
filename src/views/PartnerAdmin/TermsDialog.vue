<script setup lang="ts">
// Writing a partner's own terms, each beside the standard of its tier. A second person approves them, then the partner
// signs. Filling in the standard again is the way back to it.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import PartnerLeaveQuestion from '@/components/partners/PartnerLeaveQuestion.vue'
import { useToast } from '@/composables/useToast'
import { TOO_LATE } from '@/partners/approvals'
import type { PartnerCompany } from '@/partners/model'
import { isAgency, refersCustomers, sellsApps } from '@/partners/model'
import { newTerms } from '@/partners/office'
import type { Terms } from '@/partners/rates'
import { ownPart, percent, sameTerms, termsOf } from '@/partners/rates'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { formatCurrency } from '@/utils/formatCurrency'

const open = defineModel<boolean>({ required: true })
/** A partner, or a company that applied. */
const props = defineProps<{ company: PartnerCompany }>()

const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const { xs } = useDisplay()

/** Percents as they are typed, and 0 months for as long as they stay. */
const inForm = ({ commission, months, share }: Terms) => ({ commission: Number((commission * 100).toFixed(1)), months: months ?? 0, share: Number((share * 100).toFixed(1)) })
const standard = computed(() => termsOf(props.company))
const now = computed(() => admin.termsNow(props.company.id))
/** Terms it has not signed yet: new ones take their place. */
const offer = computed(() => (network.companyById(props.company.id) ? newTerms(network.recordOf(props.company.id).agreement) : undefined))
const form = ref(inForm(now.value.terms))
const why = ref('')
const tried = ref(false)
watch(open, (on) => {
  if (!on) return
  form.value = inForm(offer.value ? termsOf(props.company, offer.value.terms) : now.value.terms)
  why.value = ''
  tried.value = false
})

const LASTS = [{ title: '12 months', value: 12 }, { title: 'As long as they stay', value: 0 }]
const refers = computed(() => refersCustomers(props.company))
const makes = computed(() => sellsApps(props.company))
/** One decimal is kept, so the field shows that before it is sent. */
function tidy(key: 'commission' | 'share') {
  const value = Number(form.value[key])
  if (Number.isFinite(value) && form.value[key] !== null && String(form.value[key]) !== '') form.value[key] = Math.round(value * 10) / 10
}
const isPercent = (value: unknown) => value !== '' && value !== null && Number(value) >= 0 && Number(value) <= 100
const part = (value: number) => Math.round(Number(value) * 10) / 1000
const wanted = computed(() => ownPart({ commission: part(form.value.commission), months: form.value.months || null, share: part(form.value.share) }, props.company))
const filled = computed(() => (!refers.value || isPercent(form.value.commission)) && (!makes.value || isPercent(form.value.share)))
/** What is there already: the terms that wait, or the ones it has without them. */
const same = computed(() => {
  if (!filled.value) return ''
  if (offer.value && sameTerms(wanted.value, offer.value.terms ?? null)) return 'These are the terms that wait for its signature.'
  if (!sameTerms(wanted.value, now.value.own)) return ''
  return offer.value ? `These are its terms without version ${offer.value.version}. To stay with them, take version ${offer.value.version} back on its page.` : 'These are the terms it has now.'
})
const problems = computed(() => (tried.value ? {
  commission: refers.value && !isPercent(form.value.commission) ? 'Enter a number from 0 to 100.' : '',
  share: makes.value && !isPercent(form.value.share) ? 'Enter a number from 0 to 100.' : '',
  same: same.value,
  why: why.value.trim() ? '' : 'Say why.',
} : { commission: '', share: '', same: '', why: '' }))
const figures = computed(() => (filled.value && !same.value ? admin.lastMonthWith(props.company.id, wanted.value) : null))

const wish = computed(() => admin.wishOf(props.company.id))
/** Something was written or changed that would be lost. */
const typed = computed(() => open.value && (!!why.value.trim() || !same.value))

function ask() {
  tried.value = true
  if (Object.values(problems.value).some(Boolean)) return
  const id = admin.askForTerms(props.company.id, wanted.value, why.value)
  open.value = false
  if (id) void router.push({ name: 'PartnerAdminApprovals', query: { open: id } })
  else toast.warning(TOO_LATE)
}
</script>

<template>
  <MpDialog v-model="open" :persistent="typed" :title="`Terms for ${company.name}`" subtitle="A second person approves them, then the partner signs them">
    <p v-if="offer" class="text-body-2 mb-0">Version {{ offer.version }} is not signed yet. What you change here takes its place.</p>
    <dl v-if="wish" class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }"><div><dt>It would like</dt><dd>{{ wish.text }}</dd></div></dl>
    <MpFormGrid :cols="2">
      <template v-if="refers">
        <v-text-field v-model="form.commission" type="number" min="0" max="100" step="0.5" suffix="%" label="Commission *" :hint="`Standard at ${company.tier}: ${percent(standard.commission)}`" persistent-hint :error-messages="problems.commission" @blur="tidy('commission')" />
        <v-select v-model="form.months" :items="LASTS" label="For how long? *" :hint="`Standard at ${company.tier}: ${standard.months ? `${standard.months} months` : 'as long as they stay'}`" persistent-hint />
      </template>
      <v-text-field v-if="makes" v-model="form.share" type="number" min="0" max="100" step="0.5" suffix="%" label="Our share of app sales above $1 million *" :hint="`The standard: ${percent(standard.share)}`" persistent-hint :error-messages="problems.share" @blur="tidy('share')" />
    </MpFormGrid>
    <p v-if="problems.same" class="terms-same mb-0" role="alert">{{ problems.same }}</p>
    <v-btn v-if="!filled || wanted" variant="text" color="primary" size="small" class="text-none align-self-start ms-n2" @click="form = inForm(standard)">Use the standard terms</v-btn>
    <div class="text-body-2 text-medium-emphasis">
      <p v-if="figures" class="mb-1">By {{ figures.month }}’s figures it would earn {{ formatCurrency(figures.would) }} a month, now {{ formatCurrency(figures.now) }}.</p>
      <p v-if="isAgency(company)" class="mb-0">A commission that stays at the standard goes on changing with the tier.</p>
    </div>
    <v-textarea v-model="why" label="Why? *" rows="2" auto-grow placeholder="It brings two large customers this spring" :hint="`The second person reads this. ${company.name} does not.`" persistent-hint :error-messages="problems.why" />
    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" @click="ask">Ask for approval</v-btn>
    </template>
  </MpDialog>
  <PartnerLeaveQuestion :typed="typed" />
</template>

<style scoped>
.terms-same {
  color: var(--neg-ink);
  font-size: var(--mp-fontSize-13);
}
</style>
