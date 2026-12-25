<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import SmsPhonePreview from '@/components/marketing/SmsPhonePreview.vue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useWizardSteps } from '@/composables/useWizardSteps'
import { useSmsStore, type SmsCampaign } from '@/stores/useSms'
import { usePlgStore } from '@/stores/usePlg'
import { useToast } from '@/composables/useToast'
import { useAccountsStore } from '@/stores/useAccounts'
import { useContactsStore } from '@/stores/useContacts'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { isEditable, isWaiting, PAST_SEND, reachText, smsCampaignGaps } from '@/marketing/campaignRules'
import { smsSize, smsText } from '@/marketing/smsLength'
import { localDateKey } from '@/utils/localDate'

const router = useRouter()
const route = useRoute()
const store = useSmsStore()
const plg = usePlgStore()

const accountId = computed(() => route.params.accountId as string)
const backTo = computed(() => ({ name: 'SmsCampaigns', params: { accountId: accountId.value } }))
const hasSmsAccess = computed(() => plg.entitlements.sms)
function viewPlans() { router.push({ name: 'Billing', params: { accountId: accountId.value } }) }

const stepTitles = ['Message', 'Compliance']
const draftId = ref<number | null>(null)

// ── Message ───────────────────────────────────────────────────────────────────
const name = ref('')
const fromNumber = ref('+61481074914')
const FROM_NUMBERS = ['+61481074914', '+61481074915', '+61481074916']
const message = ref('')
const testPhone = ref('')
const toast = useToast()

const INSERT_CHIPS: { key: string; label: string; icon: string; token: string }[] = [
  { key: 'tags', label: 'Contact Tags', icon: 'tag', token: '{{contact.tag}}' },
  { key: 'keywords', label: 'Keywords', icon: 'hash', token: '{{keyword}}' },
  { key: 'tracking', label: 'Click Tracking', icon: 'link', token: '{{link}}' },
]

function insertHelper(chip: typeof INSERT_CHIPS[number]) {
  message.value = `${message.value}${message.value && !message.value.endsWith(' ') ? ' ' : ''}${chip.token}`
}

function sendTest() {
  if (!testPhone.value.trim()) return
  toast.success(`Test message sent to ${testPhone.value}`)
}

const { signedUp, activeAccount } = useAccountsStore()
const textOf = (typed: string) => smsText(typed, signedUp ? activeAccount.name : undefined)

// Counted as it is sent: with the store's name, the short link and the opt-out line (src/marketing/smsLength.ts).
const size = computed(() => smsSize(textOf(message.value)))
const previewText = computed(() => textOf(message.value.trim() || 'Your message preview appears here.'))

// ── Compliance ────────────────────────────────────────────────────────────────
const optOutConfirmed = ref(false)
const contacts = useContactsStore()
const audiences = computed(() => signedUp
  ? [...new Set(['All contacts', ...contacts.segments.map(s => s.name), ...contacts.lists.map(l => l.name)])]
  : ['SMS Opted-In', 'SMS Marketing List', 'All contacts'])
const audience = ref(audiences.value[0]!)
const scheduleType = ref<'now' | 'scheduled'>('now')
const scheduleDate = ref('')
const scheduleTime = ref('09:00')

const { contacts: accountContacts } = useAccountRecords(accountId)
/** How many contacts the audience holds: in an account someone signed up for, those a text can be sent to. */
const audienceSize = computed(() => signedUp
  ? contacts.textsHere(audience.value)
  : contacts.segments.find(s => s.name === audience.value)?.count
    ?? contacts.lists.find(l => l.name === audience.value)?.subscribers
    ?? accountContacts.value.length)

// ── Validity ──────────────────────────────────────────────────────────────────
// One list of what is missing, for the steps and the final button (src/marketing/campaignRules.ts).
// A function, not only a computed: a date can pass while the page is open.
const findGaps = () => smsCampaignGaps(buildInput(), new Date(), audienceSize.value)
const gaps = computed(findGaps)
const stepValid = computed(() => !gaps.value.some(g => step.value === stepTitles.length || g.step === step.value))
const stepHint = computed(() => (step.value === stepTitles.length ? gaps.value[0] : gaps.value.find(g => g.step === step.value))?.message)
const scheduleErrors = computed(() => (gaps.value.some(g => g.message === PAST_SEND) ? ['Pick a date and time that haven’t passed yet'] : []))

// ── Persistence ───────────────────────────────────────────────────────────────
function buildInput(): Omit<SmsCampaign, 'id' | 'status' | 'sent' | 'delivered' | 'clicks'> {
  return {
    name: name.value,
    messagePreview: message.value,
    message: message.value,
    audience: audience.value,
    sentDate: null,
    fromNumber: fromNumber.value,
    optOutConfirmed: optOutConfirmed.value,
    scheduleType: scheduleType.value,
    scheduleDate: scheduleDate.value || null,
    scheduleTime: scheduleTime.value || null,
  }
}

