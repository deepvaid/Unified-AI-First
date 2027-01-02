<script setup lang="ts">
// The portal's first page: what the partner earned, the one thing to do first, shown with the app it is about, what comes
// after that, its tier, what stores say of its work and what happened lately. Every figure and row comes from the other
// pages' own data. "Today's pages" leaves out what is new.
// While the partner is suspended it starts with why, what has to change and what that means.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpAlert from '@/components/MpAlert.vue'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import type { Figure } from '@/components/partners/PartnerFigures.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerRating from '@/components/partners/PartnerRating.vue'
import PartnerSayDialog from '@/components/partners/PartnerSayDialog.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import PartnerTierSteps from '@/components/partners/PartnerTierSteps.vue'
import { useToast } from '@/composables/useToast'
import { pictureSrc } from '@/partners/appArt'
import type { PortalPlace } from '@/partners/activity'
import { saidOfUs } from '@/partners/activity'
import { TOO_LATE } from '@/partners/approvals'
import { installsText, storesWith } from '@/partners/apps'
import { dueFor, dueOf } from '@/partners/earnings'
import { ratesNote } from '@/partners/rates'
import { refersCustomers, sellsApps, typesText } from '@/partners/model'
import { shopPicture, storePicture, workPicture } from '@/partners/pictures'
import { isCustomer, isOpen } from '@/partners/referrals'
import { partnerSteps } from '@/partners/steps'
import { isPartnerNotFixed, wasSeen, yourApps } from '@/partners/suspension'
import { TASK_GROUPS, firstThing } from '@/partners/tasks'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'
import { usePayoutFigure } from './usePayoutFigure'

const router = useRouter()
const toast = useToast()
const network = usePartnerNetwork()
const portal = usePartnerPortal()
const { width, xs } = useDisplay()
/** A narrow top bar has no room for the tier. */
const tierHere = computed(() => width.value <= 760 && !portal.todayOnly)
const company = computed(() => portal.company)
const hasApps = computed(() => sellsApps(company.value) && !portal.todayOnly)
const refers = computed(() => refersCustomers(company.value))

const now = computed(() => portal.statements[portal.statements.length - 1]!)
const last = computed(() => portal.statements[portal.statements.length - 2]!)
const change = (value: number, before: number): Pick<Figure, 'trend' | 'trendPositive'> => {
  if (!before) return {}
  const percent = Math.round(((value - before) / before) * 100)
  if (!percent) return {}
  return { trend: `${percent > 0 ? '+' : '−'}${Math.abs(percent)}% on ${last.value.month.label.split(' ')[0]}`, trendPositive: percent > 0 }
}

const payout = usePayoutFigure(true)
const customers = computed(() => portal.referrals.filter(isCustomer).length)
const earned = computed((): Figure[] => {
  const month = now.value.month.label
  const [stores, stopped] = [portal.apps, portal.apps.filter((app) => app.held)].map((apps) => apps.reduce((total, app) => total + storesWith(app), 0)) as [number, number]
  const installs = `${installsText(stores)}${!stopped ? '' : stopped === stores ? ', stopped' : `, ${stopped.toLocaleString('en-US')} stopped`}`
  return [
    ...(hasApps.value ? [{ label: 'App revenue', icon: 'blocks', period: month, value: formatCurrency(now.value.apps), subStat: installs, ...(!stopped && change(now.value.apps, last.value.apps)) }] : []),
    ...(refers.value ? [{ label: 'Commission', icon: 'handshake', period: month, value: formatCurrency(now.value.commission), subStat: `${portal.customers} active ${portal.customers === 1 ? 'customer' : 'customers'}`, ...change(now.value.commission, last.value.commission) }] : []),
    payout.value,
    { label: 'Earned this year', icon: 'wallet', period: now.value.month.key.slice(0, 4), value: formatCurrency(portal.thisYear) },
  ]
})
/** What today's portal counts. */
const referred = computed((): Figure[] => {
  const decided = portal.referrals.filter((referral) => !isOpen(referral)).length
  return [
    { label: 'Referrals', icon: 'handshake', value: String(portal.referrals.length), subStat: 'Sent so far' },
    { label: 'In progress', icon: 'timer', value: String(portal.referrals.filter(isOpen).length), subStat: 'With our sales team' },
    { label: 'Customers', icon: 'circle-check', value: String(customers.value), subStat: 'From your referrals' },
    { label: 'Success rate', icon: 'percent', value: decided ? `${Math.round((customers.value / decided) * 100)}%` : '—', subStat: 'Of the referrals decided so far' },
  ]
})
const figures = computed(() => {
  if (portal.todayOnly) return portal.referrals.length ? referred.value : []
  return portal.apps.length || portal.referrals.length ? earned.value : []
})

