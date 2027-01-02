<script setup lang="ts">
import { computed, nextTick, ref, toRaw, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  useProductExtrasStore,
  type PricingInput,
} from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useToast } from '@/composables/useToast'
import { blankWhoFor, keptAudience, waitingOnPlan, whoForOf, whoForPhrase, whoForProblem } from '@/b2b/whoFor'
import type { KeptAudience, WhoFor } from '@/b2b/whoFor'
import type { ItemPricing } from '@/b2b/quantity'
import { useCommercePlan } from '@/composables/useCommercePlan'
import { useCommerceStore } from '@/stores/useCommerce'
import { catalogFor } from '@/storefront/catalog'
import { sellsOnlyItsOwn } from '@/utils/ownCatalogue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import ItemPrices from '@/components/b2b/ItemPrices.vue'
import PriceListPreview from '@/components/b2b/PriceListPreview.vue'
import WhoForChooser from '@/components/b2b/WhoForChooser.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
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
/** The list as it was saved last: the page is named after it. */
const saved = computed(() => store.pricingConfigurations.find(({ id }) => id === configId.value))
const notFound = computed(() => isEdit.value && !store.pricingConfigurations.some((x) => x.id === configId.value))

/** Who it is for is chosen on its own (src/b2b/whoFor.ts), so that an empty choice is never everyone. */
type PricingForm = Omit<PricingInput, keyof KeptAudience | 'items'>
const emptyForm = (): PricingForm => ({
  title: '', description: '', salesChannel: '',
  startDate: '', startTime: '', endDate: '', endTime: '',
  adjustment: 'Decrease', percentage: 0, status: 'Draft',
})

const form = ref<PricingForm>(emptyForm())
const who = ref<WhoFor>(blankWhoFor())
const items = ref<ItemPricing[]>([])
const snapshot = ref('')
const asText = () => JSON.stringify([form.value, who.value, items.value])

function load() {
  if (configId.value === null) {
    form.value = emptyForm()
    who.value = blankWhoFor()
    items.value = []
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
    items.value = [...(config.items ?? [])]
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
  if (value < 0 || (value === 0 && !items.value.length)) return ['Enter a percentage above 0']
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

const DIRECTIONS = [{ value: 'Decrease', label: 'Lower by' }, { value: 'Increase', label: 'Raise by' }]

/* ── What the list's store sells, and what they pay there ── */

const commerce = useCommerceStore()
const channel = computed(() => salesChannels.channelsForAccount(accountId.value).find(({ name }) => name === form.value.salesChannel))
const sold = computed(() => (form.value.salesChannel ? catalogFor(commerce.products, channel.value?.id ?? '', sellsOnlyItsOwn(channel.value)) : []))
const currency = computed(() => channel.value?.webStore?.currency ?? 'USD')
const locale = computed(() => channel.value?.webStore?.locale)
/** What the store does not sell goes with the save. */
const keptItems = computed(() => items.value.filter(({ productId, variantId }) => sold.value.some(({ id, detail }) => id === productId && (variantId === undefined || detail?.variantsList.some((variant) => variant.id === variantId)))))

const percent = computed(() => Math.max(0, Number(form.value.percentage) || 0))
const signedPct = computed(() => (form.value.adjustment === 'Decrease' ? percent.value : -percent.value))
const deal = computed(() => (percent.value ? `${percent.value}% ${form.value.adjustment === 'Decrease' ? 'off' : 'more'}`
  : items.value.length ? `Own prices for ${items.value.length} ${items.value.length === 1 ? 'product' : 'products'}` : ''))
const dayText = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const when = computed(() => [form.value.startDate && `from ${dayText(form.value.startDate)}`, form.value.endDate && `to ${dayText(form.value.endDate)}`].filter(Boolean).join(' '))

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
    items: keptItems.value,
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
      :title="saved?.title ?? 'New price list'"
      :subtitle="isEdit ? undefined : 'What some customers, or everyone, pay in one of your stores.'"
      :back-to="listPath"
    >
      <template v-if="saved" #title-append><MpStatusChip :status="saved.status" type="general" /></template>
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

        <v-card variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection :heading-level="2" title="Prices" required />
          <div class="pe-deal">
            <MpSegmentedControl v-model="form.adjustment" :items="DIRECTIONS" ariaLabel="Lower or raise the price" />
            <v-text-field
              v-model="form.percentage"
              type="number"
              suffix="%"
              min="0"
              aria-label="Percentage"
              class="pe-deal__percent"
              :error-messages="left.percentage || Number(form.percentage) > 0 ? percentageError : []"
              @blur="left.percentage = true"
            />
            <span class="pe-deal__rest">on every {{ items.length ? 'other ' : '' }}product</span>
          </div>
          <ItemPrices v-model="items" :products="sold" :store="form.salesChannel" :pct="signedPct" :currency="currency" :locale="locale" />
        </v-card>

        <v-card id="who-gets-it" variant="flat" border rounded="lg" class="pe-card">
          <MpFormSection :heading-level="2" title="Who gets these prices" required />
          <WhoForChooser v-model="who" :account-id="accountId" :store="form.salesChannel" :error="left.who ? whoError : ''" />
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
      </v-col>

      <v-col cols="12" md="4" class="mt-4 mt-md-0">
        <v-card variant="flat" border rounded="lg" class="pe-card pe-says">
          <PriceListPreview
            :deal="deal" :store="form.salesChannel" :people="whoError ? '' : whoForPhrase(audience)" :when="when"
            :waiting="waiting === 'no' ? '' : `${waiting === 'all' ? 'Nobody gets it' : 'The customers by name don’t get it'} on ${planName}.`"
            :products="sold" :items="keptItems" :pct="signedPct" :currency="currency" :locale="locale"
          />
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

.pe-deal {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--mp-space-12);
}

.pe-deal__percent {
  flex: 0 0 120px;
}

.pe-deal__rest {
  align-self: center;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-14);
}

/* What the list does stays beside the fields that decide it. */
.pe-says {
  position: sticky;
  top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-16));
}
</style>