// ── Unsaved-changes guard ─────────────────────────────────────────────────────
const savedSnapshot = ref(JSON.stringify(buildInput()))
const isDirty = computed(() => JSON.stringify(buildInput()) !== savedSnapshot.value)
const {
  confirmLeave,
  allowNextLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Leave SMS campaign?',
  message: 'You have unsaved changes. Leaving now will discard them.',
  beforeUnload: true,
})

const draftSaved = ref(false)

/**
 * Saves what is filled in as a draft (or, on the final action, sends or schedules it). With nothing changed there is nothing to save.
 * False when the campaign has started sending meanwhile: it stays as it went out, and the list opens.
 */
function saveProgress(finalize = false): boolean {
  if (!finalize && !isDirty.value) return true
  const input = { ...buildInput(), name: name.value.trim() || 'Untitled SMS campaign' }
  // Also when another tab deleted it meanwhile.
  if (draftId.value == null || !store.getSmsCampaign(draftId.value)) {
    draftId.value = store.createSmsCampaign(input, finalize)
  } else if (!store.updateSmsCampaign(draftId.value, input, finalize)) {
    allowNextLeave()
    toast.error('Your changes weren’t saved.', { title: 'This campaign has already started sending' })
    void router.replace(backTo.value)
    return false
  }
  savedSnapshot.value = JSON.stringify(buildInput())
  draftSaved.value = true
  return true
}

const { step, maxStep, goTo: goToStep, next: nextStep, prev: prevStep, unlockAll } = useWizardSteps(stepTitles.length, {
  canAdvance: () => stepValid.value,
  onNavigate: () => {
    if (!saveProgress()) return
    // The address names the draft, so a refresh comes back to it.
    if (draftId.value != null && Number(route.query.id) !== draftId.value) {
      void router.replace({ query: { ...route.query, id: String(draftId.value) } })
    }
  },
})

function exitWizard() {
  if (!saveProgress(false)) return
  allowNextLeave()
  if (draftSaved.value) toast.success(wasScheduled.value ? 'Draft saved. It won’t send until you schedule it again.' : 'Draft saved')
  router.push(backTo.value)
}

// ── Finalize (Send now / Schedule) ────────────────────────────────────────────
const confirmFinalize = ref(false)
const finalizeLabel = computed(() => (scheduleType.value === 'now' ? 'Send campaign now' : 'Schedule campaign'))
const finalizeMessage = computed(() => (scheduleType.value === 'now'
  ? `“${name.value}” will start sending to ${audience.value} immediately.`
  : `“${name.value}” will be sent to ${audience.value} on ${scheduleDate.value} at ${scheduleTime.value}.`))
const finalizeConsequences = computed(() => {
  const items = [
    `Audience: ${reachText({ contacts: audienceSize.value, upTo: false })}`,
    size.value.parts === 1
      ? `Each contact gets 1 SMS: ${audienceSize.value.toLocaleString()} in all`
      : `The message takes ${size.value.parts} SMS for each contact: ${(audienceSize.value * size.value.parts).toLocaleString()} in all`,
  ]
  if (scheduleType.value === 'now') items.push('A send cannot be recalled once it starts')
  return items
})

/** True, and says why, when something is missing now. */
function refuseIncomplete(): boolean {
  const missing = findGaps()[0]
  if (missing) toast.error(missing.message, { title: 'This campaign can’t go out yet' })
  return !!missing
}
function requestFinalize() {
  if (!refuseIncomplete()) confirmFinalize.value = true
}
function finalizeCampaign() {
  if (refuseIncomplete()) return
  if (!saveProgress(true)) return
  allowNextLeave()
  toast.success(scheduleType.value === 'now' ? 'SMS campaign is sending' : 'SMS campaign scheduled')
  router.push(backTo.value)
}

// An unknown campaign id used to open an empty 'New SMS Campaign' wizard whose save created a new one.
const requestedId = computed(() => route.query.id ?? route.params.id)
const notFound = computed(() => !!requestedId.value && !store.getSmsCampaign(Number(requestedId.value)))

// ── Edit hydration ────────────────────────────────────────────────────────────
const wasScheduled = ref(false)
/** Its time came while this page was open. */
const hasStarted = computed(() => draftId.value !== null && !isEditable(store.getSmsCampaign(draftId.value)?.status ?? 'Draft'))

