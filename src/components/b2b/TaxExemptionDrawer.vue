<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Company } from '@/b2b/companies'
import { certificateToCheck, exemptionProblems, factsToFind } from '@/b2b/tax'
import type { StoreTax } from '@/b2b/tax'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useToast } from '@/composables/useToast'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import TaxExemptionFields from './TaxExemptionFields.vue'
import type { TaxExemptionForm } from './TaxExemptionFields.vue'

/** Staff look at a company's certificate and stop charging it tax, or keep charging. */
const props = defineProps<{
  company: Company
  tax: StoreTax
  /** How many shops it has: the decision is theirs too. */
  shops: number
}>()
const open = defineModel<boolean>({ required: true })
const trade = useTradeAccountsStore()
const toast = useToast()

const decision = computed(() => trade.taxDecisionFor(props.company))
const sent = computed(() => trade.certificatesOf(props.company))
const waiting = computed(() => certificateToCheck(sent.value, decision.value))
const newest = computed(() => [...sent.value].sort((a, b) => b.addedAt.localeCompare(a.addedAt))[0])
const facts = computed(() => factsToFind(props.company.legalName, props.company.taxId, props.company.address))

const form = ref<TaxExemptionForm>({ certificate: undefined, reason: 'resale', number: '', checked: false })
const tried = ref(false)
const fields = ref<InstanceType<typeof TaxExemptionFields>>()
watch(open, (now) => {
  if (!now) return
  tried.value = false
  const kept = decision.value
  // A newer certificate is what there is to look at; its number is not the old one's.
  form.value = waiting.value || !kept
    ? { certificate: waiting.value ?? newest.value, reason: kept?.reason ?? 'resale', number: '', checked: false }
    : { certificate: kept.certificate, reason: kept.reason, number: kept.number, checked: kept.exempt }
}, { immediate: true })
const errors = computed(() => (tried.value ? exemptionProblems(form.value) : {}))

function save() {
  tried.value = true
  const { certificate, reason, number } = form.value
  if (!certificate || Object.keys(exemptionProblems(form.value)).length) return void fields.value?.focusProblem()
  trade.decideTax(props.company, { exempt: true, certificate, reason, number: number.trim() })
  toast.success(`${props.company.name} buys without tax from its next order`)
  open.value = false
}
function keepCharging() {
  const certificate = waiting.value
  if (!certificate) return
  trade.decideTax(props.company, { exempt: false, certificate, reason: form.value.reason, number: '' })
  toast.success(`${props.company.name} still pays tax`)
  open.value = false
}

const charging = ref(false)
function chargeAgain() {
  const kept = decision.value
  if (!kept) return
  trade.decideTax(props.company, { ...kept, exempt: false })
  toast.success(`${props.company.name} pays tax from its next order`)
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="decision?.exempt ? 'Their tax certificate' : 'Stop charging tax'" :subtitle="company.name">
    <p class="text-body-2 mb-0">
      {{ decision?.exempt ? 'They buy' : 'They will buy' }} without the {{ tax.ratePct }}% {{ tax.label.toLowerCase() }}{{ shops ? `, and so ${decision?.exempt ? '' : 'will '}${shops === 1 ? `${decision?.exempt ? 'does ' : ''}their shop` : `${decision?.exempt ? 'do ' : ''}their ${shops} shops`}` : '' }}. Orders already placed stay as they are.
    </p>
    <TaxExemptionFields ref="fields" v-model="form" :sent="newest" :facts="facts" :url-of="trade.documentUrl" :make-document="(file) => trade.documentFromFile('resale-certificate', file)" :errors="errors" />
    <template v-if="waiting || decision?.exempt" #footerStart>
      <v-btn v-if="decision?.exempt" variant="text" @click="charging = true">Charge tax again</v-btn>
      <v-btn v-else variant="text" @click="keepCharging">Not valid, keep charging</v-btn>
    </template>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">{{ decision?.exempt ? 'Save' : 'Stop charging tax' }}</v-btn>
    </template>
  </MpDrawerWrapper>
  <MpConfirmDialog v-model="charging" title="Charge tax again?" :message="`${company.name} pays the ${tax.ratePct}% ${tax.label.toLowerCase()} from its next order.`"
    :consequences="['Orders already placed stay as they are.', 'The certificate stays on file, so you can go back.']" confirm-label="Charge tax again" @confirm="chargeAgain" />
</template>
