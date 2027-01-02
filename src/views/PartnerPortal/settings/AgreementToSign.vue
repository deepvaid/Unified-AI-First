<script setup lang="ts">
// The version of the partner agreement that waits for a signature: the whole agreement, or only new terms.
import { computed, ref } from 'vue'
import { useDisplay } from 'vuetify'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerTermRows from '@/components/partners/PartnerTermRows.vue'
import { useToast } from '@/composables/useToast'
import { PARTNER_TERMS } from '@/partners/applications'
import type { AgreementVersion } from '@/partners/office'
import { monthOf, termsOffered } from '@/partners/terms'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const props = defineProps<{
  version: AgreementVersion
  /** It may ask for something else instead. */
  mayAsk: boolean
}>()
const emit = defineEmits<{ ask: [] }>()

const toast = useToast()
const { today } = usePartnerNetwork()
const portal = usePartnerPortal()
const office = usePartnerOffice()
const { xs } = useDisplay()

/** What the agreement covers, by the headings of today's. */
const COVERS = ['Your responsibilities', 'Revenue sharing', 'Intellectual property', 'Confidentiality', 'Data protection and privacy', 'Ending the agreement']

/** The terms it brings; none for a version that says nothing about them. */
const offer = computed(() => (props.version.terms === undefined ? undefined : termsOffered(portal.company, props.version.terms, portal.ownTerms, today(), !office.signed)))
/** One signature is for every version that waits, so an older one is read here, too. */
const onlyTerms = computed(() => !!offer.value && office.signed && office.agreement.filter((one) => !one.signedOn).length === 1)
const says = computed(() => {
  const { terms } = props.version
  if (!office.signed) return `${offer.value && terms ? 'It has the terms we agreed on for you. ' : ''}Sign it before you send anything to Maropost.`
  if (!offer.value) return `It replaces the version you signed before. That one counts until you sign this one.${portal.ownTerms && !portal.todayOnly ? ' Your own terms stay as they are.' : ''}`
  return `${terms ? `It has the terms we agreed on for you.${onlyTerms.value ? ' The rest is as you signed it.' : ''}` : 'It goes back to the standard terms.'} Your terms of today count until you sign.`
})

const name = ref('')
const may = ref(false)
const tried = ref(false)
function sign() {
  tried.value = true
  if (!name.value.trim() || !may.value) return
  const said = !office.signed ? (portal.suspended ? 'Signed.' : 'Signed. You can send things to Maropost now.') : offer.value ? `Signed. Your new terms count from ${monthOf(today())}.` : 'The new version is signed.'
  office.sign(name.value)
  toast.success(said)
}
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset">
    <div class="d-flex align-center gap-3 mb-1">
      <h2 class="mp-section-title">Version {{ version.version }}</h2>
      <MpStatusChip status="To sign" type="partner" size="sm" />
    </div>
    <p class="text-body-2 text-medium-emphasis">{{ says }}</p>
    <template v-if="offer">
      <PartnerTermRows :rows="offer.rows" class="mt-4" />
      <p class="text-body-2 mt-4 mb-4">{{ offer.counts }}</p>
    </template>
    <template v-if="!onlyTerms">
      <h3 class="agreement-title">What it covers</h3>
      <ul class="agreement-covers">
        <li v-for="part in COVERS" :key="part"><v-icon size="16" class="text-medium-emphasis" aria-hidden="true">check</v-icon>{{ part }}</li>
      </ul>
    </template>
    <a class="mp-link d-inline-flex align-center ga-1 text-body-2 mb-5" :href="PARTNER_TERMS" target="_blank" rel="noopener">Read the full agreement<v-icon icon="external-link" size="16" aria-hidden="true" /></a>
    <form class="agreement-form" @submit.prevent="sign">
      <v-text-field v-model="name" label="Your full name *" placeholder="Maya Osei" autocomplete="name" :error-messages="tried && !name.trim() ? 'Enter your name to sign.' : ''" />
      <v-checkbox v-model="may" :label="`I have read the agreement and can sign it for ${portal.company.name}`" class="agreement-tick" :error-messages="tried && !may ? 'Tick this to sign.' : ''" />
      <div class="d-flex flex-wrap gap-2">
        <v-btn type="submit" color="primary" variant="flat" :block="xs" class="text-none">Sign the agreement</v-btn>
        <v-btn v-if="offer && mayAsk" variant="text" :block="xs" class="text-none" @click="emit('ask')">Ask for something else</v-btn>
      </div>
    </form>
  </v-card>
</template>

<style scoped>
.agreement-title {
  margin-block: var(--mp-space-16) var(--mp-space-8);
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

/* The box in line with the field, and its message too: a tick brings room of its own. */
.agreement-tick {
  margin-inline-start: calc(-1 * var(--mp-space-8));
}

.agreement-tick :deep(.v-input__details) {
  padding-inline-start: var(--mp-space-8);
}

.agreement-form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-groupGap);
  max-width: 480px;
}
</style>