const setUp = computed(() => portal.steps.filter((step) => step.done).length)
/** A partner that earns has started: what is left then is among its tasks. */
const starting = computed(() => !portal.thisYear && setUp.value < portal.steps.length)

/** The first step still to do. */
const nextStep = computed(() => portal.steps.find((step) => !step.done))

/** What to do first, by itself at the top: the next step of a new partner, or the most urgent task. While it is suspended, why is there. */
const first = computed(() => {
  if (portal.todayOnly || portal.suspended) return null
  const task = firstThing(portal.tasks, starting.value ? nextStep.value : undefined)
  if (!task) return null
  if (!('group' in task)) return { ...task, why: setUp.value ? 'Next for you' : 'Start here', picture: '/partners/people/first-day.jpg' }
  const app = portal.appById(task.to.params?.appId ?? '')
  const theme = portal.themeById(task.to.params?.themeId ?? '')
  const work = task.to.name === 'PartnerProfile' ? portal.profile?.fields.work[0] : undefined
  return { ...task, why: TASK_GROUPS.find((group) => group.id === task.group)!.label, picture: app ? storePicture(app) : theme ? pictureSrc(theme.picture, theme.look.hue) : work ? workPicture(work) : '' }
})
const groups = computed(() => {
  const rest = portal.tasks.filter((task) => task.id !== first.value?.id && !(starting.value && task.id === 'payouts'))
  return TASK_GROUPS.map((group) => ({ ...group, tasks: rest.filter((task) => task.group === group.id) })).filter((group) => group.tasks.length)
})

const chart = computed(() => portal.statements.slice(-6).map((one) => ({ label: one.month.label, axis: one.month.short, value: one.total })))
const place = (to: PortalPlace) => { const { path, query } = router.resolve(to); return `${path}?${query.open ?? ''}` }
const said = computed(() => (portal.todayOnly ? [] : saidOfUs({ apps: portal.apps, profile: portal.profile })))
/** What happened that is not a task beside it already, nor a review that is quoted. The bell has everything. */
const latest = computed(() => {
  const tasks = new Set([...portal.tasks, ...(starting.value ? portal.steps.filter((step) => !step.done) : [])].map((task) => place(task.to)))
  const quoted = said.value.map(({ review }) => `-${review.id}`)
  // Terms that were taken back are news, also where another version waits on the same page.
  return portal.activity.filter((news) => news.id.startsWith('offer-') || (!tasks.has(place(news.to)) && !quoted.some((id) => news.id.endsWith(id)))).slice(0, 4)
})

