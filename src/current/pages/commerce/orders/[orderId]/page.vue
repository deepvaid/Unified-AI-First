<script setup lang="ts">
// Sales Order details — live /commerce/:accountId/orders/:orderId (docs/current-app/specs/order-detail.md).
// The newer layout with a small title: "return" back to Sales Orders, then the order, its Summary,
// Payment, Shipping Information and Fulfillment cards, and a rail with the statuses, Tags and the
// Timeline. Payment Details is its own page (not rebuilt yet). The Refund dialog opens over this
// page when the address carries `?dialog=refund` (live opens it from Payment Details).
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { liveDateTime, money } from '../../../../kit/seed'
import { cur } from '../../../../paths'
import RefundDialog from './RefundDialog.vue'
import { COUNTRY, findOrder, orderDetail, timeAgo } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const order = computed(() => orderDetail(findOrder(String(route.params.orderId))))
const row = computed(() => order.value.row)
const refundOpen = ref(route.query.dialog === 'refund')

const tags = ref('')
const note = ref('')

const LINE_HEADERS = [
  { title: 'Items', key: 'name', sortable: false },
  { title: 'Price', key: 'price', sortable: false, align: 'end' as const },
  { title: 'Quantity', key: 'qty', sortable: false, align: 'center' as const },
  { title: 'Coupon', key: 'coupon', sortable: false, align: 'center' as const },
  { title: 'Discount(%)', key: 'discountPercent', sortable: false, align: 'center' as const },
  { title: 'Total', key: 'total', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Sales Order details" :eyebrow="`Sales Orders · #${row.number}`">
    <template #actions>
      <v-btn variant="outlined" :to="c('/orders')">return</v-btn>
    </template>

    <v-row>
      <v-col cols="12" md="8" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-5">
          <div>
            <h2 class="text-h6 font-weight-bold">#{{ row.number }}</h2>
            <div class="text-body-2">{{ liveDateTime(new Date(row.added)) }}</div>
          </div>
          <div class="d-flex ga-4">
            <v-avatar size="48" color="primary" variant="tonal" icon="user" />
            <div class="flex-grow-1 min-width-0 d-flex flex-column ga-5">
              <div>
                <div class="text-body-1 font-weight-bold">{{ order.customer.name }}</div>
                <router-link class="mp-link" :to="cur(`/accounts/${accountId}/contacts/${row.contactId}`)">{{ order.customer.email }}</router-link>
              </div>
              <dl class="mp-label-value od-facts">
                <div><dt>Currency</dt><dd>USD</dd></div>
                <div><dt>Region</dt><dd>{{ COUNTRY }}</dd></div>
                <div><dt>Sales Channel</dt><dd>{{ row.channel }}</dd></div>
                <div><dt>Payment</dt><dd>Card</dd></div>
                <div><dt>Email</dt><dd>{{ order.customer.email }}</dd></div>
                <div><dt>Phone</dt><dd>{{ order.customer.phone }}</dd></div>
                <div><dt>Country</dt><dd>N/A</dd></div>
                <div><dt>Shipping</dt><dd>{{ order.shippingLine }}</dd></div>
                <div>
                  <dt class="d-flex justify-space-between ga-2">Billing <button type="button" class="mp-link">Edit Address</button></dt>
                  <dd>N/A</dd>
                </div>
              </dl>
            </div>
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Summary" />
          <v-data-table :headers="LINE_HEADERS" :items="order.lines" item-value="productId" :items-per-page="-1" hide-default-footer>
            <template #item.name="{ item }">
              <div class="d-flex align-center ga-3 py-2">
                <v-avatar size="40" rounded="lg" color="surface-variant" icon="image" />
                <div class="d-flex flex-column align-start ga-1">
                  <router-link class="mp-link" :to="c(`/products/${item.productId}`)">{{ item.name }}</router-link>
                  <span class="text-caption">SKU: {{ item.sku }}</span>
                  <MpStatusChip :status="row.fulfillment" type="fulfillment" size="sm" variant="outlined" />
                </div>
              </div>
            </template>
            <template #item.price="{ item }"><span class="text-no-wrap">{{ money(item.price) }}</span></template>
            <template #item.qty="{ item }">x{{ item.qty }}</template>
            <template #item.coupon>0</template>
            <template #item.discountPercent>0</template>
            <template #item.total="{ item }"><span class="text-no-wrap">{{ money(item.total) }}</span></template>
          </v-data-table>
          <dl class="mp-label-value mp-label-value--inline od-rows mt-4">
            <div><dt>Subtotal ({{ order.itemCount }} {{ order.itemCount === 1 ? 'item' : 'items' }})</dt><dd>{{ money(order.subtotal) }}</dd></div>
            <div><dt>Total Discount</dt><dd>( - ) {{ money(order.discount) }}</dd></div>
            <div><dt>Tax (Custom Computed)</dt><dd>{{ money(order.tax) }}</dd></div>
            <div><dt>Total</dt><dd>{{ money(order.total) }}</dd></div>
            <div class="od-rows__strong"><dt>Net Payable</dt><dd>{{ money(order.total) }}</dd></div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <div class="d-flex align-center ga-2 mb-4">
            <h2 class="mp-section-title">Payment</h2>
            <MpStatusChip :status="row.payment" type="payment" size="sm" variant="outlined" />
            <v-spacer />
            <v-btn variant="outlined" :to="c(`/orders/${row.id}/payment-details`)">Payment Details</v-btn>
          </div>
          <dl class="mp-label-value mp-label-value--inline od-rows">
            <div><dt>Payment Provider</dt><dd>stripe</dd></div>
            <div><dt>Payment Method</dt><dd>Stripe</dd></div>
            <div><dt>Payment Type</dt><dd>Card</dd></div>
            <div><dt>Transaction ID</dt><dd>{{ order.transactionId }}</dd></div>
            <div><dt>Captured At</dt><dd>{{ order.capturedAt ? liveDateTime(order.capturedAt) : 'N/A' }}</dd></div>
            <div class="od-rows__strong"><dt>Amount</dt><dd>{{ money(order.total) }}</dd></div>
          </dl>
          <v-divider class="my-4" />
          <dl class="mp-label-value mp-label-value--inline od-rows">
            <div><dt>Net Payable</dt><dd class="text-primary font-weight-bold">{{ money(order.total) }}</dd></div>
            <div><dt>Total Paid</dt><dd class="text-success font-weight-bold">{{ money(order.paid) }}</dd></div>
            <div><dt>Total Pending</dt><dd class="text-warning font-weight-bold">{{ money(order.pending) }}</dd></div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Shipping Information" icon="truck" />
          <dl class="mp-label-value od-shipping">
            <div><dt>Shipping Method</dt><dd>N/A</dd></div>
            <div><dt>Delivery Time</dt><dd>N/A</dd></div>
            <div><dt>Shipping</dt><dd>$0.00</dd></div>
            <div>
              <dt>Shipping Address</dt>
              <dd>
                <div>{{ order.customer.name }}</div>
                <div>{{ order.address.city }}, {{ order.address.state }}, {{ order.address.postcode }}</div>
                <div>{{ order.address.city.toUpperCase() }}, {{ order.address.state }}, {{ order.address.postcode }}</div>
                <div>{{ COUNTRY }}</div>
              </dd>
            </div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <div class="d-flex align-center ga-2">
            <h2 class="mp-section-title">Fulfillment</h2>
            <MpStatusChip :status="row.fulfillment" type="fulfillment" size="sm" variant="outlined" />
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="4" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <dl class="mp-label-value mp-label-value--inline od-rows od-status">
            <div><dt>Order Status</dt><dd><MpStatusChip :status="row.status" type="order" size="sm" variant="outlined" /></dd></div>
            <div><dt>Payment Status</dt><dd><MpStatusChip :status="row.payment" type="payment" size="sm" variant="outlined" /></dd></div>
            <div><dt>Fulfillment Status</dt><dd><MpStatusChip :status="row.fulfillment" type="fulfillment" size="sm" variant="outlined" /></dd></div>
            <div class="od-rows__strong"><dt>Net Payable</dt><dd>{{ money(order.total) }}</dd></div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Tags" />
          <!-- A composer: no label of its own, no message line, as live. -->
          <v-text-field v-model="tags" placeholder="Search tags…" aria-label="Search tags" append-inner-icon="send" hide-details />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Timeline" />
          <!-- A composer: no label of its own, no message line, as live. -->
          <v-text-field v-model="note" placeholder="Write Internal Notes" aria-label="Write Internal Notes" append-inner-icon="send" hide-details />
          <v-divider class="my-4" />
          <MpListRow :title="`#${order.draftNumber} Order placed via Draft Order`" :subtitle="timeAgo(row.added)">
            <template #lead><v-icon icon="circle-check" color="success" /></template>
          </MpListRow>
        </v-card>
      </v-col>
    </v-row>

    <RefundDialog v-model="refundOpen" :refundable="order.paid" />
  </CurPage>
</template>

<style scoped>
/* Live sets the order's facts in three columns. */
.od-facts {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

/* Shipping Information: four columns, as live. */
.od-shipping {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

/* Label | value rows run the card's width, the value at the end. */
.od-rows {
  grid-template-columns: minmax(0, 1fr) auto;
}

.od-rows dd {
  text-align: end;
}

.od-rows__strong > * {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--on-surface);
}

.od-status dt {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}
</style>
