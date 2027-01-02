<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  useCommerceStore,
  SALES_CHANNELS,
  SHIPPING_RATES,
  draftOrderTotal,
  type DraftLineItem,
  type DraftOrderInput,
  type OrderAddress,
  type Product,
} from '@/stores/useCommerce'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { canApplyTheme } from '@/storefront/demoStores'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { isCompanyDraft } from '@/b2b/staffOrder'
import { orderAddressProblems } from '@/commerce/orderEdits'
import { regionRequired } from '@/storefront/addressRules'

const route = useRoute()
const router = useRouter()
const store = useCommerceStore()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})
const draftsRoute = computed(() => ({ name: 'DraftOrders', params: { accountId: accountId.value } }))

const editingId = computed(() => {
  const raw = route.params.draftId
  const value = Array.isArray(raw) ? raw[0] : raw
  return value ? Number(value) : null
})
const isEdit = computed(() => editingId.value !== null)
const { own, products, drafts, contacts, tradeCompanies } = useAccountRecords(accountId)
const editingDraft = computed(() => isEdit.value ? drafts.value.find(d => d.id === editingId.value) : undefined)
// An unknown draft id used to open an empty editable builder that would create a new draft on save.
const notFound = computed(() => isEdit.value && !editingDraft.value)

const toast = useToast()
function notify(text: string) { toast.success(text) }

// ── Contact ───────────────────────────────────────────────────────
interface SeedContact { name: string; email: string; phone: string; city: string }
const CONTACTS: SeedContact[] = [
  { name: 'James Anderson', email: 'james.anderson@email.com', phone: '+1 (415) 555-0134', city: 'San Francisco, CA' },
  { name: 'Sofia Thompson', email: 'sofia.thompson@email.com', phone: '+1 (212) 555-0188', city: 'New York, NY' },
  { name: 'Liam Martinez', email: 'liam.martinez@email.com', phone: '+1 (512) 555-0142', city: 'Austin, TX' },
  { name: 'Emma Johnson', email: 'emma.johnson@email.com', phone: '+1 (312) 555-0117', city: 'Chicago, IL' },
  { name: 'Noah Williams', email: 'noah.williams@email.com', phone: '+1 (206) 555-0161', city: 'Seattle, WA' },
  { name: 'Olivia Brown', email: 'olivia.brown@email.com', phone: '+1 (305) 555-0129', city: 'Miami, FL' },
  { name: 'Ethan Davis', email: 'ethan.davis@email.com', phone: '+1 (617) 555-0175', city: 'Boston, MA' },
  { name: 'Ava Miller', email: 'ava.miller@email.com', phone: '+1 (720) 555-0153', city: 'Denver, CO' },
]

/** The account's own contacts where someone signed up for it; else the samples above. */
const contactOptions = computed<SeedContact[]>(() => (own.value
  ? contacts.value.map((c) => ({ name: `${c.firstName} ${c.lastName}`.trim() || c.email, email: c.email, phone: c.phone, city: c.location }))
  : CONTACTS))

const contactMode = ref<'search' | 'new'>('search')
const selectedContact = ref<SeedContact | null>(null)
const customer = ref('')
const email = ref('')
const phone = ref('')
const salesChannel = ref('')
// The demo stores take staff-keyed orders too: a draft raised on one becomes that store's order.
const salesChannels = useSalesChannelsStore()
const channelOptions = computed(() => [
  // The first five are the demo company's: an account someone signed up for sells on its own stores.
  ...(own.value ? [] : SALES_CHANNELS),
  ...salesChannels.webStoreChannels(accountId.value).filter(canApplyTheme).map((channel) => channel.name),
])
if (own.value && !isEdit.value) salesChannel.value = channelOptions.value[0] ?? ''

function onContactSelect(contact: SeedContact | null) {
  selectedContact.value = contact
  customer.value = contact?.name ?? ''
  email.value = contact?.email ?? ''
  phone.value = contact?.phone ?? ''
}

