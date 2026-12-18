<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAddressBookStore } from '@/stores/useAddressBook'
import {
  PAGE_SIZE, addressErrors, addressGroups, addressLine, addressTitle, cannotBill, cannotDeliver,
  countText, firstChoice, firstOfGroups, highlightParts, pickerMode,
} from '@/storefront/addressBook'
import type { AddressInput, SavedAddress } from '@/storefront/addressBook'
import type { AddressBookOwner } from '@/storefront/sampleAddressBooks'
import StorefrontAddressForm from './StorefrontAddressForm.vue'
import { STOREFRONT } from './storefrontContext'

// A signed-in account's delivery and billing addresses at checkout (MCB-12397): a
// trade buyer's, or a shopper's.
// Billing belongs to the account: one address, as Neto keeps one. It is prefilled,
// never copied from the delivery address, and edited here in place whatever the
// order is sent to; the change is saved to the account. Delivery belongs to the
// order: the billing address, or another one from the buyer's address book, or a new
// one. A saved delivery address is not changed at checkout (Neto's API can't): Edit
// opens it on the account's Addresses page in a new tab, and this tab follows the
// change. With SEARCH_FROM or more saved addresses only the chosen one shows, and
// Change opens a search (a full-screen sheet on a phone). Addresses in a country the
// store doesn't deliver to or bill say why and can't be used.
// P4-8 — out of system on purpose: see StorefrontLayout.vue.

const props = defineProps<{
  channelId: string
  /** Whose address book it is. */
  owner: AddressBookOwner
  /** The countries the store delivers to and bills. */
  countries: readonly string[]
  /** Click & collect: nothing to deliver, so only billing shows. */
  pickup?: boolean
  /** Checkout's message for the delivery choice, after a press of Pay. */
  error?: string | null
  /** Checkout's message for the billing address, after a press of Pay. */
  billingError?: string | null
}>()

/** Where the order goes; null while none is chosen. */
const shipTo = defineModel<SavedAddress | null>('shipTo', { default: null })
/** Who the invoice is for. */
const billTo = defineModel<SavedAddress | null>('billTo', { default: null })
/** A new delivery address is open and not used yet. */
const editing = defineModel<boolean>('editing', { default: false })
/** The billing address is open and not saved yet. */
const editingBilling = defineModel<boolean>('editingBilling', { default: false })

const storefront = inject(STOREFRONT)!
const router = useRouter()
const books = useAddressBookStore()
const book = computed(() => books.deliveryBook(props.channelId, props.owner, props.countries))
const mode = computed(() => pickerMode(book.value.length))
const deliverable = (a: SavedAddress): boolean => !cannotDeliver(a, props.countries)
/** The store's countries, and any other a saved address is in, so a new address can be put there and be told why not. */
const formCountries = computed(() => [...new Set([...props.countries, ...book.value.map((a) => a.country)])])

// ── Billing ──────────────────────────────────────────────────────────
// One address, edited in place: no choosing, and nothing to do with where the order goes.
const bill = computed(() => books.billingAddress(props.channelId, props.owner, props.countries))
const billWhy = computed(() => cannotBill(bill.value, props.countries))
const billDraft = ref<AddressInput | null>(null)
const billTried = ref(false)
const billErrors = computed(() => (billDraft.value && billTried.value ? addressErrors(billDraft.value, props.countries, 'billing') : {}))
/** The store's countries, and the billing address's own when the store can't bill it, so the form can say why. */
const billCountries = computed(() => [...new Set([...props.countries, bill.value.country])])
const billEditButton = ref<HTMLButtonElement | null>(null)
watch(billDraft, (d) => {
  editingBilling.value = !!d
})

function editBilling(): void {
  const a = bill.value
  billDraft.value = { name: a.name, company: a.company ?? '', line1: a.line1, city: a.city, region: a.region, postalCode: a.postalCode, country: a.country }
  billTried.value = false
  void nextTick(() => document.getElementById('sf-ab-bill-name')?.focus())
}
function cancelBilling(): void {
  billDraft.value = null
  void nextTick(() => billEditButton.value?.focus())
}
function saveBilling(): void {
  const d = billDraft.value
  if (!d) return
  billTried.value = true
  if (Object.keys(addressErrors(d, props.countries, 'billing')).length) {
    void nextTick(() => document.querySelector<HTMLElement>('.sf-ab__bill-form [aria-invalid="true"]')?.focus())
    return
  }
  books.updateBilling(props.channelId, props.owner, props.countries, d)
  billDraft.value = null
  void nextTick(() => billEditButton.value?.focus())
}

