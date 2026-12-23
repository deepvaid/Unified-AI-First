<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCommerceStore } from '@/stores/useCommerce'
import { useToast } from '@/composables/useToast'
import { validUnits } from '@/commerce/stocktake'
import { ADD_REASONS, anyOf, heldBy, isAdjustment, reasonsFor, unitsOff } from '@/commerce/stockAdjustment'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'

const props = defineProps<{
  /** The stock item (`InventoryItem.id`). */
  itemId: string
  /** Where the panel opens. */
  location: string
  locations: { id: string; name: string }[]
  actor: string
  /** This person's change is saved at once. Anyone else sends what they take off to one of `approvers`. */
  mayApprove: boolean
  approvers: string[]
}>()
const open = defineModel<boolean>({ required: true })

const store = useCommerceStore()
const router = useRouter()
const toast = useToast()

const MODES = [
  { value: 'set', label: 'Set new count' },
  { value: 'delta', label: 'Adjust by +/−' },
]
const at = ref('')
const mode = ref<string | null>('set')
const value = ref<number | string>(0)
const picked = ref('')
const comment = ref('')

const item = computed(() => store.inventoryById.get(props.itemId))
const current = computed(() => item.value?.stockByLocation[at.value] ?? 0)
/** The open count, or the waiting request, that has this item here. */
const held = computed(() => (item.value ? heldBy(store.stocktakes, item.value.id, at.value) : undefined))
/** Its figures have to stand, so whoever cannot approve can only book in what arrives. */
const addOnly = computed(() => !props.mayApprove && !!held.value)
const setting = computed(() => mode.value === 'set' && !addOnly.value)
const typed = computed(() => (typeof value.value === 'number' ? value.value : NaN))
const next = computed(() => (setting.value ? typed.value : current.value + typed.value))
const change = computed(() => (validUnits(next.value) ? next.value - current.value : 0))
/** Units come off, and somebody else has to approve it. */
const asks = computed(() => !props.mayApprove && change.value < 0)
const reasons = computed(() => (addOnly.value ? [...ADD_REASONS] : reasonsFor(change.value)))
/** Whoever cannot approve picks a reason: it is what the approver goes by. */
const usualReason = computed(() => (props.mayApprove ? 'Recount' : ''))
/** What was picked, while it fits the change. The first digit of 64 is a 6, so a pick that stops fitting is set aside, not lost. */
const reason = computed({
  get: () => (reasons.value.includes(picked.value) ? picked.value : usualReason.value),
  set: (next: string) => { picked.value = next },
})
const ready = computed(() => !!change.value && !!reason.value && !(addOnly.value && change.value < 0))
const who = computed(() => anyOf(props.approvers))

const usualValue = () => (setting.value ? current.value : 0)
watch(open, (now) => {
  if (!now) return
  at.value = props.location
  mode.value = 'set'
  value.value = usualValue()
  picked.value = ''
  comment.value = ''
}, { immediate: true })
watch([at, mode, addOnly], () => { value.value = usualValue() })

const heldTitle = computed(() => {
  const take = held.value
  if (!take) return ''
  if (!isAdjustment(take)) return take.status === 'Awaiting approval' ? `${take.name || take.id} is waiting for approval` : `${take.name || take.id} is counting this item`
  return `${take.submitted?.by} asked to take ${unitsOff(take)} off here`
})
const heldText = computed(() => {
  if (props.mayApprove) return 'Approve or decline that request, so the same units don’t come off twice.'
  const mine = held.value && isAdjustment(held.value) && held.value.submitted?.by === props.actor
  return mine ? 'You can still add stock. To send a different figure, withdraw that request first.' : 'You can still add stock. Nothing more can be taken off until that is closed.'
})
function view(id: string) {
  open.value = false
  router.push({ query: { view: 'stocktakes', count: id } })
}
function save() {
  if (!item.value || !ready.value) return
  const was = current.value
  if (asks.value) {
    const id = store.requestAdjustment(item.value.id, next.value, at.value, props.actor, reason.value, comment.value)
    if (!id) {
      toast.warning('This item’s stock changed. Check the figure and send it again.')
      return
    }
    // The toast outlives this page, so its address is settled here.
    const to = router.resolve({ query: { view: 'stocktakes', count: id } }).fullPath
    toast.success(`Sent for approval. Stock stays at ${was.toLocaleString()} until then.`, { action: { label: 'View', onClick: () => void router.push(to) } })
  } else {
    if (!store.adjustStock(item.value.id, next.value, at.value, props.actor, reason.value, undefined, setting.value)) return
    toast.success('Stock adjusted')
  }
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Adjust stock" :subtitle="item?.name">
    <MpAlert v-if="item?.fromParts" tone="info" live="off" title="This kit is made from its parts">Its stock is what its parts still make. Adjust the parts instead.</MpAlert>
    <template v-else>
      <MpAlert v-if="held && (!mayApprove || isAdjustment(held))" tone="info" :title="heldTitle">
        {{ heldText }}
        <template #actions>
          <v-btn variant="outlined" size="small" @click="view(held.id)">{{ isAdjustment(held) ? 'View request' : 'View count' }}</v-btn>
        </template>
      </MpAlert>
      <MpFormGrid>
        <v-select v-model="at" label="Location" :items="locations" item-title="name" item-value="id" />
        <MpFormField v-if="!addOnly" label="Adjustment mode">
          <MpSegmentedControl v-model="mode" :items="MODES" ariaLabel="Adjustment mode" />
        </MpFormField>
        <v-text-field
          v-model.number="value"
          :label="addOnly ? 'Units to add' : setting ? 'New count' : 'Change (e.g. -5 or 20)'"
          type="number"
          :min="addOnly ? 1 : setting ? 0 : undefined"
          :hint="asks ? `Taking stock off needs approval from ${who}.` : ''"
          persistent-hint
          :error-messages="addOnly && change < 0 ? 'Enter 1 or more' : []"
        />
        <v-select v-model="reason" :items="reasons" :label="mayApprove ? 'Reason' : 'Reason *'" />
        <v-textarea v-if="asks" v-model="comment" label="Note (optional)" placeholder="e.g. Strap torn, in the returns bin" rows="3" maxlength="200" />
      </MpFormGrid>
      <!-- Genuine status preview tile — stays tonal; inset from the card token, not a pa-* utility. -->
      <v-card variant="tonal" color="primary" rounded="lg" class="adjust-stock__preview d-flex align-center justify-space-between">
        <div>
          <div class="text-caption text-medium-emphasis">{{ asks ? 'If approved' : 'New on hand' }}</div>
          <div class="text-h5 font-weight-bold">{{ validUnits(next) ? next : '—' }}</div>
        </div>
        <div class="text-caption text-medium-emphasis">{{ asks ? `${current} until then` : `was ${current}` }}</div>
      </v-card>
    </template>

    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">{{ item?.fromParts ? 'Close' : 'Cancel' }}</v-btn>
      <v-btn v-if="!item?.fromParts" color="primary" variant="flat" class="text-none" :prepend-icon="asks ? undefined : 'check'" :disabled="!ready" @click="save">{{ asks ? 'Submit for approval' : 'Save adjustment' }}</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.adjust-stock__preview {
  padding: var(--mp-component-card-padding);
}
</style>
