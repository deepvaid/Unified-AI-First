<script setup lang="ts">
// Fulfillment detail — live /commerce/:accountId/fulfillment/:fulfillmentId
// (docs/current-app/specs/fulfillment-detail.md). The newer layout with a small title, the back link
// to Fulfillments and the cube mark after the title: the next step and a menu, then Products, the four steps with where and when it was
// fulfilled, Shipping Information and "Fulfillment Created by System"; a rail with the statuses,
// the order and the Timeline. Of the menu, only Change Location opens something (the list's dialog);
// live pressed none of them.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { liveDateTime, money } from '../../../../kit/seed'
import { cur } from '../../../../paths'
import { COUNTRY } from '../../orders/[orderId]/data'
import ChangeLocationDialog from '../ChangeLocationDialog.vue'
import { STEPS, STEP_OF, findFulfillment } from '../data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const found = computed(() => findFulfillment(String(route.params.fulfillmentId)))
// Change Location moves this sample fulfillment for as long as the page is open.
const movedTo = ref<string | null>(null)
const fulfillment = computed(() => ({ ...found.value, location: movedTo.value ?? found.value.location }))
const order = computed(() => fulfillment.value.order)
const step = computed(() => STEP_OF[fulfillment.value.status])
/** The button for the next step; a shipped fulfillment has none. */
const nextStep = computed(() => (step.value < STEPS.length ? STEPS[step.value] : null))

const changeOpen = ref(false)
const systemPanel = ref(0)
const note = ref('')

const HEADERS = [
  { title: 'Product', key: 'name', sortable: false },
  { title: 'Unit Price', key: 'price', sortable: false, align: 'end' as const },
  { title: 'Product QTY', key: 'qty', sortable: false, align: 'center' as const },
  { title: 'Location', key: 'location', sortable: false, align: 'center' as const },
  { title: 'Amount', key: 'total', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage :title="`Fulfillment #${fulfillment.number}`" :eyebrow="`Fulfillments · #${fulfillment.number}`" :back-to="c('/fulfillment')">
    <!-- Live's cube mark, after the title: the back link leads the title row, as in the target. -->
    <template #title-append>
      <v-icon icon="box" color="primary" />
    </template>
    <template #actions>
      <v-btn v-if="nextStep" variant="outlined">{{ nextStep }}</v-btn>
      <MpRowActionsMenu ariaLabel="Fulfillment actions">
        <MpMenuItem title="Print Picklist" />
        <MpMenuItem title="Put On Hold" />
        <MpMenuItem title="Split Fulfillment" />
        <MpMenuItem title="Change Location" @click="changeOpen = true" />
        <MpMenuItem title="Cancel Fulfillment" />
      </MpRowActionsMenu>
    </template>

    <v-row>
      <v-col cols="12" md="8" class="d-flex flex-column ga-4">
        <CurTable :headers="HEADERS" :items="order.lines" item-value="productId" title="Products" :items-per-page="-1" hide-default-footer>
          <template #item.name="{ item }">
            <div class="d-flex align-center ga-3 py-2">
              <v-avatar size="40" rounded="lg" color="surface-variant" icon="image" />
              <div class="d-flex flex-column">
                <router-link class="mp-link" :to="c(`/products/${item.productId}`)">{{ item.name }}</router-link>
                <span class="text-caption">SKU: {{ item.sku }}</span>
              </div>
            </div>
          </template>
          <template #item.price="{ item }"><span class="text-no-wrap">{{ money(item.price) }}</span></template>
          <template #item.qty="{ item }">x{{ item.qty }}</template>
          <template #item.location>{{ fulfillment.location }}</template>
          <template #item.total="{ item }"><span class="text-no-wrap">{{ money(item.total) }}</span></template>
        </CurTable>

        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-5">
          <MpWizardSteps :steps="STEPS" :current="step" />
          <v-sheet color="surface-variant" rounded="lg" class="mp-card-inset--compact">
            <dl class="fd-strip text-body-2">
              <div><dt>Fulfilled from:</dt><dd>{{ fulfillment.location }}</dd></div>
              <v-divider vertical />
              <div><dt>Fulfilled on:</dt><dd>{{ liveDateTime(new Date(fulfillment.createdAt)) }}</dd></div>
            </dl>
          </v-sheet>
          <div>
            <MpSectionHeader title="Shipping Information" icon="truck" />
            <dl class="mp-label-value">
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
          </div>
          <v-expansion-panels v-model="systemPanel" variant="accordion">
            <v-expansion-panel>
              <v-expansion-panel-title>
                <span class="d-flex align-center ga-3 font-weight-semibold">
                  <v-icon icon="truck" color="primary" size="small" />Fulfillment Created by System
                </span>
              </v-expansion-panel-title>
              <v-expansion-panel-text>
                <dl class="mp-label-value">
                  <div><dt>Fulfilled from</dt><dd>N/A</dd></div>
                  <div><dt>Shipping Method</dt><dd>N/A</dd></div>
                  <div><dt>Shipping</dt><dd>N/A</dd></div>
                  <div><dt>Delivery Time</dt><dd>N/A</dd></div>
                  <div><dt>Ship From</dt><dd>N/A</dd></div>
                  <div><dt>Ship To</dt><dd>{{ order.shippingLine }}</dd></div>
                </dl>
              </v-expansion-panel-text>
            </v-expansion-panel>
          </v-expansion-panels>
        </v-card>
      </v-col>

      <v-col cols="12" md="4" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <dl class="mp-label-value mp-label-value--inline fd-rows">
            <div><dt>Payment Status</dt><dd><MpStatusChip :status="order.row.payment" type="payment" size="sm" variant="outlined" /></dd></div>
            <div><dt>Fulfillment Status</dt><dd><MpStatusChip :status="fulfillment.status" type="fulfillment" size="sm" variant="outlined" /></dd></div>
            <div class="fd-rows__strong"><dt>Total</dt><dd>{{ money(order.subtotal) }}</dd></div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <v-sheet color="surface-variant" rounded="lg" class="mp-card-inset--compact text-body-2">
            Order ID: <router-link class="mp-link" :to="c(`/orders/${order.row.id}`)">#{{ order.row.number }}</router-link>
          </v-sheet>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Timeline" />
          <!-- A composer: no label of its own, no message line, as live. -->
          <v-text-field v-model="note" placeholder="Write Internal Notes" aria-label="Write Internal Notes" append-inner-icon="send" hide-details />
          <v-divider class="mt-4" />
        </v-card>
      </v-col>
    </v-row>

    <ChangeLocationDialog v-model="changeOpen" :fulfillment="fulfillment" @save="(next) => (movedTo = next)" />
  </CurPage>
</template>

<style scoped>
/* "Fulfilled from: … | Fulfilled on: …" on one line, as live. */
.fd-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-12);
  margin: 0;
}

.fd-strip > div {
  display: flex;
  gap: var(--mp-space-6);
}

.fd-strip dt {
  color: var(--on-surface-muted);
}

.fd-strip dd {
  margin: 0;
  font-weight: var(--mp-fontWeight-semibold);
}

/* Label | value rows run the card's width, the value at the end. */
.fd-rows {
  grid-template-columns: minmax(0, 1fr) auto;
}

.fd-rows dd {
  text-align: end;
}

.fd-rows dt {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}

.fd-rows__strong > * {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--on-surface);
}
</style>