function switchContactMode(mode: 'search' | 'new') {
  contactMode.value = mode
  if (mode === 'new') {
    selectedContact.value = null
    customer.value = ''
    email.value = ''
    phone.value = ''
  }
}

const hasCustomer = computed(() => customer.value.trim().length > 0)

const infoGrid = computed(() => [
  { label: 'Currency', value: 'USD' },
  { label: 'Region', value: selectedContact.value?.city.split(', ')[1] ?? '—' },
  { label: 'Sales Channel', value: salesChannel.value || '—' },
  { label: 'Email', value: email.value || '—' },
  { label: 'Phone', value: phone.value || '—' },
  { label: 'Country', value: 'United States' },
])

// ── Addresses ─────────────────────────────────────────────────────
const shippingAddress = ref<OrderAddress | null>(null)
const billingAddress = ref<OrderAddress | null>(null)
const addressDrawer = ref(false)
const addressKind = ref<'shipping' | 'billing'>('shipping')
const addressForm = ref<OrderAddress>({ name: '', line1: '', city: '', region: '', postalCode: '', country: 'United States' })
/** Said once Save has been pressed; each goes as its field is put right. */
const addressTried = ref(false)
const addressErrors = computed(() => (addressTried.value ? orderAddressProblems(addressForm.value) : {}))
function openAddressDrawer(kind: 'shipping' | 'billing') {
  addressKind.value = kind
  const existing = kind === 'shipping' ? shippingAddress.value : billingAddress.value
  addressForm.value = existing
    ? { ...existing }
    : { name: customer.value, line1: '', city: '', region: '', postalCode: '', country: 'United States' }
  addressTried.value = false
  addressDrawer.value = true
}
function saveAddress() {
  addressTried.value = true
  if (Object.keys(addressErrors.value).length) return
  const value = { ...addressForm.value }
  if (addressKind.value === 'shipping') shippingAddress.value = value
  else billingAddress.value = value
  addressDrawer.value = false
}

// ── Order lines ───────────────────────────────────────────────────
const lineItems = ref<DraftLineItem[]>([])
let lineSeq = 0
const productSearch = ref<Product | null>(null)

function addProduct(product: Product | null) {
  if (!product) return
  const existing = lineItems.value.find(li => !li.custom && li.sku === product.sku)
  if (existing) existing.qty++
  else lineItems.value.push({ id: ++lineSeq, name: product.name, sku: product.sku, price: parseFloat(product.price), qty: 1, custom: false })
  productSearch.value = null
}

function addCustomItem() {
  lineItems.value.push({ id: ++lineSeq, name: '', sku: '', price: 0, qty: 1, custom: true })
}

function removeLine(index: number) {
  lineItems.value.splice(index, 1)
}

const validLineItems = computed(() => lineItems.value.filter(li => li.name.trim().length > 0))

// ── Notes / summary ───────────────────────────────────────────────
const notes = ref('')
const shippingMethod = ref('Standard')
const discount = ref({ type: 'None', value: 0 })
const shippingOptions = Object.entries(SHIPPING_RATES).map(([method, price]) => ({
  title: `${method} — ${price === 0 ? 'Free' : `$${price.toFixed(2)}`}`,
  value: method,
}))

const subtotal = computed(() => validLineItems.value.reduce((s, li) => s + li.price * li.qty, 0))
const discountAmt = computed(() => {
  if (discount.value.type === 'Percentage') return subtotal.value * (discount.value.value / 100)
  if (discount.value.type === 'Fixed') return discount.value.value
  return 0
})
const shippingCost = computed(() => validLineItems.value.length ? (SHIPPING_RATES[shippingMethod.value] ?? 0) : 0)
const total = computed(() => draftOrderTotal({ lineItems: validLineItems.value, discount: discount.value, shippingMethod: shippingMethod.value }))

// ── Conversion checklist (fixes the legacy wall-of-text) ─────────
const checklist = computed(() => [
  { label: 'Customer selected', done: hasCustomer.value },
  { label: 'Sales channel chosen', done: !!salesChannel.value },
  { label: 'Shipping method set', done: !!shippingMethod.value },
  { label: 'At least one item added', done: validLineItems.value.length > 0 },
])
const canConvert = computed(() => checklist.value.every(c => c.done))

