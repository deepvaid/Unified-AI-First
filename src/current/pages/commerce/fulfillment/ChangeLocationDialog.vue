<script setup lang="ts">
// Change Location, as live (docs/current-app/specs/fulfillment.md › Change Location): the location,
// prefilled with the current one, and the items to fulfil from it. Save Changes stays off until
// something changes, then moves the fulfillment to the chosen location.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { LOCATIONS, availableQty, type FulfillmentRow } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ fulfillment: FulfillmentRow | null }>()
const emit = defineEmits<{ save: [location: string] }>()

const route = useRoute()
const accountId = String(route.params.accountId)

const location = ref<string | null>(null)
const selected = ref<number[]>([])
const lines = computed(() => props.fulfillment?.order.lines ?? [])
const changed = computed(() => !!props.fulfillment && (location.value !== props.fulfillment.location || selected.value.length > 0))

const HEADERS = [
  { title: 'Product Details', key: 'product', sortable: false },
  { title: 'QTY', key: 'qty', sortable: false, align: 'end' as const },
]

watch(open, (isOpen) => {
  if (!isOpen) return
  location.value = props.fulfillment?.location ?? null
  selected.value = []
}, { immediate: true })

function save() {
  if (location.value) emit('save', location.value)
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Change Location" size="sm">
    <p class="text-body-2">Choose which location you want to fulfil the items from.</p>
    <v-select v-model="location" :items="LOCATIONS" label="Location *" />
    <MpFormSection title="Items to Fulfill" />
    <CurTable v-model="selected" :headers="HEADERS" :items="lines" item-value="productId" show-select hide-default-footer>
      <template #item.product="{ item }">
        <div class="d-flex align-center ga-3 py-2">
          <v-avatar size="40" rounded="lg" color="surface-variant" icon="image" />
          <div class="d-flex flex-column min-width-0 text-break">
            <router-link class="mp-link" :to="cur(`/commerce/${accountId}/products/${item.productId}`)">{{ item.name }}</router-link>
            <span class="text-caption">SKU: {{ item.sku }}</span>
            <span class="text-caption text-success">Available Qty:{{ availableQty(item.productId, location ?? '') }}</span>
          </div>
        </div>
      </template>
      <template #item.qty="{ item }">
        <!-- A cell editor: no label of its own, no message line. -->
        <v-text-field
          :model-value="item.qty"
          type="number"
          min="1"
          :max="item.qty"
          :suffix="`/ ${item.qty}`"
          density="compact"
          :aria-label="`Quantity of ${item.name}`"
          hide-details
          class="cl-qty"
        />
      </template>
    </CurTable>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save Changes</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.cl-qty {
  width: var(--mp-space-80);
  margin-inline-start: auto;
}
</style>
