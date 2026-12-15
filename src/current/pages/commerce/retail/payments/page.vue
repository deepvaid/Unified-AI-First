<script setup lang="ts">
// Retail › Payments — live /commerce/:accountId/retail/payments (docs/current-app/specs/retail-payments.md).
// The newer layout: eyebrow and title, then two tabs. Integrated Payments: the Stripe provider card
// (Type, Status, Edit → the Stripe page) holding its Locations table. Manual Payments: the methods
// card with "Add Manual payment" (→ the new method page) and its table. The tab is kept in the
// address (`&tab=manual`), as live, so the new method page's Cancel lands back on it.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpTagChip from '@/components/MpTagChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { SALES_CHANNEL_QUERY, manualMethods, paymentLocations } from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)
const stripePath = c(`/retail/payments/stripe?${SALES_CHANNEL_QUERY}`)
const newMethodPath = c(`/retail/payments/manual-payment-method/new?${SALES_CHANNEL_QUERY}&tab=manual`)

const TABS = [
  { key: 'integrated', label: 'Integrated Payments' },
  { key: 'manual', label: 'Manual Payments' },
]
const tab = ref<string>(route.query.tab === 'manual' ? 'manual' : 'integrated')
function chooseTab(key: string) {
  tab.value = key
  router.replace({ query: { ...route.query, tab: key === 'manual' ? 'manual' : undefined } })
}

const recordsLabel = computed(() => `${paymentLocations.length} ${paymentLocations.length === 1 ? 'record' : 'records'}`)

const locationHeaders = [
  { title: 'Location', key: 'name', sortable: false },
  { title: 'Stripe Location', key: 'stripeLocation', sortable: false },
  { title: 'Action', key: 'actions', sortable: false, align: 'end' as const },
]
const methodHeaders = [
  { title: 'Payment Method Display Name', key: 'name', sortable: false },
  { title: 'Payment Type', key: 'type', sortable: false },
  { title: 'Contact Lists', key: 'contactList', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Payments" eyebrow="Retail · Payments">
    <template #tabs>
      <MpFilterTabs :model-value="tab" :tabs="TABS" ariaLabel="Payment types" @update:model-value="chooseTab" />
    </template>

    <section v-if="tab === 'integrated'">
      <MpSectionHeader
        title="Connect Payment Provider"
        description="Support integrated in-store payments via payment terminals using one of the providers below"
        :heading-level="2"
      />
      <v-card flat border rounded="lg" class="mp-card-inset">
        <div class="d-flex align-center flex-wrap ga-4">
          <span class="cur-payments__provider">Stripe</span>
          <div class="d-flex align-center flex-wrap ga-4 ms-auto">
            <span class="d-flex align-center ga-2 text-body-2">
              Type: <MpStatusChip status="Sandbox" size="sm" variant="outlined" />
            </span>
            <span class="d-flex align-center ga-2 text-body-2">
              Status: <MpStatusChip status="Connected" type="connection" size="sm" variant="outlined" />
            </span>
            <v-btn variant="outlined" prepend-icon="pencil" :to="stripePath">Edit</v-btn>
          </div>
        </div>
        <v-divider class="my-4" />
        <div class="mb-4">
          <div class="font-weight-bold">Locations</div>
          <div class="text-body-2 text-medium-emphasis">{{ recordsLabel }}</div>
        </div>
        <CurTable :headers="locationHeaders" :items="paymentLocations" title="Locations" :meta="recordsLabel">
          <template #item.name="{ item }">
            <div class="d-flex flex-column">
              <span class="font-weight-bold">{{ item.name }}</span>
              <span class="text-body-2 text-medium-emphasis">{{ item.address }}</span>
            </div>
          </template>
          <template #item.stripeLocation="{ item }">
            <span v-if="item.stripeLocation" class="font-weight-bold">{{ item.stripeLocation }}</span>
            <span v-else class="text-medium-emphasis">Not mapped</span>
          </template>
          <template #item.actions="{ item }">
            <div class="d-flex justify-end">
              <MpRowActionsMenu ariaLabel="Location actions" :itemLabel="item.name">
                <MpMenuItem title="Edit" icon="pencil" :to="stripePath" />
              </MpRowActionsMenu>
            </div>
          </template>
        </CurTable>
      </v-card>
    </section>

    <v-card v-else flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader
        title="Manual Payment Methods"
        description="Payments made outside your online store. Orders paid manually must be approved before being fulfilled."
        :heading-level="2"
      >
        <template #actions>
          <v-btn color="primary" variant="flat" prepend-icon="plus" :to="newMethodPath">Add Manual payment</v-btn>
        </template>
      </MpSectionHeader>
      <CurTable :headers="methodHeaders" :items="manualMethods" hide-default-footer>
        <template #item.name="{ item }">
          <router-link class="mp-link" :to="c(`/retail/payments/manual-payment-method/${item.id}?${SALES_CHANNEL_QUERY}&tab=manual`)">
            {{ item.name }}
          </router-link>
        </template>
        <template #item.contactList="{ item }">
          <MpTagChip v-if="item.contactList" :name="item.contactList" color="slate" size="sm" />
          <span v-else>N/A</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" size="sm" variant="outlined" />
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end">
            <!-- Live's menu was not opened: the button keeps its look and opens nothing. -->
            <v-btn icon="ellipsis-vertical" variant="text" :aria-label="`Payment method actions for ${item.name}`" />
          </div>
        </template>
      </CurTable>
    </v-card>
  </CurPage>
</template>

<style scoped>
/* The provider's name where live shows its wordmark. */
.cur-payments__provider {
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--text-primary);
}
</style>
