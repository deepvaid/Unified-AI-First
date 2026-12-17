<script setup lang="ts">
// Shipping Zones › Create New Shipping Zone — opened by the Shipping Zones tab's New Shipping Zone
// (docs/current-app/specs/settings-shipping-settings.md › New Shipping Zone). Cancel and Save, the
// zone's name and its one region (country, state, zip codes), and a Status card at the side. Save
// stores nothing: both return to the Shipping Zones tab. "+ Add Region" and "+ Zip Codes" keep their
// look and open nothing (the capture did not press them).
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import { cur } from '../../../../../../paths'
import { COUNTRIES, STATES, STATUSES } from '../../data'

const route = useRoute()
const zonesTo = cur(`/commerce/${String(route.params.accountId)}/settings/shipping-options/shipping-zones`)

const name = ref('')
const country = ref<string | null>(null)
const state = ref<string | null>(null)
const status = ref('Active')
</script>

<template>
  <CurPage title="Create New Shipping Zone" eyebrow="Settings · Shipping Zones · New" :back-to="zonesTo">
    <template #actions>
      <v-btn variant="outlined" :to="zonesTo">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="zonesTo">Save</v-btn>
    </template>

    <v-row>
      <v-col cols="12" md="8">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <p>Fill in the details for the new shipping zone.</p>
          <v-text-field v-model="name" label="Shipping Zone Name*" />
          <div>
            <MpSectionHeader title="Configure regions" :heading-level="2">
              <template #actions>
                <v-btn variant="outlined" prepend-icon="plus">Add Region</v-btn>
              </template>
            </MpSectionHeader>
            <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
              <MpFormGrid :cols="2">
                <v-select v-model="country" :items="COUNTRIES" label="Country*" />
                <v-select v-model="state" :items="STATES" label="State" hint="All states will be applied if no state is selected" persistent-hint />
              </MpFormGrid>
              <div>
                <v-btn variant="outlined" prepend-icon="plus" block>Zip Codes</v-btn>
                <div class="text-caption text-medium-emphasis mt-1">All Zip Codes will be applied to all states if no zip codes are specified</div>
              </div>
            </v-card>
          </div>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Status" :heading-level="2" />
          <v-select v-model="status" :items="STATUSES" aria-label="Status" />
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>
