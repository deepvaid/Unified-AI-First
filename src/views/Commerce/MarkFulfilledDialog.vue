<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { carriersFor, parcelProblems } from '@/commerce/fulfillment'
import { useToast } from '@/composables/useToast'
import MpDialog from '@/components/MpDialog.vue'

// Marks one order fulfilled, from the orders list or its own page: asks which carrier
// took it and the tracking number, unless the order already has a label.

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ order: Order | null }>()

const store = useCommerceStore()
const toast = useToast()

/** The label the order already has. */
const label = computed(() => (props.order ? store.shownFulfillmentOf(props.order).tracking : null))
const carriers = computed(() => carriersFor(props.order?.shippingAddress.country ?? ''))
const carrier = ref('')
const trackingNumber = ref('')
const tried = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) return
  carrier.value = carriers.value[0]!
  trackingNumber.value = ''
  tried.value = false
}, { immediate: true })

const parcel = computed(() => ({ carrier: carrier.value, service: 'Standard', trackingNumber: trackingNumber.value.trim() }))
const problems = computed(() => (tried.value ? parcelProblems(parcel.value) : {}))
const hint = computed(() => (props.order?.channelType === 'marketplace'
  ? `${props.order.salesChannel} and the customer see it.`
  : 'The customer sees it on their order.'))

function save(): void {
  if (!props.order) return
  tried.value = true
  if (!label.value && Object.keys(parcelProblems(parcel.value)).length) return
  const done = store.markOrderFulfilled(props.order.id, label.value ? undefined : parcel.value)
  open.value = false
  if (done) toast.success(`${props.order.orderNumber} marked fulfilled`)
  else toast.error(`${props.order.orderNumber} can’t be marked fulfilled any more.`)
}
</script>

<template>
  <MpDialog v-model="open" size="sm" :title="`Mark ${order?.orderNumber ?? 'order'} fulfilled?`">
    <p v-if="label" class="text-body-2 mb-0">It leaves with the label it has: {{ [label.courier, label.number].filter(Boolean).join(' · ') }}.</p>
    <template v-else>
      <v-select v-model="carrier" :items="carriers" label="Carrier *" :error-messages="problems.carrier" />
      <v-text-field
        v-model="trackingNumber"
        label="Tracking number *"
        placeholder="e.g. 1Z999AA10123456784"
        :hint="problems.trackingNumber ? undefined : hint"
        persistent-hint
        :error-messages="problems.trackingNumber"
        @keydown.enter="save"
      />
    </template>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" prepend-icon="package-check" @click="save">Mark fulfilled</v-btn>
    </template>
  </MpDialog>
</template>