// ── Delivery ─────────────────────────────────────────────────────────
// The account's default delivery address is chosen first; with none, the billing address.
const first = firstChoice(book.value, deliverable)
const to = ref<'billing' | 'other'>(first ? 'other' : 'billing')
const chosenId = ref<string | null>(first?.id ?? null)
/** An address used for this order only: never saved. */
const once = ref<SavedAddress | null>(null)
const chosen = computed(() => once.value ?? book.value.find((a) => a.id === chosenId.value) ?? null)

watch([to, chosen, bill, () => props.pickup], () => {
  shipTo.value = props.pickup ? null : to.value === 'billing' ? bill.value : chosen.value
  billTo.value = bill.value
}, { immediate: true })

/** The account's Addresses page, open on the saved address. */
function accountHref(a: SavedAddress): string {
  return router.resolve(storefront.link(`/account/addresses?edit=${encodeURIComponent(a.id)}`)).href
}
/** In a new tab, so this checkout stays as it is. Opened with this tab as its opener, the new tab keeps the sign-in. */
function editInAccount(a: SavedAddress): void {
  window.open(accountHref(a), '_blank')
}

// ── The search ───────────────────────────────────────────────────────
const open = ref(false)
const query = ref('')
const shown = ref(PAGE_SIZE)
const active = ref(-1)
const groups = computed(() => addressGroups(book.value, query.value))
const matches = computed(() => groups.value.reduce((n, g) => n + g.addresses.length, 0))
/** The groups as drawn: at most `shown` addresses in all. */
const visible = computed(() => firstOfGroups(groups.value, shown.value))
const choosable = computed(() => visible.value.flatMap((g) => g.addresses).filter(deliverable))
const activeId = computed(() => (choosable.value[active.value] ? `sf-ab-o-${choosable.value[active.value]!.id}` : undefined))
const searchInput = ref<HTMLInputElement | null>(null)
const changeButton = ref<HTMLButtonElement | null>(null)
const list = ref<HTMLElement | null>(null)

function openSearch(): void {
  open.value = true
  query.value = ''
  shown.value = PAGE_SIZE
  active.value = -1
  void nextTick(() => searchInput.value?.focus())
}
function closeSearch(): void {
  open.value = false
  void nextTick(() => changeButton.value?.focus())
}
watch(query, () => {
  shown.value = PAGE_SIZE
  active.value = -1
})
function choose(a: SavedAddress): void {
  if (!deliverable(a)) return
  once.value = null
  chosenId.value = a.id
  closeSearch()
}
function onKey(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    active.value = Math.min(choosable.value.length - 1, active.value + 1)
    if (active.value >= shown.value - 3 && shown.value < matches.value) shown.value += PAGE_SIZE
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    active.value = Math.max(0, active.value - 1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const a = choosable.value[active.value]
    if (a) choose(a)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    closeSearch()
  }
}
watch(activeId, (id) => {
  if (id) void nextTick(() => document.getElementById(id)?.scrollIntoView({ block: 'nearest' }))
})
/** Near the bottom of the list, the next page is drawn. */
function onScroll(): void {
  const el = list.value
  if (el && el.scrollTop + el.clientHeight > el.scrollHeight - 80 && shown.value < matches.value) shown.value += PAGE_SIZE
}
const parts = (text: string) => highlightParts(text, query.value)

// ── A new delivery address ───────────────────────────────────────────
interface Draft extends AddressInput {
  save: boolean
}
const blank = (): Draft => ({ name: '', company: '', line1: '', city: '', region: '', postalCode: '', country: props.countries[0] ?? 'United States', save: true })
const draft = ref<Draft | null>(null)
const draftTried = ref(false)
const draftErrors = computed(() => (draft.value && draftTried.value ? addressErrors(draft.value, props.countries) : {}))
watch(draft, (d) => {
  editing.value = !!d
})

