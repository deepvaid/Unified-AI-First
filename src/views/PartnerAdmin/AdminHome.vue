<script setup lang="ts">
// Where the partner team starts: the one thing to do first, everything else that waits with what is late on top, and the next
// payout. Then three funnels (MEI-581): apps from sent to live, and customers from submitted to live, those of agencies apart from
// those of Trusted Advisors. What waits is `admin.work` (src/partners/work.ts): each row opens the record where it is decided.
import { computed, nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFirst from '@/components/partners/PartnerFirst.vue'
import PartnerFunnel from '@/components/partners/PartnerFunnel.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { dueOf, nextPayouts, sumOf } from '@/partners/earnings'
import { appFunnel, daysToWin, referralFunnel } from '@/partners/maropost'
import type { PartnerLook, Sender } from '@/partners/model'
import { SENDERS, senderOf } from '@/partners/model'
import { whyHeld } from '@/partners/office'
import { ADVISOR_COMMISSION, AGENCY_COMMISSION, APP_SHARE, RATES_NOTE, commissionText, percent, small } from '@/partners/rates'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

const route = useRoute()
const router = useRouter()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const { xs, lgAndUp } = useDisplay()

/* ── What waits ── */
const summary = computed(() => {
  const every = admin.queues.flatMap((queue) => queue.every)
  const [total, late] = [every.length + admin.toRaise.length, every.filter((one) => one.late).length]
  if (!total) return 'Nothing waits for the partner team'
  if (total === 1) return `1 thing waits for the partner team${late ? ', and it is late' : ''}`
  return `${total} things wait for the partner team${late === total ? ', all late' : late ? `, ${late} of them late` : ''}`
})
const first = computed(() => admin.work[0])
const SHOWN = 6
/** `?all=1`, so that the list is still open on the way back from one of them. */
const everyOne = computed(() => route.query.all === '1')
const list = ref<HTMLElement | null>(null)
async function toggle() {
  await router.replace({ query: { ...route.query, all: everyOne.value ? undefined : '1' } })
  await nextTick()
  // The next Tab goes on with the first of the new ones.
  if (everyOne.value) list.value?.querySelectorAll('a')[SHOWN]?.focus()
}
const rest = computed(() => admin.work.slice(1))
const hidden = computed(() => (everyOne.value ? [] : rest.value.slice(SHOWN)))
const groups = computed(() => {
  const shown = everyOne.value ? rest.value : rest.value.slice(0, SHOWN)
  return [{ label: 'Late', work: shown.filter((one) => one.late) }, { label: 'Next', work: shown.filter((one) => !one.late) }].filter((group) => group.work.length)
})
const more = computed(() => {
  const late = hidden.value.filter((one) => one.late).length
  return `Show ${hidden.value.length} more${late ? `, ${late} of them late` : ''}`
})
/** One pile at a time. */
const KINDS: Record<string, string> = { approvals: 'Requests', applied: 'Applied', apps: 'Apps', submissions: 'Customers', answer: 'Partners to answer', themes: 'Themes', profiles: 'Profiles' }
const kinds = computed(() => [
  ...Object.keys(KINDS).flatMap((key) => admin.queues.filter((queue) => queue.key === key && queue.count).map(({ count, to, waits }) =>
    ({ key, label: `${KINDS[key]} ${count}`, to: key === 'answer' && count === 1 ? { name: 'PartnerAdminPartner', params: { companyId: waits[0]!.id } } : to }))),
  ...(admin.toRaise.length ? [{ key: 'raise', label: `Partners to raise ${admin.toRaise.length}`, to: admin.toRaise.length === 1 ? { name: 'PartnerAdminPartner', params: { companyId: admin.toRaise[0]!.company.id } } : { name: 'PartnerAdminPartners' } }] : []),
])
/** What who is at work asked for, somebody else decides. */
const others = computed(() => { const { every, count } = admin.queues.find((queue) => queue.key === 'approvals')!; return every.length - count })

/* ── Money ── */
const next = computed(() => nextPayouts(admin.accounts))
const payoutText = computed(() => {
  if (!next.value) return ''
  const { on, partners, sent, months } = next.value
  const to = partners === 1 ? '1 partner' : `${partners} partners`
  return { caption: sent ? `on its way to ${to}` : `to ${to} on ${calendarDay(on)}`, line: `${months.length > 1 ? 'Up to' : 'For'} ${months[months.length - 1]!.label}${months[months.length - 1]!.ago ? '' : ' so far'}` }
})
const stuck = computed(() => admin.accounts.flatMap(({ company, statements }) => {
  const due = dueOf(statements, true)
  return due ? [{ company, due, why: whyHeld(network.recordOf(company.id).details, company.suspended) }] : []
}).sort((a, b) => b.due - a.due))
const months = computed(() => admin.accounts.map(({ company, statements }) => ({ company, now: statements[statements.length - 1]! })))
const month = computed(() => months.value.map((one) => one.now))
/** What agencies and Trusted Advisors earned apart. */
const commissions = computed(() => SENDERS.map(({ key }) => ({ key, label: key === 'agency' ? 'Agency commission' : 'Advisor commission', amount: sumOf(months.value.filter(({ company }) => senderOf(company) === key).map((one) => one.now), 'commission') })))

/** Once everything is answered. What who is at work asked for can still wait for somebody else. */
const quiet = computed(() => (others.value ? `${others.value} ${others.value === 1 ? 'request waits' : 'requests wait'} for somebody else` : ''))

/* ── Three ways to grow ── */
/** One or two say nothing about what is usual. */
const usually = (done: number, days: number | null, [was, line]: [string, string]) => (!done || days === null ? `None ${was} yet` : done < 3 ? `${done} ${was} so far` : `Usually ${days} days from ${line}`)
const sentence = (parts: [number, string, string][]) => { const said = parts.filter(([count]) => count).map(([count, one, many]) => `${count} ${count === 1 ? one : many}`); return said.length ? `${said.join(', ')}.` : '' }
const EARNS = {
  agency: `Earn ${percent(AGENCY_COMMISSION[0].rate)} to ${percent(AGENCY_COMMISSION[AGENCY_COMMISSION.length - 1]!.rate)}, by tier`,
  advisor: `Earn $${ADVISOR_COMMISSION.once} once, or ${commissionText({ commission: ADVISOR_COMMISSION.rate, months: ADVISOR_COMMISSION.months })}`,
}
/** Who is on the way: the apps themselves, or the partners that sent the customers, the most first. */
interface OnTheWay { id: string; name: string; look: PartnerLook; to: { name: string; params: Record<string, string> } }
const WAY = ['Submitted', 'In review', 'Changes requested', 'Approved']
/** What fits in one line, with the number of the others behind it. */
const marks = (who: readonly OnTheWay[]) => (who.length <= 6 ? 6 : xs.value || lgAndUp.value ? 5 : 4)
const appsOnTheWay = computed((): OnTheWay[] => network.apps.filter(({ app }) => WAY.includes(app.status)).map(({ app }) => ({ id: app.id, name: `${app.name}, ${app.status.toLowerCase()}`, look: app.look, to: { name: 'PartnerAdminApp', params: { appId: app.id } } })))
const sendersOnTheWay = (key: Sender): OnTheWay[] => network.companies.filter((company) => senderOf(company) === key)
  .map((company) => ({ company, count: network.recordOf(company.id).referrals.filter(({ stage }) => stage === 'Submitted' || stage === 'In talks' || stage === 'Won').length }))
  .filter(({ count }) => count).sort((a, b) => b.count - a.count)
  .map(({ company, count }) => ({ id: company.id, name: `${company.name}: ${count} on the way`, look: company.look, to: { name: 'PartnerAdminPartner', params: { companyId: company.id } } }))
const funnels = computed(() => {
  const apps = network.apps.map((one) => one.app)
  const at = (...stages: string[]) => apps.filter((app) => stages.includes(app.status)).length
  const sent = appFunnel(apps)
  return [
    {
      key: 'apps', title: 'Apps', steps: sent, none: 'No app was sent yet',
      usual: usually(sent[2]!.count, admin.figures.daysToApprove, ['approved', 'sent to approved']),
      now: sentence([[at(...WAY), 'is on its way', 'are on their way'], [at('Frozen'), 'is frozen', 'are frozen'], [apps.filter((app) => app.status === 'Draft' && app.events.some((event) => event.status === 'Submitted')).length, 'was taken back', 'were taken back']]),
      who: appsOnTheWay.value, foot: `We keep ${percent(APP_SHARE.rate)} after the first $1 million`, link: 'See apps', to: { name: 'PartnerAdminApps' },
    },
    ...SENDERS.map(({ key, label }) => {
      const all = network.referrals.filter(({ company }) => senderOf(company) === key).map((one) => one.referral)
      const steps = referralFunnel(all)
      const in_ = (...stages: string[]) => all.filter((referral) => stages.includes(referral.stage)).length
      return {
        key, title: `Customers from ${key === 'agency' ? label.toLowerCase() : label}`, steps, none: key === 'agency' ? 'No agency has sent a customer yet' : 'No Trusted Advisor has sent a customer yet',
        usual: usually(steps[2]!.count, daysToWin(all), ['won', 'submitted to won']),
        now: sentence([[in_('Submitted', 'In talks', 'Won'), 'is on its way', 'are on their way'], [in_('Not won'), 'did not go ahead', 'did not go ahead']]),
        who: sendersOnTheWay(key), foot: EARNS[key], link: 'See customers', to: { name: 'PartnerAdminSubmissions', query: { from: key } },
      }
    }),
  ]
})
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Overview" :subtitle="summary" />

    <PartnerFirst v-if="first" density="compact" :why="[first.when || 'When you have time', first.id.startsWith('approvals-') && first.about].filter(Boolean).join('. ')" :late="first.late" :title="first.title" :look="first.look" :lines="first.lines" :button="first.button" :to="first.to" :picture="first.picture" />
    <PartnerFirst v-else :why="quiet" title="Everything is answered" detail="New apps, applications and customers show here the moment they arrive." button="See all partners" :to="{ name: 'PartnerAdminPartners' }" picture="/partners/people/all-done.jpg" />

    <div class="pp-split">
      <div v-if="first" class="pp-split__main">
        <MpWidgetCard title="Also waiting for you">
          <div v-if="groups.length" ref="list" class="pp-tasks">
            <section v-for="group in groups" :key="group.label" :aria-labelledby="groups.length > 1 ? `work-${group.label}` : undefined">
              <h3 v-if="groups.length > 1" :id="`work-${group.label}`" class="pp-tasks__when">{{ group.label }}</h3>
              <MpListRow v-for="one in group.work" :key="one.id" variant="divided" :title="one.title" :to="one.to">
                <template #subtitle>{{ one.about }}<span v-if="xs && one.when" class="work-when" :class="{ 'is-late': one.late }">{{ one.when }}</span></template>
                <template #lead><PartnerMark :look="one.look" size="sm" /></template>
                <template #trailing><span v-if="!xs && one.when" class="work-when" :class="{ 'is-late': one.late }">{{ one.when }}</span><v-icon size="18" class="text-medium-emphasis">chevron-right</v-icon></template>
              </MpListRow>
            </section>
            <v-btn v-if="rest.length > SHOWN" variant="text" color="primary" class="text-none work-more" :aria-expanded="everyOne" @click="toggle">{{ everyOne ? 'Show fewer' : more }}</v-btn>
          </div>
          <p v-else class="text-body-2 text-medium-emphasis mb-0">Nothing else waits for you.</p>
          <template v-if="kinds.length || others" #footer>
            <div class="work-kinds">
              <nav v-if="kinds.length" aria-label="What waits, by kind"><span>One kind at a time:</span><RouterLink v-for="kind in kinds" :key="kind.key" :to="kind.to" class="mp-link">{{ kind.label }}</RouterLink></nav>
              <p v-if="others"><RouterLink :to="{ name: 'PartnerAdminApprovals' }" class="mp-link">{{ others }} {{ others === 1 ? 'request waits' : 'requests wait' }}</RouterLink> for somebody else</p>
            </div>
          </template>
        </MpWidgetCard>
      </div>

      <div :class="first ? 'pp-split__side' : 'pp-two money'">
        <MpWidgetCard title="Next payout">
          <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerAdminBilling' }">See billing</v-btn></template>
          <div v-if="next && payoutText" class="payout">
            <strong>{{ formatCurrency(next.total) }}</strong>
            <span>{{ payoutText.caption }}</span>
            <span class="text-medium-emphasis">{{ payoutText.line }}</span>
          </div>
          <p v-else class="text-body-2 text-medium-emphasis mb-0">Nothing to pay out yet.</p>
          <div v-if="stuck.length" class="stuck">
            <h3>On hold: {{ formatCurrency(stuck.reduce((sum, one) => sum + one.due, 0)) }}</h3>
            <ul>
              <li v-for="{ company, due, why } in stuck.slice(0, 3)" :key="company.id"><RouterLink :to="{ name: 'PartnerAdminPartner', params: { companyId: company.id } }" class="mp-link">{{ company.name }}</RouterLink><span>{{ formatCurrency(due) }}, {{ why }}</span></li>
              <li v-if="stuck.length > 3"><RouterLink :to="{ name: 'PartnerAdminBilling' }" class="mp-link">{{ stuck.length - 3 }} more in App billing</RouterLink></li>
            </ul>
          </div>
        </MpWidgetCard>

        <MpWidgetCard :title="`${month[0]?.month.label} so far`">
          <dl class="mp-label-value mp-label-value--inline month-money">
            <div><dt>Stores paid for apps</dt><dd class="pp-number">{{ formatCurrency(sumOf(month, 'sales')) }}</dd></div>
            <div><dt>Our share</dt><dd class="pp-number">{{ formatCurrency(sumOf(month, 'maropostShare')) }}</dd></div>
            <div v-for="one in commissions" :key="one.key"><dt>{{ one.label }}</dt><dd class="pp-number">{{ formatCurrency(one.amount) }}</dd></div>
          </dl>
          <template #footer><p class="text-caption text-medium-emphasis mb-0">{{ RATES_NOTE }}</p></template>
        </MpWidgetCard>
      </div>
    </div>

    <div class="funnels">
      <MpWidgetCard v-for="one in funnels" :key="one.key" :title="one.title" :subtitle="one.usual">
        <PartnerFunnel v-if="one.steps[0]!.count" :steps="one.steps" class="funnels__bars" />
        <p v-else class="text-body-2 text-medium-emphasis mb-0">{{ one.none }}</p>
        <div v-if="one.now" class="funnels__now">
          <p>{{ one.now }}</p>
          <ul v-if="one.who.length" :aria-label="one.key === 'apps' ? 'Apps on their way' : 'Partners with customers on their way'">
            <li v-if="one.key !== 'apps'" aria-hidden="true">From</li>
            <li v-for="who in one.who.slice(0, marks(one.who))" :key="who.id"><RouterLink :to="who.to" :aria-label="who.name" :title="who.name"><PartnerMark :look="who.look" size="sm" /></RouterLink></li>
            <li v-if="one.who.length > marks(one.who)"><RouterLink :to="one.to" class="mp-link" :aria-label="`${one.who.length - marks(one.who)} more`">+{{ one.who.length - marks(one.who) }}</RouterLink></li>
          </ul>
        </div>
        <template #footer><p class="funnels__foot">{{ one.foot }} <RouterLink :to="one.to" class="mp-link" :aria-label="one.key === 'apps' ? undefined : `See ${small(one.title)}`">{{ one.link }}</RouterLink></p></template>
      </MpWidgetCard>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.work-when {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  white-space: nowrap;

  &.is-late {
    color: var(--warn-ink);
  }
}

.work-more {
  justify-self: start;
  margin-inline-start: calc(-1 * var(--mp-space-16));
}

/* On a phone it stands under the words. */
.mp-list-row__subtitle .work-when {
  display: block;
}

.work-kinds {
  display: grid;
  flex: 1;
  gap: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);

  nav {
    display: flex;
    flex-wrap: wrap;
    gap: var(--mp-space-4) var(--mp-space-14);
  }

  p {
    margin: 0;
  }
}