// ── Persistence ───────────────────────────────────────────────────
function buildInput(): DraftOrderInput {
  return {
    customer: customer.value.trim(),
    email: email.value.trim(),
    phone: phone.value.trim(),
    salesChannel: salesChannel.value,
    lineItems: validLineItems.value.map(li => ({ ...li })),
    shippingAddress: shippingAddress.value ? { ...shippingAddress.value } : null,
    billingAddress: billingAddress.value ? { ...billingAddress.value } : null,
    shippingMethod: shippingMethod.value,
    discount: { ...discount.value },
    notes: notes.value.trim(),
  }
}

/** Create or update the draft; returns its id. */
function persistDraft(): number {
  const input = buildInput()
  if (isEdit.value && editingId.value !== null && editingDraft.value) {
    store.updateDraftOrder(editingId.value, input)
    return editingId.value
  }
  return store.createDraftOrder(input).id
}

const canSave = computed(() => hasCustomer.value || validLineItems.value.length > 0)

function saveDraft() {
  if (!canSave.value) return
  persistDraft()
  allowNextLeave()
  router.push(draftsRoute.value)
}

function markAsPaid() {
  if (!canConvert.value) return
  const id = persistDraft()
  const order = store.convertDraftToOrder(id)
  allowNextLeave()
  if (order) router.push({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(order.id) } })
}

// Payment link
const paymentLinkDialog = ref(false)
const paymentLink = ref('')
const savedDraftId = ref<number | null>(null)
function generatePaymentLink() {
  if (!canConvert.value) return
  const id = persistDraft()
  savedDraftId.value = id
  store.setDraftOrderStatus(id, 'Invoice Sent')
  paymentLink.value = `https://pay.maropost.com/checkout/${accountId.value}/dft_${String(100000 + id * 7919)}`
  paymentLinkDialog.value = true
}
function copyPaymentLink() {
  navigator.clipboard?.writeText(paymentLink.value)
  notify('Payment link copied')
}
function closePaymentLink() {
  paymentLinkDialog.value = false
  allowNextLeave()
  router.push(draftsRoute.value)
}

// ── Unsaved-changes guard (replaces the old manual confirmLeave ref) ────
function serializeDraft() {
  return JSON.stringify([
    customer.value, email.value, phone.value, salesChannel.value, lineItems.value,
    shippingAddress.value, billingAddress.value, shippingMethod.value, discount.value, notes.value,
  ])
}
const savedSnapshot = ref(serializeDraft())
const isDirty = computed(() => serializeDraft() !== savedSnapshot.value)
const {
  confirmLeave,
  allowNextLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Discard this draft order?',
  message: 'Any unsaved changes will be lost.',
  confirmLabel: 'Discard',
})

// ── Hydrate for edit ──────────────────────────────────────────────
onMounted(() => {
  const draft = editingDraft.value
  if (!draft) return
  // A company's draft has a page of its own, with the company's prices and terms.
  if (isCompanyDraft(draft)) return void router.replace({ name: 'EditCompanyOrder', params: { accountId: accountId.value, draftId: String(draft.id) } })
  customer.value = draft.customer
  email.value = draft.email
  phone.value = draft.phone
  salesChannel.value = draft.salesChannel
  const match = contactOptions.value.find(c => c.name === draft.customer)
  if (match) { selectedContact.value = match } else if (draft.customer) { contactMode.value = 'new' }
  lineItems.value = draft.lineItems.map(li => ({ ...li, id: ++lineSeq }))
  shippingAddress.value = draft.shippingAddress ? { ...draft.shippingAddress } : null
  billingAddress.value = draft.billingAddress ? { ...draft.billingAddress } : null
  shippingMethod.value = draft.shippingMethod
  discount.value = { ...draft.discount }
  notes.value = draft.notes
  savedSnapshot.value = serializeDraft()
})
</script>