onMounted(() => {
  const idParam = route.query.id ?? route.params.id
  if (!idParam) return
  const existing = store.getSmsCampaign(Number(idParam))
  if (!existing) return
  if (!isEditable(existing.status)) {
    toast.info('It can’t be changed any more.', { title: `“${existing.name}” has already gone out` })
    void router.replace(backTo.value)
    return
  }
  wasScheduled.value = isWaiting(existing.status)
  draftId.value = existing.id
  name.value = existing.name
  message.value = existing.message ?? existing.messagePreview
  fromNumber.value = existing.fromNumber ?? '+61481074914'
  // A list or segment that was deleted reads as not chosen.
  audience.value = signedUp && !audiences.value.includes(existing.audience) ? '' : existing.audience
  optOutConfirmed.value = existing.optOutConfirmed ?? false
  scheduleType.value = existing.scheduleType ?? 'now'
  scheduleDate.value = existing.scheduleDate ?? ''
  scheduleTime.value = existing.scheduleTime ?? '09:00'
  unlockAll()
  savedSnapshot.value = JSON.stringify(buildInput())
})

const pageTitle = computed(() => (draftId.value != null ? 'Edit SMS Campaign' : 'New SMS Campaign'))
</script>

<template>
  <div v-if="notFound" class="pa-10">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="SMS campaign not found"
      description="This campaign may have been deleted, or the link is incorrect."
      action-label="Back to SMS Campaigns"
      action-icon="arrow-left"
      @action="router.push(backTo)"
    />
  </div>
  <MpWizardShell
    v-else
    :title="hasSmsAccess ? pageTitle : 'New SMS Campaign'"
    :steps="hasSmsAccess ? stepTitles : undefined"
    :current="hasSmsAccess ? step : undefined"
    :max-step="maxStep"
    :clickable="maxStep > 1"
    :back-to="backTo"
    :subtitle="hasSmsAccess ? undefined : 'SMS is not included in your current plan.'"
    measure="lg"
    :hint="hasSmsAccess && !stepValid ? stepHint : undefined"
    @select="goToStep"
    @back="prevStep"
  >
    <!-- Entitlement-gated state: same shell, no steps -->
    <template v-if="!hasSmsAccess">
      <v-card variant="flat" border rounded="lg">
        <MpEmptyState
          emphasis="prominent"
          illustration="no-access"
          title="Not included in your plan"
          description="SMS campaigns aren't part of your current plan. Upgrade to reach customers by text."
          action-label="View plans"
          action-icon="arrow-right"
          class="py-10"
          @action="viewPlans"
        />
        <div class="d-flex justify-center pb-8">
          <v-btn variant="text" class="text-none" href="mailto:sales@maropost.com?subject=SMS%20Campaigns%20%E2%80%94%20plan%20upgrade">Talk to sales</v-btn>
        </div>
      </v-card>
    </template>

    <template v-else>
      <MpAlert v-if="hasStarted && !draftSaved" tone="warning" class="mb-6">
        This campaign has started sending, so your changes can’t be saved.
      </MpAlert>
      <MpAlert v-else-if="wasScheduled && !draftSaved" tone="info" live="off" class="mb-6">
        This campaign is scheduled. If you change it, it becomes a draft and won’t send until you schedule it again.
      </MpAlert>
      <div class="cs-grid">
        <!-- Step 1: Message -->
        <MpWizardStepCard v-if="step === 1" title="Message" description="Write the SMS your audience will receive.">
          <MpFormGrid>
            <v-text-field v-model="name" label="Text Campaign Name *" placeholder="e.g. Weekend Flash Sale"></v-text-field>
            <v-select v-model="fromNumber" label="From Number" :items="FROM_NUMBERS"></v-select>

            <v-textarea v-model="message" label="Message *" placeholder="Type your SMS. Keep it short and add a clear call to action." rows="4" auto-grow></v-textarea>
            <div class="d-flex justify-space-between ga-4">
              <span class="text-caption text-medium-emphasis">
                Counts your store name and the opt-out line{{ size.special ? '. An emoji or special character leaves room for 70 characters in an SMS, not 160' : '' }}.
              </span>
              <span class="text-caption sms-count flex-shrink-0" :class="size.parts > 1 ? 'text-warning' : 'text-medium-emphasis'">
                {{ size.parts }} SMS {{ size.length }}/{{ size.capacity }}
              </span>
            </div>

            <div class="d-flex flex-wrap gap-2">
              <v-chip v-for="chip in INSERT_CHIPS" :key="chip.key" size="small" variant="outlined" :prepend-icon="chip.icon" class="text-none" @click="insertHelper(chip)">
                {{ chip.label }}
              </v-chip>
            </div>

            <v-divider></v-divider>
            <MpFormSection title="Send a test" />
            <div class="d-flex gap-3 align-center flex-wrap">
              <v-text-field v-model="testPhone" label="Test phone number" placeholder="+61…" class="flex-grow-1"></v-text-field>
              <v-btn variant="outlined" class="text-none" prepend-icon="send" :disabled="!testPhone.trim()" @click="sendTest">Send test</v-btn>
            </div>
          </MpFormGrid>
        </MpWizardStepCard>

        <!-- Step 2: Compliance -->
        <MpWizardStepCard v-if="step === 2" title="Compliance" description="Confirm consent handling and choose your audience and send time.">
          <MpFormGrid :cols="2">
            <v-checkbox v-model="optOutConfirmed" class="mp-form-grid__full">
              <template #label>
                <span class="text-body-2">This message includes a clear opt-out ("Text STOP to opt-out") and complies with local SMS marketing regulations.</span>
              </template>
            </v-checkbox>

            <v-select v-model="audience" label="Audience list *" :items="audiences"></v-select>

            <MpFormField label="When to send" class="mp-form-grid__full">
              <template #default="{ labelId }">
                <v-radio-group v-model="scheduleType" :aria-labelledby="labelId" class="cs-schedule-options">
                  <v-card variant="outlined" rounded="lg" class="pa-4 cursor-pointer" :color="scheduleType === 'now' ? 'primary' : ''" @click="scheduleType = 'now'">
                    <v-radio value="now">
                      <template #label>
                        <div class="ml-2">
                          <div class="font-weight-bold">Send Immediately</div>
                          <div class="text-caption text-medium-emphasis">Sends as soon as you click "Send campaign now"</div>
                        </div>
                      </template>
                    </v-radio>
                  </v-card>
                  <v-card variant="outlined" rounded="lg" class="pa-4 cursor-pointer" @click="scheduleType = 'scheduled'">
                    <v-radio value="scheduled">
                      <template #label>
                        <div class="ml-2">
                          <div class="font-weight-bold">Schedule for Later</div>
                          <div class="text-caption text-medium-emphasis">Pick a specific date and time for delivery</div>
                        </div>
                      </template>
                    </v-radio>
                  </v-card>
                </v-radio-group>
              </template>
            </MpFormField>

            <v-expand-transition>
              <MpFormGrid v-if="scheduleType === 'scheduled'" :cols="2" class="mp-form-grid__full">
                <v-text-field v-model="scheduleDate" label="Date" type="date" :min="localDateKey(new Date())" :error-messages="scheduleErrors"></v-text-field>
                <v-text-field v-model="scheduleTime" label="Time" type="time"></v-text-field>
              </MpFormGrid>
            </v-expand-transition>
          </MpFormGrid>
        </MpWizardStepCard>

        <!-- Live phone preview -->
        <aside class="cs-preview">
          <div class="cs-preview__sticky">
            <div class="text-caption text-medium-emphasis font-weight-bold text-uppercase mb-3">Message preview</div>
            <SmsPhonePreview :sender="fromNumber" :message="previewText" />
          </div>
        </aside>
      </div>
    </template>

    <template v-if="hasSmsAccess" #actions>
      <v-btn variant="text" class="text-none text-medium-emphasis" @click="exitWizard">Save &amp; exit</v-btn>
    </template>
    <template v-if="hasSmsAccess" #footer>
      <v-btn v-if="step === 1" color="primary" variant="flat" class="text-none" append-icon="arrow-right" :disabled="!stepValid" @click="nextStep">Continue</v-btn>
      <v-btn v-else color="primary" variant="flat" class="text-none" prepend-icon="rocket" :disabled="!stepValid" @click="requestFinalize">
        {{ finalizeLabel }}
      </v-btn>
    </template>
  </MpWizardShell>

  <MpConfirmDialog
    v-model="confirmFinalize"
    :title="finalizeLabel"
    :message="finalizeMessage"
    :confirm-label="finalizeLabel"
    :consequences="finalizeConsequences"
    @confirm="finalizeCampaign"
  />

  <MpConfirmDialog
    v-model="confirmLeave"
    danger
    :title="leaveTitle"
    :message="leaveMessage"
    :confirm-label="leaveConfirmLabel"
    @confirm="discardAndLeave"
  />
</template>

<style scoped>
.sms-count { font-variant-numeric: tabular-nums; }
/* The radio group owns the rhythm between its schedule option tiles. */
.cs-schedule-options :deep(.v-selection-control-group) { gap: var(--mp-component-field-groupGap); }

/* The shell's lg measure caps the width; this grid only splits it. */
.cs-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: var(--mp-space-24);
  align-items: start;
}
@media (max-width: 900px) {
  .cs-grid { grid-template-columns: 1fr; }
  .cs-preview { display: none; }
}
.cs-preview__sticky { position: sticky; top: 0; }
</style>
