<script setup lang="ts">
import { computed, ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useCheckoutSettingsStore } from '@/stores/useCheckoutSettings'
import { useStoreThemesStore } from '@/stores/useStoreThemes'
import { storefrontThemeVars } from '@/stores/themeBuilderData'
import {
  CHECKOUT_FONTS, DEFAULT_CHECKOUT, DELIVERY_OPTIONS, FREE_LABEL, NEWSLETTER_LABEL, SEARCH_FROM_CHOICES, cloneCheckout, lookWarnings, moved, noMethodShows, switched,
} from '@/storefront/checkoutSettings'
import { orderFromMove } from '@/storefront/paymentOrder'
import type { ButtonColours, CheckoutSettings, DeliveryOption } from '@/storefront/checkoutSettings'
import { keepArrowFocus } from '@/utils/arrowFocus'
import CheckoutColorField from './CheckoutColorField.vue'
import CheckoutImageField from './CheckoutImageField.vue'

/**
 * The checkout builder's settings panel for the layer picked in Layers
 * (StoreCheckoutBuilder): the fields of UAT's checkout builder for that part of the
 * checkout, and the saved-address settings MCB-12397 asked for under Addresses. Every
 * change goes to the store's draft at once, so the preview follows it; shoppers get it
 * after a Publish.
 */
const props = defineProps<{
  channelId: string
  /** The layer: a part of the checkout, or one method of a list ("payment:card"). */
  part: string
  label: string
  /** The express methods the store offers, in the merchant's order, switched off ones too. */
  express: Array<{ id: string; label: string }>
  /** The payment methods the store offers, likewise. */
  payment: Array<{ id: string; label: string; provider: string }>
  /** The ids of `payment` in the store's own order, from its Payments page. */
  ownPaymentOrder: string[]
  /** Where the store's payment methods are set up. */
  paymentsTo: RouteLocationRaw
  threeSteps: boolean
  /** The store has a delivery method that costs (express); false where every one is free. */
  pricedDelivery: boolean
}>()

const emit = defineEmits<{
  close: []
  /** Open another layer: a block of the section shown. */
  select: [part: string]
  /** Show the preview as the store's sample account. */
  previewAccount: []
}>()

// The builder moves the keyboard here when a layer is opened: the panel is a long way after the layers.
const heading = ref<HTMLElement | null>(null)
const focusHeading = () => heading.value?.focus()
defineExpose({ focusHeading })

const store = useCheckoutSettingsStore()
const draft = computed(() => store.draft(props.channelId))
function edit(change: (d: CheckoutSettings) => void): void {
  store.edit(props.channelId, change)
}

const method = computed(() => {
  const [list, id] = props.part.split(':')
  if (!id) return null
  const found = list === 'express' ? props.express.find((m) => m.id === id) : props.payment.find((m) => m.id === id)
  return found ? { list: list as 'express' | 'payment', ...found } : null
})
function methodOn(list: 'express' | 'payment', id: string): boolean {
  return !draft.value[list].off.includes(id)
}
function setMethod(list: 'express' | 'payment', id: string, on: boolean): void {
  edit((d) => { d[list].off = switched(d[list].off, id, on) })
}
function moveMethod(list: 'express' | 'payment', id: string, by: -1 | 1): void {
  edit((d) => {
    if (list === 'express') d.express.order = moved(props.express.map((m) => m.id), d.express.order, id, by)
    else d.payment.order = orderFromMove(props.ownPaymentOrder, d.payment.order, id, by)
  })
}

const OPTION_LABELS: Record<DeliveryOption, string> = { signature: 'Signature box', 'purchase-order': 'PO number', instructions: 'Delivery instructions' }
function moveOption(id: DeliveryOption, by: -1 | 1): void {
  edit((d) => { d.options.order = moved(DELIVERY_OPTIONS, d.options.order, id, by) })
}