<template>
  <div v-if="notFound" class="mp-frame-fill d-flex flex-column justify-center">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="Draft order not found"
      description="This draft may have been converted, deleted, or the link is incorrect."
      action-label="Back to Draft Orders"
      action-icon="arrow-left"
      @action="router.push(draftsRoute)"
    />
  </div>
  <div v-else class="mp-frame-fill d-flex flex-column">
    <!-- Header -->
    <div class="px-8 pt-6 pb-4 bg-surface cdo-border-b">
      <MpPageHeader
        :title="isEdit ? `Edit Draft Order ${editingDraft?.draftNumber ?? ''}` : 'New Draft Order'"
        subtitle="Compose a manual order — save as draft, send a payment link, or mark it paid to convert."
        :back-to="draftsRoute"
      >
        <template #actions>
          <v-btn variant="text" class="text-none text-medium-emphasis" @click="router.push(draftsRoute)">Cancel</v-btn>
        </template>
      </MpPageHeader>
    </div>

    <!-- Content -->
    <div class="flex-grow-1 overflow-y-auto pa-8 bg-background">
      <div class="cdo-layout">
        <!-- ═══ LEFT ═══════════════════════════════════════════════ -->
        <div class="d-flex flex-column gap-5 min-width-0">

          <!-- Contact -->
          <v-card flat border rounded="lg" class="pa-6">
            <p v-if="tradeCompanies.length && !isEdit" class="text-body-2 text-medium-emphasis mb-3">Is it for a business account? <RouterLink class="mp-link" :to="{ name: 'CompanyOrder', params: { accountId } }">Order for a company</RouterLink> uses its own prices and terms.</p>
            <MpSectionHeader title="Contact">
              <template #actions>
                <v-btn
                  variant="text"
                  size="small"
                  class="text-none"
                  :prepend-icon="contactMode === 'search' ? 'user-plus' : 'search'"
                  @click="switchContactMode(contactMode === 'search' ? 'new' : 'search')"
                >
                  {{ contactMode === 'search' ? 'Create New Contact' : 'Search Existing Contact' }}
                </v-btn>
              </template>
            </MpSectionHeader>

            <v-autocomplete
              v-if="contactMode === 'search'"
              :model-value="selectedContact"
              :items="contactOptions"
              item-title="name"
              return-object
              label="Search existing contact"
              prepend-inner-icon="search"
              clearable
              hide-details
              class="mt-2 mb-4"
              @update:model-value="onContactSelect"
            >
              <template v-slot:item="{ props: itemProps, item }">
                <v-list-item v-bind="itemProps" :subtitle="item.raw.email" />
              </template>
            </v-autocomplete>

            <MpFormGrid v-else :cols="2" class="mt-2 mb-4">
              <v-text-field v-model="customer" label="Full name *" hide-details class="mp-form-grid__full" />
              <v-text-field v-model="email" label="Email" type="email" hide-details />
              <v-text-field v-model="phone" label="Phone" hide-details />
            </MpFormGrid>

            <v-select
              v-model="salesChannel"
              :items="channelOptions"
              label="Sales channel *"
              hide-details
              class="mb-4 cdo-channel"
            />

            <v-divider class="mb-4" />
            <div class="cdo-info-grid mb-2">
              <div v-for="cell in infoGrid" :key="cell.label">
                <div class="text-caption text-medium-emphasis">{{ cell.label }}</div>
                <div class="text-body-2 font-weight-medium">{{ cell.value }}</div>
              </div>
            </div>

            <v-divider class="my-4" />
            <div class="cdo-address-row">
              <div v-for="kind in (['shipping', 'billing'] as const)" :key="kind" class="flex-grow-1">
                <div class="d-flex align-center justify-space-between mb-1">
                  <span class="cdo-label">{{ kind === 'shipping' ? 'Shipping Address' : 'Billing Address' }}</span>
                  <v-btn
                    variant="text"
                    size="small"
                    class="text-none"
                    :prepend-icon="(kind === 'shipping' ? shippingAddress : billingAddress) ? 'pencil' : 'plus'"
                    @click="openAddressDrawer(kind)"
                  >
                    {{ (kind === 'shipping' ? shippingAddress : billingAddress) ? 'Edit' : 'Add Address' }}
                  </v-btn>
                </div>
                <template v-if="kind === 'shipping' ? shippingAddress : billingAddress">
                  <div class="text-body-2 cdo-address">
                    <div class="font-weight-medium">{{ (kind === 'shipping' ? shippingAddress : billingAddress)!.name }}</div>
                    <div>{{ (kind === 'shipping' ? shippingAddress : billingAddress)!.line1 }}</div>
                    <div>{{ (kind === 'shipping' ? shippingAddress : billingAddress)!.city }}, {{ (kind === 'shipping' ? shippingAddress : billingAddress)!.region }} {{ (kind === 'shipping' ? shippingAddress : billingAddress)!.postalCode }}</div>
                  </div>
                </template>
                <div v-else class="text-body-2 text-medium-emphasis">No address added.</div>
              </div>
            </div>
          </v-card>

          <!-- Order lines -->
          <v-card flat border rounded="lg" class="pa-6">
            <MpSectionHeader title="Order Lines">
              <template #actions>
                <v-btn variant="text" size="small" class="text-none" prepend-icon="plus" @click="addCustomItem">Add Custom Item</v-btn>
              </template>
            </MpSectionHeader>

            <v-autocomplete
              :model-value="productSearch"
              :items="products"
              item-title="name"
              return-object
              label="Search existing products by name or SKU"
              prepend-inner-icon="search"
              clearable
              hide-details
              class="mt-2 mb-4"
              @update:model-value="addProduct"
            >
              <template v-slot:item="{ props: itemProps, item }">
                <v-list-item v-bind="itemProps" :subtitle="`${item.raw.sku} · $${item.raw.price} · ${item.raw.inventory} in stock`" />
              </template>
            </v-autocomplete>

            <div v-if="lineItems.length === 0" class="text-body-2 text-medium-emphasis text-center pa-6 rounded-lg cdo-empty">
              No items yet — search the catalog above or add a custom item.
            </div>

            <div v-else class="d-flex flex-column gap-3">
              <div v-for="(li, index) in lineItems" :key="li.id" class="cdo-line d-flex align-center gap-3">
                <v-avatar color="surface-variant" variant="flat" size="36" rounded="lg" class="flex-shrink-0">
                  <v-icon size="18" color="primary">{{ li.custom ? 'pencil-ruler' : 'package' }}</v-icon>
                </v-avatar>

                <template v-if="li.custom">
                  <v-text-field v-model="li.name" label="Item name *" hide-details class="cdo-line-grow" />
                  <v-text-field v-model.number="li.price" label="Price" prefix="$" type="number" hide-details class="cdo-price" />
                </template>
                <template v-else>
                  <div class="cdo-line-grow min-width-0">
                    <div class="text-body-2 font-weight-medium text-truncate">{{ li.name }}</div>
                    <div class="text-caption text-medium-emphasis">{{ li.sku }} · ${{ li.price.toFixed(2) }} each</div>
                  </div>
                </template>

                <div class="d-flex align-center gap-1 flex-shrink-0">
                  <v-btn icon variant="text" size="x-small" aria-label="Decrease quantity" @click="li.qty > 1 ? li.qty-- : removeLine(index)">
                    <v-icon>minus</v-icon>
                    <v-tooltip activator="parent" location="top">Decrease quantity</v-tooltip>
                  </v-btn>
                  <span class="text-body-2 font-weight-bold text-center cdo-qty">{{ li.qty }}</span>
                  <v-btn icon variant="text" size="x-small" aria-label="Increase quantity" @click="li.qty++">
                    <v-icon>plus</v-icon>
                    <v-tooltip activator="parent" location="top">Increase quantity</v-tooltip>
                  </v-btn>
                </div>
                <span class="font-weight-bold text-body-2 text-right flex-shrink-0 cdo-line-total">${{ (li.price * li.qty).toFixed(2) }}</span>
                <v-btn icon variant="text" size="x-small" color="error" aria-label="Remove item" class="flex-shrink-0" @click="removeLine(index)">
                  <v-icon>trash-2</v-icon>
                  <v-tooltip activator="parent" location="top">Remove item</v-tooltip>
                </v-btn>
              </div>
            </div>
          </v-card>

          <!-- Notes -->
          <v-card flat border rounded="lg" class="pa-6">
            <MpSectionHeader title="Notes" />
            <v-textarea v-model="notes" placeholder="Add an internal note for your team…" rows="2" auto-grow hide-details class="mt-2" />
          </v-card>
        </div>

        <!-- ═══ RIGHT (sticky) ═════════════════════════════════════ -->
        <div class="cdo-sidebar d-flex flex-column gap-4">
          <!-- Summary -->
          <v-card flat border rounded="lg" class="pa-5">
            <MpSectionHeader title="Summary" />
            <div class="d-flex flex-column gap-2 mt-2">
              <div class="d-flex justify-space-between text-body-2">
                <span class="text-medium-emphasis">Items ({{ validLineItems.length }})</span>
                <span>${{ subtotal.toFixed(2) }}</span>
              </div>

              <div class="d-flex gap-2 align-center my-1">
                <v-select v-model="discount.type" :items="['None', 'Percentage', 'Fixed']" label="Discount" hide-details class="cdo-discount-type" />
                <v-text-field
                  v-if="discount.type !== 'None'"
                  v-model.number="discount.value"
                  :label="discount.type === 'Percentage' ? '%' : '$'"
                  type="number"
                  hide-details
                />
              </div>
              <div v-if="discountAmt > 0" class="d-flex justify-space-between text-body-2 text-success">
                <span>Discount</span><span>−${{ discountAmt.toFixed(2) }}</span>
              </div>

              <v-select v-model="shippingMethod" :items="shippingOptions" label="Shipping method" hide-details class="my-1" />
              <div class="d-flex justify-space-between text-body-2">
                <span class="text-medium-emphasis">Shipping</span>
                <span>{{ shippingCost === 0 ? 'Free' : `$${shippingCost.toFixed(2)}` }}</span>
              </div>

              <v-divider class="my-2" />
              <div class="d-flex justify-space-between text-body-1 font-weight-bold">
                <span>Total</span><span class="text-primary">${{ total.toFixed(2) }}</span>
              </div>
            </div>
          </v-card>

          <!-- Conversion checklist -->
          <v-card flat border rounded="lg" class="pa-5">
            <MpSectionHeader title="Ready to Convert?" />
            <div class="d-flex flex-column gap-2 mt-2">
              <div v-for="item in checklist" :key="item.label" class="d-flex align-center gap-2">
                <v-icon :color="item.done ? 'success' : undefined" :class="{ 'text-medium-emphasis': !item.done }" size="16">{{ item.done ? 'circle-check' : 'circle-dashed' }}</v-icon>
                <span class="text-body-2" :class="item.done ? '' : 'text-medium-emphasis'">{{ item.label }}</span>
              </div>
            </div>
            <div class="text-caption text-medium-emphasis mt-3">
              Complete all four to mark this draft as paid or send a payment link.
            </div>
          </v-card>

          <!-- Actions -->
          <div class="d-flex flex-column gap-2">
            <v-btn color="primary" variant="flat" class="text-none" prepend-icon="badge-check" :disabled="!canConvert" @click="markAsPaid">Mark as Paid</v-btn>
            <v-btn color="primary" variant="tonal" class="text-none" prepend-icon="link" :disabled="!canConvert" @click="generatePaymentLink">Generate Payment Link</v-btn>
            <v-btn variant="flat" color="surface" class="text-none" prepend-icon="save" :disabled="!canSave" @click="saveDraft">{{ isEdit ? 'Save Changes' : 'Save Draft' }}</v-btn>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Address drawer ──────────────────────────────────────────── -->
    <MpDrawerWrapper v-model="addressDrawer" :title="addressKind === 'shipping' ? 'Shipping Address' : 'Billing Address'" size="sm">
      <MpFormGrid :cols="2">
        <v-text-field v-model="addressForm.name" label="Full name *" :error-messages="addressErrors.name" class="mp-form-grid__full" />
        <v-text-field v-model="addressForm.line1" label="Address *" :error-messages="addressErrors.line1" class="mp-form-grid__full" />
        <v-text-field v-model="addressForm.city" label="City *" :error-messages="addressErrors.city" />
        <v-text-field v-model="addressForm.region" :label="regionRequired(addressForm.country) ? 'State / Region *' : 'State / Region'" :error-messages="addressErrors.region" />
        <v-text-field v-model="addressForm.postalCode" label="Postal code *" :error-messages="addressErrors.postalCode" />
        <v-text-field v-model="addressForm.country" label="Country *" :error-messages="addressErrors.country" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="addressDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveAddress">Save Address</v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- ── Payment link dialog ─────────────────────────────────────── -->
    <MpDialog v-model="paymentLinkDialog" size="sm" persistent title="Payment link generated">
      <template #lead>
        <v-icon color="success" size="20">circle-check</v-icon>
      </template>

      <div class="text-body-2 text-medium-emphasis">
        The draft is marked <strong>Invoice Sent</strong>. Share this link with {{ customer || 'the customer' }} to collect payment.
      </div>
      <v-text-field :model-value="paymentLink" readonly class="mp-field-readonly" hide-details append-inner-icon="copy" @click:append-inner="copyPaymentLink" />

      <template #footer>
        <v-btn variant="text" class="text-none" @click="copyPaymentLink">Copy Link</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="closePaymentLink">Done</v-btn>
      </template>
    </MpDialog>

    <!-- ── Leave confirmation ──────────────────────────────────────── -->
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

