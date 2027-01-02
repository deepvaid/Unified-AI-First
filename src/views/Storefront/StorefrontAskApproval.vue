<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { fieldProblems, keptValues } from '@/b2b/ownFields'
import type { QuoteLine } from '@/b2b/quotes'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import MpDialog from '@/components/MpDialog.vue'
import StorefrontOwnFields from './StorefrontOwnFields.vue'
import { STOREFRONT } from './storefrontContext'

// "Send for approval" on the cart of a buyer who may not place an order this big: who decides, a note, the PO number.
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ lines: QuoteLine[]; why: string }>()
const emit = defineEmits<{ asked: [] }>()
const router = useRouter()
const storefront = inject(STOREFRONT)!
const team = useTradeTeamStore()
const desk = useTradeDeskStore()
const buyer = storefront.trade.buyer
const fields = computed(() => desk.fieldsFor(storefront.channel.value.id, 'order', true))
const form = ref({ note: '', poNumber: '' })
const own = ref<Record<string, string>>({})
const tried = ref(false)
watch(open, (now) => { if (now) { form.value = { note: '', poNumber: '' }; own.value = {}; tried.value = false } })
const problems = computed(() => fieldProblems(fields.value, own.value))
const approvers = computed(() => (buyer.value ? team.approvers({ companyId: buyer.value.companyId, buyer: { id: buyer.value.id, name: '', email: '' } }) : []))
async function send() {
  tried.value = true
  if (!buyer.value || !approvers.value.length || Object.keys(problems.value).length) return
  const request = team.ask(buyer.value, { lines: props.lines, why: props.why, own: keptValues(fields.value, own.value), ...form.value })
  open.value = false
  if (!request) return
  emit('asked')
  storefront.announce(`${request.number} waits for ${approvers.value[0]!.name}.`)
  await router.push(storefront.link('/account/approvals'))
}
</script>

<template>
  <MpDialog v-model="open" size="sm" title="Send for approval" :subtitle="why">
    <p v-if="!approvers.length" class="sf-field__error">Nobody at {{ buyer?.company.name }} can approve orders now. Ask the store to appoint an admin.</p>
    <form v-else id="sf-approve" class="d-flex flex-column ga-4" novalidate @submit.prevent="send">
      <p class="mb-0">{{ approvers.map(({ name }) => name).join(' or ') }} gets an email. Once approved, it is ordered at today’s prices.</p>
      <div class="sf-field"><label for="sf-approve-note">What is it for? (optional)</label><textarea id="sf-approve-note" v-model="form.note" class="sf-input sf-approve__note" rows="3" maxlength="300" /></div>
      <div class="sf-field"><label for="sf-approve-po">PO number (optional)</label><input id="sf-approve-po" v-model="form.poNumber" class="sf-input" type="text" maxlength="50"></div>
      <StorefrontOwnFields v-model="own" :fields="fields" :problems="tried ? problems : {}" id-prefix="sf-approve" />
    </form>
    <template #footer>
      <button type="button" class="sf-button sf-button--secondary" @click="open = false">Cancel</button>
      <button type="submit" form="sf-approve" class="sf-button" :disabled="!approvers.length">Send</button>
    </template>
  </MpDialog>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
.sf-approve__note {
  height: auto;
  padding-block: 10px;
  resize: vertical;
}
</style>
