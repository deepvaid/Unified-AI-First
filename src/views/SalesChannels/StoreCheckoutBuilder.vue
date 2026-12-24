<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import CheckoutBuilderInspector from '@/components/saleschannels/CheckoutBuilderInspector.vue'
import { useToast } from '@/composables/useToast'
import { money } from '@/maropay/money'
import { MAROPAY_STORE_ROUTE } from '@/maropay/readiness'
import { storefrontOffer } from '@/maropay/storefront'
import { useCheckoutSettingsStore } from '@/stores/useCheckoutSettings'
import { useDemoStores } from '@/stores/useDemoStores'
import { useMaropayStore } from '@/stores/useMaropay'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { DELIVERY_OPTIONS, inOrder, moved, noMethodShows, switched } from '@/storefront/checkoutSettings'
import type { CheckoutLayout, CheckoutSettings, DeliveryOption } from '@/storefront/checkoutSettings'
import { orderFromMove } from '@/storefront/paymentOrder'
import { keepArrowFocus } from '@/utils/arrowFocus'
import { BUILDER_PREVIEW } from '@/views/Storefront/storefrontCheckoutSettings'

// A web store's checkout builder (Store › Payments › Checkout builder), the prototype of
// UAT's: Layout (one step or three) and Layers on the left, the store's own checkout in
// the middle at desktop, tablet or phone width, and the picked layer's settings on the
// right. The preview is the real checkout (an iframe of the store's /checkout with
// `?preview=builder`): it reads the draft as it is changed, on a sample order, and shows
// the picked layer outlined; a click on the checkout picks its layer here. "Preview as"
// shows it to a guest or to the store's sample account, with its saved addresses.
// Changes are kept as a draft in this browser; Publish gives them to shoppers, and
// Discard puts the draft back to what shoppers have.

const route = useRoute()
const router = useRouter()
const toast = useToast()
const salesChannels = useSalesChannelsStore()
const maropay = useMaropayStore()
const checkoutSettings = useCheckoutSettingsStore()

const accountId = computed(() => String(route.params.accountId ?? '2000290'))
const channelId = computed(() => String(route.params.channelId ?? ''))
const channel = computed(() => salesChannels.getChannel(accountId.value, channelId.value))
const isWebStore = computed(() => channel.value?.type === 'web_store')
watch(channelId, (id) => { if (id) checkoutSettings.attach(id) }, { immediate: true })

const draft = computed(() => checkoutSettings.draft(channelId.value))
const dirty = computed(() => checkoutSettings.isDirty(channelId.value))
function edit(change: (d: CheckoutSettings) => void): void {
  checkoutSettings.edit(channelId.value, change)
}
const threeSteps = computed(() => draft.value.layout === 'three-step')

const paymentsRoute = computed(() => ({ name: 'StorePayments', params: { accountId: accountId.value, channelId: channelId.value } }))
const maropayRoute = computed(() => ({ name: MAROPAY_STORE_ROUTE, params: { accountId: accountId.value, channelId: channelId.value } }))

// ── What the store offers ────────────────────────────────────────────
// The express and payment methods come from the store's payment set-up (Maropay and the
// store's own providers); the builder only orders them and says which show.
const offer = computed(() => storefrontOffer(maropay.state, channelId.value, money(10000, channel.value?.webStore?.currency ?? 'USD')))
const expressMethods = computed(() => {
  const all = offer.value.express.map((m) => ({ id: m.id, label: m.label }))
  return inOrder(all.map((m) => m.id), draft.value.express.order).map((id) => all.find((m) => m.id === id)!)
})
/** The store charges for a delivery method (express); a demo store promises free delivery on every order. */
const pricedDelivery = computed(() => useDemoStores().snapshotOf(channelId.value)?.checkout.expressDelivery !== false)
/** The store's own order of its payment methods, from its Payments page. */
const ownPaymentOrder = computed(() => offer.value.methods.map((m) => m.id))
const paymentMethods = computed(() => {
  const all = offer.value.methods.map((m) => ({ id: m.id, label: m.label, provider: m.providerLabel }))
  return inOrder(ownPaymentOrder.value, draft.value.payment.order).map((id) => all.find((m) => m.id === id)!)
})

