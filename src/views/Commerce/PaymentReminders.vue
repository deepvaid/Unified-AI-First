<script setup lang="ts">
// B2B Settings › Payment reminders: when emails about an invoice go out (up to three), to whom and what they say, with the
// email itself beside the form and the next ones that will go. The rules are src/b2b/reminders.ts.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { invoiceDate, owedOn } from '@/b2b/invoices'
import { MOST_REMINDERS, REMINDER_TAGS, comingReminders, dueWords, filled, reminderProblems, reminderWhen } from '@/b2b/reminders'
import type { ReminderRules } from '@/b2b/reminders'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { useTradeStore } from '@/composables/useTradeStore'
import { localDateKey } from '@/maropay/model'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import TradeStoreHeader from '@/components/b2b/TradeStoreHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'

const route = useRoute()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const accountId = computed(() => String(route.params.accountId))
const { store, storeId, format } = useTradeStore(accountId)
const today = localDateKey(Date.now())
const WHOM = [{ value: 'buyer', label: 'Who ordered' }, { value: 'admin', label: 'Company admin' }, { value: 'both', label: 'Both' }]

const form = ref<ReminderRules>({ ...desk.remindersOf(storeId.value) })
const load = () => { const kept = desk.remindersOf(storeId.value); form.value = { ...kept, days: [...kept.days], skip: [...kept.skip] } }
watch(storeId, load, { immediate: true })
const DAYS = [-14, -7, -3, -1, 0, 1, 3, 7, 14, 30].map((value) => ({ value, title: reminderWhen(value) }))
const problems = computed(() => (form.value.on ? reminderProblems(form.value) : {}))
const changed = computed(() => JSON.stringify(form.value) !== JSON.stringify({ ...desk.remindersOf(storeId.value) }))
function add() {
  const free = [7, 1, -3, 14, 0].find((day) => !form.value.days.includes(day))
  if (free !== undefined) form.value.days = [...form.value.days, free]
}
function save() {
  if (Object.keys(problems.value).length) return
  desk.saveReminders(storeId.value, form.value)
  load()
  toast.success(form.value.on ? 'Saved. Reminders go out by themselves.' : 'Reminders are off')
}

const companies = computed(() => trade.companies.filter(({ channelId, id }) => channelId === storeId.value && trade.creditFor(trade.companyById(id)!).paymentTerms !== 'none'))
const coming = computed(() => comingReminders(trade.invoices.filter(({ channelId }) => channelId === storeId.value), form.value, today))
const nameOf = (id: string) => trade.companyById(id)?.name ?? 'A company'
/** The next email as it will read; an example when nothing is on its way. */
const example = computed(() => coming.value[0])
const facts = computed(() => (example.value
  ? { COMPANY: nameOf(example.value.invoice.companyId), INVOICE: example.value.invoice.number, AMOUNT: format(owedOn(example.value.invoice)), DUE: invoiceDate(example.value.invoice.due), WHEN: dueWords(example.value.days) }
  : { COMPANY: 'Northside Tire & Brake', INVOICE: 'INV-1042', AMOUNT: '$420.00', DUE: invoiceDate(today), WHEN: dueWords(form.value.days[0] ?? 0) }))
