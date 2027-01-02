<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { CUSTOMER_GROUPS, DEFAULT_TRADE_SETTINGS, DOCUMENT_ASK_OPTIONS, OPTIONAL_TRADE_FIELDS, REAPPLY_OPTIONS, TRADE_ACCESS_OPTIONS, TRADE_DOCUMENT_KINDS, copySettings } from '@/b2b/settings'
import type { OptionalTradeField, TradeSettings } from '@/b2b/settings'
import { localMinuteKey, tradeDiscountFor } from '@/b2b/pricing'
import type { StoreTax } from '@/b2b/tax'
import { canApplyTheme } from '@/storefront/demoStores'
import { catalogFor } from '@/storefront/catalog'
import { productHandle } from '@/storefront/handles'
import { useCommerceStore } from '@/stores/useCommerce'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import StoreTaxDrawer from '@/components/b2b/StoreTaxDrawer.vue'
import TaxInPrices from '@/components/b2b/TaxInPrices.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'

// Store editor › Business accounts: whether businesses can apply to buy from this
// store at trade prices, what the application asks, and what an approved buyer
// gets. The applications themselves are reviewed in Commerce › B2B ›
// Business Applications; the prices come from a price list that targets the customer group.
// "Who can see prices and order" makes a wholesale-only store: everyone else sees the
// catalogue without prices and is asked to sign in or apply. The rules are in
// src/b2b/settings.ts.

const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const extras = useProductExtrasStore()
const shopper = useStorefrontShopperStore()
const toast = useToast()
const salesChannels = useSalesChannelsStore()
const trade = useTradeAccountsStore()

function param(name: string): string {
  const value = route.params[name]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}
const accountId = computed(() => param('accountId') || '2000290')
const channelId = computed(() => param('channelId'))
const channel = computed(() => salesChannels.getChannel(accountId.value, channelId.value))
// Trade settings are kept for the stores that can take a theme (the demo stores and stores made from one).
const supported = computed(() => canApplyTheme(channel.value))
const currency = computed(() => channel.value?.webStore?.currency ?? 'USD')

const FIELD_LABELS: Record<OptionalTradeField, string> = {
  phone: 'Phone number', tradingName: 'Trading name', industry: 'Industry', website: 'Website', taxId: 'Tax ID',
}

// The form works on a copy; Save writes it to the store.
const form = ref<TradeSettings>(copySettings(DEFAULT_TRADE_SETTINGS))
const openedWith = ref('')
const tried = ref(false)
function load(id: string): void {
  form.value = copySettings(trade.settingsFor(id))
  openedWith.value = JSON.stringify(form.value)
  tried.value = false
}
watch(channelId, load, { immediate: true })
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  useDirtyLeaveGuard(computed(() => JSON.stringify(form.value) !== openedWith.value), { beforeUnload: true })

const groupOptions = computed(() => [...new Set([...CUSTOMER_GROUPS, form.value.defaultGroup])])
/** What shoppers see with the choice made. */
const accessHint = computed(() => (form.value.access === 'approved'
  ? 'Shoppers see your products, pictures and descriptions without prices, and are asked to sign in or apply for a business account. Only approved trade buyers who are signed in see prices and can order.'
  : 'Every shopper sees prices and can order. Approved trade buyers who are signed in see their trade prices.'))

// ── Tax (src/b2b/tax.ts): the store's own, and whether business buyers see prices without it ──
const tax = computed(() => channel.value?.webStore?.tax)
const taxOpen = ref(false)
/** The store's first product is the example, at what the default group pays. */
const example = computed(() => catalogFor(commerce.products, channelId.value, true)[0])
const groupPct = computed(() => (channel.value ? tradeDiscountFor(extras.pricingConfigurations, channel.value, form.value.defaultGroup, localMinuteKey(Date.now())) : 0))
const buyer = computed(() => trade.sampleBuyerFor(channelId.value)?.applicant)
function saveTax(next: StoreTax | null): void {
  salesChannels.setTax(channelId.value, next)
  toast.success(next ? `${next.label} is ${next.included ? 'in the prices' : 'added at checkout'} of ${channel.value?.name} now.` : `${channel.value?.name} charges no tax now.`)
}
/** The store on this product's page, as a shopper without an account or as its approved buyer. */
function openStore(as: 'shopper' | 'buyer'): void {
  if (!example.value) return
  if (as === 'buyer' && buyer.value) shopper.signIn(channelId.value, buyer.value.email)
  else shopper.signOut(channelId.value)
  void router.push({ name: 'StorefrontProduct', params: { accountId: accountId.value, channelId: channelId.value, handle: productHandle(example.value) } })
}
// A link for showing this to somebody (`?tax=gst`): no demo store sells in a country whose prices have the tax in them.
watch(() => route.query.tax, async (wanted) => {
  if (wanted !== 'gst' || !supported.value) return
  const { tax: _tax, ...query } = route.query
  await router.replace({ query })
  saveTax({ label: 'GST', ratePct: 10, included: true })
  await nextTick()
  document.getElementById('tax')?.scrollIntoView({ block: 'center' })
}, { immediate: true })

