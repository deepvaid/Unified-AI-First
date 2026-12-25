<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isAhead, whenText, type Booking } from '@/bookings/bookings'
import { readWeek } from '@/bookings/read'
import { MAX_SEATS, MAX_WEEK, bookTitle, lengthText, seatsText, weekText, type Asked, type BookingSetup } from '@/bookings/setup'
import { formatMoney, fromDecimal } from '@/maropay/money'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { useBookingsStore } from '@/stores/useBookings'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useStoreMakerStore } from '@/stores/useStoreMaker'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'

// Store editor › Bookings: who booked a time with the store, and what can be booked. Da Vinci adds the
// booking page to a store it made (src/storeMaker/features.ts); from here on the merchant runs it by
// hand, or goes on asking Da Vinci. The rules are in src/bookings/.

const route = useRoute()
const router = useRouter()
const toast = useToast()
const bookings = useBookingsStore()

const accountId = computed(() => String(route.params.accountId ?? ''))
const channelId = computed(() => String(route.params.channelId ?? ''))
const channel = computed(() => useSalesChannelsStore().getChannel(accountId.value, channelId.value))
const setup = computed(() => bookings.setupFor(channelId.value))
const brief = computed(() => useStoreMakerStore().briefs(accountId.value).find((each) => each.store?.channelId === channelId.value))
const currency = computed(() => channel.value?.webStore?.currency ?? 'USD')
const price = (amount: number, code = currency.value) => formatMoney(fromDecimal(String(amount), code))
const pageHref = computed(() => router.resolve({ name: 'StorefrontBooking', params: { accountId: accountId.value, channelId: channelId.value } }).href)

const facts = computed(() => (setup.value ? [
  { label: 'When', value: weekText(setup.value.week).replace(/^./, (first) => first.toUpperCase()) },
  { label: 'Room for', value: seatsText(setup.value.seats).replace(/^up to /, '').replace(/^one person at a time$/, '1 person') },
  { label: 'Price', value: setup.value.price === null ? 'Free' : `${price(setup.value.price)}${setup.value.seats === 1 ? '' : ' each'}, paid on the day` },
  ...(setup.value.minutes ? [{ label: 'Length', value: lengthText(setup.value.minutes).replace(/^./, (first) => first.toUpperCase()) }] : []),
] : []))

