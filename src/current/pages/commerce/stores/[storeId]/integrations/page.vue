<script setup lang="ts">
// Integrations — live /commerce/:accountId/stores/:storeId/integrations (docs/current-app/specs/store-admin.md):
// live's six cards, all inactive. Google Analytics' connect page was opened on live; the others' were not.
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../../kit/useStorePage'

const { at } = useStorePage()
// Live shows each brand's logo; the icon set has no brand marks.
const CARDS = [
  { at: 'google-analytics', title: 'Google Analytics', icon: 'chart-column', text: 'Google Analytics allows you to track visitors to your store and generates reports that can help you with marketing.' },
  { at: 'hcaptcha', title: 'HCaptcha', icon: 'shield-check', text: 'hCaptcha is a privacy-first security service, it helps protect your forms and logins from bots and spam, ensuring a better experience for your real users.' },
  { at: 'google-places', title: 'Google Places', icon: 'map-pin', text: 'Access detailed information about millions of places using Google Places API for location search, place details, and autocomplete functionality.' },
  { at: 'google-login', title: 'Google Login', icon: 'log-in', text: 'Allow customers to sign in with their Google account using OAuth 2.0.' },
  { at: 'microsoft-login', title: 'Microsoft Login', icon: 'log-in', text: 'Allow customers to sign in with their Microsoft account using Azure AD.' },
  { at: 'apple-login', title: 'Apple Login', icon: 'log-in', text: 'Allow customers to sign in with their Apple ID.' },
]
</script>

<template>
  <CurPage title="Integrations" subtitle="Sync your customers, orders, and products so that you can automate email flows, build targeted customer segments, and more.">
    <v-row>
      <v-col v-for="card in CARDS" :key="card.at" cols="12" sm="6" xl="4">
        <MpOptionCard :title="card.title" :description="card.text" :icon="card.icon" :to="at(`integrations/${card.at}`)" class="h-100">
          <template #title-append><MpStatusChip status="Inactive" type="general" size="sm" /></template>
        </MpOptionCard>
      </v-col>
    </v-row>
  </CurPage>
</template>