// ── Layers ───────────────────────────────────────────────────────────
interface Layer {
  id: string
  label: string
  icon: string
  /** Whether it shows (its eye); absent for a part that always shows. */
  shown?: boolean
  /** Only on a checkout with three steps (the Continue buttons, the progress bar). */
  stepsOnly?: boolean
  /** Its children are in an order the merchant sets here. */
  ordered?: 'express' | 'payment' | 'options'
  children?: Layer[]
  /** Said in place of children when there are none to show. */
  empty?: string
}

const OPTION_LAYERS: Record<DeliveryOption, { label: string; icon: string }> = {
  signature: { label: 'Signature box', icon: 'pen-line' },
  'purchase-order': { label: 'PO number', icon: 'hash' },
  instructions: { label: 'Delivery instructions', icon: 'message-square-text' },
}

const layers = computed<Layer[]>(() => {
  const d = draft.value
  return [
    { id: 'background', label: 'Background', icon: 'palette' },
    { id: 'header', label: 'Header', icon: 'panel-top', shown: d.header.visible },
    {
      id: 'express', label: 'Express checkout', icon: 'zap', shown: d.express.visible, ordered: 'express',
      children: expressMethods.value.map((m) => ({ id: `express:${m.id}`, label: m.label, icon: 'wallet', shown: !d.express.off.includes(m.id) })),
      empty: 'No express methods offered',
    },
    { id: 'progress', label: 'Progress bar', icon: 'list-ordered', shown: d.progress.visible, stepsOnly: true },
    {
      id: 'customer', label: 'Customer details', icon: 'user-round',
      children: [
        { id: 'sign-in', label: 'Sign-in button', icon: 'log-in' },
        { id: 'email', label: 'Email', icon: 'mail' },
        { id: 'newsletter', label: 'Newsletter', icon: 'newspaper', shown: d.customer.newsletter.visible },
        { id: 'addresses', label: 'Addresses', icon: 'map-pin' },
        { id: 'customer-continue', label: 'Continue button', icon: 'arrow-right', stepsOnly: true },
      ],
    },
    {
      id: 'delivery', label: 'Delivery methods', icon: 'truck',
      children: [
        { id: 'delivery-list', label: 'Delivery methods', icon: 'list' },
        { id: 'delivery-continue', label: 'Continue button', icon: 'arrow-right', stepsOnly: true },
      ],
    },
    {
      id: 'options', label: 'Delivery options', icon: 'clipboard-list', ordered: 'options',
      children: d.options.order.map((id) => ({
        id, ...OPTION_LAYERS[id],
        shown: id === 'signature' ? d.options.signature.visible : id === 'purchase-order' ? d.options.purchaseOrder.visible : d.options.instructions.visible,
      })),
    },
    {
      id: 'payment', label: 'Payment methods', icon: 'credit-card', ordered: 'payment',
      children: paymentMethods.value.map((m) => ({ id: `payment:${m.id}`, label: m.label, icon: 'circle-dollar-sign', shown: !d.payment.off.includes(m.id) })),
      empty: 'No payment methods yet',
    },
    { id: 'summary', label: 'Order summary', icon: 'receipt-text' },
  ]
})

function findLayer(id: string): { layer: Layer; parent: Layer | null } | null {
  for (const layer of layers.value) {
    if (layer.id === id) return { layer, parent: null }
    const child = layer.children?.find((c) => c.id === id)
    if (child) return { layer: child, parent: layer }
  }
  return null
}

const selectedId = ref<string | null>(null)
const selected = computed(() => (selectedId.value ? findLayer(selectedId.value)?.layer ?? null : null))
const expanded = ref<Set<string>>(new Set())
const layoutOpen = ref(true)

