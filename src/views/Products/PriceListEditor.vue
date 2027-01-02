<script setup lang="ts">
import { computed, nextTick, ref, toRaw, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  useProductExtrasStore, PRICING_ADJUSTMENTS,
  type PricingInput,
} from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useToast } from '@/composables/useToast'
import { blankWhoFor, keptAudience, waitingOnPlan, whoForOf, whoForProblem, whoForText } from '@/b2b/whoFor'
import type { KeptAudience, WhoFor } from '@/b2b/whoFor'
import { useCommercePlan } from '@/composables/useCommercePlan'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import WhoForChooser from '@/components/b2b/WhoForChooser.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'

/**
 * Price list editor — the scheduled pricing configuration behind a price list.
 * Mirrors UAT's "New Pricing Configuration" page.
 */
const store = useProductExtrasStore()
const salesChannels = useSalesChannelsStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const accountId = computed(() => String(route.params.accountId))
const { own, contacts: accountContacts } = useAccountRecords(accountId)
const listPath = computed(() => `/commerce/${accountId.value}/price-lists`)

const configId = computed(() => {
  const raw = route.params.priceListId
  return raw === undefined ? null : Number(raw)
})
const isEdit = computed(() => configId.value !== null)
const notFound = computed(() => isEdit.value && !store.pricingConfigurations.some((x) => x.id === configId.value))

/** Who it is for is chosen on its own (src/b2b/whoFor.ts), so that an empty choice is never everyone. */
type PricingForm = Omit<PricingInput, keyof KeptAudience>
const emptyForm = (): PricingForm => ({
  title: '', description: '', salesChannel: '',
  startDate: '', startTime: '', endDate: '', endTime: '',
  adjustment: 'Increase', percentage: 0, status: 'Draft',
})

const form = ref<PricingForm>(emptyForm())
const who = ref<WhoFor>(blankWhoFor())
const snapshot = ref('')
const asText = () => JSON.stringify([form.value, who.value])

function load() {
  if (configId.value === null) {
    form.value = emptyForm()
    who.value = blankWhoFor()
  } else {
    const config = store.pricingConfigurations.find((p) => p.id === configId.value)
    if (!config) {
      // Nothing to edit, so nothing to lose on leaving.
      snapshot.value = asText()
      return
    }
    form.value = {
      title: config.title,
      description: config.description,
      salesChannel: config.salesChannel,
      startDate: config.startDate,
      startTime: config.startTime,
      endDate: config.endDate,
      endTime: config.endTime,
      adjustment: config.adjustment,
      percentage: config.percentage,
      status: config.status,
    }
    who.value = whoForOf(config)
  }
  snapshot.value = asText()
}
load()
watch(() => route.fullPath, () => {
  load()
  left.value = { title: false, salesChannel: false, percentage: false, who: false }
})

const channelOptions = computed(() => {
  const names = salesChannels.channelsForAccount(accountId.value).map((c) => c.name)
  return names.length || own.value ? names : ['Online Store', 'POS', 'Amazon', 'eBay', 'Instagram Shop']
})

// Time is meaningless without its date — same rule UAT enforces by disabling.
const startTimeDisabled = computed(() => !form.value.startDate)
const endTimeDisabled = computed(() => !form.value.endDate)

const dateOrderError = computed(() => {
  if (!form.value.startDate || !form.value.endDate) return ''
  return new Date(form.value.endDate) < new Date(form.value.startDate)
    ? 'The end date must be on or after the start date'
    : ''
})

/** A required field says so once someone has left it empty, not on a page that has just opened. */
const left = ref({ title: false, salesChannel: false, percentage: false, who: false })

const percentageError = computed(() => {
  const value = Number(form.value.percentage)
  if (Number.isNaN(value)) return ['Enter a percentage']
  if (value <= 0) return ['Enter a percentage above 0']
  if (form.value.adjustment === 'Decrease' && value > 100) return ['A decrease cannot exceed 100%']
  return []
})

