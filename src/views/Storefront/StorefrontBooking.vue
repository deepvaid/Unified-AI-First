<script setup lang="ts">
import { computed, inject, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookingErrors, dayOf, freeDays, isAhead, whenText, type BookingField, type BookingInput } from '@/bookings/bookings'
import { bookTitle, lengthText, seatsText, timeText, weekText } from '@/bookings/setup'
import { fromDecimal } from '@/maropay/money'
import { useBookingsStore } from '@/stores/useBookings'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import StorefrontAnchor from './StorefrontAnchor.vue'
import { STOREFRONT } from './storefrontContext'

// Booking a time with a store (/book), and a booking's own page (/book/:bookingId), the link the
// shopper keeps. What can be booked, when and what the form asks is the store's booking setup; the
// rules are src/bookings/bookings.ts. Nothing is paid here: the page says what it costs, and that it
// is paid when they come. A store that takes no bookings, or none for now, says so.

const route = useRoute()
const router = useRouter()
const storefront = inject(STOREFRONT)!
const shopper = useStorefrontShopperStore()
const bookings = useBookingsStore()

const channelId = computed(() => storefront.channel.value.id)
const storeName = computed(() => storefront.chrome.value.wordmark)
const setup = computed(() => bookings.setupFor(channelId.value))
const now = ref(new Date())
const days = computed(() => (setup.value ? freeDays(setup.value, bookings.bookingsFor(channelId.value), now.value) : []))
const price = (amount: number, currency = storefront.currency.value) => storefront.formatMoney(fromDecimal(String(amount), currency))

const facts = computed(() => {
  const at = setup.value
  return at ? [
    { icon: 'calendar', text: weekText(at.week).replace(/^./, (first) => first.toUpperCase()) },
    ...(at.minutes ? [{ icon: 'clock', text: `Takes ${lengthText(at.minutes)}` }] : []),
    { icon: 'users', text: seatsText(at.seats).replace(/^./, (first) => first.toUpperCase()) },
    { icon: 'wallet', text: at.price === null ? 'Free' : `${price(at.price)}${at.seats === 1 ? '' : ' each'}. You pay when you come.` },
  ] : []
})

/** The picture beside the way here on the home page: the merchant changes it there, in the theme. */
const picture = computed(() => {
  const section = storefront.theme.value?.templates.home.find((each) => each.settings.buttonLink === '/book')
  return typeof section?.settings.image === 'string' ? section.settings.image : ''
})

// ── The form ─────────────────────────────────────────────────────────
const form = reactive<BookingInput>({ date: '', time: '', people: 1, name: '', email: '', phone: '', answer: '' })
/** Days shown before "More days": two rows on a phone. */
const DAYS_AT_FIRST = 8
const more = ref(false)
const shownDays = computed(() => (more.value ? days.value : days.value.slice(0, DAYS_AT_FIRST)))
const isFull = (day: (typeof days.value)[number]) => day.times.every((time) => !time.left)
const times = computed(() => days.value.find((day) => day.date === form.date)?.times ?? [])
const left = computed(() => times.value.find((time) => time.time === form.time)?.left ?? setup.value?.seats ?? 1)
/** The most one booking can be for: the places left, and never a list too long to read. */
const most = computed(() => Math.max(1, Math.min(left.value, 20)))

// The first day with a place is chosen to start with, so its times are there to see.
watch(days, (all) => {
  if (!all.some((day) => day.date === form.date)) form.date = all.find((day) => !isFull(day))?.date ?? ''
}, { immediate: true })
watch(times, (all) => {
  if (all.some((time) => time.time === form.time && time.left)) return
  const open = all.filter((time) => time.left)
  form.time = open.length === 1 ? open[0]!.time : ''
}, { immediate: true })
watch(most, (count) => { if (form.people > count) form.people = count })
watch(() => shopper.emailFor(channelId.value), (email) => { if (email && !form.email) form.email = email }, { immediate: true })

const tried = ref(false)
const errors = computed(() => (tried.value && setup.value ? bookingErrors(form, setup.value, days.value) : {}))
const errorId = (field: BookingField) => (errors.value[field] ? `sf-book-${field}-err` : undefined)
const root = ref<HTMLElement | null>(null)
const title = ref<HTMLElement | null>(null)