<style scoped lang="scss">
.cdo-border-b {
  border-bottom: 1px solid var(--border-subtle);
}

.cdo-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--mp-layout-inboxRailPanelWidth);
  gap: var(--mp-space-20);
  align-items: start;
  max-width: var(--mp-layout-contentMaxWidth);
  margin: 0 auto;
}

.cdo-sidebar {
  position: sticky;
  top: 0;
}

.cdo-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(var(--mp-space-80) * 2), 1fr));
  gap: var(--mp-space-12) var(--mp-space-20);
}

.cdo-address-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-24);
}

/* Side by side while each address keeps its label and button on one line. */
.cdo-address-row > * {
  flex-basis: calc(3 * var(--mp-space-80));
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .cdo-layout {
    grid-template-columns: 1fr;
  }
  .cdo-sidebar {
    position: static;
  }
}

/* Sub-labels inside a card: the shared label size, not a heading utility. */
.cdo-label {
  font-size: var(--mp-text-label-fontSize);
  font-weight: var(--mp-text-label-fontWeight);
}
.cdo-address { line-height: var(--mp-lineHeight-normal); }

.cdo-empty { background: var(--surface-secondary); }

/* The row wraps: at phone width the name keeps a readable basis and the stepper, total and remove
   drop to a second line, instead of the name collapsing to 0 and Remove sliding past the card. */
.cdo-line {
  flex-wrap: wrap;
  padding: var(--mp-space-10) var(--mp-space-12);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
}
.cdo-line-grow { flex: 1 1 calc(var(--mp-space-80) + var(--mp-space-64)); min-width: 0; }

/* Control widths — token sums until a field-width ramp exists. */
.cdo-channel { max-width: var(--mp-component-toolbar-searchWidth); }
.cdo-price { max-width: calc(var(--mp-space-80) + var(--mp-space-40)); }
.cdo-discount-type { max-width: calc(var(--mp-space-80) + var(--mp-space-48)); }
.cdo-qty { min-width: var(--mp-space-24); font-variant-numeric: tabular-nums; }
.cdo-line-total { min-width: var(--mp-space-80); margin-inline-start: auto; font-variant-numeric: tabular-nums; }
/* The 80px column keeps totals aligned down the desktop list; on a phone it sizes to its text so the
   stepper, total and remove share one line instead of Remove dropping to a third. */
@media (max-width: $mp-layout-breakpointCompact) {
  .cdo-line-total { min-width: 0; }
}
</style>
