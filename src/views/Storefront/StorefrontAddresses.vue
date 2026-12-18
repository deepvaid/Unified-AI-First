<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAddressBookStore } from '@/stores/useAddressBook'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { PAGE_SIZE, addressErrors, addressGroups, addressLine, addressTitle, cannotBill, cannotDeliver, countText, firstOfGroups, shownToReach } from '@/storefront/addressBook'
import type { AddressInput, SavedAddress } from '@/storefront/addressBook'
import StorefrontAddressForm from './StorefrontAddressForm.vue'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontSignIn from './StorefrontSignIn.vue'
import { useAddressBookOwner } from './storefrontAddressOwner'
import { STOREFRONT } from './storefrontContext'

// The signed-in account's addresses (/account/addresses, MCB-12397): its one billing
// address and its saved delivery addresses, each edited here. This is where
// checkout's Edit leads for a saved delivery address, as Neto's checkout leads to the
// customer's address book (its API can't change one at checkout): checkout opens this
// page in a new tab with `?edit=<id>`, the address open, and the checkout tab follows
// the change (useAddressBook keeps both tabs in step). New addresses are added at
// checkout. An account with no saved addresses (anyone but the store's sample
// account) is told so.
// P4-8 — out of system on purpose: see StorefrontLayout.vue.

const storefront = inject(STOREFRONT)!
const route = useRoute()
const shopper = useStorefrontShopperStore()
const books = useAddressBookStore()
const { owner, countries } = useAddressBookOwner()
const channelId = computed(() => storefront.channel.value.id)
const email = computed(() => shopper.emailFor(channelId.value))

const bill = computed(() => (owner.value ? books.billingAddress(channelId.value, owner.value, countries) : null))
const book = computed(() => (owner.value ? books.deliveryBook(channelId.value, owner.value, countries) : []))

const message = ref('')
const messageLine = ref<HTMLElement | null>(null)
/** Checkout opened this page to edit one of its addresses: the checkout is still open in the other tab. */
const editParam = typeof route.query.edit === 'string' ? route.query.edit : null

// ── One address open at a time ───────────────────────────────────────
const open = ref<{ what: 'billing' | 'delivery'; id: string; country: string } | null>(null)
const draft = ref<AddressInput | null>(null)
const tried = ref(false)
const errors = computed(() => (draft.value && tried.value && open.value ? addressErrors(draft.value, countries, open.value.what) : {}))
/** The store's countries, and the address's own when the store doesn't deliver there or bill it, so the form can say why. */
const formCountries = computed(() => [...new Set([...countries, ...(open.value ? [open.value.country] : [])])])
const editButtonId = (what: 'billing' | 'delivery', id: string): string => (what === 'billing' ? 'sf-addr-edit-bill' : `sf-addr-edit-${id}`)

function start(what: 'billing' | 'delivery', a: SavedAddress): void {
  open.value = { what, id: a.id, country: a.country }
  draft.value = { name: a.name, company: a.company ?? '', line1: a.line1, city: a.city, region: a.region, postalCode: a.postalCode, country: a.country }
  tried.value = false
  message.value = ''
  void nextTick(() => {
    const name = document.getElementById('sf-addr-name')
    name?.focus()
    name?.closest('.sf-addr__form')?.scrollIntoView({ block: 'center' })
  })
}

function cancel(): void {
  const was = open.value
  open.value = null
  draft.value = null
  if (was) void nextTick(() => document.getElementById(editButtonId(was.what, was.id))?.focus())
}

async function save(): Promise<void> {
  const was = open.value
  const d = draft.value
  if (!was || !d || !owner.value) return
  tried.value = true
  if (Object.keys(addressErrors(d, countries, was.what)).length) {
    await nextTick()
    document.querySelector<HTMLElement>('.sf-addr__form [aria-invalid="true"]')?.focus()
    return
  }
  if (was.what === 'billing') books.updateBilling(channelId.value, owner.value, countries, d)
  else books.update(channelId.value, owner.value, countries, was.id, d)
  open.value = null
  draft.value = null
  message.value = editParam ? 'Saved. Your checkout in the other tab shows the change.' : 'Saved.'
  await nextTick()
  messageLine.value?.focus()
}