function startNew(): void {
  open.value = false
  // A ZIP typed into the search starts the new address with it.
  const zip = query.value.trim().match(/^\d{5}$/)?.[0] ?? ''
  draft.value = { ...blank(), postalCode: zip }
  draftTried.value = false
  void nextTick(() => document.getElementById('sf-ab-name')?.focus())
}
/** An address for this order only isn't saved anywhere, so it opens here again to be put right. */
function editOnce(): void {
  const a = once.value
  if (!a) return
  draft.value = { name: a.name, company: a.company ?? '', line1: a.line1, city: a.city, region: a.region, postalCode: a.postalCode, country: a.country, save: false }
  draftTried.value = false
  void nextTick(() => document.getElementById('sf-ab-name')?.focus())
}
function cancelDraft(): void {
  draft.value = null
  void nextTick(() => changeButton.value?.focus())
}
/** Saves the new address to the book, or uses it for this order only. */
function useDraft(): void {
  const d = draft.value
  if (!d) return
  draftTried.value = true
  if (Object.keys(addressErrors(d, props.countries)).length) {
    void nextTick(() => document.querySelector<HTMLElement>('.sf-ab__form [aria-invalid="true"]')?.focus())
    return
  }
  const { save, ...input } = d
  if (save) {
    once.value = null
    chosenId.value = books.add(props.channelId, props.owner, props.countries, input).id
  } else {
    once.value = { ...input, id: 'once' }
  }
  to.value = 'other'
  draft.value = null
  void nextTick(() => changeButton.value?.focus())
}
</script>

