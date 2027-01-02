<script setup lang="ts">
// Who something in a store is for: everyone, or the people chosen here — a contact list, tag or group, and customers by
// name, together. Price lists use it; anything else with the same question (which products a company sees) can too, by
// saying what it gives (`what`). The rules are in src/b2b/whoFor.ts; the page owns the choice and saves it.
import { computed, ref, toRaw } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'
import CustomerPickerDialog from './CustomerPickerDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { addCustomers, countText, isChosen, removeCustomers, sameCustomer } from '@/b2b/whoFor'
import type { ChosenCustomer, WhoFor } from '@/b2b/whoFor'
import { CUSTOMER_GROUPS } from '@/b2b/settings'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useCommercePlan } from '@/composables/useCommercePlan'
import { usePlgLinks } from '@/composables/usePlgLinks'
import { useToast } from '@/composables/useToast'
import { useContactsStore } from '@/stores/useContacts'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { PRICING_ATTRIBUTES, PRICING_OPERATORS } from '@/stores/useProductExtras'

const who = defineModel<WhoFor>({ required: true })
const props = withDefaults(defineProps<{
  accountId: string
  /** What the people chosen get, as it reads in a sentence. */
  what?: string
  /** What stops it from being saved, once someone has tried. */
  error?: string
  /** Whether it can be for everyone. Not where a choice for everyone is no choice, such as products kept for some. */
  everyone?: boolean
  /** The store it is in, by its id or name: only that store's companies can be chosen. */
  store?: string
}>(), { what: 'these prices', error: '', everyone: true, store: '' })

const contacts = useContactsStore()
const { contacts: people, tradeCompanies } = useAccountRecords(() => props.accountId)
const { planName, customersByName } = useCommercePlan(() => props.accountId)
const links = usePlgLinks()
const route = useRoute()
const toast = useToast()
const { xs } = useDisplay()

const change = (part: Partial<WhoFor>) => { who.value = { ...who.value, ...part } }
const upgrade = computed(() => links.plans(props.accountId, { return: route.fullPath }))

/* ── A list, tag or group ── */

const values = computed<string[]>(() => {
  if (who.value.attribute === 'Contact Lists') return contacts.lists.map(({ name }) => name)
  if (who.value.attribute === 'Contact Tags') return [...new Set(toRaw(people.value).flatMap(({ tags }) => tags))].sort()
  return [...CUSTOMER_GROUPS]
})
/** Nothing to pick: what is missing, and where it is made. */
const missing = computed(() => {
  if (values.value.length) return null
  return who.value.attribute === 'Contact Lists'
    ? { text: 'You have no contact lists yet.', action: 'Create a list', to: { name: 'CreateList', params: { accountId: props.accountId } } }
    : { text: 'None of your contacts has a tag yet.', action: 'Open contacts', to: { name: 'AllContacts', params: { accountId: props.accountId } } }
})

/* ── Companies ── */

const trade = useTradeAccountsStore()
const channels = useSalesChannelsStore()
const firms = computed(() => tradeCompanies.value.flatMap(({ id, name, channelId, parentId, address }) => {
  const channel = channels.channels.find((one) => one.id === channelId)
  if (props.store && ![channel?.id, channel?.name].includes(props.store)) return []
  const buyers = trade.buyers.filter(({ companyId }) => companyId === id).map((one) => one.name)
  return [{ id, name, about: [parentId ? `Part of ${trade.companyById(parentId)?.name ?? 'a business'}` : address.city, ...buyers].filter(Boolean).join(' · ') }]
}))
const fits = (_value: string, typed: string, item?: { raw: { name: string; about: string } }) => `${item?.raw.name} ${item?.raw.about}`.toLowerCase().includes(typed.toLowerCase())
/** One that was removed since keeps its name here until it is taken off. */
const chooseCompanies = (ids: string[]) => change({ companies: ids.flatMap((id) => { const one = firms.value.find((firm) => firm.id === id) ?? who.value.companies.find((firm) => firm.id === id); return one ? [{ id, name: one.name }] : [] }) })

/* ── Customers by name ── */

const PAGE = 10
const adding = ref(false)
const search = ref('')
const page = ref(1)
const ticked = ref<string[]>([])

