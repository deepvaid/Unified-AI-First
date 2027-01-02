<script setup lang="ts">
// Adds customers to something by name (src/b2b/whoFor.ts): search and tick several, or paste their emails.
// Who is on the list already is shown ticked and cannot be added twice; pasted emails say who was not found.
// It only hands back who to add: the page keeps the list, and nothing is saved here.
import { computed, ref, toRaw, watch } from 'vue'
import { useDisplay } from 'vuetify'
import MpAlert from '@/components/MpAlert.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { addCustomers, countText, findCustomers, isChosen, readEmails, removeCustomers } from '@/b2b/whoFor'
import type { ChosenCustomer } from '@/b2b/whoFor'
import type { Contact } from '@/stores/useContacts'

const model = defineModel<boolean>({ required: true })
const props = defineProps<{
  /** Everyone who can be chosen: the account's contacts. */
  people: Contact[]
  /** Who is on the list already. */
  customers: ChosenCustomer[]
}>()
const emit = defineEmits<{ add: [customers: ChosenCustomer[]] }>()
const { xs } = useDisplay()

const STEP = 50
const WAYS = [{ value: 'search', label: 'Search' }, { value: 'paste', label: 'Paste emails' }]
const way = ref('search')
const text = ref('')
const pasted = ref('')
const limit = ref(STEP)
const ticked = ref<ChosenCustomer[]>([])

watch(model, (open) => {
  if (!open) return
  way.value = 'search'
  text.value = pasted.value = ''
  limit.value = STEP
  ticked.value = []
})
watch(text, () => { limit.value = STEP })

// Looked through raw: there are 54,000 of them, and nothing here changes one.
const everyone = computed(() => toRaw(props.people))
const results = computed(() => (model.value ? findCustomers(everyone.value, text.value ?? '', limit.value) : { found: [], total: 0 }))
const fresh = computed(() => results.value.found.filter(({ email }) => !isChosen(props.customers, email)))
const allTicked = computed(() => fresh.value.length > 0 && fresh.value.every(({ email }) => isChosen(ticked.value, email)))
const someTicked = computed(() => fresh.value.some(({ email }) => isChosen(ticked.value, email)))
const showing = computed(() => {
  const { found, total } = results.value
  if (!text.value?.trim()) return `The ${found.length.toLocaleString('en-US')} who ordered most`
  return found.length < total ? `${found.length} of ${countText(total)}` : countText(total)
})

function tick(customer: ChosenCustomer, on: boolean | null) {
  ticked.value = on ? addCustomers(ticked.value, [customer]) : removeCustomers(ticked.value, [customer.email])
}
function tickAll(on: boolean | null) {
  ticked.value = on ? addCustomers(ticked.value, fresh.value) : removeCustomers(ticked.value, fresh.value.map(({ email }) => email))
}

const read = computed(() => readEmails(pasted.value ?? '', everyone.value, props.customers))
const anyRead = computed(() => read.value.added.length + read.value.already.length + read.value.unknown.length > 0)
const toAdd = computed(() => (way.value === 'search' ? ticked.value : read.value.added))

function add() {
  emit('add', toAdd.value)
  model.value = false
}
</script>

<template>
  <MpDialog v-model="model" title="Add customers" :fullscreen="xs">
    <MpSegmentedControl v-model="way" :items="WAYS" ariaLabel="How to add customers" class="align-self-start" />

    <template v-if="way === 'search'">
      <!-- The search and the count stay in view while the customers scroll under them. -->
      <div class="picker__top">
        <!-- The toolbar's kind of search: the placeholder is the whole instruction, and there is never a message under it. -->
        <v-text-field
          v-model="text"
          prepend-inner-icon="search"
          placeholder="Search by name, email or company"
          aria-label="Search customers"
          hide-details
          clearable
          autofocus
          class="flex-grow-0"
        />
        <div v-if="results.found.length" class="picker__head">
          <v-checkbox
            :model-value="allTicked"
            :indeterminate="someTicked && !allTicked"
            :disabled="!fresh.length"
            hide-details
            @update:model-value="tickAll"
          >
            <template #label>Select all shown</template>
          </v-checkbox>
          <span class="text-body-2 text-medium-emphasis" role="status">{{ showing }}</span>
        </div>
      </div>
      <div v-if="results.found.length" class="picker">
        <ul class="picker__rows" aria-label="Customers">
          <li v-for="one in results.found" :key="one.id">
            <v-checkbox
              :model-value="isChosen(customers, one.email) || isChosen(ticked, one.email)"
              :disabled="isChosen(customers, one.email)"
              hide-details
              @update:model-value="(on: boolean | null) => tick(one, on)"
            >
              <template #label>
                <span class="picker__who">
                  <span class="picker__name">{{ one.name }}</span>
                  <span class="picker__more">{{ one.email }}<template v-if="one.company"> · {{ one.company }}</template></span>
                </span>
                <span v-if="isChosen(customers, one.email)" class="picker__on">On the list</span>
              </template>
            </v-checkbox>
          </li>
        </ul>
        <v-btn v-if="results.found.length < results.total" variant="text" class="align-self-center" @click="limit += STEP">Show {{ Math.min(STEP, results.total - results.found.length) }} more</v-btn>
      </div>
      <MpEmptyState
        v-else
        icon="user-round-search"
        :title="text?.trim() ? 'No customer matches' : 'No customers have ordered yet'"
        :description="text?.trim() ? 'Check the spelling, or search by email or company.' : 'Search for a contact by name or email.'"
      />
    </template>

    <template v-else>
      <v-textarea
        v-model="pasted"
        label="Customer emails"
        rows="5"
        placeholder="olivia.brown@example.com"
        hint="One to a line, or with commas between them. You can paste a column from a spreadsheet."
        persistent-hint
        autofocus
        class="flex-grow-0"
      />
      <div v-if="anyRead" class="d-flex flex-column ga-2" role="status">
        <p class="text-body-2 mb-0"><strong>{{ countText(read.added.length) }}</strong> ready to add<template v-if="read.already.length">, {{ read.already.length }} on the list already</template>.</p>
        <MpAlert v-if="read.unknown.length" tone="warning" live="off" :title="`${read.unknown.length} not found in your contacts`">
          <ul class="picker__unknown">
            <li v-for="email in read.unknown.slice(0, 10)" :key="email">{{ email }}</li>
            <li v-if="read.unknown.length > 10">and {{ read.unknown.length - 10 }} more</li>
          </ul>
        </MpAlert>
      </div>
    </template>

    <template #footer>
      <v-btn variant="text" @click="model = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!toAdd.length" @click="add">{{ toAdd.length ? `Add ${countText(toAdd.length)}` : 'Add customers' }}</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped lang="scss">
.picker {
  display: flex;
  flex-direction: column;
  margin-top: calc(-1 * var(--mp-component-dialog-gap));
}

.picker__top {
  position: sticky;
  z-index: 1;
  top: calc(-1 * var(--mp-component-dialog-padding));
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  background: var(--surface-overlay);
}

.picker__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  border-bottom: 1px solid var(--border-subtle);
}

.picker__rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.picker__rows :deep(.v-label) {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  min-width: 0;
  padding-block: var(--mp-component-listItem-paddingBlock);
}

.picker__who {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.picker__name {
  color: var(--on-surface);
  font-size: var(--mp-fontSize-14);
}

.picker__more {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  overflow-wrap: anywhere;
}

.picker__on {
  flex: none;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.picker__unknown {
  margin: 0;
  padding-left: var(--mp-space-16);
  overflow-wrap: anywhere;
}
</style>
