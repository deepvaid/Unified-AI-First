<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useAddressBookStore } from '@/stores/useAddressBook'
import {
  PAGE_SIZE, SEARCH_FROM, addressErrors, addressGroups, addressLine, addressTitle, cannotBill, cannotDeliver,
  countText, firstChoice, highlightParts, pickerMode,
} from '@/storefront/addressBook'
import type { AddressInput, SavedAddress } from '@/storefront/addressBook'
import { regionRequired } from '@/storefront/addressRules'
import type { AddressBookOwner } from '@/storefront/sampleAddressBooks'

// A signed-in account's delivery and billing addresses at checkout (MCB-12397): a
// trade buyer's, or a shopper's.
// Billing belongs to the account: it is prefilled and never copied from the delivery
// address. Delivery belongs to the order: the billing address, or another one from
// the buyer's address book. With SEARCH_FROM or more saved addresses (or the number the
// store's checkout builder sets) only the chosen one shows, and Change opens a search (a
// full-screen sheet on a phone). Addresses in a country the store doesn't deliver to or
// bill say why and can't be chosen. The builder also says whether recently used addresses
// come after the default, and whether a new address is saved unless unticked.
// P4-8 — out of system on purpose: see StorefrontLayout.vue.

const props = withDefaults(defineProps<{
  channelId: string
  /** Whose address book it is. */
  owner: AddressBookOwner
  /** The countries the store delivers to and bills. */
  countries: readonly string[]
  /** What was chosen here before a refresh, to start on. */
  kept?: { shipTo: SavedAddress | null; billTo: SavedAddress | null } | null
  /** Click & collect: nothing to deliver, so only billing shows. */
  pickup?: boolean
  /** Checkout's message for the delivery choice, after a press of Pay. */
  error?: string | null
  /** The store's checkout builder (Addresses block): from how many saved addresses a search shows. */
  searchFrom?: number
  /** Recently used addresses after the default, before the rest A–Z. */
  recentFirst?: boolean
  /** "Save to my address book" starts ticked on a new address. */
  saveNew?: boolean
}>(), { error: null, searchFrom: SEARCH_FROM, recentFirst: true, saveNew: true })

/** Where the order goes; null while none is chosen. */
const shipTo = defineModel<SavedAddress | null>('shipTo', { default: null })
/** Who the invoice is for. */
const billTo = defineModel<SavedAddress | null>('billTo', { default: null })
/** A new or edited address is open and not used yet. */
const editing = defineModel<boolean>('editing', { default: false })

const books = useAddressBookStore()
const book = computed(() => books.deliveryBook(props.channelId, props.owner, props.countries))
const billing = computed(() => books.billingAddresses(props.channelId, props.owner, props.countries))
const mode = computed(() => pickerMode(book.value.length, props.searchFrom))
const deliverable = (a: SavedAddress): boolean => !cannotDeliver(a, props.countries)
/** The store's countries, and any other a saved address is in, so a new address can be put there and be told why not. */
const formCountries = computed(() => [...new Set([...props.countries, ...book.value.map((a) => a.country)])])

// ── Billing ──────────────────────────────────────────────────────────
const billId = ref(props.kept?.billTo?.id ?? firstChoice(billing.value, (a) => !cannotBill(a, props.countries))?.id ?? null)
const billOpen = ref(false)
const bill = computed(() => billing.value.find((a) => a.id === billId.value) ?? null)

// ── Delivery ─────────────────────────────────────────────────────────
// The account's default delivery address is chosen first; with none, the billing address.
// After a refresh, the one chosen before it.
const kept = props.kept?.shipTo
const first = book.value.find((a) => a.id === kept?.id) ?? firstChoice(book.value, deliverable)
const to = ref<'billing' | 'other'>((kept ? kept.id !== props.kept?.billTo?.id : first) ? 'other' : 'billing')
const chosenId = ref<string | null>(first?.id ?? null)
/** An address used for this order only: never saved. */
const once = ref<SavedAddress | null>(kept?.id === 'once' ? kept : null)
const chosen = computed(() => once.value ?? book.value.find((a) => a.id === chosenId.value) ?? null)

watch([to, chosen, bill, () => props.pickup], () => {
  shipTo.value = props.pickup ? null : to.value === 'billing' ? bill.value : chosen.value
  billTo.value = bill.value
}, { immediate: true })