// ── The delivery addresses: the same order and search as checkout's ──
const query = ref('')
const shown = ref(PAGE_SIZE)
watch(query, () => {
  shown.value = PAGE_SIZE
})
const groups = computed(() => addressGroups(book.value, query.value))
const matches = computed(() => groups.value.reduce((n, g) => n + g.addresses.length, 0))
const visible = computed(() => firstOfGroups(groups.value, shown.value))

// From checkout's Edit: that address open, drawn however far down the list it is.
const stopOpening = watch(book, (list) => {
  const a = editParam ? list.find((x) => x.id === editParam) : undefined
  if (!a) return
  shown.value = shownToReach(groups.value, a.id)
  start('delivery', a)
  void nextTick(() => stopOpening())
}, { immediate: true })
</script>

<template>
  <div class="sf-addr">
    <StorefrontSignIn v-if="!email" />

    <section v-else aria-labelledby="sf-addr-title">
      <StorefrontAnchor href="/account" class="sf-addr__back">
        <v-icon size="16" aria-hidden="true">arrow-left</v-icon> Your account
      </StorefrontAnchor>
      <h1 id="sf-addr-title" class="sf-page-title">Addresses</h1>

      <p v-if="message" ref="messageLine" class="sf-addr__message" role="status" tabindex="-1">
        <v-icon size="18" aria-hidden="true">circle-check</v-icon>
        <span>{{ message }}</span>
      </p>

      <div v-if="!owner || !bill" class="sf-addr__empty">
        <p class="sf-addr__empty-title">No saved addresses</p>
        <p class="sf-muted">With {{ email }} you type the address at checkout each time.</p>
      </div>

      <template v-else>
        <!-- ── Billing ──────────────────────────────────────────── -->
        <section class="sf-addr__section" aria-labelledby="sf-addr-bill">
          <h2 id="sf-addr-bill" class="sf-addr__section-title">Billing address</h2>
          <p class="sf-addr__lead sf-muted">Invoices go here. Your account has one billing address.</p>
          <div v-if="open?.what === 'billing' && draft" class="sf-addr__form">
            <StorefrontAddressForm v-model="draft" id-prefix="sf-addr" purpose="billing" :countries="formCountries" :errors="errors" />
            <div class="sf-addr__actions">
              <button type="button" class="sf-button" @click="save">Save billing address</button>
              <button type="button" class="sf-addr__link" @click="cancel">Cancel</button>
            </div>
          </div>
          <div v-else class="sf-addr__row sf-addr__row--card">
            <span class="sf-addr__address">
              <strong>{{ addressTitle(bill) }}</strong>
              <span class="sf-muted">{{ bill.company ? `${bill.name} · ` : '' }}{{ addressLine(bill) }}</span>
              <span v-if="cannotBill(bill, countries)" class="sf-addr__why">{{ cannotBill(bill, countries) }}</span>
            </span>
            <button id="sf-addr-edit-bill" type="button" class="sf-addr__link" aria-label="Edit billing address" @click="start('billing', bill)">Edit</button>
          </div>
        </section>

        <!-- ── Delivery ─────────────────────────────────────────── -->
        <section class="sf-addr__section" aria-labelledby="sf-addr-delivery">
          <h2 id="sf-addr-delivery" class="sf-addr__section-title">Delivery addresses</h2>
          <p class="sf-addr__lead sf-muted">Choose one at checkout, or add a new one there.</p>
          <div class="sf-field">
            <label for="sf-addr-search">Search saved addresses</label>
            <input id="sf-addr-search" v-model="query" class="sf-input" type="search" autocomplete="off" placeholder="Company, name, street, city or ZIP">
          </div>
          <p class="sf-addr__count sf-muted" aria-live="polite">{{ countText(matches, book.length, query) }}</p>

          <template v-for="g in visible" :key="g.title">
            <h3 class="sf-addr__group-title">{{ g.title }}</h3>
            <ul class="sf-addr__list">
              <li v-for="a in g.addresses" :key="a.id">
                <div v-if="open?.what === 'delivery' && open.id === a.id && draft" class="sf-addr__form">
                  <StorefrontAddressForm v-model="draft" id-prefix="sf-addr" purpose="delivery" :countries="formCountries" :errors="errors" />
                  <div class="sf-addr__actions">
                    <button type="button" class="sf-button" @click="save">Save address</button>
                    <button type="button" class="sf-addr__link" @click="cancel">Cancel</button>
                  </div>
                </div>
                <div v-else class="sf-addr__row">
                  <span class="sf-addr__address">
                    <strong>{{ addressTitle(a) }}</strong>
                    <span class="sf-muted">{{ a.company ? `${a.name} · ` : '' }}{{ addressLine(a) }}</span>
                    <span v-if="cannotDeliver(a, countries)" class="sf-addr__why">{{ cannotDeliver(a, countries) }}</span>
                  </span>
                  <button :id="`sf-addr-edit-${a.id}`" type="button" class="sf-addr__link" :aria-label="`Edit ${addressTitle(a)}, ${addressLine(a)}`" @click="start('delivery', a)">Edit</button>
                </div>
              </li>
            </ul>
          </template>
          <p v-if="!matches" class="sf-addr__none">No saved address matches “{{ query.trim() }}”.</p>
          <button v-if="shown < matches" type="button" class="sf-button sf-button--secondary sf-addr__more" @click="shown += PAGE_SIZE">
            Show {{ Math.min(PAGE_SIZE, matches - shown) }} more
          </button>
        </section>
      </template>
    </section>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Every painted surface
   here sets its own text colour, so a dark theme cannot put dark text on it. */