function toggleExpanded(id: string): void {
  const next = new Set(expanded.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expanded.value = next
}

function select(id: string | null): void {
  selectedId.value = id
  const parent = id ? findLayer(id)?.parent : null
  if (parent && !expanded.value.has(parent.id)) toggleExpanded(parent.id)
}

// The settings are a long way from the layers for a keyboard: opening a layer goes to its
// settings, and closing them comes back to it. A layer picked on the preview leaves it be.
const inspector = ref<InstanceType<typeof CheckoutBuilderInspector> | null>(null)
async function openLayer(id: string): Promise<void> {
  select(id)
  await nextTick()
  inspector.value?.focusHeading()
}
async function closeLayer(): Promise<void> {
  const id = selectedId.value
  select(null)
  await nextTick()
  if (id) focusLayer(id)
}
function focusLayer(id: string): void {
  document.querySelector<HTMLElement>(`[data-layer="${CSS.escape(id)}"]`)?.focus()
}

function setShown(id: string, on: boolean): void {
  edit((d) => {
    if (id === 'header') d.header.visible = on
    else if (id === 'express') d.express.visible = on
    else if (id === 'progress') d.progress.visible = on
    else if (id === 'newsletter') d.customer.newsletter.visible = on
    else if (id === 'signature') d.options.signature.visible = on
    else if (id === 'purchase-order') d.options.purchaseOrder.visible = on
    else if (id === 'instructions') d.options.instructions.visible = on
    else if (id.startsWith('express:')) d.express.off = switched(d.express.off, id.slice(8), on)
    else if (id.startsWith('payment:')) d.payment.off = switched(d.payment.off, id.slice(8), on)
  })
}

function move(parent: Layer, child: Layer, by: -1 | 1): void {
  edit((d) => {
    if (parent.ordered === 'options') d.options.order = moved(DELIVERY_OPTIONS, d.options.order, child.id as DeliveryOption, by)
    else if (parent.ordered === 'express') d.express.order = moved(expressMethods.value.map((m) => m.id), d.express.order, child.id.slice(8), by)
    else if (parent.ordered === 'payment') d.payment.order = orderFromMove(ownPaymentOrder.value, d.payment.order, child.id.slice(8), by)
  })
}

function setLayout(layout: CheckoutLayout): void {
  edit((d) => { d.layout = layout })
}

const LAYOUTS: Array<{ value: CheckoutLayout; title: string; icon: string; points: string[] }> = [
  { value: 'one-step', title: 'One step', icon: 'layout-panel-left', points: ['Everything on one page', 'Fastest to finish', 'Works with autofill'] },
  { value: 'three-step', title: 'Three steps', icon: 'list-ordered', points: ['Customer details, delivery, payment', 'Less to take in at once', 'Suits a phone'] },
]

// ── Preview ──────────────────────────────────────────────────────────
type Device = 'desktop' | 'tablet' | 'mobile'
const device = ref<Device>('desktop')
const DEVICE_WIDTHS: Record<Device, number> = { desktop: 1180, tablet: 820, mobile: 400 }
const deviceItems = [
  { value: 'desktop', icon: 'monitor', label: 'Desktop preview', tooltip: 'Desktop' },
  { value: 'tablet', icon: 'tablet', label: 'Tablet preview', tooltip: 'Tablet' },
  { value: 'mobile', icon: 'smartphone', label: 'Phone preview', tooltip: 'Phone' },
]
const previewAs = ref<'guest' | 'account'>('guest')
const previewAsItems = [
  { title: 'As a guest', value: 'guest' },
  { title: 'As the sample account', value: 'account' },
]
const frame = ref<HTMLIFrameElement | null>(null)
const frameSrc = computed(() => router.resolve({
  name: 'StorefrontCheckout',
  params: { accountId: accountId.value, channelId: channelId.value },
  query: { preview: BUILDER_PREVIEW, ...(previewAs.value === 'account' ? { as: 'account' } : {}) },
}).href)
/** The live checkout, for a look outside the builder. */
const checkoutHref = computed(() => router.resolve({ name: 'StorefrontCheckout', params: { accountId: accountId.value, channelId: channelId.value } }).href)

/** Tells the preview which layer is picked, so it can outline it. */
function sendSelection(): void {
  const id = selectedId.value
  frame.value?.contentWindow?.postMessage(
    { type: 'checkout-builder:select', part: id, label: selected.value?.label ?? '' },
    window.location.origin,
  )
}
watch(selectedId, sendSelection)
watch(threeSteps, () => nextTick(sendSelection))

function onFrameMessage(event: MessageEvent): void {
  if (event.origin !== window.location.origin || event.source !== frame.value?.contentWindow) return
  const data = event.data as { type?: string; part?: string; as?: string } | null
  if (data?.type === 'checkout-builder:ready') sendSelection()
  else if (data?.type === 'checkout-builder:as' && data.as === 'account') previewAs.value = 'account'
  else if (data?.type === 'checkout-builder:pick' && data.part) {
    // The terms box belongs to the Payment methods layer.
    const part = data.part === 'payment:terms' ? 'payment' : data.part
    if (findLayer(part)) select(part)
  }
}
onMounted(() => window.addEventListener('message', onFrameMessage))
onBeforeUnmount(() => window.removeEventListener('message', onFrameMessage))

// ── Publish ──────────────────────────────────────────────────────────
const publishDialog = ref(false)
const discardDialog = ref(false)
const publishWarnings = computed(() => (noMethodShows(paymentMethods.value, draft.value.payment)
  ? ['Every payment method is switched off, so shoppers can’t pay by filling in the checkout.']
  : undefined))
/** Publish and Discard switch themselves off, so the keyboard goes on from the layers. */
function focusLayers(): void {
  void nextTick(() => focusLayer(selectedId.value ?? layers.value[0]!.id))
}
function publish(): void {
  checkoutSettings.publish(channelId.value)
  publishDialog.value = false
  focusLayers()
  toast.success(`Shoppers now get the new checkout on ${channel.value?.name ?? 'the store'}.`, { title: 'Checkout published' })
}
function discard(): void {
  checkoutSettings.discard(channelId.value)
  discardDialog.value = false
  focusLayers()
  toast.success('The checkout is back to what shoppers have.')
}
</script>

<template>
  <div v-if="!channel || !isWebStore" class="cb-missing d-flex align-center justify-center">
    <MpEmptyState
      emphasis="prominent"
      illustration="not-found"
      :title="channel ? 'No checkout for this channel' : 'Sales channel not found'"
      :description="channel ? 'Only a web store has a checkout to build.' : 'This sales channel doesn’t exist or was removed.'"
      :action-label="channel ? 'Back to the store' : 'Back to sales channels'"
      action-icon="arrow-left"
      :heading-level="1"
      @action="router.push(channel ? { name: 'SalesChannelDetail', params: { accountId, channelId } } : { name: 'SalesChannels', params: { accountId } })"
    />
  </div>

  <MpBuilderShell
    v-else
    title="Checkout"
    :subtitle="channel.name"
    :back-to="paymentsRoute"
    :back-label="`Back to ${channel.name} payments`"
    :dirty="dirty"
    persistence-mode="live"
    :left-width="280"
    :right-width="340"
  >
    <template #toolbar-center>
      <MpSegmentedControl
        :model-value="device"
        size="sm"
        ariaLabel="Preview size"
        :items="deviceItems"
        @update:model-value="(v) => { if (v) device = v as Device }"
      />
      <!-- Builder toolbar control: no message to show, so no reserved height. -->
      <v-select v-model="previewAs" :items="previewAsItems" density="compact" hide-details class="cb-preview-as" aria-label="Preview the checkout" />
    </template>

    <template #actions>
      <v-btn variant="text" size="small" icon="external-link" :href="checkoutHref" target="_blank" rel="noopener" aria-label="Open the live checkout in a new tab" />
      <v-btn variant="outlined" size="small" :disabled="!dirty" @click="discardDialog = true">Discard</v-btn>
      <v-btn color="primary" variant="flat" size="small" :prepend-icon="dirty ? 'rocket' : 'circle-check'" :disabled="!dirty" @click="publishDialog = true">
        {{ dirty ? 'Publish' : 'Published' }}
      </v-btn>
    </template>

    <template #left>
      <nav class="cb-layers h-100 overflow-y-auto pa-3" aria-label="Checkout layers">
        <h2 class="cb-layers__heading">Layout</h2>
        <div class="cb-row" :class="{ 'cb-row--open': layoutOpen }">
          <v-btn
            :icon="layoutOpen ? 'chevron-down' : 'chevron-right'"
            variant="text"
            size="small"
            density="comfortable"
            :aria-expanded="layoutOpen"
            aria-controls="cb-layouts"
            aria-label="Checkout layout choices"
            @click="layoutOpen = !layoutOpen"
          />
          <button type="button" class="cb-row__main" :aria-expanded="layoutOpen" aria-controls="cb-layouts" @click="layoutOpen = !layoutOpen">
            <v-icon size="16" aria-hidden="true">layout-template</v-icon>
            <span class="text-truncate">Checkout layout</span>
            <span class="cb-row__tag">{{ threeSteps ? 'Three steps' : 'One step' }}</span>
          </button>
        </div>
        <div v-show="layoutOpen" id="cb-layouts" class="cb-layouts" role="group" aria-label="Checkout layout">
          <MpOptionCard
            v-for="l in LAYOUTS"
            :key="l.value"
            :selected="draft.layout === l.value"
            :title="l.title"
            :icon="l.icon"
            @click="setLayout(l.value)"
          >
            <ul class="cb-layouts__points">
              <li v-for="p in l.points" :key="p">{{ p }}</li>
            </ul>
          </MpOptionCard>
        </div>

        <h2 class="cb-layers__heading">Layers</h2>
        <ul class="cb-tree">
          <li v-for="layer in layers" :key="layer.id">
            <div
              class="cb-row"
              :class="{
                'cb-row--selected': selectedId === layer.id,
                'cb-row--hidden': layer.shown === false || (layer.stepsOnly && !threeSteps),
              }"
            >
              <v-btn
                v-if="layer.children"
                :icon="expanded.has(layer.id) ? 'chevron-down' : 'chevron-right'"
                variant="text"
                size="small"
                density="comfortable"
                :aria-expanded="expanded.has(layer.id)"
                :aria-label="expanded.has(layer.id) ? `Collapse ${layer.label}` : `Expand ${layer.label}`"
                @click="toggleExpanded(layer.id)"
              />
              <span v-else class="cb-row__spacer" aria-hidden="true"></span>
              <button type="button" class="cb-row__main" :data-layer="layer.id" :aria-current="selectedId === layer.id ? 'true' : undefined" @click="openLayer(layer.id)">
                <v-icon size="16" aria-hidden="true">{{ layer.icon }}</v-icon>
                <span class="text-truncate">{{ layer.label }}</span>
                <span v-if="layer.stepsOnly && !threeSteps" class="cb-row__tag">3 steps</span>
              </button>
              <v-btn
                v-if="layer.shown !== undefined"
                :icon="layer.shown ? 'eye' : 'eye-off'"
                variant="text"
                size="small"
                density="comfortable"
                :aria-pressed="!layer.shown"
                :aria-label="layer.shown ? `Hide ${layer.label}` : `Show ${layer.label}`"
                @click="setShown(layer.id, !layer.shown)"
              />
            </div>
            <ul v-if="layer.children && expanded.has(layer.id)" class="cb-tree cb-tree--children">
              <li v-if="!layer.children.length" class="cb-row__empty text-caption text-medium-emphasis">{{ layer.empty }}</li>
              <li v-for="(child, i) in layer.children" :key="child.id">
                <div
                  class="cb-row cb-row--child"
                  :class="{
                    'cb-row--selected': selectedId === child.id,
                    'cb-row--hidden': child.shown === false || (child.stepsOnly && !threeSteps),
                  }"
                >
                  <button type="button" class="cb-row__main" :data-layer="child.id" :aria-current="selectedId === child.id ? 'true' : undefined" @click="openLayer(child.id)">
                    <v-icon size="16" aria-hidden="true">{{ child.icon }}</v-icon>
                    <span class="text-truncate">{{ child.label }}</span>
                    <span v-if="child.stepsOnly && !threeSteps" class="cb-row__tag">3 steps</span>
                  </button>
                  <template v-if="layer.ordered">
                    <v-btn icon="chevron-up" variant="text" size="small" density="comfortable" :disabled="i === 0" :aria-label="`Move ${child.label} up`" @click="move(layer, child, -1); keepArrowFocus($event)" />
                    <v-btn icon="chevron-down" variant="text" size="small" density="comfortable" :disabled="i === layer.children.length - 1" :aria-label="`Move ${child.label} down`" @click="move(layer, child, 1); keepArrowFocus($event)" />
                  </template>
                  <v-btn
                    v-if="child.shown !== undefined"
                    :icon="child.shown ? 'eye' : 'eye-off'"
                    variant="text"
                    size="small"
                    density="comfortable"
                    :aria-pressed="!child.shown"
                    :aria-label="child.shown ? `Hide ${child.label}` : `Show ${child.label}`"
                    @click="setShown(child.id, !child.shown)"
                  />
                </div>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
    </template>

    <div class="cb-stage">
      <div class="cb-stage__frame" :style="{ width: `min(${DEVICE_WIDTHS[device]}px, 100%)` }">
        <iframe
          ref="frame"
          :key="frameSrc"
          :src="frameSrc"
          class="cb-stage__iframe"
          :title="`Preview of ${channel.name}’s checkout`"
        ></iframe>
      </div>
    </div>

    <template v-if="selected" #right>
      <CheckoutBuilderInspector
        ref="inspector"
        :channel-id="channelId"
        :part="selected.id"
        :label="selected.label"
        :express="expressMethods"
        :payment="paymentMethods"
        :own-payment-order="ownPaymentOrder"
        :payments-to="maropayRoute"
        :three-steps="threeSteps"
        :priced-delivery="pricedDelivery"
        @close="closeLayer"
        @select="openLayer"
        @preview-account="previewAs = 'account'"
      />
    </template>
  </MpBuilderShell>

  <MpConfirmDialog
    v-model="publishDialog"
    title="Publish the checkout?"
    :message="`Shoppers on ${channel?.name ?? 'the store'} get these changes straight away.`"
    :consequences="publishWarnings"
    confirm-label="Publish"
    @confirm="publish"
  />
  <MpConfirmDialog
    v-model="discardDialog"
    title="Discard your changes?"
    message="The checkout goes back to what shoppers have now. This can’t be undone."
    confirm-label="Discard"
    cancel-label="Keep editing"
    danger
    @confirm="discard"
  />