const customers = computed(() => who.value.customers)
const long = computed(() => customers.value.length > PAGE)
const found = computed(() => {
  const words = (long.value ? search.value ?? '' : '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  return customers.value.filter(({ name, email, company }) => words.every((word) => `${name} ${email} ${company ?? ''}`.toLowerCase().includes(word)))
})
const pages = computed(() => Math.max(1, Math.ceil(found.value.length / PAGE)))
const at = computed(() => Math.min(page.value, pages.value))
const shown = computed(() => found.value.slice((at.value - 1) * PAGE, at.value * PAGE))
const allTicked = computed(() => found.value.length > 0 && found.value.every(({ email }) => ticked.value.includes(email)))

/** Chosen once and deleted from Contacts since: they get nothing by being here, and go at the next save. */
const known = computed(() => {
  const wanted = new Set(customers.value.map(({ email }) => email.toLowerCase()))
  return new Set(wanted.size ? toRaw(people.value).filter(({ email }) => wanted.has(email.toLowerCase())).map(({ email }) => email.toLowerCase()) : [])
})
const isGone = ({ email }: ChosenCustomer) => !known.value.has(email.toLowerCase())
const detail = (one: ChosenCustomer) => (isGone(one) ? 'No longer in your contacts. Removed when you save.' : one.company)

function add(more: ChosenCustomer[]) {
  const next = addCustomers(customers.value, more)
  const count = next.length - customers.value.length
  change({ customers: next })
  search.value = ''
  page.value = 1
  toast.success(`${countText(count)} added. Save the page to keep this.`)
}
function remove(emails: string[]) {
  const before = customers.value
  const gone = before.filter(({ email }) => emails.some((one) => sameCustomer({ email: one }, { email })))
  change({ customers: removeCustomers(before, emails) })
  ticked.value = ticked.value.filter((email) => !isChosen(gone, email))
  toast.success(gone.length === 1 ? `${gone[0]!.name} removed` : `${countText(gone.length)} removed`, { action: { label: 'Undo', onClick: () => change({ customers: before }) } })
}
const tick = (email: string, on: boolean | null) => { ticked.value = on ? [...ticked.value, email] : ticked.value.filter((one) => one !== email) }
const tickAll = (on: boolean | null) => { ticked.value = on ? found.value.map(({ email }) => email) : [] }
</script>

<template>
  <div class="who">
    <div v-if="everyone" class="who__ways" role="group" :aria-label="`Who gets ${what}`">
      <MpOptionCard :selected="!who.everyone" icon="users" title="Only people I choose" description="A contact list, companies or customers by name." @click="change({ everyone: false })" />
      <MpOptionCard :selected="who.everyone" icon="globe" title="Everyone" description="Every shopper, and guests who are not signed in." @click="change({ everyone: true })" />
    </div>

    <MpAlert v-if="who.everyone" tone="warning" live="polite" :title="`Every shopper gets ${what}`">
      Guests too, without signing in. To keep them to some customers, pick “Only people I choose”.
    </MpAlert>

    <template v-else>
      <MpAlert v-if="error" tone="error">{{ error }}</MpAlert>
      <p class="text-body-2 text-medium-emphasis mb-0">A shopper who fits any of these gets {{ what }}. Guests never do.</p>

      <MpFormField label="A contact list, tag or group">
        <div class="who__rule">
          <v-select :model-value="who.attribute" :items="[...PRICING_ATTRIBUTES] as string[]" aria-label="Kind" hide-details @update:model-value="(attribute: string) => change({ attribute, value: '' })" />
          <v-select :model-value="who.operator" :items="[...PRICING_OPERATORS] as string[]" aria-label="Operator" hide-details @update:model-value="(operator: string) => change({ operator })" />
          <!-- Cleared, the field gives null: nobody is chosen by it. -->
          <v-combobox :model-value="who.value || null" :items="values" aria-label="Name" placeholder="None" hide-details :clearable="!!who.value" @update:model-value="(value: string | null) => change({ value: value ?? '' })" />
        </div>
        <p v-if="missing" class="text-body-2 text-medium-emphasis mt-2 mb-0">
          {{ missing.text }} <RouterLink :to="missing.to" class="mp-link">{{ missing.action }}</RouterLink>
        </p>
      </MpFormField>

      <div class="who__or" aria-hidden="true">or</div>

      <v-autocomplete
        v-if="firms.length || who.companies.length" :model-value="who.companies.map(({ id }) => id)" :items="firms" item-title="name" item-value="id" :custom-filter="fits" label="Companies" placeholder="Search by company, city or buyer"
        multiple chips closable-chips :hint="who.companies.length ? `Whoever buys for them gets ${what}, at every location. It stays with the company: a buyer does not take it to another one.` : ''" persistent-hint @update:model-value="chooseCompanies"
      >
        <template #item="{ props: itemProps, item }"><v-list-item v-bind="itemProps" :subtitle="item.raw.about" /></template>
      </v-autocomplete>
      <MpFormField v-else label="Companies">
        <p class="who__none">{{ store ? 'This store has no companies yet.' : 'You have no companies yet.' }} <RouterLink :to="{ name: 'Companies', params: { accountId } }" class="mp-link">Open companies</RouterLink></p>
      </MpFormField>

      <div class="who__or" aria-hidden="true">or</div>

      <section class="who__named" aria-labelledby="who-named">
        <div class="who__head">
          <h3 id="who-named" class="who__label">Customers by name<template v-if="customers.length"> ({{ customers.length.toLocaleString('en-US') }})</template></h3>
          <v-btn v-if="customersByName" variant="outlined" prepend-icon="plus" @click="adding = true">Add customers</v-btn>
        </div>

        <!-- A plan without it: what it is stays in view, and what was chosen before is kept. -->
        <MpAlert v-if="!customersByName && customers.length" tone="warning" live="off" :title="who.value ? `These customers don’t get ${what} now` : `Nobody gets ${what} now`">
          You are on {{ planName }}, and choosing customers by name comes with Professional. They stay on this list, and get {{ what }} again once you upgrade.<template v-if="!who.value"> Until then, you can choose a contact list above.</template>
          <template #actions><v-btn :to="upgrade" variant="outlined" size="small">Upgrade to Professional</v-btn></template>
        </MpAlert>
        <div v-else-if="!customersByName" class="who__locked">
          <v-icon size="20" aria-hidden="true">lock</v-icon>
          <div class="who__locked-text">
            <strong>Give {{ what }} to customers by name</strong>
            <span>It comes with Professional. You are on {{ planName }}, where a contact list, tag or group works.</span>
          </div>
          <v-btn :to="upgrade" variant="outlined">Upgrade to Professional</v-btn>
        </div>
        <p v-else-if="!customers.length" class="who__none">No customers chosen. Search for them, or paste their emails.</p>

        <div v-if="customers.length" class="who__list">
          <div v-if="long || ticked.length" class="who__tools">
            <v-checkbox v-if="customersByName" :model-value="allTicked" :indeterminate="ticked.length > 0 && !allTicked" :disabled="!found.length" hide-details class="flex-grow-0" @update:model-value="tickAll">
              <template #label>{{ ticked.length ? `${ticked.length} selected` : 'Select all' }}</template>
            </v-checkbox>
            <v-btn v-if="ticked.length" variant="text" color="error" prepend-icon="trash-2" @click="remove(ticked)">Remove</v-btn>
            <v-text-field v-if="long" v-model="search" prepend-inner-icon="search" placeholder="Search this list" aria-label="Search the customers on this list" hide-details clearable class="who__search" @update:model-value="page = 1; ticked = []" />
          </div>
          <ul v-if="shown.length" class="who__rows" aria-label="Customers on this list">
            <li v-for="one in shown" :key="one.email">
              <MpListRow :title="one.name">
                <template #subtitle>
                  <span class="who__more"><span>{{ one.email }}</span><span v-if="detail(one)">{{ detail(one) }}</span></span>
                </template>
                <template v-if="customersByName" #lead>
                  <v-checkbox-btn :model-value="ticked.includes(one.email)" :aria-label="`Select ${one.name}`" @update:model-value="(on: boolean | null) => tick(one.email, on)" />
                </template>
                <template v-if="customersByName" #trailing>
                  <v-btn icon="x" variant="text" density="comfortable" :aria-label="`Remove ${one.name}`" @click="remove([one.email])" />
                </template>
              </MpListRow>
            </li>
          </ul>
          <p v-else class="who__none">Nobody on this list matches “{{ search }}”.</p>
          <v-pagination v-if="pages > 1" :model-value="at" :length="pages" density="comfortable" :total-visible="xs ? 3 : 5" aria-label="Pages of customers" @update:model-value="(to: number) => { page = to }" />
        </div>
      </section>
    </template>

    <CustomerPickerDialog v-model="adding" :people="people" :customers="customers" @add="add" />
  </div>
</template>

<style scoped lang="scss">
.who {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
}

.who__ways {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-12);
}

