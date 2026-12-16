<script setup lang="ts">
// Shipping Configuration › Shipstation — live /commerce/:accountId/settings/shipping-options/shipstation
// (docs/current-app/specs/settings-shipping-settings.md). Settings › Store Setup › Shipping Settings.
// The shared top, the title with Connect Account, the weight and package-size row that opens its
// list, and the Shipstation card with no connected account.
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import ExpandableNotice from '../ExpandableNotice.vue'
import ShippingFrame from '../ShippingFrame.vue'

const route = useRoute()
const accountId = String(route.params.accountId)

const WEIGHT_NOTES = [
  'Please make sure all your products have their weight attribute added.',
  "If a product doesn't have a weight, we will by default use the maximum weight from your default package instead.",
  'For package size (dimensions), by default, we will use your default package dimensions for all orders or rates.',
]
</script>

<template>
  <ShippingFrame current="shipstation">
    <CurPage title="Shipstation">
      <template #actions>
        <v-btn color="primary" variant="flat" :to="cur(`/commerce/${accountId}/settings/shipping-options/shipstation/new`)">Connect Account</v-btn>
      </template>

      <ExpandableNotice
        text="To show accurate shipping rates, ShipStation needs product weight and package size of your shipments."
        :items="WEIGHT_NOTES"
      />

      <v-card flat border rounded="lg" class="mp-card-inset">
        <h2 class="mp-section-title">Shipstation</h2>
        <div class="mp-meta-label">0 records</div>
        <MpEmptyState
          icon="plug"
          title="No Connected Accounts Yet!"
          description="Easily link your store or marketplace to ShipStation to manage shipping in one place. Once connected, orders will import automatically, and tracking details will update back to your store."
          :heading-level="3"
        />
      </v-card>
    </CurPage>
  </ShippingFrame>
</template>