// ── The search ───────────────────────────────────────────────────────
const open = ref(false)
const query = ref('')
const shown = ref(PAGE_SIZE)
const active = ref(-1)
const groups = computed(() => addressGroups(book.value, query.value, props.recentFirst))
const matches = computed(() => groups.value.reduce((n, g) => n + g.addresses.length, 0))
/** The groups as drawn: at most `shown` addresses in all. */
const visible = computed(() => {
  let left = shown.value
  return groups.value
    .map((g) => {
      const addresses = g.addresses.slice(0, Math.max(0, left))
      left -= addresses.length
      return { ...g, addresses }
    })
    .filter((g) => g.addresses.length)
})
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

// ── A new or edited address ──────────────────────────────────────────
interface Draft extends AddressInput {
  /** The saved address being edited, if any. */
  editId?: string
  save: boolean
}
const blank = (): Draft => ({ name: '', company: '', line1: '', city: '', region: '', postalCode: '', country: props.countries[0] ?? 'United States', save: props.saveNew })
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
function startEdit(): void {
  const a = chosen.value
  if (!a) return
  draft.value = { name: a.name, company: a.company ?? '', line1: a.line1, city: a.city, region: a.region, postalCode: a.postalCode, country: a.country, editId: once.value ? undefined : a.id, save: true }
  draftTried.value = false
  void nextTick(() => document.getElementById('sf-ab-name')?.focus())
}
function cancelDraft(): void {
  draft.value = null
  void nextTick(() => changeButton.value?.focus())
}
/** `how`: save the new address, update the saved one, or use it for this order only. */
function useDraft(how: 'save' | 'update' | 'once'): void {
  const d = draft.value
  if (!d) return
  draftTried.value = true
  if (Object.keys(addressErrors(d, props.countries)).length) {
    void nextTick(() => document.querySelector<HTMLElement>('.sf-ab__form [aria-invalid="true"]')?.focus())
    return
  }
  const { editId, save, ...input } = d
  if (how === 'update' && editId) {
    books.update(props.channelId, props.owner, props.countries, editId, input)
    once.value = null
    chosenId.value = editId
  } else if (how === 'save' && save) {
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
          <span><strong>My billing address</strong><span class="sf-muted">{{ bill ? addressLine(bill) : 'Choose a billing address below' }}</span></span>
        </label>
        <label class="sf-ab__choice" :class="{ 'is-selected': to === 'other' }">
          <input v-model="to" type="radio" name="sf-ab-to" value="other">
          <span><strong>Another address</strong><span class="sf-muted">{{ book.length ? `Choose from ${countText(0, book.length, '')}, or add one` : 'Add the address' }}</span></span>
        </label>
      </div>

      <template v-if="to === 'other'">
        <!-- A new or edited address -->
        <div v-if="draft || mode === 'form'" class="sf-ab__form">
          <p class="sf-ab__label">{{ draft?.editId ? 'Edit delivery address' : 'New delivery address' }}</p>
          <template v-if="draft">
            <div class="sf-ab__grid">
              <div class="sf-field">
                <label for="sf-ab-name">Who receives it</label>
                <input id="sf-ab-name" v-model="draft.name" class="sf-input" autocomplete="shipping name" :aria-invalid="!!draftErrors.name" :aria-describedby="draftErrors.name ? 'sf-ab-name-err' : undefined">
                <span v-if="draftErrors.name" id="sf-ab-name-err" class="sf-field__error">{{ draftErrors.name }}</span>
              </div>
              <div class="sf-field">
                <label for="sf-ab-company">Company (optional)</label>
                <input id="sf-ab-company" v-model="draft.company" class="sf-input" autocomplete="shipping organization">
              </div>
              <div class="sf-field sf-ab__full">
                <label for="sf-ab-line1">Street address</label>
                <input id="sf-ab-line1" v-model="draft.line1" class="sf-input" autocomplete="shipping address-line1" :aria-invalid="!!draftErrors.line1" :aria-describedby="draftErrors.line1 ? 'sf-ab-line1-err' : undefined">
                <span v-if="draftErrors.line1" id="sf-ab-line1-err" class="sf-field__error">{{ draftErrors.line1 }}</span>
              </div>
              <div class="sf-field">
                <label for="sf-ab-city">City</label>
                <input id="sf-ab-city" v-model="draft.city" class="sf-input" autocomplete="shipping address-level2" :aria-invalid="!!draftErrors.city" :aria-describedby="draftErrors.city ? 'sf-ab-city-err' : undefined">
                <span v-if="draftErrors.city" id="sf-ab-city-err" class="sf-field__error">{{ draftErrors.city }}</span>
              </div>
              <div class="sf-ab__pair">
                <div class="sf-field">
                  <label for="sf-ab-region">State{{ regionRequired(draft.country) ? '' : ' (optional)' }}</label>
                  <input id="sf-ab-region" v-model="draft.region" class="sf-input" autocomplete="shipping address-level1" :aria-invalid="!!draftErrors.region" :aria-describedby="draftErrors.region ? 'sf-ab-region-err' : undefined">
                  <span v-if="draftErrors.region" id="sf-ab-region-err" class="sf-field__error">{{ draftErrors.region }}</span>
                </div>
                <div class="sf-field">
                  <label for="sf-ab-zip">ZIP code</label>
                  <input id="sf-ab-zip" v-model="draft.postalCode" class="sf-input" autocomplete="shipping postal-code" :aria-invalid="!!draftErrors.postalCode" :aria-describedby="draftErrors.postalCode ? 'sf-ab-zip-err' : undefined">
                  <span v-if="draftErrors.postalCode" id="sf-ab-zip-err" class="sf-field__error">{{ draftErrors.postalCode }}</span>
                </div>
              </div>
              <div class="sf-field sf-ab__full">
                <label for="sf-ab-country">Country</label>
                <select id="sf-ab-country" v-model="draft.country" class="sf-input" autocomplete="shipping country-name" :aria-invalid="!!draftErrors.country" :aria-describedby="draftErrors.country ? 'sf-ab-country-err' : undefined">
                  <option v-for="country in formCountries" :key="country">{{ country }}</option>
                </select>
                <span v-if="draftErrors.country" id="sf-ab-country-err" class="sf-field__error">{{ draftErrors.country }}</span>
              </div>
            </div>
            <label v-if="!draft.editId" class="sf-ab__check">
              <input v-model="draft.save" type="checkbox">
              Save to my address book
            </label>
            <div class="sf-ab__actions">
              <template v-if="draft.editId">
                <button type="button" class="sf-button" @click="useDraft('update')">Update saved address</button>
                <button type="button" class="sf-button sf-button--secondary" @click="useDraft('once')">Use for this order only</button>
              </template>
              <button v-else type="button" class="sf-button" @click="useDraft(draft.save ? 'save' : 'once')">Use this address</button>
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
          <button ref="changeButton" type="button" class="sf-ab__link" @click="startNew">+ Add a new address</button>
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
              <button v-if="chosen" type="button" class="sf-ab__link" @click="startEdit">Edit</button>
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
      <div class="sf-ab__chosen">
        <span v-if="bill" class="sf-ab__address">
          <strong>{{ addressTitle(bill) }}</strong>
          <span class="sf-muted">{{ bill.company ? `${bill.name} · ` : '' }}{{ addressLine(bill) }}</span>
        </span>
        <span class="sf-ab__chosen-actions">
          <button v-if="billing.length > 1 || !bill" type="button" class="sf-ab__link sf-ab__link--strong" :aria-expanded="billOpen" aria-controls="sf-ab-bills" @click="billOpen = !billOpen">Change</button>
        </span>
      </div>
      <div v-if="billOpen" id="sf-ab-bills" class="sf-ab__cards" role="radiogroup" aria-labelledby="sf-ab-bill">
        <label v-for="a in billing" :key="a.id" class="sf-ab__choice" :class="{ 'is-selected': billId === a.id, 'is-off': !!cannotBill(a, countries) }">
          <input v-model="billId" type="radio" name="sf-ab-bill" :value="a.id" :disabled="!!cannotBill(a, countries)" @change="billOpen = false">
          <span>
            <strong>{{ addressTitle(a) }}</strong>
            <span class="sf-muted">{{ a.company ? `${a.name} · ` : '' }}{{ addressLine(a) }}</span>
            <span v-if="cannotBill(a, countries)" class="sf-ab__why">{{ cannotBill(a, countries) }}</span>
          </span>
        </label>
      </div>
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

.sf-ab__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.sf-ab__full {
  grid-column: 1 / -1;
}

.sf-ab__pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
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
  .sf-ab__choices,
  .sf-ab__grid {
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