/** As it is kept: a customer deleted from Contacts since goes with the save. */
const audience = computed(() => {
  const kept = keptAudience(who.value)
  return kept.customers.length ? { ...kept, customers: kept.customers.filter(({ email }) => accountEmails.value.has(email.toLowerCase())) } : kept
})
const accountEmails = computed(() => new Set(toRaw(accountContacts.value).map(({ email }) => email.toLowerCase())))
const whoError = computed(() => whoForProblem({ ...who.value, customers: audience.value.customers }))
const { planName, customersByName } = useCommercePlan(accountId)
/** On a plan without customers by name, those on the list wait (src/b2b/whoFor.ts). */
const waiting = computed(() => waitingOnPlan(audience.value, customersByName.value))

const dirty = computed(() => asText() !== snapshot.value)
const valid = computed(() =>
  form.value.title.trim().length > 0
  && form.value.salesChannel.length > 0
  && percentageError.value.length === 0
  && !dateOrderError.value
  && !whoError.value,
)

/** Worked example so the merchant can see what the adjustment does. */
const example = computed(() => {
  const base = 100
  const pct = Number(form.value.percentage) || 0
  const result = form.value.adjustment === 'Increase' ? base * (1 + pct / 100) : base * (1 - pct / 100)
  return `$${base.toFixed(2)} becomes $${result.toFixed(2)}`
})

const saving = ref(false)
// One guard for the Cancel button and for every other way out — sidebar links and the header Back used to drop
// unsaved edits without a word while only Cancel asked. `snapshot` is empty until a record has loaded, so an
// unknown id redirecting away is not mistaken for unsaved work.
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(
  computed(() => snapshot.value !== '' && dirty.value),
  { title: 'Discard this price list?', message: 'Your changes haven\'t been saved. Leaving now discards them.' },
)

function requestCancel() {
  router.push(listPath.value)
}

/** Saving with something missing says what, and goes to the first field that needs it. */
const page = ref<HTMLElement>()
async function showProblems() {
  left.value = { title: true, salesChannel: true, percentage: true, who: true }
  await nextTick()
  const field = page.value?.querySelector<HTMLElement>('.v-input--error input')
  if (field) field.focus()
  else if (whoError.value) page.value?.querySelector('#who-gets-it')?.scrollIntoView({ block: 'center' })
}

async function save(status: 'Draft' | 'Active') {
  if (!valid.value) return showProblems()
  saving.value = true
  await new Promise((resolve) => setTimeout(resolve, 450))
  const payload: PricingInput = {
    ...form.value,
    title: form.value.title.trim(),
    ...audience.value,
    percentage: Number(form.value.percentage),
    status,
  }
  if (configId.value !== null) {
    store.updatePricingConfiguration(configId.value, payload)
    toast.success(status === 'Active' ? 'Price list activated' : 'Price list saved as draft')
  } else {
    store.addPricingConfiguration(payload)
    toast.success(status === 'Active' ? 'Price list created and activated' : 'Price list saved as draft')
  }
  saving.value = false
  snapshot.value = asText()
  router.push(listPath.value)
}
</script>

