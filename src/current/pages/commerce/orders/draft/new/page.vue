<script setup lang="ts">
// New Draft Order — live /commerce/:accountId/orders/draft/new (docs/current-app/specs/draft-order-new.md).
// The empty form: the account's defaults in the identity card, the payment buttons off. Nothing saves.
import { useRoute } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import ContactCard from './ContactCard.vue'
import OrderFooter from './OrderFooter.vue'
import OrderLineCard from './OrderLineCard.vue'

const route = useRoute()
const accountId = String(route.params.accountId)
</script>

<template>
  <CurPage title="New Draft Order" eyebrow="Draft Orders · New Draft Order">
    <template #actions>
      <v-btn variant="outlined" :to="cur(`/commerce/${accountId}/orders/draft`)">Back</v-btn>
    </template>

    <ContactCard />

    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="d-flex align-center ga-4 mb-5">
        <v-avatar size="48" color="primary" variant="tonal" icon="user" />
        <div class="text-body-1 font-weight-bold">N/A</div>
      </div>
      <dl class="mp-label-value dn-facts">
        <div><dt>Currency</dt><dd>AUD</dd></div>
        <div><dt>Region</dt><dd>Australia</dd></div>
        <div><dt>Sales Channel</dt><dd>POS</dd></div>
        <div><dt>Email</dt><dd>n/a</dd></div>
        <div><dt>Phone</dt><dd>N/A</dd></div>
        <div><dt>Country</dt><dd>Australia</dd></div>
        <div>
          <dt class="d-flex justify-space-between ga-2">Shipping Address <button type="button" class="mp-link">Add Address</button></dt>
          <dd>N/A</dd>
        </div>
        <div>
          <dt class="d-flex justify-space-between ga-2">Billing Address <button type="button" class="mp-link">Add Address</button></dt>
          <dd>N/A</dd>
        </div>
      </dl>
    </v-card>

    <OrderLineCard />
    <OrderFooter />
  </CurPage>
</template>

<style scoped>
.dn-facts {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
</style>
