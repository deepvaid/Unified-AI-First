<script setup lang="ts">
// The partner agreement: the version waiting for a signature, and the ones signed before. Nothing is sent to Maropost
// until a first one is signed.
import { ref } from 'vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { PARTNER_TERMS } from '@/partners/applications'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const toast = useToast()
const portal = usePartnerPortal()
const office = usePartnerOffice()

/** What the terms cover, by the headings of today's partner terms. */
const COVERS = ['Your responsibilities', 'Revenue sharing', 'Intellectual property', 'Confidentiality', 'Data protection and privacy', 'Ending the agreement']

const name = ref('')
const may = ref(false)
const tried = ref(false)
function sign() {
  tried.value = true
  if (!name.value.trim() || !may.value) return
  const first = !office.signed
  office.sign(name.value)
  tried.value = false
  toast.success(first ? 'Signed. You can send things to Maropost now.' : 'The new version is signed.')
}
</script>

<template>
  <div class="d-flex flex-column gap-4">
    <v-card v-if="office.toSign" flat border rounded="lg" class="mp-card-inset">
      <div class="d-flex align-center gap-3 mb-1">
        <h2 class="mp-section-title">Version {{ office.toSign.version }}</h2>
        <MpStatusChip status="To sign" type="partner" size="sm" />
      </div>
      <p class="text-body-2 text-medium-emphasis">{{ office.signed ? 'It replaces the version you signed before. That one counts until you sign this one.' : 'Sign it before you send anything to Maropost.' }}</p>
      <h3 class="agreement-title">What it covers</h3>
      <ul class="agreement-covers">
        <li v-for="part in COVERS" :key="part"><v-icon size="16" class="text-medium-emphasis" aria-hidden="true">check</v-icon>{{ part }}</li>
      </ul>
      <a class="mp-link d-inline-flex align-center ga-1 text-body-2 mb-5" :href="PARTNER_TERMS" target="_blank" rel="noopener">Read the full agreement<v-icon icon="external-link" size="16" aria-hidden="true" /></a>
      <form class="agreement-form" @submit.prevent="sign">
        <v-text-field v-model="name" label="Your full name *" placeholder="Maya Osei" autocomplete="name" :error-messages="tried && !name.trim() ? 'Enter your name to sign.' : ''" />
        <v-checkbox v-model="may" :label="`I have read the agreement and can sign it for ${portal.company.name}`" class="ms-n2" :error-messages="tried && !may ? 'Tick this to sign.' : ''" />
        <v-btn type="submit" color="primary" variant="flat" class="text-none align-self-start">Sign the agreement</v-btn>
      </form>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="d-flex flex-wrap align-center justify-space-between gap-3 mb-2">
        <h2 class="mp-section-title">{{ office.toSign ? 'Every version' : 'Your agreement' }}</h2>
        <a v-if="!office.toSign" class="mp-link d-inline-flex align-center ga-1 text-body-2" :href="PARTNER_TERMS" target="_blank" rel="noopener">Read the full agreement<v-icon icon="external-link" size="16" aria-hidden="true" /></a>
      </div>
      <ul class="pp-history">
        <li v-for="one in office.agreement" :key="one.version">
          <span>
            <span class="font-weight-medium">Version {{ one.version }}</span>
            <span class="text-caption text-medium-emphasis d-block">{{ one.signedOn ? `Signed by ${one.signedBy} on ${calendarDay(one.signedOn)}` : `Sent to you on ${calendarDay(one.issued)}` }}</span>
          </span>
          <MpStatusChip :status="one.signedOn ? 'Signed' : 'To sign'" type="partner" size="sm" />
        </li>
      </ul>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
@use '../portal';

.agreement-title {
  margin-bottom: var(--mp-space-8);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
}

.agreement-covers {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: var(--mp-space-6) var(--mp-space-16);
  margin: 0 0 var(--mp-space-12);
  padding: 0;
  font-size: var(--mp-fontSize-14);
  list-style: none;
}

.agreement-covers li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.agreement-form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-groupGap);
  max-width: 480px;
}
</style>