<template>
  <div class="sf-ab">
    <!-- ── Delivery ──────────────────────────────────────────── -->
    <div v-if="!pickup" class="sf-ab__group">
      <p id="sf-ab-to" class="sf-ab__label">Where should we send this order?</p>
      <div class="sf-ab__choices" role="radiogroup" aria-labelledby="sf-ab-to">
        <label class="sf-ab__choice" :class="{ 'is-selected': to === 'billing' }">
          <input v-model="to" type="radio" name="sf-ab-to" value="billing">
          <span><strong>My billing address</strong><span class="sf-muted">{{ addressLine(bill) }}</span></span>
        </label>
        <label class="sf-ab__choice" :class="{ 'is-selected': to === 'other' }">
          <input v-model="to" type="radio" name="sf-ab-to" value="other">
          <span><strong>Another address</strong><span class="sf-muted">{{ book.length ? `Choose from ${book.length} saved addresses, or add one` : 'Add the address' }}</span></span>
        </label>
      </div>

      <template v-if="to === 'other'">
        <!-- A new delivery address -->
        <div v-if="draft || mode === 'form'" class="sf-ab__form">
          <p class="sf-ab__label">New delivery address</p>
          <template v-if="draft">
            <StorefrontAddressForm v-model="draft" id-prefix="sf-ab" purpose="delivery" :countries="formCountries" :errors="draftErrors" />
            <label class="sf-ab__check">
              <input v-model="draft.save" type="checkbox">
              Save to my address book
            </label>
            <div class="sf-ab__actions">
              <button type="button" class="sf-button" @click="useDraft">Use this address</button>
              <button v-if="book.length || once" type="button" class="sf-ab__link" @click="cancelDraft">Cancel</button>
            </div>
          </template>
          <button v-else type="button" class="sf-button sf-button--secondary" @click="startNew">Add the delivery address</button>
        </div>

        <!-- A few saved addresses: each one a choice -->
        <div v-else-if="mode === 'cards' && !once" class="sf-ab__cards" role="radiogroup" aria-label="Saved addresses">
          <label v-for="a in book" :key="a.id" class="sf-ab__choice" :class="{ 'is-selected': chosenId === a.id, 'is-off': !deliverable(a) }">
            <input v-model="chosenId" type="radio" name="sf-ab-saved" :value="a.id" :disabled="!deliverable(a)">
            <span>
              <strong>{{ addressTitle(a) }}</strong>
              <span class="sf-muted">{{ a.company ? `${a.name} · ` : '' }}{{ addressLine(a) }}</span>
              <span v-if="!deliverable(a)" class="sf-ab__why">{{ cannotDeliver(a, countries) }}</span>
            </span>
          </label>
          <button type="button" class="sf-ab__link" @click="startNew">+ Add a new address</button>
        </div>

        <!-- Many saved addresses: the chosen one, and a search for the rest -->
        <template v-else>
          <div class="sf-ab__chosen">
            <span v-if="chosen" class="sf-ab__address">
              <strong>{{ addressTitle(chosen) }}</strong>
              <span v-if="once" class="sf-ab__tag">This order only</span>
              <span class="sf-muted">{{ chosen.company ? `${chosen.name} · ` : '' }}{{ addressLine(chosen) }}</span>
            </span>
            <span v-else class="sf-muted">No address chosen yet</span>
            <span class="sf-ab__chosen-actions">
              <button v-if="once" type="button" class="sf-ab__link" @click="editOnce">Edit</button>
              <a
                v-else-if="chosen"
                :href="accountHref(chosen)"
                target="_blank"
                class="sf-ab__link sf-ab__link--out"
                @click.prevent="editInAccount(chosen)"
              >Edit<v-icon size="14" aria-hidden="true">external-link</v-icon><span class="sf-ab__sr"> this address in your account (opens in a new tab)</span></a>
              <button ref="changeButton" type="button" class="sf-ab__link sf-ab__link--strong" :aria-expanded="open" aria-controls="sf-ab-picker" @click="open ? closeSearch() : openSearch()">Change</button>
            </span>
          </div>

          <div v-if="open" id="sf-ab-picker" class="sf-ab__picker" role="dialog" aria-label="Choose a delivery address">
            <div class="sf-ab__picker-top">
              <button type="button" class="sf-button sf-button--secondary sf-ab__add" @click="startNew">+ Add a new address</button>
              <button type="button" class="sf-ab__link sf-ab__close" @click="closeSearch">Close</button>
            </div>
            <label class="sf-field" for="sf-ab-search">Search saved addresses</label>
            <input
              id="sf-ab-search"
              ref="searchInput"
              v-model="query"
              class="sf-input"
              type="search"
              role="combobox"
              aria-expanded="true"
              aria-controls="sf-ab-list"
              aria-autocomplete="list"
              :aria-activedescendant="activeId"
              autocomplete="off"
              placeholder="Company, name, street, city or ZIP"
              @keydown="onKey"
            >
            <p class="sf-ab__count sf-muted" aria-live="polite">{{ countText(matches, book.length, query) }}</p>
            <ul id="sf-ab-list" ref="list" class="sf-ab__list" role="listbox" aria-label="Saved addresses" @scroll="onScroll">
              <template v-for="g in visible" :key="g.title">
                <li class="sf-ab__group-title" role="presentation">{{ g.title }}</li>
                <li
                  v-for="a in g.addresses"
                  :id="`sf-ab-o-${a.id}`"
                  :key="a.id"
                  role="option"
                  class="sf-ab__option"
                  :class="{ 'is-active': activeId === `sf-ab-o-${a.id}` }"
                  :aria-selected="!once && chosenId === a.id"
                  :aria-disabled="!deliverable(a) || undefined"
                  @mousedown.prevent
                  @click="choose(a)"
                >
                  <span class="sf-ab__address">
                    <strong><template v-for="(p, i) in parts(addressTitle(a))" :key="i"><mark v-if="p.match">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></strong>
                    <span class="sf-muted">
                      <template v-if="a.company"><template v-for="(p, i) in parts(a.name)" :key="`n${i}`"><mark v-if="p.match">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template> · </template>
                      <template v-for="(p, i) in parts(addressLine(a))" :key="`l${i}`"><mark v-if="p.match">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template>
                    </span>
                    <span v-if="!deliverable(a)" class="sf-ab__why">{{ cannotDeliver(a, countries) }}</span>
                  </span>
                  <v-icon v-if="!once && chosenId === a.id" size="18" aria-hidden="true">check</v-icon>
                </li>
              </template>
              <li v-if="!matches" class="sf-ab__empty" role="presentation">
                No saved address matches “{{ query.trim() }}”.
                <button type="button" class="sf-ab__link sf-ab__link--strong" @click="startNew">Add it as a new address</button>
              </li>
            </ul>
            <button v-if="shown < matches" type="button" class="sf-button sf-button--secondary sf-ab__more" @click="shown += PAGE_SIZE">
              Show {{ Math.min(PAGE_SIZE, matches - shown) }} more
            </button>
          </div>
        </template>
      </template>
      <p v-if="error" id="sf-ab-err" class="sf-field__error" role="alert" tabindex="-1">{{ error }}</p>
    </div>

    <!-- ── Billing ───────────────────────────────────────────── -->
    <div class="sf-ab__group">
      <p id="sf-ab-bill" class="sf-ab__label">Billing address <span class="sf-muted sf-ab__hint">Invoices go here</span></p>
      <div v-if="billDraft" class="sf-ab__form sf-ab__bill-form">
        <StorefrontAddressForm v-model="billDraft" id-prefix="sf-ab-bill" purpose="billing" :countries="billCountries" :errors="billErrors" />
        <p class="sf-ab__note sf-muted">Your account has one billing address. Saving changes it for this order and the next.</p>
        <div class="sf-ab__actions">
          <button type="button" class="sf-button" @click="saveBilling">Save billing address</button>
          <button type="button" class="sf-ab__link" @click="cancelBilling">Cancel</button>
        </div>
      </div>
      <div v-else class="sf-ab__chosen">
        <span class="sf-ab__address">
          <strong>{{ addressTitle(bill) }}</strong>
          <span class="sf-muted">{{ bill.company ? `${bill.name} · ` : '' }}{{ addressLine(bill) }}</span>
          <span v-if="billWhy" class="sf-ab__why">{{ billWhy }}</span>
        </span>
        <span class="sf-ab__chosen-actions">
          <button ref="billEditButton" type="button" class="sf-ab__link sf-ab__link--strong" aria-label="Edit billing address" @click="editBilling">Edit</button>
        </span>
      </div>
      <p v-if="billingError" id="sf-ab-bill-err" class="sf-field__error" role="alert" tabindex="-1">{{ billingError }}</p>
    </div>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-ab {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.sf-ab__group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sf-ab__label {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.sf-ab__hint {
  margin-left: 6px;
  font-size: 13px;
  font-weight: 400;
}

.sf-ab__choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.sf-ab__cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sf-ab__choice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-corner, 8px);
  cursor: pointer;
}