/* ── Suspended by Maropost ── */
/** What it reads at the top: that it is suspended, that the fix is being looked at, or that it was not enough. */
const held = computed(() => {
  const { suspended } = portal
  if (!suspended) return null
  const { on, stops, told } = suspended
  const record = network.recordOf(company.value.id)
  const due = dueOf(portal.statements, true)
  // Its apps earn nothing while they are stopped: of a partner that is both, the commission goes on.
  const earns = !stops ? ' You go on earning meanwhile.' : portal.customers ? ' Your commission goes on meanwhile.' : ''
  return {
    ...(told
      ? { tone: 'info' as const, title: 'Maropost is checking your fix', text: `You told us on ${calendarDay(told.on)}. You stay suspended until we are done.` }
      : {
          tone: 'error' as const,
          title: isPartnerNotFixed(record) ? 'Maropost checked it: it is not fixed yet' : `Maropost suspended ${company.value.name} on ${calendarDay(on)}`,
          text: `${wasSeen(record) ? 'Merchants do not see you at the moment, and nothing' : 'Nothing'} can be sent to Maropost. You can still prepare everything.`,
        }),
    // Today's portal has neither apps nor payouts.
    apps: portal.todayOnly ? '' : yourApps(record),
    payouts: portal.todayOnly || !portal.statements.some((one) => one.total)
      ? ''
      : `${due ? `${formatCurrency(due)} ${dueFor(portal.statements, true)} waits, and goes out on the first payout day after you are active again.` : 'They wait until you are active again.'}${earns}`,
    steps: partnerSteps(suspended, calendarDay),
  }
})
const telling = ref(false)
function tell(note: string) {
  if (portal.sayFixed(note)) toast.success('Sent to Maropost.')
  else toast.warning(TOO_LATE)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Home" :subtitle="`${typesText(company)} since ${company.since}${tierHere ? ` · Tier: ${company.tier}` : ''}`">
      <template v-if="portal.suspended" #actions>
        <v-btn v-if="!portal.suspended.told" color="primary" variant="flat" prepend-icon="send" class="text-none" :block="xs" @click="telling = true">Tell Maropost it is fixed</v-btn>
      </template>
      <template v-else #actions>
        <v-btn v-if="refers" :variant="hasApps || starting || first ? 'outlined' : 'flat'" :color="hasApps || starting || first ? undefined : 'primary'" prepend-icon="user-plus" class="text-none" :disabled="portal.locked" :to="{ name: 'PartnerReferrals', query: { new: '1' } }">Refer a customer</v-btn>
        <v-btn v-if="hasApps" :color="starting || first ? undefined : 'primary'" :variant="starting || first ? 'outlined' : 'flat'" prepend-icon="plus" class="text-none" :to="{ name: 'PartnerApps', query: { new: '1' } }">Add app</v-btn>
      </template>
    </MpPageHeader>

    <template v-if="held && portal.suspended">
      <MpAlert :tone="held.tone" live="off" :title="held.title">{{ held.text }}</MpAlert>
      <div class="pp-split">
        <div class="pp-split__main">
          <v-card flat border rounded="lg" class="mp-card-inset">
            <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
              <div><dt>Why</dt><dd>{{ portal.suspended.why }}</dd></div>
              <div><dt>What has to change</dt><dd>{{ portal.suspended.fix }}</dd></div>
              <div v-if="portal.suspended.told"><dt>What you changed</dt><dd>{{ portal.suspended.told.note }}</dd></div>
              <div v-if="held.apps"><dt>Your apps</dt><dd>{{ held.apps }}</dd></div>
              <div v-if="held.payouts"><dt>Your payouts</dt><dd>{{ held.payouts }}</dd></div>
            </dl>
          </v-card>
        </div>
        <div class="pp-split__side">
          <MpWidgetCard title="Where it stands"><PartnerSteps :steps="held.steps" /></MpWidgetCard>
        </div>
      </div>
    </template>

    <PartnerFigures v-if="figures.length" :figures="figures" />

    <section v-if="first" class="home-first" :class="{ 'home-first--words': !first.picture }" aria-labelledby="home-first">
      <div class="home-first__words">
        <p class="home-first__why">{{ first.why }}</p>
        <div class="home-first__name">
          <PartnerMark :look="first.look ?? { hue: 'slate', icon: first.icon }" />
          <h2 id="home-first">{{ first.title }}</h2>
        </div>
        <ul v-if="first.lines?.length" class="home-first__lines">
          <li v-for="line in first.lines.slice(0, 2)" :key="line">{{ line }}</li>
          <li v-if="first.lines.length > 2" class="text-medium-emphasis">And {{ first.lines.length - 2 }} more</li>
        </ul>
        <p v-else>{{ first.detail }}</p>
        <v-btn color="primary" :to="first.to">{{ first.button }}</v-btn>
      </div>
      <img v-if="first.picture" :src="first.picture" alt="" width="640" height="400">
    </section>

    <div class="pp-split">
      <div class="pp-split__main">
        <MpWidgetCard v-if="starting" title="Getting started" :subtitle="`${setUp} of ${portal.steps.length} done`">
          <div>
            <MpListRow v-for="step in portal.steps" :key="step.id" variant="divided" :title="step.title" :subtitle="step.done ? undefined : step.detail" :to="step.done || (step === nextStep && !first) ? undefined : step.to">
              <template #lead><v-icon size="20" role="img" :class="step.done ? 'text-success' : 'text-medium-emphasis'" :aria-label="step.done ? 'Done' : 'To do'">{{ step.done ? 'circle-check' : 'circle' }}</v-icon></template>
              <template v-if="!step.done" #trailing>
                <v-btn v-if="step === nextStep && !first" color="primary" variant="flat" size="small" class="text-none" :to="step.to">{{ step.button }}</v-btn>
                <v-icon v-else size="18" class="text-medium-emphasis">chevron-right</v-icon>
              </template>
            </MpListRow>
          </div>
        </MpWidgetCard>

        <MpWidgetCard v-if="groups.length || (!starting && !first)" :title="first ? 'Also waiting for you' : 'What to do next'">
          <div v-if="groups.length" class="pp-tasks">
            <section v-for="group in groups" :key="group.id" :aria-labelledby="`tasks-${group.id}`">
              <h3 :id="`tasks-${group.id}`" class="pp-tasks__when">{{ group.label }}</h3>
              <MpListRow v-for="task in group.tasks" :key="task.id" variant="divided" :title="task.title" :subtitle="task.detail" :to="task.to">
                <template #lead><PartnerMark :look="task.look ?? { hue: 'slate', icon: task.icon }" size="sm" /></template>
                <template #trailing><v-icon size="18" class="text-medium-emphasis">chevron-right</v-icon></template>
              </MpListRow>
            </section>
          </div>
          <p v-else class="text-body-2 text-medium-emphasis mb-0">Nothing {{ portal.suspended ? 'else ' : '' }}is waiting for you.</p>
        </MpWidgetCard>

        <MpWidgetCard v-if="figures.length && !portal.todayOnly" title="Earnings" subtitle="Last 6 months">
          <template #actions>
            <v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerEarnings' }">See earnings</v-btn>
          </template>
          <MpColumnChart :columns="chart" :format="formatCurrency" series-label="Earned" ariaLabel="Earned each month, last 6 months" />
          <template #footer><p class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company, portal.ownTerms) }}</p></template>
        </MpWidgetCard>
      </div>

      <div class="pp-split__side">
        <MpWidgetCard v-if="!portal.todayOnly" title="Your tier">
          <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerTier' }">See benefits</v-btn></template>
          <PartnerTierSteps :tier="company.tier" />
          <p class="text-body-2 text-medium-emphasis mt-4 mb-0">{{ portal.tierStanding }}</p>
        </MpWidgetCard>

        <MpWidgetCard v-if="said.length" title="What stores say">
          <ul class="home-said">
            <li v-for="{ review, about, to } in said" :key="review.id">
              <img v-if="shopPicture(review.store)" :src="shopPicture(review.store)" alt="" width="160" height="160" loading="lazy">
              <span v-else class="home-said__shop" aria-hidden="true">{{ review.store.slice(0, 1) }}</span>
              <div>
                <p>“{{ review.text }}”</p>
                <div class="home-said__who"><span>{{ review.store }}</span><PartnerRating :average="review.rating" /><RouterLink :to="to" class="mp-link">{{ about }}</RouterLink></div>
              </div>
            </li>
          </ul>
        </MpWidgetCard>

        <MpWidgetCard v-if="latest.length" title="Latest activity">
          <div>
            <MpListRow v-for="news in latest" :key="news.id" variant="divided" :title="news.text" :subtitle="calendarDay(news.date)" :to="news.to">
              <template #lead><PartnerMark :look="news.look ?? { hue: 'slate', icon: news.icon }" size="sm" /></template>
            </MpListRow>
          </div>
        </MpWidgetCard>
      </div>
    </div>

    <PartnerSayDialog v-model="telling" title="Tell Maropost it is fixed" subtitle="We check it before you are active again" label="What did you change?" example="Both merchants have the owner’s login since today" send="Send to Maropost" @say="tell" />
  </div>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;
@use './portal';

/* The one thing to do first, as the app store's front shows one app: words beside a picture. */
.home-first {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-14);

  p {
    margin: 0;
  }

  /* Never cut: the app's own screen can be anywhere in it. */
  img {
    display: block;
    align-self: center;
    justify-self: end;
    width: calc(100% - 2 * var(--mp-space-20));
    max-width: var(--mp-component-dialog-width-md);
    height: auto;
    margin: var(--mp-space-20);
    border-radius: var(--mp-radius-12);
    aspect-ratio: 16 / 10;
    object-fit: cover;
  }
}

