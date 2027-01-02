<script setup lang="ts">
// The partner agreement: what the partner earns by it, asking for other terms, the version waiting for a signature, and
// the ones signed before. Nothing is sent to Maropost until a first one is signed.
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerSayDialog from '@/components/partners/PartnerSayDialog.vue'
import PartnerTermRows from '@/components/partners/PartnerTermRows.vue'
import AgreementToSign from './AgreementToSign.vue'
import { useToast } from '@/composables/useToast'
import { PARTNER_TERMS } from '@/partners/applications'
import type { AgreementVersion } from '@/partners/office'
import { newTerms, ownTermsSince, versionSays } from '@/partners/office'
import { termsNow } from '@/partners/terms'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const toast = useToast()
const portal = usePartnerPortal()
const office = usePartnerOffice()

/** What it asked for, or Maropost's no to it. Today's portal has neither, nor terms of its own. */
const wish = computed(() => (portal.todayOnly ? undefined : portal.wish))
const mayAsk = computed(() => !portal.todayOnly && !portal.suspended && (!wish.value || !!wish.value.answer))
/** What counts now, unless the card above says it beside what will. */
const rows = computed(() => (portal.todayOnly || office.toSign?.terms !== undefined ? [] : termsNow(portal.company, portal.ownTerms, ownTermsSince(office.agreement))))
const nameOf = (one: AgreementVersion) => [`Version ${one.version}`, !portal.todayOnly && versionSays(one, 'your')].filter(Boolean).join(', ')

const asking = ref(false)
function ask(text: string) {
  portal.askForTerms(text)
  toast.success('Sent to Maropost.')
}
function takeBack() {
  const undo = portal.takeWishBack()
  toast.success('Taken back.', { action: { label: 'Undo', onClick: undo } })
}
</script>

<template>
  <div class="d-flex flex-column gap-4">
    <MpAlert v-if="wish?.answer" live="off" :title="newTerms(office.agreement) ? `Version ${office.toSign!.version} stays as it is` : 'Your terms stay as they are'" dismissible @dismiss="portal.closeAnswer()">{{ wish.answer.note }}</MpAlert>
    <MpAlert v-else-if="wish" live="off" title="Maropost is reading what you asked for">
      You asked on {{ calendarDay(wish.on) }}: {{ wish.text }}
      <template #actions><v-btn variant="outlined" size="small" class="text-none" @click="takeBack">Take it back</v-btn></template>
    </MpAlert>

    <AgreementToSign v-if="office.toSign" :key="office.toSign.version" :version="office.toSign" :may-ask="mayAsk" @ask="asking = true" />

    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="d-flex flex-wrap align-center justify-space-between gap-3 mb-2">
        <h2 class="mp-section-title">{{ office.toSign && !rows.length ? 'Every version' : 'Your agreement' }}</h2>
        <a v-if="!office.toSign" class="mp-link d-inline-flex align-center ga-1 text-body-2" :href="PARTNER_TERMS" target="_blank" rel="noopener">Read the full agreement<v-icon icon="external-link" size="16" aria-hidden="true" /></a>
      </div>
      <template v-if="rows.length">
        <PartnerTermRows :rows="rows" class="mt-4" />
        <v-btn v-if="mayAsk" variant="outlined" size="small" class="text-none mt-4" @click="asking = true">Ask for other terms</v-btn>
      </template>
      <ul class="pp-history" :class="{ 'agreement-versions': rows.length }">
        <li v-for="one in office.agreement" :key="one.version">
          <span>
            <span class="font-weight-medium">{{ nameOf(one) }}</span>
            <span class="text-caption text-medium-emphasis d-block">{{ one.signedOn ? `Signed by ${one.signedBy} on ${calendarDay(one.signedOn)}` : `Sent to you on ${calendarDay(one.issued)}` }}</span>
          </span>
          <MpStatusChip :status="one.signedOn ? 'Signed' : 'To sign'" type="partner" size="sm" />
        </li>
      </ul>
    </v-card>

    <PartnerSayDialog
      v-model="asking"
      title="Ask for other terms"
      subtitle="Your terms stay as they are until you sign new ones"
      label="What would you like to change, and why?"
      example="15% for as long as they stay. Our customers stay for years."
      send="Send to Maropost"
      :rows="4"
      :most="500"
      @say="ask"
    />
  </div>
</template>

<style scoped lang="scss">
@use '../portal';

/* The terms above, the versions they came with below. */
.agreement-versions {
  margin-top: var(--mp-space-16);
  padding-top: var(--mp-space-8);
  border-top: 1px solid var(--border-subtle);
}
</style>