.sf-ab__choice > span,
.sf-ab__address {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: 14px;
}

.sf-ab__choice.is-selected {
  border-color: var(--sf-brand, #121011);
  box-shadow: inset 0 0 0 1px var(--sf-brand, #121011);
}

.sf-ab__choice.is-off {
  cursor: not-allowed;
}

.sf-ab__choice input {
  margin-top: 3px;
  accent-color: var(--sf-brand, #121011);
}

.sf-ab__why {
  color: #c62828;
  font-size: 13px;
  font-weight: 500;
}

.sf-ab__chosen {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--sf-brand, #121011);
  border-radius: var(--sf-corner, 8px);
}

.sf-ab__chosen-actions {
  display: flex;
  flex: none;
  gap: 4px;
}

.sf-ab__tag {
  align-self: flex-start;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--sf-surface, #f3f3f3);
  font-size: 12px;
  font-weight: 600;
}

.sf-ab__link {
  min-height: 40px;
  padding: 0 10px;
  border: 0;
  background: none;
  color: var(--sf-text, #121011);
  font: inherit;
  font-size: 14px;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-ab__link--strong {
  font-weight: 600;
}

/* Edit leaves for the account, in a new tab: the mark says so. */
.sf-ab__link--out {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.sf-ab__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.sf-ab__note {
  margin: 0;
  font-size: 13px;
}

.sf-ab__link:focus-visible,
.sf-ab__choice:focus-within {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-ab__cards > .sf-ab__link {
  align-self: flex-start;
  padding: 0;
}

.sf-ab__picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-bg, #ffffff);
}

.sf-ab__picker-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.sf-ab__add {
  height: 40px;
  padding: 0 16px;
  font-size: 14px;
}

.sf-ab__close {
  display: none;
}

.sf-ab__count {
  margin: 0;
  font-size: 13px;
}

.sf-ab__list {
  max-height: 360px;
  margin: 0;
  padding: 0;
  overflow: auto;
  border-top: 1px solid var(--sf-input-border, #c9c9c9);
  list-style: none;
}

.sf-ab__group-title {
  padding: 12px 10px 4px;
  font-size: 13px;
  font-weight: 600;
  opacity: 0.75;
}

.sf-ab__option {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 10px;
  border-radius: var(--sf-corner, 6px);
  cursor: pointer;
}

.sf-ab__option:hover,
.sf-ab__option[aria-selected='true'] {
  background: var(--sf-surface, #f3f3f3);
}

.sf-ab__option.is-active {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: -2px;
}

.sf-ab__option[aria-disabled='true'] {
  cursor: not-allowed;
}

.sf-ab__option[aria-disabled='true'] strong,
.sf-ab__option[aria-disabled='true'] .sf-muted {
  opacity: 0.7;
}

.sf-ab__option mark {
  border-radius: 2px;
  background: #ffe58a;
  color: inherit;
}

.sf-ab__empty {
  padding: 16px 10px;
  font-size: 14px;
}

.sf-ab__more {
  height: 40px;
  font-size: 14px;
}

.sf-ab__form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sf-ab__check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.sf-ab__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

@media (max-width: 600px) {
  .sf-ab__choices {
    grid-template-columns: 1fr;
  }

  /* On a phone the search takes the whole screen, so the list has room. */
  .sf-ab__picker {
    position: fixed;
    inset: 0;
    z-index: 30;
    border: 0;
    border-radius: 0;
    overflow: auto;
  }

  .sf-ab__close {
    display: inline-flex;
    align-items: center;
  }

  .sf-ab__list {
    max-height: none;
  }
}
</style>
