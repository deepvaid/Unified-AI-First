<script setup lang="ts">
// Setting a partner's tier, which decides what it earns: what the new one takes and changes is said before it is set. One
// person is enough, and a toast can take it back.
import { computed, ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import MpDialog from '@/components/MpDialog.vue'
import { useToast } from '@/composables/useToast'
import { monthsTo } from '@/partners/earnings'
import type { PartnerCompany, PartnerTier } from '@/partners/model'
import { PARTNER_TIERS, refersCustomers, sellsApps } from '@/partners/model'
import { commissionText, termsOf } from '@/partners/rates'
import { missingFor } from '@/partners/tiers'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  company: PartnerCompany
  /** The one it opens with; its own when absent. */
  to?: PartnerTier
}>()

const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const { xs } = useDisplay()

const tier = ref<PartnerTier>(props.company.tier)
watch(open, (on) => { if (on) tier.value = props.to ?? props.company.tier })
const own = computed(() => network.ownIn(props.company.id))
const facts = computed(() => {
  const { company } = props
  const [now, next] = [termsOf(company), termsOf({ ...company, tier: tier.value })]
  const line = (label: string, mine: boolean, say: (terms: typeof now) => string) => ({
    label,
    text: mine ? `Stays at ${say(termsOf(company, own.value))}, its own terms. ${tier.value} has ${say(next)}.` : say(next) === say(now) ? say(next) : `${say(next)}, now ${say(now)}`,
  })
  const missing = missingFor(tier.value, company, network.recordOf(company.id))
  return [
    ...(tier.value !== 'Select' ? [{ label: `What ${tier.value} takes`, text: missing ? `Still missing: ${missing}` : 'It has that' }] : []),
    ...(refersCustomers(company) ? [line('Commission', own.value?.commission !== undefined, commissionText)] : []),
    ...(sellsApps(company) ? [{ label: 'Our share of app sales', text: own.value?.share === undefined ? 'The same at every tier' : 'Stays as in its own terms' }] : []),
  ]
})
const month = monthsTo(network.now, 1)[0]!.label

function set() {
  const { id, name } = props.company
  const undo = admin.setTier(id, tier.value)
  open.value = false
  toast.success(`${name} is now ${tier.value}. It shows at the top of their portal.`, { action: { label: 'Undo', onClick: undo } })
}
</script>

<template>
  <MpDialog v-model="open" size="sm" :title="`Change the tier of ${company.name}`" subtitle="It sees this at once">
    <v-select v-model="tier" :items="[...PARTNER_TIERS]" label="Tier" />
    <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
      <div v-for="fact in facts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.text }}</dd></div>
    </dl>
    <p class="text-body-2 text-medium-emphasis mb-0">It counts from {{ month }}. Earlier months keep their rates.</p>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" :disabled="tier === company.tier" @click="set">Change to {{ tier }}</v-btn>
    </template>
  </MpDialog>
</template>