.who__rule {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) minmax(0, 2fr);
  gap: var(--mp-space-12);
}

.who__or {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);

  &::before,
  &::after {
    content: '';
    flex: 1 1 0;
    border-top: 1px solid var(--border-subtle);
  }
}

.who__named {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.who__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8) var(--mp-space-12);
}

/* The look of a field's own label, on a heading. */
.who__label {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: 500;
}

/* The email and the company beside each other, or under each other where that is too wide. */
.who__more {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--mp-space-12);
  overflow-wrap: anywhere;
}

.who__none {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-14);
}

.who__locked {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-gap);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
}

.who__locked-text {
  flex: 1 1 240px;
  display: flex;
  flex-direction: column;
  font-size: var(--mp-fontSize-14);

  span {
    color: var(--text-muted);
    font-size: var(--mp-fontSize-13);
  }
}

.who__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-12);
}

.who__search {
  flex: 1 1 var(--mp-component-toolbar-searchMinWidth);
  max-width: var(--mp-component-toolbar-searchWidth);
  margin-left: auto;
}

.who__rows {
  margin: 0;
  padding: 0;
  list-style: none;

  li + li {
    border-top: 1px solid var(--border-subtle);
  }
}

@container (max-width: #{$mp-layout-breakpointCompact}) {
  .who__ways,
  .who__rule {
    grid-template-columns: minmax(0, 1fr);
  }

  .who__search {
    flex-basis: 100%;
    max-width: none;
  }
}
</style>
