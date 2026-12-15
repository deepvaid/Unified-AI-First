<script setup lang="ts">
// Retail › Staff details — live /commerce/:accountId/retail/associates/:id (docs/current-app/specs/retail-staff.md).
// Newer layout: eyebrow with three levels, name as the title, Back / Delete staff / Save changes,
// a notice when delete is off, a profile card and a Timeline card.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpListRow from '@/components/MpListRow.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import { staffRows, timeline } from '../data'

const route = useRoute()
const accountId = String(route.params.accountId)

const member = computed(() => staffRows.find((r) => String(r.id) === String(route.params.associateId)) ?? staffRows.find((r) => r.name)!)
const first = ref(member.value.firstName)
const last = ref(member.value.lastName)
const email = ref(member.value.email)
const phone = ref(member.value.phone)
// A masked stand-in, never a real PIN.
const pin = ref('000000')
const showPin = ref(false)
const status = ref(member.value.active ? 'Active' : 'Inactive')
const STATUS_ITEMS: string[] = ['Active', 'Inactive']
const fullName = computed(() => member.value.name || member.value.email)

function generatePin() {
  pin.value = String(Math.floor(100000 + Math.random() * 900000))
}
</script>

<template>
  <CurPage :title="fullName" eyebrow="Retail · Staff · Staff Details" :subtitle="`Review and edit POS settings for ${fullName}.`">
    <template #actions>
      <v-btn variant="text" prepend-icon="chevron-left" :to="cur(`/commerce/${accountId}/retail/associates`)">Back</v-btn>
      <v-btn variant="outlined" color="error" :disabled="member.hasTransactions">Delete staff</v-btn>
      <v-btn color="primary" variant="flat">Save changes</v-btn>
    </template>

    <MpAlert v-if="member.hasTransactions" tone="info" live="off">
      This staff member has processed transactions and cannot be deleted. Mark them Inactive to prevent access to the POS app.
    </MpAlert>

    <v-row>
      <v-col cols="12" md="7">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <div>
            <h2 class="mp-section-title">Staff details</h2>
            <div class="text-body-2 text-medium-emphasis">Update profile, PIN, and POS status.</div>
          </div>
          <MpFormGrid :cols="2">
            <v-text-field v-model="first" label="First Name *" />
            <v-text-field v-model="last" label="Last Name *" />
            <v-text-field v-model="email" label="Email" />
            <v-text-field v-model="phone" label="Phone number" />
            <v-text-field
              v-model="pin"
              label="PIN *"
              :type="showPin ? 'text' : 'password'"
              :append-inner-icon="showPin ? 'eye-off' : 'eye'"
              hint="Required when status is Active."
              persistent-hint
              @click:append-inner="showPin = !showPin"
            />
            <div><v-btn variant="text" @click="generatePin">Generate PIN</v-btn></div>
            <v-select v-model="status" :items="STATUS_ITEMS" label="Active *" />
          </MpFormGrid>
        </v-card>
      </v-col>
      <v-col cols="12" md="5">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <div>
            <h2 class="mp-section-title">Timeline</h2>
            <div class="text-body-2 text-medium-emphasis">Tracks who created, updated, deactivated, or deleted this staff member.</div>
          </div>
          <MpListRow v-for="(entry, i) in timeline" :key="i" variant="divided" :title="entry.event">
            <template #lead><v-icon icon="circle" color="primary" size="small" /></template>
            <template #subtitle>
              <div class="d-flex flex-column align-start ga-1">
                <span>{{ member.email }}</span>
                <span v-if="entry.detail">{{ entry.detail }}</span>
                <v-chip v-if="entry.pos" size="small" color="primary" variant="tonal">POS</v-chip>
              </div>
            </template>
            <template #trailing><span class="text-body-2 text-medium-emphasis text-no-wrap">{{ entry.date }}</span></template>
          </MpListRow>
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>