const wholeNumber = (value: unknown, least: number): boolean => Number.isInteger(Number(value)) && String(value).trim() !== '' && Number(value) >= least
const errors = computed(() => {
  const found: Partial<Record<'termsText' | 'termsVersion' | 'days' | 'minOrder' | 'reviewDays', string>> = {}
  if (form.value.enabled && !form.value.terms.text.trim()) found.termsText = 'Write the terms an applicant agrees to.'
  if (form.value.enabled && !form.value.terms.version.trim()) found.termsVersion = 'Give the terms a version, such as 2026-12.'
  if (form.value.reapply.when === 'after-days' && !wholeNumber(form.value.reapply.days, 1)) found.days = 'Enter a whole number of days, 1 or more.'
  if (!wholeNumber(form.value.minOrder, 0)) found.minOrder = 'Enter a whole amount, 0 or more.'
  if (!wholeNumber(form.value.reviewDays, 1)) found.reviewDays = 'Enter a whole number of working days, 1 or more.'
  return found
})
const shown = computed(() => (tried.value ? errors.value : {}))

function save(): void {
  tried.value = true
  if (Object.keys(errors.value).length) return
  const { terms, reapply } = form.value
  trade.saveSettings(channelId.value, {
    ...form.value,
    terms: { text: terms.text.trim(), version: terms.version.trim() },
    // A wait that is not in use keeps a number the rules can read.
    reapply: { when: reapply.when, days: wholeNumber(reapply.days, 1) ? Number(reapply.days) : DEFAULT_TRADE_SETTINGS.reapply.days },
    minOrder: Number(form.value.minOrder),
    reviewDays: Number(form.value.reviewDays),
  })
  load(channelId.value)
  toast.success(`Business account settings for ${channel.value?.name ?? 'the store'} are saved.`)
}
</script>