// ── Background: the checkout's own look ─────────────────────────────
const fontItems = [{ title: 'Theme font', value: '' }, ...CHECKOUT_FONTS.map((f) => ({ title: f, value: f }))]
/** Text that would be hard to read, the theme's colours standing in for every one left empty. */
const themes = useStoreThemesStore()
const warnings = computed(() => lookWarnings(draft.value.look, storefrontThemeVars(themes.publishedThemeFor(props.channelId)?.styles)))
function setButton(which: 'primary' | 'secondary', key: keyof ButtonColours, value: string): void {
  edit((d) => { d.look[which][key] = value })
}
function resetLook(): void {
  edit((d) => { d.look = cloneCheckout(DEFAULT_CHECKOUT).look })
  // The button switches itself off.
  focusHeading()
}
const lookSet = computed(() => JSON.stringify(draft.value.look) !== JSON.stringify(DEFAULT_CHECKOUT.look))

const LOGO_POSITIONS = [
  { title: 'Header', value: 'banner' },
  { title: 'Order summary', value: 'summary' },
  { title: 'Top of the form', value: 'form' },
]
const ALIGNMENTS = [
  { value: 'start', icon: 'align-left', label: 'Left' },
  { value: 'center', icon: 'align-center', label: 'Centre' },
  { value: 'end', icon: 'align-right', label: 'Right' },
]
const SORTS = [
  { title: 'Lowest price first', value: 'low-to-high' },
  { title: 'Highest price first', value: 'high-to-low' },
  { title: 'As the store lists them', value: 'none' },
]
const TERMS = [
  { title: 'Off', value: 'off' },
  { title: 'Required to pay', value: 'required' },
]
const searchItems = SEARCH_FROM_CHOICES.map((n) => ({ title: `${n} saved addresses`, value: n }))

/** The blocks of a section, for the section's own panel. */
const BLOCKS: Record<string, Array<{ part: string; label: string; stepsOnly?: boolean }>> = {
  customer: [
    { part: 'sign-in', label: 'Sign-in button' },
    { part: 'email', label: 'Email' },
    { part: 'newsletter', label: 'Newsletter' },
    { part: 'addresses', label: 'Addresses' },
    { part: 'customer-continue', label: 'Continue button', stepsOnly: true },
  ],
  delivery: [
    { part: 'delivery-list', label: 'Delivery methods' },
    { part: 'delivery-continue', label: 'Continue button', stepsOnly: true },
  ],
}
</script>