<template>
  <div v-if="notFound" class="pa-10">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="Price list not found"
      description="This price list may have been deleted, or the link is incorrect."
      action-label="Back to Price lists"
      action-icon="arrow-left"
      :heading-level="1"
      @action="router.push(listPath)"
    />
  </div>
  <div v-else ref="page" class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Commerce · Price lists"
      :title="isEdit ? 'Edit price list' : 'New price list'"
      subtitle="Adjust prices for one sales channel and audience over a scheduled window."
      :back-to="listPath"
    >
      <template #actions>
        <v-btn variant="text" class="text-none" :disabled="saving" @click="requestCancel">Cancel</v-btn>
        <v-btn variant="outlined" class="text-none" :disabled="saving" @click="save('Draft')">Save as draft</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :loading="saving" @click="save('Active')">
          {{ isEdit ? 'Save and activate' : 'Create and activate' }}
        </v-btn>
      </template>
    </MpPageHeader>

    <v-row class="flex-grow-1" no-gutters>
      <v-col cols="12" md="8" class="pr-md-4 d-flex flex-column ga-4">
        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection :heading-level="2" title="General" required />
          <MpFormGrid :cols="2">
            <v-text-field
              v-model="form.title"
              label="Title *"
              :error-messages="form.title.trim() || !left.title ? [] : ['Enter a title']"
              @blur="left.title = true"
            />
            <v-select
              v-model="form.salesChannel"
              :items="channelOptions"
              label="Sales channel *"
              :error-messages="form.salesChannel || !left.salesChannel ? [] : ['Choose the channel these prices apply to']"
              @update:menu="(open: boolean) => { if (!open) left.salesChannel = true }"
            />
            <v-textarea v-model="form.description" label="Description" rows="3" class="mp-form-grid__full" />
          </MpFormGrid>
        </v-card>

        <v-card id="who-gets-it" variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection :heading-level="2" title="Who gets these prices" required />
          <WhoForChooser v-model="who" :account-id="accountId" :error="left.who ? whoError : ''" />
        </v-card>

        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection :heading-level="2" title="Schedule" description="Leave both dates empty to start the price list as soon as it is active." />
          <MpFormGrid :cols="2">
            <v-text-field v-model="form.startDate" label="Start date" type="date" />
            <v-text-field
              v-model="form.startTime"
              label="Start time"
              type="time"
              :disabled="startTimeDisabled"
              :hint="startTimeDisabled ? 'Choose a start date first' : undefined"
              :persistent-hint="startTimeDisabled"
            />
            <v-text-field
              v-model="form.endDate"
              label="End date"
              type="date"
              :error-messages="dateOrderError ? [dateOrderError] : []"
            />
            <v-text-field
              v-model="form.endTime"
              label="End time"
              type="time"
              :disabled="endTimeDisabled"
              :hint="endTimeDisabled ? 'Choose an end date first' : undefined"
              :persistent-hint="endTimeDisabled"
            />
          </MpFormGrid>
        </v-card>

        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection :heading-level="2" title="Pricing" description="Prices display in the currency of the market the customer shops from." />
          <MpFormGrid :cols="2">
            <v-select v-model="form.adjustment" :items="[...PRICING_ADJUSTMENTS]" label="Overall price adjustment" />
            <v-text-field
              v-model="form.percentage"
              label="Percentage *"
              type="number"
              suffix="%"
              min="0"
              :error-messages="left.percentage || Number(form.percentage) > 0 ? percentageError : []"
              @blur="left.percentage = true"
            />
          </MpFormGrid>
          <MpAlert v-if="!(Number(form.percentage) > 0 && percentageError.length)" tone="info" live="polite">
            {{ example }} on this channel for the people above.
          </MpAlert>
        </v-card>
      </v-col>

      <v-col cols="12" md="4" class="mt-4 mt-md-0">
        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection :heading-level="2" title="Summary" />
          <MpFormField label="What this price list does">
            <template #default="{ labelId }">
              <ul class="pe-summary" :aria-labelledby="labelId">
                <li><strong>Channel:</strong> {{ form.salesChannel || 'Not chosen yet' }}</li>
                <li><strong>Who gets it:</strong> {{ whoError ? 'Nobody chosen yet' : whoForText(audience) }}</li>
                <li v-if="waiting !== 'no'" class="pe-summary__waiting">{{ waiting === 'all' ? 'Nobody gets it' : 'The customers by name don’t get it' }} on {{ planName }}</li>
                <li><strong>Adjustment:</strong> {{ form.adjustment }} of {{ Number(form.percentage) || 0 }}%</li>
                <li><strong>Starts:</strong> {{ form.startDate || 'When activated' }}</li>
                <li><strong>Ends:</strong> {{ form.endDate || 'No end date' }}</li>
              </ul>
            </template>
          </MpFormField>
        </v-card>
      </v-col>
    </v-row>

    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />
  </div>
</template>

<style scoped>
.pe-card {
  padding: var(--mp-component-card-padding);
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
}

.pe-summary {
  margin: 0;
  padding-left: var(--mp-space-16);
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-13);
  color: rgb(var(--v-theme-on-surface-variant));
}

.pe-summary__waiting {
  color: var(--warn-ink);
}
</style>