.payout {
  display: grid;
  gap: var(--mp-space-2);
  font-size: var(--mp-fontSize-14);

  strong {
    font-size: var(--mp-fontSize-24);
    font-variant-numeric: tabular-nums;
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-tight);
    line-height: 1.25;
  }
}

.stuck {
  margin-top: var(--mp-space-16);
  padding-top: var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);

  h3 {
    margin-bottom: var(--mp-space-6);
    font-size: var(--mp-fontSize-13);
    font-weight: var(--mp-fontWeight-semibold);
  }
}

.stuck ul {
  display: grid;
  gap: var(--mp-space-6);
  margin: 0;
  padding: 0;
  font-size: var(--mp-fontSize-13);
  list-style: none;

  li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 var(--mp-space-12);
  }

  span {
    color: var(--on-surface-muted);
    font-variant-numeric: tabular-nums;
  }
}

/* With nothing beside them, both stand next to each other. */
.money {
  flex: 1;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
}

/* Three ways to grow, side by side; under each other where a row of one would not fit. */
.funnels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr));
  gap: var(--mp-component-card-gap);

  .funnels__bars {
    margin-top: var(--mp-space-12);
  }
}

/* Who they are, not only how many. */
.funnels__now {
  display: grid;
  gap: var(--mp-space-10);
  margin-top: var(--mp-space-20);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);

  p {
    margin: 0;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--mp-space-6);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  a {
    display: block;
    border-radius: var(--mp-radius-8);
  }

  a:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }
}

/* What they earn, then where they are: a line each, so that the three stand level. */
.funnels__foot {
  display: grid;
  flex: 1;
  gap: var(--mp-space-4);
  justify-items: start;
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

/* Amounts line up by their last digit. */
.month-money dd {
  text-align: end;
}
</style>
