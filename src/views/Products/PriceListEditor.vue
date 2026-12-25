<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  useProductExtrasStore, PRICING_ATTRIBUTES, PRICING_OPERATORS, PRICING_ADJUSTMENTS,
  type PricingInput,
} from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useContactsStore } from '@/stores/useContacts'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useToast } from '@/composables/useToast'
import { CUSTOMER_GROUPS } from '@/b2b/settings'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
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
const contacts = useContactsStore()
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

const emptyForm = (): PricingInput => ({
  title: '', description: '', salesChannel: '',
  audienceAttribute: 'Contact Lists', audienceOperator: 'Equal', audienceValue: '',
  startDate: '', startTime: '', endDate: '', endTime: '',
  adjustment: 'Increase', percentage: 0, status: 'Draft',
})

const form = ref<PricingInput>(emptyForm())
const snapshot = ref('')

function load() {
  if (configId.value === null) {
    form.value = emptyForm()
  } else {
    const config = store.pricingConfigurations.find((p) => p.id === configId.value)
    if (!config) {
      // Nothing to edit, so nothing to lose on leaving.
      snapshot.value = JSON.stringify(form.value)
      return
    }
    form.value = {
      title: config.title,
      description: config.description,
      salesChannel: config.salesChannel,
      audienceAttribute: config.audienceAttribute,
      audienceOperator: config.audienceOperator,
      audienceValue: config.audienceValue,
      startDate: config.startDate,
      startTime: config.startTime,
      endDate: config.endDate,
      endTime: config.endTime,
      adjustment: config.adjustment,
      percentage: config.percentage,
      status: config.status,
    }
  }
  snapshot.value = JSON.stringify(form.value)
}
load()
watch(() => route.fullPath, () => {
  load()
  left.value = { title: false, salesChannel: false, percentage: false }
})

const channelOptions = computed(() => {
  const names = salesChannels.channelsForAccount(accountId.value).map((c) => c.name)
  return names.length || own.value ? names : ['Online Store', 'POS', 'Amazon', 'eBay', 'Instagram Shop']
})

const audienceValueOptions = computed(() => {
  if (form.value.audienceAttribute === 'Contact Lists') return contacts.lists.map((l) => l.name)
  if (form.value.audienceAttribute === 'Contact Tags') {
    return Array.from(new Set(accountContacts.value.flatMap((c) => c.tags)))
  }
  return [...CUSTOMER_GROUPS]
})

/** Nothing to pick for the attribute: what is missing, and where it is made. */
const audienceMissing = computed(() => {
  if (audienceValueOptions.value.length) return null
  return form.value.audienceAttribute === 'Contact Lists'
    ? { text: 'You have no contact lists yet.', action: 'Create a list', to: { name: 'CreateList', params: { accountId: accountId.value } } }
    : { text: 'None of your contacts has a tag yet.', action: 'Open contacts', to: { name: 'AllContacts', params: { accountId: accountId.value } } }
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
const left = ref({ title: false, salesChannel: false, percentage: false })

const percentageError = computed(() => {
  const value = Number(form.value.percentage)
  if (Number.isNaN(value)) return ['Enter a percentage']
  if (value <= 0) return ['Enter a percentage above 0']
  if (form.value.adjustment === 'Decrease' && value > 100) return ['A decrease cannot exceed 100%']
  return []
})

const dirty = computed(() => JSON.stringify(form.value) !== snapshot.value)
const valid = computed(() =>
  form.value.title.trim().length > 0
  && form.value.salesChannel.length > 0
  && percentageError.value.length === 0
  && !dateOrderError.value,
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
  left.value = { title: true, salesChannel: true, percentage: true }
  await nextTick()
  page.value?.querySelector<HTMLElement>('.v-input--error input')?.focus()
}

async function save(status: 'Draft' | 'Active') {
  if (!valid.value) return showProblems()
  saving.value = true
  await new Promise((resolve) => setTimeout(resolve, 450))
  const payload: PricingInput = {
    ...form.value,
    title: form.value.title.trim(),
    // The Value combobox's clear button sets its model to null, not '' — the field is a string.
    audienceValue: (form.value.audienceValue ?? '').trim(),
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
  snapshot.value = JSON.stringify(form.value)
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
          <MpFormSection title="General" required />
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

        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection
            title="Who can use this price list"
            description="Leave the value empty to apply these prices to everyone."
          />
          <div class="pe-rule">
            <v-select v-model="form.audienceAttribute" :items="[...PRICING_ATTRIBUTES] as string[]" label="Attribute" hide-details />
            <v-select v-model="form.audienceOperator" :items="[...PRICING_OPERATORS] as string[]" label="Operator" hide-details />
            <v-combobox
              v-model="form.audienceValue"
              :items="audienceValueOptions"
              label="Value"
              hide-details
              :clearable="!!form.audienceValue"
            />
          </div>
          <p v-if="audienceMissing" class="text-body-2 text-medium-emphasis mb-0">
            {{ audienceMissing.text }} <RouterLink :to="audienceMissing.to" class="mp-link">{{ audienceMissing.action }}</RouterLink>
          </p>
        </v-card>

        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection title="Schedule" description="Leave both dates empty to start the price list as soon as it is active." />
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
          <MpFormSection title="Pricing" description="Prices display in the currency of the market the customer shops from." />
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
            {{ example }} on this channel for the audience above.
          </MpAlert>
        </v-card>
      </v-col>

      <v-col cols="12" md="4" class="mt-4 mt-md-0">
        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection title="Summary" />
          <MpFormField label="What this price list does">
            <template #default="{ labelId }">
              <ul class="pe-summary" :aria-labelledby="labelId">
                <li><strong>Channel:</strong> {{ form.salesChannel || 'Not chosen yet' }}</li>
                <li><strong>Audience:</strong> {{ form.audienceValue ? `${form.audienceAttribute} ${form.audienceOperator.toLowerCase()} ${form.audienceValue}` : 'Everyone' }}</li>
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

.pe-rule {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-12);
}

@media (max-width: 720px) {
  .pe-rule {
    grid-template-columns: minmax(0, 1fr);
  }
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
</style>