async function book(): Promise<void> {
  now.value = new Date()
  tried.value = true
  const result = bookings.book(channelId.value, { ...form, people: Number(form.people) }, storefront.currency.value)
  await nextTick()
  if (!result.ok) return void root.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  tried.value = false
  await router.push({ name: 'StorefrontBooking', params: { ...route.params, bookingId: result.booking.id }, state: { booked: true } })
}

const weekday = (date: string) => dayOf(date).toLocaleDateString('en-US', { weekday: 'short' })
const monthDay = (date: string) => dayOf(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

// ── One booking ──────────────────────────────────────────────────────
const bookingId = computed(() => String(route.params.bookingId ?? ''))
const booking = computed(() => (bookingId.value ? bookings.bookingById(channelId.value, bookingId.value) : undefined))
const asking = ref(false)
// Just booked: a keyboard and a screen reader land on what the page says, whether it was drawn anew or not.
const arrive = async () => {
  if (!bookingId.value || !window.history.state?.booked) return
  await nextTick()
  title.value?.focus()
}
onMounted(arrive)
watch(bookingId, arrive)
async function cancel(): Promise<void> {
  asking.value = false
  if (booking.value) bookings.cancel(channelId.value, booking.value.id, 'shopper')
  await nextTick()
  title.value?.focus()
}
</script>

<template>
  <div ref="root" class="sf-book">
    <!-- ── A booking ─────────────────────────────────────────────── -->
    <section v-if="bookingId" class="sf-book__state" aria-labelledby="sf-book-title">
      <template v-if="booking">
        <h1 id="sf-book-title" ref="title" class="sf-page-title" tabindex="-1">{{ booking.status === 'Booked' ? 'You’re booked' : 'This booking is canceled' }}</h1>
        <p v-if="booking.status === 'Booked'">Your number is <strong>{{ booking.number }}</strong>. Keep this page’s link: it always shows your booking.</p>
        <p v-else>The places are free again for someone else.</p>
        <dl class="sf-book__facts sf-book__facts--card">
          <div><dt>What</dt><dd>{{ booking.what.replace(/^./, (first) => first.toUpperCase()) }}</dd></div>
          <div><dt>When</dt><dd>{{ whenText(booking, now) }}</dd></div>
          <div><dt>Who</dt><dd>{{ booking.name }}, {{ booking.people === 1 ? '1 person' : `${booking.people} people` }}</dd></div>
          <div v-if="booking.price !== null && booking.status === 'Booked'"><dt>To pay when you come</dt><dd>{{ price(booking.price * booking.people, booking.currency) }}</dd></div>
        </dl>
        <div class="sf-book__row">
          <StorefrontAnchor href="/" class="sf-button">Back to the store</StorefrontAnchor>
          <template v-if="booking.status === 'Booked' && isAhead(booking, now)">
            <button v-if="!asking" type="button" class="sf-button sf-button--secondary" @click="asking = true">Cancel this booking</button>
            <span v-else class="sf-book__row" role="group" aria-label="Cancel this booking?">
              <button type="button" class="sf-button sf-button--secondary" @click="cancel">Yes, cancel it</button>
              <button type="button" class="sf-book__link" @click="asking = false">Keep it</button>
            </span>
          </template>
          <StorefrontAnchor v-else-if="setup?.open" href="/book" class="sf-button sf-button--secondary">Book again</StorefrontAnchor>
        </div>
      </template>
      <template v-else>
        <h1 id="sf-book-title" class="sf-page-title">We can’t find that booking</h1>
        <p>The link may be out of date, or the booking may be at another store.</p>
        <StorefrontAnchor :href="setup ? '/book' : '/'" class="sf-button">{{ setup ? bookTitle(setup.what) : 'Back to the store' }}</StorefrontAnchor>
      </template>
    </section>

    <!-- ── No bookings, or none for now ─────────────────────────────── -->
    <section v-else-if="!setup || !days.length" class="sf-book__state" aria-labelledby="sf-book-title">
      <h1 id="sf-book-title" class="sf-page-title">{{ setup ? bookTitle(setup.what) : 'Bookings' }}</h1>
      <p>{{ setup ? `${storeName} takes no new bookings for now.` : `${storeName} doesn’t take bookings.` }}</p>
      <StorefrontAnchor href="/" class="sf-button">Back to the store</StorefrontAnchor>
    </section>

    <!-- ── The page ─────────────────────────────────────────────── -->
    <div v-else class="sf-book__page">
      <header class="sf-book__about">
        <h1 class="sf-page-title">{{ bookTitle(setup.what) }}</h1>
        <p v-if="setup.about">{{ setup.about }}</p>
        <ul class="sf-book__list">
          <li v-for="fact in facts" :key="fact.icon"><v-icon size="18" aria-hidden="true">{{ fact.icon }}</v-icon>{{ fact.text }}</li>
        </ul>
        <img v-if="picture" :src="picture" alt="" class="sf-book__picture">
      </header>

      <form class="sf-book__form" novalidate @submit.prevent="book">
        <fieldset class="sf-book__set">
          <legend>Day</legend>
          <div class="sf-book__days">
            <label v-for="day in shownDays" :key="day.date" class="sf-book__pick sf-book__pick--day" :class="{ 'sf-book__pick--on': form.date === day.date }">
              <input v-model="form.date" type="radio" name="sf-book-date" :value="day.date" :disabled="isFull(day)" :aria-invalid="!!errors.date" :aria-describedby="errorId('date')">
              <span>{{ weekday(day.date) }}</span>
              <strong>{{ monthDay(day.date) }}</strong>
              <span v-if="isFull(day)" class="sf-book__small">Full</span>
            </label>
          </div>
          <button v-if="days.length > shownDays.length" type="button" class="sf-book__link" @click="more = true">Show more days</button>
          <p v-if="errors.date" id="sf-book-date-err" class="sf-field__error">{{ errors.date }}</p>
        </fieldset>

        <fieldset v-if="times.length" class="sf-book__set">
          <legend>Time</legend>
          <div class="sf-book__times">
            <label v-for="time in times" :key="time.time" class="sf-book__pick" :class="{ 'sf-book__pick--on': form.time === time.time }">
              <input v-model="form.time" type="radio" name="sf-book-time" :value="time.time" :disabled="!time.left" :aria-invalid="!!errors.time" :aria-describedby="errorId('time')">
              <strong>{{ timeText(time.time).replace(/^noon$/, 'Noon') }}</strong>
              <span v-if="!time.left || (setup.seats > 1 && time.left < setup.seats)" class="sf-book__small">{{ time.left ? `${time.left} left` : 'Full' }}</span>
            </label>
          </div>
          <p v-if="errors.time" id="sf-book-time-err" class="sf-field__error">{{ errors.time }}</p>
        </fieldset>

        <div class="sf-book__grid">
          <div v-if="setup.seats > 1" class="sf-field sf-book__full">
            <label for="sf-book-people">How many people</label>
            <select id="sf-book-people" v-model.number="form.people" class="sf-input" :aria-invalid="!!errors.people" :aria-describedby="errorId('people')">
              <option v-for="count in most" :key="count" :value="count">{{ count }}</option>
            </select>
            <span v-if="errors.people" id="sf-book-people-err" class="sf-field__error">{{ errors.people }}</span>
          </div>
          <div class="sf-field">
            <label for="sf-book-name">Name</label>
            <input id="sf-book-name" v-model="form.name" class="sf-input" autocomplete="name" :aria-invalid="!!errors.name" :aria-describedby="errorId('name')">
            <span v-if="errors.name" id="sf-book-name-err" class="sf-field__error">{{ errors.name }}</span>
          </div>
          <div class="sf-field">
            <label for="sf-book-email">Email</label>
            <input id="sf-book-email" v-model="form.email" class="sf-input" type="email" autocomplete="email" :aria-invalid="!!errors.email" :aria-describedby="errorId('email')">
            <span v-if="errors.email" id="sf-book-email-err" class="sf-field__error">{{ errors.email }}</span>
          </div>
          <div v-if="setup.phone !== 'off'" class="sf-field sf-book__full">
            <label for="sf-book-phone">Phone{{ setup.phone === 'optional' ? ' (optional)' : '' }}</label>
            <input id="sf-book-phone" v-model="form.phone" class="sf-input" type="tel" autocomplete="tel" :aria-required="setup.phone === 'required'" :aria-invalid="!!errors.phone" :aria-describedby="errorId('phone')">
            <span v-if="errors.phone" id="sf-book-phone-err" class="sf-field__error">{{ errors.phone }}</span>
          </div>
          <div v-if="setup.question" class="sf-field sf-book__full">
            <label for="sf-book-answer">{{ setup.question }} (optional)</label>
            <textarea id="sf-book-answer" v-model="form.answer" class="sf-input sf-book__answer" rows="2" maxlength="500" />
          </div>
        </div>

        <div class="sf-book__send">
          <button type="submit" class="sf-button">{{ form.date && form.time ? `Book ${weekday(form.date)}, ${monthDay(form.date)} at ${timeText(form.time)}` : bookTitle(setup.what) }}</button>
          <span v-if="setup.price !== null" class="sf-muted">{{ price(setup.price * form.people) }}, paid when you come</span>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. The page in the store's own type and
   colours: what it is on the left, the form beside it, one column on a phone. */
.sf-book {
  max-width: var(--sf-measure, 1200px);
  margin: 0 auto;
  padding: 48px var(--sf-gutter, 24px) 0;
}

.sf-page-title {
  margin: 0;
  font-weight: var(--sf-heading-weight, 700);
  text-align: start;
  text-transform: var(--sf-heading-case, none);
}

.sf-page-title:focus {
  outline: none;
}

.sf-book__page {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 64px;
  align-items: start;
}

.sf-book__about {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.sf-book__about p {
  margin: 0;
  font-size: 17px;
  line-height: 1.6;
}

.sf-book__list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 15px;
  line-height: 1.5;
}

.sf-book__list li {
  display: flex;
  gap: 12px;
}

.sf-book__list .v-icon {
  flex: none;
  margin-top: 2px;
}

.sf-book__picture {
  width: 100%;
  aspect-ratio: 4 / 3;
  margin-top: 12px;
  border-radius: var(--sf-card-radius, var(--sf-corner, 8px));
  object-fit: cover;
}

.sf-book__form {
  display: flex;
  flex-direction: column;
  gap: 28px;
  padding: 32px;
  border-radius: var(--sf-card-radius, var(--sf-corner, 8px));
  background: var(--sf-surface, #f7f7f5);
}

.sf-book__set {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.sf-book__set legend {
  margin-bottom: 12px;
  padding: 0;
  font-size: 14px;
  font-weight: 500;
}

.sf-book__days {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.sf-book__times {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* A day or a time: the radio itself is under the whole of it. */
.sf-book__pick {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 18px;
  border: 1px solid var(--sf-input-border, #767676);
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-bg, #ffffff);
  font-size: 15px;
  cursor: pointer;
}

.sf-book__pick--day {
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  min-height: 72px;
  padding: 8px;
  text-align: center;
}

.sf-book__pick input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: inherit;
}

.sf-book__pick--on {
  border-color: var(--sf-text, #121011);
  background: var(--sf-text, #121011);
  color: var(--sf-bg, #ffffff);
}

.sf-book__pick:has(input:focus-visible) {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-book__pick:has(input:disabled) {
  border-style: dashed;
  background: transparent;
  color: var(--sf-muted, #5f5f5f);
  cursor: not-allowed;
}

.sf-book__small {
  font-size: 13px;
}

.sf-book__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.sf-book__full {
  grid-column: 1 / -1;
}

.sf-book__answer {
  height: auto;
  min-height: 72px;
  padding: 12px 14px;
  line-height: 22px;
  resize: vertical;
}

.sf-book__send,
.sf-book__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  font-size: 14px;
}

.sf-book__link {
  align-self: flex-start;
  min-height: 24px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  text-decoration: underline;
  cursor: pointer;
}

.sf-book__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-book__state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  max-width: 640px;
  margin: 0 auto;
}

.sf-book__state p {
  margin: 0;
}

.sf-book__facts {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  margin: 0;
}

.sf-book__facts--card {
  padding: 24px;
  border-radius: var(--sf-card-radius, var(--sf-corner, 8px));
  background: var(--sf-surface, #f7f7f5);
}

.sf-book__facts dt {
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
}

.sf-book__facts dd {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

@media (max-width: 860px) {
  .sf-book {
    padding-top: 32px;
  }

  .sf-book__page {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }

  .sf-book__form {
    padding: 20px;
  }

  /* The times matter more than the picture where there is room for one of them. */
  .sf-book__picture {
    display: none;
  }
}

@media (max-width: 480px) {
  .sf-book__pick--day {
    padding: 8px 2px;
    font-size: 14px;
    white-space: nowrap;
  }

  .sf-book__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .sf-book__send .sf-button {
    width: 100%;
  }
}
</style>