const payLink = computed(() => ({ path: `/accounts/${accountId.value}/sales_channels/${storeId.value}/storefront/account/invoices`, query: example.value ? { pay: example.value.invoice.number, as: trade.members(trade.companyById(example.value.invoice.companyId)!)[0]?.email } : {} }))
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(changed)
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <TradeStoreHeader title="Payment reminders" subtitle="Emails that ask for the money, so nobody has to." :back-to="{ name: 'B2BSettings', params: { accountId }, query: { store: storeId } }">
      <template #actions><v-btn color="primary" variant="flat" :disabled="!changed || !!Object.keys(problems).length" @click="save">Save</v-btn></template>
    </TradeStoreHeader>
    <div class="pr">
      <div class="pr__form">
        <v-card flat border rounded="lg" class="pr__card">
          <v-switch v-model="form.on" color="primary" hide-details label="Send payment reminders" />
          <template v-if="form.on">
            <MpFormSection :heading-level="2" title="When they go out" />
            <ol class="pr__days">
              <li v-for="(day, index) in form.days" :key="index">
                <v-select :model-value="day" :items="DAYS.some(({ value }) => value === day) ? DAYS : [...DAYS, { value: day, title: reminderWhen(day) }]" :aria-label="`Reminder ${index + 1}`" hide-details @update:model-value="form.days = form.days.map((one, at) => (at === index ? $event : one))" />
                <v-btn icon="x" variant="text" size="small" :aria-label="`Remove reminder ${index + 1}`" @click="form.days = form.days.filter((_, at) => at !== index)" />
              </li>
            </ol>
            <p v-if="problems.days" class="pr__problem" role="alert">{{ problems.days }}</p>
            <v-btn v-if="form.days.length < MOST_REMINDERS" variant="text" size="small" prepend-icon="plus" class="align-self-start" @click="add">Add a reminder</v-btn>
            <p class="pr__note">Three at most. They stop as soon as the invoice is paid.</p>
            <MpFormField label="Who gets them"><MpSegmentedControl :model-value="form.to" :items="WHOM" :ariaLabel="'Who gets them'" @update:model-value="form.to = ($event ?? 'buyer') as ReminderRules['to']" /></MpFormField>
            <v-select v-model="form.skip" :items="companies" item-title="name" item-value="id" label="Companies that get none" multiple chips closable-chips placeholder="Nobody: every company on terms gets them" />
          </template>
        </v-card>
        <v-card v-if="form.on" flat border rounded="lg" class="pr__card">
          <MpFormSection :heading-level="2" title="What they say" />
          <MpFormGrid>
            <v-text-field v-model="form.subject" label="Subject *" :error-messages="problems.subject" />
            <v-textarea v-model="form.message" label="Message *" rows="7" auto-grow :error-messages="problems.message" />
          </MpFormGrid>
          <div class="pr__tags"><span class="pr__note">Add</span><v-btn v-for="tag in REMINDER_TAGS" :key="tag.key" variant="outlined" size="small" @click="form.message = `${form.message} {{${tag.key}}}`">{{ tag.label }}</v-btn></div>
        </v-card>
      </div>
      <aside v-if="form.on" class="pr__side" aria-label="The email">
        <v-card flat border rounded="lg" class="pr__card">
          <h2 class="pr__sentence"><template v-if="example"><span class="is-ink">{{ nameOf(example.invoice.companyId) }}</span> gets the next one {{ example.date === today ? 'today' : `on ${invoiceDate(example.date)}` }}</template><template v-else>Nothing is owed, so no reminder is on its way</template></h2>
          <div class="pr__mail">
            <p class="pr__note">From {{ store?.name }}</p>
            <h3>{{ filled(form.subject, facts) }}</h3>
            <p class="pr__body">{{ filled(form.message, facts) }}</p>
            <v-btn color="primary" variant="flat" :to="payLink" target="_blank">Pay {{ facts.AMOUNT }}</v-btn>
          </div>
        </v-card>
        <v-card v-if="coming.length" flat border rounded="lg" class="pr__card">
          <MpFormSection :heading-level="2" title="Next to go" />
          <div><MpListRow v-for="one in coming.slice(0, 6)" :key="`${one.invoice.number} ${one.days}`" variant="divided" density="compact" :title="`${one.invoice.number} · ${nameOf(one.invoice.companyId)}`" :subtitle="`${invoiceDate(one.date)}, ${reminderWhen(one.days).toLowerCase()}`" /></div>
        </v-card>
      </aside>
    </div>
    <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
  </div>
</template>

<style scoped lang="scss">
.pr {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  align-items: start;
  gap: var(--mp-space-16);
}

.pr__form,
.pr__side {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.pr__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

.pr__days {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: var(--mp-space-8);
    max-width: 360px;
  }
}

.pr__note,
.pr__problem {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.pr__problem {
  color: rgb(var(--v-theme-error));
}

.pr__tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
}

.pr__sentence {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
  text-wrap: pretty;

  .is-ink {
    color: var(--text-primary);
  }
}

.pr__mail {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-12);
  padding: var(--mp-space-20);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);

  h3 {
    margin: 0;
    color: var(--text-primary);
    font-size: var(--mp-fontSize-16);
    font-weight: 600;
  }
}

.pr__body {
  margin: 0;
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  line-height: 1.6;
  white-space: pre-line;
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .pr {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
