<script setup lang="ts">
// Draft Order details — live /commerce/:accountId/orders/draft/:draftId (docs/current-app/specs/draft-order-detail.md).
// The New Draft Order form filled, under the eyebrow and the back link to Draft Orders: the draft from the list's sample rows, its items, the totals panel
// and the Add Shipping, Apply Discount and Gift Card dialogs. Nothing saves, and the total stays $ 0.00
// as live's does.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { liveDateTime, money, people } from '../../../../../kit/seed'
import { cur } from '../../../../../paths'
import ContactCard from '../new/ContactCard.vue'
import OrderFooter from '../new/OrderFooter.vue'
import OrderLineCard from '../new/OrderLineCard.vue'
import { draftRows } from '../data'
import DiscountDialog from './DiscountDialog.vue'
import GiftCardDialog from './GiftCardDialog.vue'
import ShippingDialog from './ShippingDialog.vue'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const draft = computed(() => draftRows.find((r) => String(r.id) === String(route.params.draftId)) ?? draftRows[0]!)
const contact = computed(() => people(12).find((p) => p.id === draft.value.contactId) ?? people(1)[0]!)
const address = computed(() => `${contact.value.name}, ${contact.value.phone}, Austin, TX, 78701, AUSTIN, TX, 78701, United States`)

const shippingOpen = ref(false)
const discountOpen = ref(false)
const giftCardOpen = ref(false)

const line = ref({ name: 'Boltline S2 Electric Scooter', sku: 'BOLT-S2-BLK', qty: 1, price: 899, discount: 0, percent: 0 })
const lineTotal = computed(() => line.value.qty * line.value.price - line.value.discount)
const selected = ref<string[]>([])
const allSelected = computed({
  get: () => selected.value.length === 1,
  set: (on: boolean) => { selected.value = on ? ['line'] : [] },
})
const hasLine = ref(true)
</script>

<template>
  <CurPage title="Draft Order details" :eyebrow="`Draft Orders · #${draft.number}`" :back-to="c('/orders/draft')">
    <template #actions>
      <v-btn color="primary" variant="flat">Delete</v-btn>
    </template>

    <ContactCard />

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-5">
      <div>
        <h2 class="text-h6 font-weight-bold">#{{ draft.number }}</h2>
        <div class="text-body-2">{{ liveDateTime(new Date(draft.added)) }}</div>
      </div>
      <div class="d-flex align-center ga-4">
        <v-avatar size="48" color="primary" variant="tonal" icon="user" />
        <div>
          <div class="text-body-1 font-weight-bold">{{ contact.name }}</div>
          <router-link class="mp-link" :to="cur(`/accounts/${accountId}/contacts/${contact.id}`)">{{ contact.email }}</router-link>
        </div>
      </div>
      <dl class="mp-label-value dd-facts">
        <div><dt>Currency</dt><dd>USD</dd></div>
        <div><dt>Region</dt><dd>United States</dd></div>
        <div>
          <dt class="d-flex justify-space-between ga-2">Sales Channel <button type="button" class="mp-link">Edit Sales Channel</button></dt>
          <dd>{{ draft.channel }}</dd>
        </div>
        <div><dt>Email</dt><dd>{{ contact.email }}</dd></div>
        <div><dt>Phone</dt><dd>{{ contact.phone }}</dd></div>
        <div><dt>Country</dt><dd>United States</dd></div>
        <div>
          <dt class="d-flex justify-space-between ga-2">Shipping Address <button type="button" class="mp-link">Edit Address</button></dt>
          <dd>{{ address }}</dd>
        </div>
        <div>
          <dt class="d-flex justify-space-between ga-2">Billing Address <button type="button" class="mp-link">Add Address</button></dt>
          <dd>N/A</dd>
        </div>
      </dl>
    </v-card>

    <OrderLineCard>
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <div class="d-flex align-center justify-space-between">
          <h3 class="mp-section-title">Items for the Order</h3>
          <v-btn variant="outlined">Recompute Cart</v-btn>
        </div>
        <v-table>
          <thead>
            <tr>
              <th><v-checkbox v-model="allSelected" aria-label="Select all items" hide-details /></th>
              <th>Products</th>
              <th class="text-end">Quantity</th>
              <th class="text-end">Unit Price</th>
              <th class="text-end">Discount Amount</th>
              <th class="text-end">Discount %</th>
              <th class="text-end">Total</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-if="hasLine">
              <td><v-checkbox v-model="selected" value="line" aria-label="Select item" hide-details /></td>
              <td>
                <div class="d-flex align-center ga-3">
                  <v-avatar size="32" rounded="lg" color="surface-variant" icon="image" />
                  <div class="d-flex flex-column align-start">
                    <router-link class="mp-link" :to="c('/products/7001')">{{ line.name }}</router-link>
                    <span class="text-caption">SKU: {{ line.sku }}</span>
                  </div>
                </div>
              </td>
              <td><v-text-field v-model.number="line.qty" type="number" aria-label="Quantity" class="dd-num" hide-details /></td>
              <td><v-text-field v-model.number="line.price" type="number" aria-label="Unit Price" class="dd-num" hide-details /></td>
              <td><v-text-field v-model.number="line.discount" type="number" aria-label="Discount Amount" class="dd-num" hide-details /></td>
              <td><v-text-field v-model.number="line.percent" type="number" suffix="%" aria-label="Discount %" class="dd-num" hide-details /></td>
              <td class="text-end text-no-wrap">{{ money(lineTotal) }}</td>
              <td><v-btn icon="trash-2" variant="text" aria-label="Remove item" @click="hasLine = false" /></td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
      <dl class="mp-label-value mp-label-value--inline dd-rows">
        <div><dt>Subtotal ({{ hasLine ? 1 : 0 }} Items)</dt><dd>{{ money(hasLine ? lineTotal : 0) }}</dd></div>
        <div><dt><button type="button" class="mp-link" @click="shippingOpen = true">Add Shipping</button></dt><dd>{{ money(0) }}</dd></div>
        <div><dt>Shipping Tax</dt><dd>{{ money(0) }}</dd></div>
        <div><dt><button type="button" class="mp-link" @click="discountOpen = true">Add Discount</button></dt><dd>{{ money(lineTotal * 0.2) }}</dd></div>
        <div><dt>Tax (Custom Computed)</dt><dd>{{ money(lineTotal * 0.073) }}</dd></div>
        <div><dt><button type="button" class="mp-link" @click="giftCardOpen = true">Add Gift Card</button></dt><dd>{{ money(0) }}</dd></div>
        <div class="dd-rows__strong"><dt>Total</dt><dd>{{ money(0) }}</dd></div>
      </dl>
    </OrderLineCard>

    <OrderFooter />

    <ShippingDialog v-model="shippingOpen" />
    <DiscountDialog v-model="discountOpen" />
    <GiftCardDialog v-model="giftCardOpen" />
  </CurPage>
</template>

<style scoped>
.dd-facts {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.dd-num {
  width: calc(var(--mp-space-80) + var(--mp-space-32));
  margin-inline-start: auto;
}

.dd-num :deep(input) {
  text-align: end;
}

.dd-rows {
  grid-template-columns: minmax(0, 1fr) auto;
  background: var(--surface-secondary);
  padding: var(--mp-space-16);
  border-radius: var(--mp-radius-8);
}

.dd-rows dd {
  text-align: end;
}

.dd-rows__strong > * {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--on-surface);
}
</style>