.sf-addr {
  max-width: 860px;
  margin: 0 auto;
  padding: 40px 24px 0;
}

.sf-page-title {
  margin-bottom: 24px;
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
}

.sf-addr__back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  margin-bottom: 8px;
  color: inherit;
  font-size: 14px;
}

.sf-addr__message {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0 0 24px;
  padding: 14px 16px;
  border-radius: var(--sf-corner, 8px);
  background: #e3f2e6;
  color: #1b4d20;
  font-size: 15px;
}

.sf-addr__message:focus-visible {
  outline: 2px solid #1b4d20;
  outline-offset: 2px;
}

.sf-addr__empty {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 32px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: #121011;
}

.sf-addr__empty p {
  margin: 0;
}

.sf-addr__empty .sf-muted {
  color: #5f5f5f;
}

.sf-addr__empty-title {
  font-size: 18px;
  font-weight: 600;
}

.sf-addr__section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sf-addr__section + .sf-addr__section {
  margin-top: 48px;
}

.sf-addr__section-title {
  margin: 0;
  font-family: var(--sf-heading-font, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 22px;
  font-weight: var(--sf-heading-weight, 700);
  line-height: 1.25;
  text-transform: var(--sf-heading-case, none);
}

.sf-addr__lead,
.sf-addr__count,
.sf-addr__none {
  margin: 0;
  font-size: 14px;
}

.sf-addr__group-title {
  margin: 12px 0 0;
  font-size: 13px;
  font-weight: 600;
  opacity: 0.75;
}

.sf-addr__list {
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--sf-divider, #e6e6e6);
  list-style: none;
}

.sf-addr__list > li {
  border-bottom: 1px solid var(--sf-divider, #e6e6e6);
}

.sf-addr__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
}

.sf-addr__row--card {
  padding: 14px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-corner, 8px);
}

.sf-addr__address {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: 14px;
}

.sf-addr__why {
  color: #c62828;
  font-size: 13px;
  font-weight: 500;
}

.sf-addr__form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 0;
}

.sf-addr__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.sf-addr__link {
  flex: none;
  min-height: 40px;
  padding: 0 10px;
  border: 0;
  background: none;
  color: var(--sf-text, #121011);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-addr__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-addr__more {
  align-self: flex-start;
  height: 40px;
  font-size: 14px;
}
</style>
