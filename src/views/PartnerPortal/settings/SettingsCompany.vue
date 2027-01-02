<script setup lang="ts">
// The company's details, and whether Maropost can pay it: the tax number and the bank account sit with the address, as
// a payout needs all of them.
import { computed, ref } from 'vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { useToast } from '@/composables/useToast'
import { typesText } from '@/partners/model'
import type { CompanyDetails } from '@/partners/office'
import { detailsProblems } from '@/partners/office'
import { COUNTRIES } from '@/partners/profile'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const toast = useToast()
const portal = usePartnerPortal()
const office = usePartnerOffice()

const missing = computed(() => office.missing)
const payouts = computed(() => (missing.value.length ? { title: 'Not ready for payouts yet', text: `Still missing: ${missing.value.join(', ')}.` }
  : portal.suspended ? { title: 'Payouts wait', text: 'Your details are complete. Payouts go out again once you are active.' }
    : { ready: true, title: 'Ready for payouts', text: `Maropost pays into the account ending in ${office.details.bankEnding}.` }))
const drawer = ref(false)
const form = ref<CompanyDetails>({ ...office.details })
const tried = ref(false)
const problems = computed(() => (tried.value ? detailsProblems(form.value) : {}))
const { dirty } = useDrawerGuard(drawer, () => form.value)
function edit() {
  form.value = { ...office.details }
  tried.value = false
  drawer.value = true
}
function save() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  office.saveDetails({ ...form.value })
  drawer.value = false
  toast.success('Your company details are saved.')
}
</script>

<template>
  <div class="d-flex flex-column gap-4">
    <v-card flat border rounded="lg" class="mp-card-inset payouts" :class="{ 'is-ready': payouts.ready }">
      <v-icon size="24" aria-hidden="true">{{ payouts.ready ? 'circle-check' : 'landmark' }}</v-icon>
      <div class="payouts__body">
        <h2 class="mp-section-title">{{ payouts.title }}</h2>
        <p class="mb-0">{{ payouts.text }}</p>
      </div>
      <v-btn v-if="missing.length" color="primary" variant="flat" class="text-none" @click="edit">Complete your details</v-btn>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="d-flex align-center justify-space-between gap-3 mb-4">
        <h2 class="mp-section-title">Company details</h2>
        <v-btn variant="outlined" size="small" class="text-none" @click="edit">Edit</v-btn>
      </div>
      <dl class="mp-label-value details">
        <div><dt>Legal name</dt><dd>{{ office.details.legalName || '—' }}</dd></div>
        <div><dt>Website</dt><dd>{{ office.details.website.replace(/^https?:\/\//, '') || '—' }}</dd></div>
        <div><dt>Email</dt><dd>{{ office.details.email || '—' }}</dd></div>
        <div><dt>Phone</dt><dd>{{ office.details.phone || '—' }}</dd></div>
        <div><dt>Address</dt><dd>{{ [office.details.address, office.details.city, office.details.country].filter(Boolean).join(', ') || '—' }}</dd></div>
        <div><dt>Tax number</dt><dd>{{ office.details.taxNumber || '—' }}</dd></div>
        <div><dt>Partner type</dt><dd>{{ typesText(portal.company) }}</dd></div>
        <div v-if="!portal.todayOnly"><dt>Tier</dt><dd>{{ portal.company.tier }}</dd></div>
      </dl>
      <p class="text-caption text-medium-emphasis mt-4 mb-0">Maropost sets the partner type{{ portal.todayOnly ? '' : ' and the tier' }}. Ask the partner team to change {{ portal.todayOnly ? 'it' : 'them' }}.</p>
    </v-card>

    <PartnerFormDrawer v-model="drawer" :typed="dirty" title="Company details">
      <MpFormGrid>
        <v-text-field v-model="form.legalName" label="Legal name *" placeholder="Harbour Studio Ltd" :error-messages="problems.legalName" />
        <v-text-field v-model="form.website" label="Website *" placeholder="harbourstudio.com" :error-messages="problems.website" />
        <v-text-field v-model="form.email" type="email" label="Email *" placeholder="hello@harbourstudio.com" :error-messages="problems.email" />
        <v-text-field v-model="form.phone" label="Phone" placeholder="+1 416 555 0100" />
        <MpFormSection title="For payouts" description="Maropost needs all of these before it can pay you" />
        <v-text-field v-model="form.address" label="Address" placeholder="48 Spadina Road" />
        <v-text-field v-model="form.city" label="City, state and postal code" placeholder="Toronto, ON M5R 2S9" />
        <v-select v-model="form.country" :items="COUNTRIES" label="Country" placeholder="Choose" />
        <v-text-field v-model="form.taxNumber" label="Tax number" placeholder="84127 0193 RT0001" />
        <v-text-field v-model="form.bankEnding" label="Bank account, last four digits" placeholder="4417" maxlength="4" inputmode="numeric" hint="This is a sample: never type a full account number here" persistent-hint :error-messages="problems.bankEnding" />
      </MpFormGrid>
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="save">Save</v-btn>
      </template>
    </PartnerFormDrawer>
  </div>
</template>

<style scoped>
.payouts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-16);
  font-size: var(--mp-fontSize-14);
}

.payouts > :deep(.v-icon) {
  color: var(--warn-ink);
}

.payouts.is-ready > :deep(.v-icon) {
  color: var(--pos-ink);
}

.payouts__body {
  flex: 1 1 260px;
}

.details {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: var(--mp-space-16) var(--mp-space-24);
}
</style>