<template>
  <div class="cb-inspector d-flex flex-column h-100">
    <div class="cb-inspector__head d-flex align-center ga-2 px-4">
      <h2 ref="heading" tabindex="-1" class="text-subtitle-1 font-weight-bold flex-grow-1 text-truncate ma-0">{{ label }}</h2>
      <v-btn icon="x" variant="text" size="small" :aria-label="`Close ${label} settings`" @click="emit('close')" />
    </div>

    <div class="cb-inspector__body flex-grow-1 overflow-y-auto pa-4">
      <!-- ── Background ───────────────────────────────────────── -->
      <MpFormGrid v-if="part === 'background'">
        <p class="text-body-2 text-medium-emphasis ma-0">The checkout’s own colours, pictures and fonts. Anything left empty is the store theme’s.</p>
        <MpFormSection title="Page" />
        <CheckoutColorField :model-value="draft.look.pageColor" label="Page colour" :warning="warnings.page" @update:model-value="(v) => edit((d) => { d.look.pageColor = v })" />
        <CheckoutImageField :model-value="draft.look.pageImage" label="Page picture" empty-text="No picture" :max-size="1400" @update:model-value="(v) => edit((d) => { d.look.pageImage = v })" />
        <MpFormSection title="Order summary" />
        <CheckoutColorField :model-value="draft.look.summaryColor" label="Summary colour" @update:model-value="(v) => edit((d) => { d.look.summaryColor = v })" />
        <CheckoutImageField :model-value="draft.look.summaryImage" label="Summary picture" empty-text="No picture" :max-size="800" @update:model-value="(v) => edit((d) => { d.look.summaryImage = v })" />
        <MpFormSection title="Text" />
        <v-select :model-value="draft.look.headingFont" :items="fontItems" label="Heading font" @update:model-value="(v: string) => edit((d) => { d.look.headingFont = v })" />
        <CheckoutColorField
          :model-value="draft.look.headingColor"
          label="Heading colour"
          :warning="warnings.heading"
          @update:model-value="(v) => edit((d) => { d.look.headingColor = v })"
        />
        <v-select :model-value="draft.look.bodyFont" :items="fontItems" label="Body font" @update:model-value="(v: string) => edit((d) => { d.look.bodyFont = v })" />
        <CheckoutColorField
          :model-value="draft.look.bodyColor"
          label="Body colour"
          :warning="warnings.body"
          @update:model-value="(v) => edit((d) => { d.look.bodyColor = v })"
        />
        <CheckoutColorField
          :model-value="draft.look.linkColor"
          label="Links and actions"
          :warning="warnings.link"
          @update:model-value="(v) => edit((d) => { d.look.linkColor = v })"
        />
        <template v-for="which in (['primary', 'secondary'] as const)" :key="which">
          <MpFormSection :title="which === 'primary' ? 'Primary button' : 'Secondary button'" />
          <CheckoutColorField :model-value="draft.look[which].fill" :label="`${which === 'primary' ? 'Primary' : 'Secondary'} fill`" @update:model-value="(v) => setButton(which, 'fill', v)" />
          <CheckoutColorField :model-value="draft.look[which].border" :label="`${which === 'primary' ? 'Primary' : 'Secondary'} border`" @update:model-value="(v) => setButton(which, 'border', v)" />
          <CheckoutColorField
            :model-value="draft.look[which].text"
            :label="`${which === 'primary' ? 'Primary' : 'Secondary'} text`"
            :warning="warnings[which]"
            @update:model-value="(v) => setButton(which, 'text', v)"
          />
        </template>
        <div>
          <v-btn variant="text" prepend-icon="rotate-ccw" :disabled="!lookSet" @click="resetLook">Use the theme’s look</v-btn>
        </div>
      </MpFormGrid>

      <!-- ── Header ───────────────────────────────────────────── -->
      <MpFormGrid v-else-if="part === 'header'">
        <v-switch :model-value="draft.header.visible" label="Show the header" @update:model-value="(v) => edit((d) => { d.header.visible = !!v })" />
        <v-switch :model-value="draft.header.favicon" label="Show an icon on the checkout’s tab" @update:model-value="(v) => edit((d) => { d.header.favicon = !!v })" />
        <CheckoutImageField
          v-if="draft.header.favicon"
          :model-value="draft.header.faviconImage"
          label="Tab icon"
          empty-text="The usual icon"
          hint="A square picture works best."
          :max-size="64"
          @update:model-value="(v) => edit((d) => { d.header.faviconImage = v })"
        />
        <MpFormSection title="Logo" />
        <v-switch :model-value="draft.header.logo" label="Show the logo" @update:model-value="(v) => edit((d) => { d.header.logo = !!v })" />
        <template v-if="draft.header.logo">
          <CheckoutImageField
            :model-value="draft.header.logoImage"
            label="Checkout logo"
            empty-text="The store’s wordmark"
            hint="Leave it empty to show the store’s name as the theme draws it."
            :max-size="400"
            @update:model-value="(v) => edit((d) => { d.header.logoImage = v })"
          />
          <v-select :model-value="draft.header.logoPosition" :items="LOGO_POSITIONS" label="Where it shows" @update:model-value="(v) => edit((d) => { d.header.logoPosition = v })" />
          <MpFormField label="Alignment">
            <MpSegmentedControl
              :model-value="draft.header.logoAlignment"
              :items="ALIGNMENTS"
              ariaLabel="Logo alignment"
              @update:model-value="(v) => v && edit((d) => { d.header.logoAlignment = v as CheckoutSettings['header']['logoAlignment'] })"
            />
          </MpFormField>
          <MpAlert v-if="draft.header.logoPosition === 'banner' && !draft.header.visible" tone="info" live="off">
            The header is hidden, so the logo doesn’t show. Show the header, or put the logo in the order summary.
          </MpAlert>
        </template>
      </MpFormGrid>

      <!-- ── Express checkout and payment methods ─────────────── -->
      <MpFormGrid v-else-if="part === 'express' || part === 'payment'">
        <v-switch
          v-if="part === 'express'"
          :model-value="draft.express.visible"
          label="Show express checkout"
          hint="On product pages, in the cart and at checkout. Hidden while terms or delivery instructions are required, as express skips them, and on a subscription or a trade order below its minimum."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.express.visible = !!v })"
        />
        <v-select
          v-else
          :model-value="draft.payment.terms"
          :items="TERMS"
          label="Terms and conditions"
          hint="Required: shoppers tick a box to agree to the store’s terms before they pay."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.payment.terms = v })"
        />
        <MpFormSection :title="part === 'express' ? 'Express methods' : 'Payment methods'" description="Their order on the checkout, and which show." />
        <MpAlert v-if="part === 'payment' && noMethodShows(payment, draft.payment)" tone="warning" title="No payment method shows">
          Shoppers can’t pay by filling in the checkout. Switch on at least one method.
        </MpAlert>
        <div v-if="(part === 'express' ? express : payment).length" class="cb-methods">
          <MpListRow
            v-for="(m, i) in (part === 'express' ? express : payment)"
            :key="m.id"
            :title="m.label"
            :subtitle="'provider' in m ? String(m.provider) : undefined"
            variant="divided"
          >
            <template #trailing>
              <div class="d-flex align-center ga-1">
                <v-btn icon="chevron-up" variant="text" size="small" density="comfortable" :disabled="i === 0" :aria-label="`Move ${m.label} up`" @click="moveMethod(part as 'express' | 'payment', m.id, -1); keepArrowFocus($event)" />
                <v-btn
                  icon="chevron-down"
                  variant="text"
                  size="small"
                  density="comfortable"
                  :disabled="i === (part === 'express' ? express : payment).length - 1"
                  :aria-label="`Move ${m.label} down`"
                  @click="moveMethod(part as 'express' | 'payment', m.id, 1); keepArrowFocus($event)"
                />
                <!-- hide-details: a toggle in a list row has no message to show. -->
                <v-switch
                  :model-value="methodOn(part as 'express' | 'payment', m.id)"
                  :aria-label="`Show ${m.label}`"
                  hide-details
                  density="compact"
                  @update:model-value="(v) => setMethod(part as 'express' | 'payment', m.id, !!v)"
                />
              </div>
            </template>
          </MpListRow>
        </div>
        <MpAlert v-else tone="info" live="off">
          {{ part === 'express' ? 'The store offers no express methods yet. Turn on express wallets for the store in Maropay.' : 'The store has no way to take payments yet. Connect a provider or activate Maropay.' }}
          <template #actions>
            <v-btn variant="text" size="small" :to="paymentsTo">Set up payments</v-btn>
          </template>
        </MpAlert>
      </MpFormGrid>

      <!-- ── One express or payment method ─────────────────────── -->
      <MpFormGrid v-else-if="method">
        <v-switch
          :model-value="methodOn(method.list, method.id)"
          :label="`Show ${method.label}`"
          @update:model-value="(v) => setMethod(method!.list, method!.id, !!v)"
        />
        <p class="text-body-2 text-medium-emphasis ma-0">
          The store offers it through its payment set-up. Hidden here, shoppers can’t choose it on the checkout.
        </p>
      </MpFormGrid>

      <!-- ── Progress bar ─────────────────────────────────────── -->
      <MpFormGrid v-else-if="part === 'progress'">
        <v-switch :model-value="draft.progress.visible" label="Show the progress bar" @update:model-value="(v) => edit((d) => { d.progress.visible = !!v })" />
        <MpAlert v-if="!threeSteps" tone="info" live="off">The progress bar shows when the checkout has three steps. Choose Three steps under Checkout layout.</MpAlert>
      </MpFormGrid>

      <!-- ── Sections with blocks ─────────────────────────────── -->
      <MpFormGrid v-else-if="part in BLOCKS">
        <p class="text-body-2 text-medium-emphasis ma-0">Choose a block to change it.</p>
        <div class="cb-methods">
          <MpListRow
            v-for="b in BLOCKS[part]"
            :key="b.part"
            :title="b.label"
            :subtitle="b.stepsOnly && !threeSteps ? 'Shows with three steps' : undefined"
            variant="divided"
            clickable
            @click="emit('select', b.part)"
          >
            <template #trailing><v-icon size="18" aria-hidden="true">chevron-right</v-icon></template>
          </MpListRow>
        </div>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'sign-in'">
        <p class="text-body-2 text-medium-emphasis ma-0">Lets a returning shopper sign in to use their saved details and addresses. It shows to anyone not signed in.</p>
        <div><v-btn variant="outlined" prepend-icon="user-round" @click="emit('previewAccount')">Preview as the sample account</v-btn></div>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'email'">
        <v-switch
          :model-value="draft.customer.confirmEmail"
          label="Ask for the email twice"
          hint="A Confirm email field catches a typo before the order goes out."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.customer.confirmEmail = !!v })"
        />
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'newsletter'">
        <v-switch :model-value="draft.customer.newsletter.visible" label="Show the newsletter box" @update:model-value="(v) => edit((d) => { d.customer.newsletter.visible = !!v })" />
        <template v-if="draft.customer.newsletter.visible">
          <v-switch
            :model-value="draft.customer.newsletter.preselect"
            label="Ticked to start with"
            hint="Where the law asks for consent, leave it unticked."
            persistent-hint
            @update:model-value="(v) => edit((d) => { d.customer.newsletter.preselect = !!v })"
          />
          <v-text-field
            :model-value="draft.customer.newsletter.label"
            label="Label"
            :placeholder="NEWSLETTER_LABEL"
            counter="80"
            maxlength="80"
            :rules="[(v: string) => (v ?? '').length <= 80 || 'Keep it to 80 characters.']"
            @update:model-value="(v) => edit((d) => { d.customer.newsletter.label = v ?? '' })"
          />
        </template>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'addresses'">
        <MpFormSection title="Company" />
        <v-switch :model-value="draft.customer.company.visible" label="Show a company field" @update:model-value="(v) => edit((d) => { d.customer.company.visible = !!v })" />
        <v-switch
          :model-value="draft.customer.company.required"
          label="Company is required"
          :disabled="!draft.customer.company.visible"
          @update:model-value="(v) => edit((d) => { d.customer.company.required = !!v })"
        />
        <MpFormSection title="Saved addresses" description="For a signed-in buyer who keeps an address book." />
        <v-select
          :model-value="draft.customer.savedAddresses.searchFrom"
          :items="searchItems"
          label="Show a search from"
          hint="Below this, each saved address is a choice of its own. From it, only the chosen one shows, with Change to search the rest."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.customer.savedAddresses.searchFrom = v })"
        />
        <v-switch
          :model-value="draft.customer.savedAddresses.recentFirst"
          label="List recently used addresses after the default"
          hint="Off: the default, then every other address A–Z."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.customer.savedAddresses.recentFirst = !!v })"
        />
        <v-switch
          :model-value="draft.customer.savedAddresses.saveNew"
          label="Save a new address to the address book"
          hint="The buyer can untick it for a one-off delivery, such as a dropship."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.customer.savedAddresses.saveNew = !!v })"
        />
        <div><v-btn variant="outlined" prepend-icon="user-round" @click="emit('previewAccount')">Preview as the sample account</v-btn></div>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'customer-continue' || part === 'delivery-continue'">
        <p class="text-body-2 text-medium-emphasis ma-0">
          Checks this step’s fields, then opens the next step. It shows when the checkout has three steps.
        </p>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'delivery-list'">
        <v-select :model-value="draft.delivery.sort" :items="SORTS" label="Order" @update:model-value="(v) => edit((d) => { d.delivery.sort = v })" />
        <v-switch :model-value="draft.delivery.freeLabel.visible" label="Label free methods" @update:model-value="(v) => edit((d) => { d.delivery.freeLabel.visible = !!v })" />
        <v-text-field
          :model-value="draft.delivery.freeLabel.text"
          label="Free label"
          :placeholder="FREE_LABEL"
          :disabled="!draft.delivery.freeLabel.visible"
          hint="Off, a free method shows its price: $0.00."
          persistent-hint
          maxlength="20"
          @update:model-value="(v) => edit((d) => { d.delivery.freeLabel.text = v ?? '' })"
        />
        <MpAlert v-if="!pricedDelivery" tone="info" live="off">
          Every delivery method on this store is free, as its pages say, so they keep their order whichever you choose.
        </MpAlert>
        <p class="text-body-2 text-medium-emphasis ma-0">Standard delivery is chosen to start with, wherever it is in the list.</p>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'options'">
        <MpFormSection title="Fields" description="Their order on the checkout. Show each one from its own block." />
        <div class="cb-methods">
          <MpListRow v-for="(id, i) in draft.options.order" :key="id" :title="OPTION_LABELS[id]" variant="divided">
            <template #trailing>
              <div class="d-flex align-center ga-1">
                <v-btn icon="chevron-up" variant="text" size="small" density="comfortable" :disabled="i === 0" :aria-label="`Move ${OPTION_LABELS[id]} up`" @click="moveOption(id, -1); keepArrowFocus($event)" />
                <v-btn
                  icon="chevron-down"
                  variant="text"
                  size="small"
                  density="comfortable"
                  :disabled="i === draft.options.order.length - 1"
                  :aria-label="`Move ${OPTION_LABELS[id]} down`"
                  @click="moveOption(id, 1); keepArrowFocus($event)"
                />
                <v-btn icon="settings-2" variant="text" size="small" density="comfortable" :aria-label="`${OPTION_LABELS[id]} settings`" @click="emit('select', id)" />
              </div>
            </template>
          </MpListRow>
        </div>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'signature'">
        <v-switch :model-value="draft.options.signature.visible" label="Show the signature box" @update:model-value="(v) => edit((d) => { d.options.signature.visible = !!v })" />
        <v-switch
          :model-value="draft.options.signature.required"
          label="Ticked to start with"
          hint="Ticked: the order asks for a signature unless the shopper unticks it."
          persistent-hint
          :disabled="!draft.options.signature.visible"
          @update:model-value="(v) => edit((d) => { d.options.signature.required = !!v })"
        />
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'purchase-order'">
        <v-switch
          :model-value="draft.options.purchaseOrder.visible"
          label="Show a PO number field"
          hint="Approved trade buyers always get one. The number goes on the order."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.options.purchaseOrder.visible = !!v })"
        />
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'instructions'">
        <v-switch :model-value="draft.options.instructions.visible" label="Show delivery instructions" @update:model-value="(v) => edit((d) => { d.options.instructions.visible = !!v })" />
        <template v-if="draft.options.instructions.visible">
          <v-switch :model-value="draft.options.instructions.required" label="Required" @update:model-value="(v) => edit((d) => { d.options.instructions.required = !!v })" />
          <v-text-field
            :model-value="draft.options.instructions.help"
            label="Help text"
            placeholder="For example: a gate code, or where to leave it"
            maxlength="120"
            @update:model-value="(v) => edit((d) => { d.options.instructions.help = v ?? '' })"
          />
        </template>
      </MpFormGrid>

      <MpFormGrid v-else-if="part === 'summary'">
        <v-switch :model-value="draft.summary.lines" label="List the items" @update:model-value="(v) => edit((d) => { d.summary.lines = !!v })" />
        <v-switch
          :model-value="draft.summary.discountCode"
          label="Show the discount code field"
          hint="A code a shopper brought with a campaign link still applies."
          persistent-hint
          @update:model-value="(v) => edit((d) => { d.summary.discountCode = !!v })"
        />
      </MpFormGrid>
    </div>
  </div>
</template>

<style scoped>
.cb-inspector__head {
  min-height: var(--mp-component-toolbar-minHeight);
  border-bottom: 1px solid var(--mp-border-subtle);
}

.cb-methods {
  display: flex;
  flex-direction: column;
}
</style>
