<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDisplay } from 'vuetify'
import { useCommerceStore } from '@/stores/useCommerce'
import { useToast } from '@/composables/useToast'
import { canPost, isGone, isOpen, lineValue, type Stocktake } from '@/commerce/stocktake'
import { adjustmentStatus, anyOf, changeBefore, unitsOff } from '@/commerce/stockAdjustment'
import { stockDate } from '@/commerce/stockDisplay'
import { formatCurrencyCents } from '@/utils/formatCurrency'
import MpAlert from '@/components/MpAlert.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'

const props = defineProps<{
  /** A stock adjustment among the stocktakes (`kind: 'adjustment'`). */
  take: Stocktake
  /** The location's name. */
  site: string
  actor: string
  mayApprove: boolean
  approvers: string[]
}>()
/** Declined or withdrawn: there is nothing more to do here. */
const emit = defineEmits<{ close: [] }>()

const store = useCommerceStore()
const toast = useToast()
const { xs } = useDisplay()

const line = computed(() => props.take.lines[0]!)
const units = computed(() => unitsOff(props.take))
const status = computed(() => adjustmentStatus(props.take))
const waiting = computed(() => isOpen(props.take))
const sender = computed(() => props.take.submitted?.by ?? props.take.owner)
const mine = computed(() => sender.value === props.actor)
const now = computed(() => store.inventoryById.get(line.value.id)?.stockByLocation[props.take.location] ?? 0)
const gone = computed(() => waiting.value && isGone(line.value, store.inventoryById))
const ready = computed(() => canPost(props.take, store.inventoryById, store.stockHistory))
/** What approving it did. */
const posted = computed(() => (status.value === 'Approved' ? store.stockHistory.find((move) => move.reference === props.take.id) : undefined))
const heading = computed(() => {
  if (posted.value) return `${units.value} taken off: ${posted.value.before} → ${posted.value.after}`
  return `Take ${units.value} off` + (ready.value ? `: ${now.value} → ${now.value - units.value}` : '')
})
const value = computed(() => {
  const cost = lineValue(line.value)
  return cost === null ? 'No cost price' : formatCurrencyCents(Math.abs(cost))
})
const before = computed(() => changeBefore(props.take, store.stockHistory))
const details = computed(() => [
  ['Location', props.site],
  ['SKU', line.value.sku],
  ['Reason', props.take.note],
  ['Note', props.take.comment],
  ['Value at cost', props.mayApprove ? value.value : ''],
  ['Sent by', `${sender.value}, ${stockDate(props.take.submitted?.at ?? props.take.started)}`],
  // Stock added shortly before units are taken off is worth a question.
  ['Last change before this', props.mayApprove && before.value ? `${before.value.before} → ${before.value.after}, ${before.value.reason}, ${before.value.actor}, ${stockDate(before.value.at)}` : ''],
].filter((row): row is [string, string] => !!row[1]))
/** What to do about a request that can no longer be approved, for whoever is looking. */
const nextStep = computed(() => (props.mayApprove ? `Decline it, and ${sender.value} can send a new figure.`
  : mine.value ? 'Withdraw it and send a new figure.' : `${sender.value} can withdraw it and send a new figure.`))
const who = computed(() => anyOf(props.approvers, 'A manager'))

function approve() {
  if (!store.postStocktake(props.take.id, props.actor)) {
    toast.warning('This item’s stock changed. Check the request again.')
    return
  }
  toast.success(`Approved. Stock at ${props.site} is now ${now.value.toLocaleString()}.`)
}
const declining = ref(false)
const answer = ref('')
function askDecline() {
  answer.value = ''
  declining.value = true
}
function decline() {
  if (!store.cancelStocktake(props.take.id, props.actor, answer.value)) return
  declining.value = false
  toast.success('Declined. Stock was not changed.')
  emit('close')
}
function withdraw() {
  if (!store.cancelStocktake(props.take.id, props.actor)) return
  toast.success('Withdrawn. Stock was not changed.')
  emit('close')
}
</script>

<template>
  <MpPageHeader density="compact" :back-to="{ query: { view: 'stocktakes' } }" :title="take.name || line.name" :subtitle="`Stock adjustment · ${take.id}`">
    <template #title-append><MpStatusChip :status="status" /></template>
    <template v-if="waiting && !xs" #actions>
      <template v-if="mayApprove">
        <v-btn variant="outlined" @click="askDecline">Decline</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!ready" @click="approve">Approve</v-btn>
      </template>
      <v-btn v-else-if="mine" variant="outlined" @click="withdraw">Withdraw</v-btn>
    </template>
  </MpPageHeader>
  <MpAlert v-if="waiting && !ready" tone="warning">
    <template v-if="gone">This item is no longer tracked, so there is nothing to approve.</template>
    <template v-else>Stock was counted or corrected, or more sold than the system had, since this was sent, so {{ units }} may no longer be right. {{ nextStep }}</template>
  </MpAlert>
  <MpAlert v-else-if="waiting && !mayApprove" tone="info" live="off" title="Stock has not changed yet">{{ who }} can approve this.</MpAlert>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
    <h2 class="text-h6 font-weight-bold">{{ heading }}</h2>
    <dl class="mp-label-value">
      <div v-for="[label, text] in details" :key="label">
        <dt>{{ label }}</dt>
        <dd>{{ text }}</dd>
      </div>
    </dl>
    <p v-if="take.closed" class="text-body-2 ma-0">
      {{ status }} by {{ take.reviewer }} · {{ stockDate(take.closed) }}{{ take.answer ? `: ${take.answer}` : '' }}<template v-if="status !== 'Approved'"><br>Stock was not changed.</template>
    </p>
    <div v-if="waiting && xs" class="d-flex flex-column ga-2">
      <template v-if="mayApprove">
        <v-btn size="large" color="primary" variant="flat" :disabled="!ready" @click="approve">Approve</v-btn>
        <v-btn size="large" variant="outlined" @click="askDecline">Decline</v-btn>
      </template>
      <v-btn v-else-if="mine" size="large" variant="outlined" @click="withdraw">Withdraw</v-btn>
    </div>
  </v-card>
  <MpDialog v-model="declining" size="sm" title="Decline this change?" :subtitle="gone ? undefined : `Stock stays at ${now.toLocaleString()}.`">
    <v-textarea v-model="answer" :label="`Message to ${sender} (optional)`" placeholder="e.g. Check the back room first" rows="3" maxlength="200" />
    <template #footer>
      <v-btn variant="text" @click="declining = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="decline">Decline</v-btn>
    </template>
  </MpDialog>
</template>
