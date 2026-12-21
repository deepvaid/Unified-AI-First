<script setup lang="ts">
// Store Settings — live /commerce/:accountId/stores/:storeId/settings (docs/current-app/specs/store-admin.md):
// live's five cards.
import MpOptionCard from '@/components/MpOptionCard.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../../kit/useStorePage'

const { at } = useStorePage()
const CARDS = [
  { title: 'General', icon: 'settings', at: 'settings/general' },
  { title: 'Website Configuration', icon: 'globe', at: 'settings/website-configuration' },
  { title: 'Abandoned Cart', icon: 'shopping-cart', at: 'settings/abandoned-cart/settings' },
  { title: 'Payments', icon: 'credit-card', at: 'settings/payments/gateway' },
  { title: 'Email Templates', icon: 'mail', at: 'settings/email-templates' },
]
</script>

<template>
  <CurPage title="Store Settings">
    <v-row>
      <v-col v-for="card in CARDS" :key="card.title" cols="12" sm="6" lg="4">
        <MpOptionCard :title="card.title" :icon="card.icon" :to="at(card.at)" class="h-100" />
      </v-col>
    </v-row>
  </CurPage>
</template>