// ── The list ─────────────────────────────────────────────────────────
type Tab = 'upcoming' | 'past' | 'canceled'
const tab = ref<Tab>('upcoming')
const search = ref('')
const now = ref(new Date())
watch([tab, () => bookings.bookingsFor(channelId.value).length], () => { now.value = new Date() })
const tabOf = (booking: Booking): Tab => (booking.status === 'Canceled' ? 'canceled' : isAhead(booking, now.value) ? 'upcoming' : 'past')
const all = computed(() => bookings.bookingsFor(channelId.value))
const tabs = computed(() => ([['upcoming', 'Upcoming'], ['past', 'Past'], ['canceled', 'Canceled']] as const).map(([key, label]) => ({ key, label, count: all.value.filter((booking) => tabOf(booking) === key).length })))
const rows = computed(() => {
  const words = search.value.trim().toLowerCase()
  const found = all.value.filter((booking) => tabOf(booking) === tab.value && (!words || [booking.name, booking.email, booking.phone, booking.number].some((value) => value.toLowerCase().includes(words))))
  // What comes next first; what has been, the latest first.
  return tab.value === 'upcoming' ? found : found.reverse()
})
const { visibleHeaders } = useResponsiveTableHeaders([
  { title: 'When', key: 'when', sortable: false },
  { title: 'Name', key: 'name', sortable: false },
  { title: 'People', key: 'people', sortable: false, align: 'end' as const },
  { title: 'Phone', key: 'phone', sortable: false, hideBelow: 'md' },
  { title: 'Note', key: 'answer', sortable: false, hideBelow: 'lg' },
  { title: 'Number', key: 'number', sortable: false, hideBelow: 'md' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
])
const empty = computed(() => search.value.trim()
  ? { title: 'No booking matches', description: 'Try a name, an email address or a booking number.' }
  : tab.value === 'upcoming' ? { title: 'No one has booked yet', description: 'Bookings from the store show here as they come in.' }
    : tab.value === 'past' ? { title: 'Nothing has been yet', description: 'A booking moves here once its time has come.' } : { title: 'No canceled bookings', description: 'A booking that you or the shopper cancels shows here.' })

const canceling = ref<Booking | null>(null)
function cancelBooking(): void {
  const booking = canceling.value
  canceling.value = null
  if (booking && bookings.cancel(channelId.value, booking.id, 'shop')) toast.success(`${booking.name}’s booking is canceled.`)
}

// ── What can be booked ───────────────────────────────────────────────
const drawer = ref(false)
const form = ref({ open: true, week: '', seats: 1 as number | string, price: '' as number | string | null, minutes: '' as number | string | null, phone: 'optional' as Asked, question: '', about: '' })
const tried = ref(false)
const PHONE_OPTIONS: { value: Asked; title: string }[] = [{ value: 'required', title: 'Required' }, { value: 'optional', title: 'Optional' }, { value: 'off', title: 'Don’t ask' }]
function openSettings(): void {
  const now = setup.value
  if (!now) return
  form.value = { open: now.open, week: weekText(now.week), seats: now.seats, price: now.price, minutes: now.minutes, phone: now.phone, question: now.question, about: now.about }
  tried.value = false
  drawer.value = true
}
const week = computed(() => readWeek(form.value.week, { loose: true, step: Math.max(30, Number(form.value.minutes) || 60) }))
const number = (value: number | string | null): number | null => (value === null || String(value).trim() === '' ? null : Number(value))
const errors = computed(() => {
  const found: Partial<Record<'week' | 'seats' | 'price' | 'minutes', string>> = {}
  const { days, times, week: slots } = week.value
  if (!slots.length) found.week = days.length ? 'Say at what time: “Saturdays at 10 and 2”.' : times.length ? 'Say on which days: “Saturdays at 10 and 2”.' : 'Write the days and the times: “Saturdays at 10 and 2”.'
  else if (slots.length > MAX_WEEK) found.week = `That is more than ${MAX_WEEK} times a week.`
  const [seats, cost, minutes] = [number(form.value.seats), number(form.value.price), number(form.value.minutes)]
  if (seats === null || !Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) found.seats = `Enter a whole number from 1 to ${MAX_SEATS}.`
  if (cost !== null && !(cost >= 0)) found.price = 'Enter a price, or leave it empty when it is free.'
  if (minutes !== null && !(Number.isInteger(minutes) && minutes >= 5 && minutes <= 1440)) found.minutes = 'Enter 5 minutes or more, or leave it empty.'
  return found
})
const shown = computed(() => (tried.value ? errors.value : {}))
const weekHint = computed(() => (week.value.week.length ? `Reads as: ${weekText(week.value.week)}` : 'For example: Saturdays at 10 and 2, Sundays at 11'))
function save(): void {
  tried.value = true
  if (!setup.value || Object.keys(errors.value).length) return
  const next: BookingSetup = {
    ...setup.value, open: form.value.open, week: week.value.week, seats: Number(form.value.seats), price: number(form.value.price) || null, minutes: number(form.value.minutes),
    phone: form.value.phone, question: form.value.question.trim(), about: form.value.about.trim(),
  }
  bookings.setSetup(channelId.value, next)
  drawer.value = false
  toast.success('The booking page is changed.')
}
</script>

<template>
  <div v-if="channel" class="h-100 d-flex flex-column ga-5">
    <MpPageHeader title="Bookings" :subtitle="`Who booked a time with ${channel.name}`">
      <template v-if="setup" #actions>
        <v-btn v-if="brief" variant="outlined" prepend-icon="sparkles" :to="{ name: 'DaVinciStore', params: { accountId, briefId: brief.id } }">Change with Da Vinci</v-btn>
        <v-btn variant="outlined" prepend-icon="external-link" :href="pageHref" target="_blank">View the page</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="sliders-horizontal" @click="openSettings">Booking settings</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter bookings" />
      </template>
    </MpPageHeader>

    <MpAlert v-if="!setup" tone="info" live="off" title="This store takes no bookings now">What was booked before stays here.</MpAlert>
    <MpAlert v-else-if="!setup.open" tone="info" live="off" title="Bookings are closed for now">
      The page tells shoppers so. What was booked stands.
      <template #actions><v-btn variant="outlined" size="small" @click="openSettings">Open them again</v-btn></template>
    </MpAlert>

    <v-card v-if="setup" flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader :title="bookTitle(setup.what)" :heading-level="2" />
      <dl class="mp-label-value store-bookings__facts">
        <div v-for="fact in facts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
      </dl>
    </v-card>

    <v-card flat border rounded="lg">
      <MpDataTableToolbar v-model:search="search" search-placeholder="Search bookings" :total-count="rows.length" />
      <v-data-table v-if="rows.length" :headers="visibleHeaders" :items="rows" item-value="id" :items-per-page="25" :hide-default-footer="rows.length <= 25">
        <template #item.when="{ item }">
          <span class="font-weight-medium">{{ whenText(item, now) }}</span>
        </template>
        <template #item.name="{ item }">
          <div>{{ item.name }}</div>
          <a class="mp-link text-caption" :href="`mailto:${item.email}`">{{ item.email }}</a>
        </template>
        <template #item.phone="{ item }">{{ item.phone || '—' }}</template>
        <template #item.answer="{ item }">{{ item.answer || '—' }}</template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu v-if="tab === 'upcoming'" :ariaLabel="`Actions for ${item.name}’s booking`" :item-label="item.name">
            <MpMenuItem title="Cancel booking" icon="calendar-x" danger @click="canceling = item" />
          </MpRowActionsMenu>
          <MpStatusChip v-else-if="tab === 'canceled'" :status="item.canceledBy === 'shop' ? 'Canceled by you' : 'Canceled by shopper'" size="sm" />
        </template>
      </v-data-table>
      <MpEmptyState v-else icon="calendar-check" :title="empty.title" :description="empty.description" />
    </v-card>

    <MpDrawerWrapper v-model="drawer" title="Booking settings" subtitle="Shoppers see a change as soon as you save">
      <MpFormGrid :cols="2">
        <v-switch v-model="form.open" label="Take bookings" hint="Off: the page says that the store takes no new bookings for now." persistent-hint class="mp-form-grid__full" />
        <MpFormSection title="When and how many" />
        <v-textarea v-model="form.week" label="Days and times *" rows="2" auto-grow :hint="weekHint" persistent-hint :error-messages="shown.week" class="mp-form-grid__full" />
        <v-text-field v-model="form.seats" label="People at one time *" type="number" min="1" :error-messages="shown.seats" />
        <v-text-field v-model="form.minutes" label="How long it takes" type="number" min="5" suffix="minutes" :error-messages="shown.minutes" />
        <v-text-field v-model="form.price" label="Price for one person" type="number" min="0" step="0.01" :suffix="currency" hint="Leave it empty when it is free. People pay when they come." persistent-hint :error-messages="shown.price" class="mp-form-grid__full" />
        <MpFormSection title="On the page" />
        <v-textarea v-model="form.about" label="About it" rows="3" maxlength="400" placeholder="What people do, what to bring, where to go" class="mp-form-grid__full" />
        <v-select v-model="form.phone" label="Phone number" :items="PHONE_OPTIONS" />
        <v-text-field v-model="form.question" label="Extra question" maxlength="80" placeholder="Anything we should know?" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="outlined" @click="drawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      :model-value="!!canceling"
      title="Cancel this booking?"
      :message="canceling ? `${canceling.name}, ${whenText(canceling, now)}. The places are free again. Tell ${canceling.name.split(' ')[0]} yourself: no email is sent.` : ''"
      confirm-label="Cancel booking"
      cancel-label="Keep booking"
      danger
      @update:model-value="canceling = null"
      @confirm="cancelBooking"
    />
  </div>
</template>

<style scoped>
.store-bookings__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--mp-space-16);
  margin-top: var(--mp-component-card-gap);
}
</style>