<template>
  <div v-if="channel" class="d-flex flex-column ga-5">
    <MpPageHeader title="Business accounts" :subtitle="`Let businesses apply to buy from ${channel.name} at trade prices`">
      <template #actions>
        <v-btn variant="outlined" prepend-icon="inbox" class="text-none" :to="{ name: 'WholesaleApplications', params: { accountId } }">View applications</v-btn>
        <v-btn v-if="supported" color="primary" variant="flat" class="text-none" @click="save">Save changes</v-btn>
      </template>
    </MpPageHeader>

    <v-card v-if="!supported" flat border rounded="lg">
      <MpEmptyState
        icon="briefcase-business"
        title="Business accounts are not available on this store"
        description="They work on the demo stores and on stores made from a theme."
      />
    </v-card>

    <v-card v-else flat border rounded="lg" class="mp-card-inset">
      <MpFormGrid :cols="2">
        <MpFormSection title="Applications" :heading-level="2" />
        <v-switch
          v-model="form.enabled"
          label="Take business account applications"
          hint="Adds a link to the application form in the storefront’s footer and under its sign-in form."
          persistent-hint
          class="mp-form-grid__full"
        />
        <v-switch
          v-model="form.notify"
          label="Notify the team about new applications"
          hint="A new application shows under the bell in the top bar."
          persistent-hint
          class="mp-form-grid__full"
        />
        <v-select
          v-model="form.reapply.when"
          :items="[...REAPPLY_OPTIONS]"
          item-title="label"
          item-value="value"
          label="A rejected applicant can apply again"
        />
        <v-text-field
          v-if="form.reapply.when === 'after-days'"
          v-model.number="form.reapply.days"
          label="Days to wait *"
          type="number"
          min="1"
          suffix="days"
          :error-messages="shown.days"
        />

        <v-text-field
          v-model.number="form.reviewDays"
          label="Usual review time *"
          type="number"
          min="1"
          suffix="working days"
          hint="Applicants are told this after they send the form, and on the page that shows where their application stands."
          persistent-hint
          :error-messages="shown.reviewDays"
        />

        <MpFormSection title="Application form" :heading-level="2" />
        <MpFormField
          label="Also required on the form"
          hint="Name, email, the business’s legal name and type, and its address are always required."
          class="mp-form-grid__full"
        >
          <div class="d-flex flex-wrap ga-4">
            <v-checkbox
              v-for="field in OPTIONAL_TRADE_FIELDS"
              :key="field"
              v-model="form.requiredFields"
              :value="field"
              :label="FIELD_LABELS[field]"
            />
          </div>
        </MpFormField>
        <v-select
          v-for="kind in TRADE_DOCUMENT_KINDS"
          :key="kind.value"
          v-model="form.documents[kind.value]"
          :items="[...DOCUMENT_ASK_OPTIONS]"
          item-title="label"
          item-value="value"
          :label="kind.label"
          hint="A PDF, JPG or PNG the applicant attaches to the form. Your team sees it on the application."
          persistent-hint
        />
        <v-textarea
          v-model="form.terms.text"
          :label="form.enabled ? 'Trade terms *' : 'Trade terms'"
          rows="5"
          placeholder="Business accounts are for companies that resell our products."
          hint="An applicant has to accept these before sending the form."
          persistent-hint
          class="mp-form-grid__full"
          :error-messages="shown.termsText"
        />
        <v-text-field
          v-model="form.terms.version"
          :label="form.enabled ? 'Terms version *' : 'Terms version'"
          placeholder="2026-12"
          hint="Kept on each application with the time the terms were accepted. Change it when the terms change."
          persistent-hint
          :error-messages="shown.termsVersion"
        />

        <MpFormSection title="Approved buyers" :heading-level="2" />
        <MpFormField label="Who can see prices and order" :hint="accessHint" class="mp-form-grid__full">
          <template #default="{ labelId, descriptionId }">
            <v-radio-group v-model="form.access" :aria-labelledby="labelId" :aria-describedby="descriptionId">
              <v-radio v-for="option in TRADE_ACCESS_OPTIONS" :key="option.value" :value="option.value" :label="option.label" />
            </v-radio-group>
          </template>
        </MpFormField>
        <v-select
          v-model="form.defaultGroup"
          :items="groupOptions"
          label="Default customer group"
          hint="An approved buyer joins it unless the reviewer picks another. A price list that targets the group sets their prices."
          persistent-hint
        />
        <v-text-field
          v-model.number="form.minOrder"
          label="Minimum order *"
          type="number"
          min="0"
          :suffix="currency"
          hint="A trade order below this amount cannot be placed. Enter 0 for no minimum."
          persistent-hint
          :error-messages="shown.minOrder"
        />
        <v-switch
          v-model="form.bankTransfer"
          label="Approved buyers can pay by bank transfer"
          hint="Offered at checkout to approved trade buyers only. The order ships once the money has arrived."
          persistent-hint
          class="mp-form-grid__full"
        />

        <MpFormSection title="Tax in prices" :heading-level="2" />
        <TaxInPrices
          id="tax"
          v-model="form.withoutTax"
          class="mp-form-grid__full"
          :tax="tax"
          :product="example && { name: example.name, image: example.imageUrls?.[0], price: example.price }"
          :pct="groupPct"
          :currency="currency"
          :locale="channel.webStore?.locale"
          :buyer="buyer ? `${buyer.firstName} ${buyer.lastName}` : undefined"
          @change="taxOpen = true"
          @open="openStore"
        />
      </MpFormGrid>
    </v-card>

    <StoreTaxDrawer v-model="taxOpen" :store="channel.name" :tax="tax" :currency="currency" :locale="channel.webStore?.locale" @save="saveTax" />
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