</template>

<style scoped>
.cb-missing {
  min-height: 60vh;
}

.cb-preview-as {
  width: calc(var(--mp-space-80) * 2 + var(--mp-space-64));
  flex: none;
}

.cb-layers__heading {
  margin: var(--mp-space-8) 0 var(--mp-space-8) var(--mp-space-8);
  font-size: var(--mp-fontSize-12);
  font-weight: 600;
  color: var(--text-secondary);
}

.cb-layers__heading:not(:first-child) {
  margin-top: var(--mp-space-20);
}

.cb-tree {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.cb-tree--children {
  margin: var(--mp-space-2) 0 var(--mp-space-4) var(--mp-space-28);
}

.cb-row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-2);
  min-height: var(--mp-component-listItem-minHeight);
  padding-inline: var(--mp-space-2);
  border-radius: var(--mp-component-nav-itemRadius);
  color: var(--on-surface);
}

.cb-row:hover {
  background: var(--surface-secondary);
}

.cb-row--selected,
.cb-row--selected:hover {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.cb-row--child {
  padding-inline-start: var(--mp-space-8);
}

.cb-row__spacer {
  width: var(--mp-space-28);
  flex: none;
}

.cb-row__main {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--mp-space-8);
  min-width: 0;
  min-height: var(--mp-component-listItem-minHeight);
  padding: 0 var(--mp-space-4);
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--mp-fontSize-14);
  text-align: start;
  cursor: pointer;
}

.cb-row__main:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
  border-radius: var(--mp-component-nav-itemRadius);
}

/* A part that doesn't show now: hidden by its eye, or one only three steps have. */
.cb-row--hidden .cb-row__main {
  color: var(--text-muted);
}

.cb-row__tag {
  margin-inline-start: auto;
  flex: none;
  font-size: var(--mp-fontSize-12);
  color: var(--text-muted);
}

.cb-row--selected .cb-row__tag {
  color: inherit;
}

.cb-row__empty {
  padding: var(--mp-space-8) var(--mp-space-12);
}

.cb-layouts {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  margin: var(--mp-space-8) 0 0;
}

.cb-layouts__points {
  margin: 0;
  padding-inline-start: var(--mp-space-16);
  font-size: var(--mp-fontSize-13);
  color: var(--text-secondary);
}

.cb-stage {
  display: flex;
  justify-content: center;
  height: 100%;
  padding: var(--mp-space-24);
  background: var(--surface-canvas);
  overflow: hidden;
}

.cb-stage__frame {
  height: 100%;
  transition: width 280ms ease;
  border-radius: var(--mp-component-card-radius);
  box-shadow: var(--mp-shadow-md);
  overflow: hidden;
}

.cb-stage__iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}
</style>
