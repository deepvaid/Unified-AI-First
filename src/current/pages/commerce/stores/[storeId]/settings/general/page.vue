<script setup lang="ts">
// General — live /commerce/:accountId/stores/:storeId/settings/general (docs/current-app/specs/store-admin.md),
// where a web store opens from Sales Channels: the store's identity with its address, then Business
// Identity, Contact Information and Address Information. Save keeps the form for this page only.
import { reactive, ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import CurPage from '../../../../../../kit/CurPage.vue'
import { ago } from '../../../../../../kit/seed'
import { storeDomain } from '../../../../../../kit/stores'
import { useStorePage } from '../../../../../../kit/useStorePage'
import { storefrontUrl } from '../../../../../../paths'

const { store, at } = useStorePage()
const { success } = useToast()
const joined = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(ago(store.addedDaysAgo))
const shop = storefrontUrl(store.channelId)
const domain = storeDomain(store)

const form = reactive({
  legalName: `${store.title} Inc.`, businessType: 'Corporation', registration: '84-2093317', phone: '+1 555 0142',
  email: `hello@${store.key}.example.com`, support: `support@${store.key}.example.com`, website: '',
  street: '410 Harbor Street', city: 'Portland', state: 'Oregon', zip: '97209', country: 'United States',
})
const otherOrigin = ref(false)
const returns = ref(false)
const COUNTRIES = ['Australia', 'Canada', 'New Zealand', 'Sweden', 'United Kingdom', 'United States']
const TYPES = ['Sole proprietorship', 'Partnership', 'Corporation', 'Non-profit']
async function copy() {
  await navigator.clipboard?.writeText(domain).catch(() => undefined)
  success('Store URL copied.')
}
</script>

<template>
  <CurPage title="General" eyebrow="Store Settings · General" :back-to="at('settings')">
    <template #actions>
      <v-btn variant="outlined" :to="at('settings')">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="success('General settings saved.')">Save</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="store-id">
        <v-avatar size="64" color="surface-variant"><v-icon icon="store" size="28" aria-hidden="true" /></v-avatar>
        <div class="store-id__facts">
          <div class="d-flex flex-wrap align-center ga-2">
            <h2 class="mp-section-title">{{ store.title }}</h2>
            <MpStatusChip status="Published" type="general" size="sm" />
            <MpStatusChip status="Web Store" type="general" size="sm" variant="outlined" />
          </div>
          <dl class="mp-label-value store-id__list">
            <div><dt>Country of Incorporation</dt><dd>{{ form.country }}</dd></div>
            <div><dt>Joined</dt><dd>{{ joined }}</dd></div>
            <div>
              <dt>Store URL</dt>
              <dd class="d-flex align-center ga-1">
                <a class="mp-link text-truncate" :href="shop" target="_blank" rel="noopener">{{ domain }}</a>
                <v-btn icon="copy" variant="text" size="x-small" aria-label="Copy the store URL" @click="copy" />
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Business Identity" />
      <p class="text-body-2 text-medium-emphasis mb-4">Add and manage your primary contact details here. This information will be used for communication, notifications, and account verification purposes.</p>
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.legalName" label="Firm Legal Name" />
        <v-select v-model="form.businessType" :items="TYPES" label="Business Type" />
        <v-text-field v-model="form.registration" label="Business Registration Number" />
      </MpFormGrid>
    </v-card>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Contact Information" />
      <p class="text-body-2 text-medium-emphasis mb-4">Make sure your phone number, email address, and other details are accurate and up to date.</p>
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.phone" label="Phone Number" />
        <v-text-field v-model="form.email" label="Business Email Address (public facing)" />
        <v-text-field v-model="form.support" label="Support/Customer Service Email" />
        <v-text-field v-model="form.website" label="Website URL (optional)" />
      </MpFormGrid>
    </v-card>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Address Information" />
      <p class="text-body-2 text-medium-emphasis mb-4">Enter and manage your store’s official address details here. This information may be used for billing, shipping, and communication purposes, so ensure the address is complete and accurate.</p>
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.street" label="Street Name" append-inner-icon="search" hint="Search will be limited to the selected country" persistent-hint />
        <v-text-field v-model="form.city" label="City" />
        <v-text-field v-model="form.state" label="State/Province/Region" />
        <v-text-field v-model="form.zip" label="Zip/Postal Code" />
        <v-select v-model="form.country" :items="COUNTRIES" label="Country" />
        <div class="mp-form-grid__full">
          <v-checkbox v-model="otherOrigin" label="Use different shipping origin address" />
          <v-checkbox v-model="returns" label="Set up return address" />
        </div>
      </MpFormGrid>
    </v-card>
  </CurPage>
</template>

<style scoped>
.store-id {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--mp-space-20);
}

.store-id__facts {
  flex: 1 1 var(--mp-component-toolbar-searchMinWidth);
  min-width: 0;
}

.store-id__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-12) var(--mp-space-40);
  margin-top: var(--mp-space-16);
}
</style>