/* Nothing to picture: what it is, and its button at the end of the line. */
.home-first--words {
  grid-template-columns: minmax(0, 1fr);

  .home-first__words {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--mp-space-8) var(--mp-space-24);

    > :not(.v-btn) {
      grid-column: 1;
    }

    > .v-btn {
      grid-column: 2;
      grid-row: 1 / span 3;
      align-self: center;
    }
  }
}

.home-first__words {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--mp-space-14);
  padding: var(--mp-space-28) var(--mp-space-32);

  > .v-btn {
    align-self: flex-start;
  }
}

.home-first__why {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.home-first__name {
  display: flex;
  align-items: center;
  gap: var(--mp-space-14);

  h2 {
    margin: 0;
    font-size: var(--mp-fontSize-20);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-snug);
    line-height: 1.3;
  }
}

/* What was asked, or said, word for word. */
.home-first__lines {
  display: grid;
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  list-style: none;
  text-wrap: pretty;

  li + li {
    padding-top: var(--mp-space-8);
    border-top: 1px solid var(--border-subtle);
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .home-first {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-first__words {
    padding: var(--mp-space-20);
  }

  .home-first--words .home-first__words {
    grid-template-columns: minmax(0, 1fr);

    > .v-btn {
      grid-column: 1;
      grid-row: auto;
      justify-self: start;
      margin-top: var(--mp-space-8);
    }
  }

  /* Under the words, from edge to edge. */
  .home-first img {
    width: 100%;
    margin: 0;
    border-radius: 0 0 var(--mp-component-card-radius) var(--mp-component-card-radius);
  }
}

.home-said {
  display: grid;
  gap: var(--mp-space-20);
  margin: 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
  list-style: none;

  li {
    display: grid;
    grid-template-columns: var(--mp-space-48) minmax(0, 1fr);
    gap: var(--mp-space-14);
  }

  p {
    margin: 0 0 var(--mp-space-4);
    text-wrap: pretty;
  }

  img,
  .home-said__shop {
    display: grid;
    place-items: center;
    width: var(--mp-space-48);
    height: var(--mp-space-48);
    border-radius: var(--mp-radius-12);
    background: var(--surface-secondary);
    color: var(--on-surface-muted);
    font-size: var(--mp-fontSize-18);
    font-weight: var(--mp-fontWeight-semibold);
    object-fit: cover;
  }
}

.home-said__who {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--mp-space-10);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.pp-tasks {
  display: grid;
  gap: var(--mp-space-20);
}

.pp-tasks__when {
  margin-bottom: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}
</style>
