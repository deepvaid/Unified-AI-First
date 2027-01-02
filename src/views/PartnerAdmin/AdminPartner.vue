<script setup lang="ts">
// One partner, for who looks after it: what is going on with it, what its apps and customers brought in over the last 12
// months, its tier and terms, and what happened. Suspending it, its terms and its tier start here; what takes two people is
// decided on Approvals. Every figure comes from the statements App billing adds up (src/partners/reports.ts).
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import PartnerMonths from './PartnerMonths.vue'
import TakeAwayDialog from './TakeAwayDialog.vue'
import TermsDialog from './TermsDialog.vue'
import TierDialog from './TierDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import PartnerFunnel from '@/components/partners/PartnerFunnel.vue'
import PartnerSayDialog from '@/components/partners/PartnerSayDialog.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { TOO_LATE, approveBy, partnerTopic, termsTopic } from '@/partners/approvals'
import { APP_STATUSES, payingAt, storesAt } from '@/partners/apps'
import { dueFor, dueOf, soldBy } from '@/partners/earnings'
import { referralFunnel } from '@/partners/maropost'
import type { PartnerTier } from '@/partners/model'
import { isAgency, refersCustomers, sellsApps, typesText } from '@/partners/model'
import { agreementToSign, newTerms, ownTermsSince, payoutGaps, versionSays } from '@/partners/office'
import { commissionText, percent, shareText, termsOf } from '@/partners/rates'
import { activeCustomers } from '@/partners/referrals'
import { customersSent, payText, salesOf, totalsOf } from '@/partners/reports'
import { partnerSteps } from '@/partners/steps'
import { itsApps, shownStatus } from '@/partners/suspension'
import { monthOf } from '@/partners/terms'
import { nextTierText } from '@/partners/tiers'
import { searchBehind } from '@/partners/visitor'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const portal = usePartnerPortal()
const { xs } = useDisplay()

const id = String(route.params.companyId)
/** The tab it was opened from. */
const back = searchBehind(window.history.state?.back, '/partner-admin/partners') ?? { name: 'PartnerAdminPartners' }
const company = computed(() => network.companyById(id))
if (!company.value) setPageTitle('Partner not found')
const record = computed(() => network.recordOf(id))
const makes = computed(() => !!company.value && sellsApps(company.value))
const refers = computed(() => !!company.value && refersCustomers(company.value))
const canOpen = computed(() => portal.companies.some((one) => one.id === id))
function openPortal() {
  portal.openCompany(id)
  void router.push({ name: 'PartnerHome' })
}

/* ── What is going on with it ── */
const suspended = computed(() => record.value.suspended)
const placeRequest = computed(() => admin.openRequest(partnerTopic(id)))
const termsRequest = computed(() => admin.openRequest(termsTopic(id)))
const wish = computed(() => admin.wishOf(id))
const ready = computed(() => admin.toRaise.find((one) => one.company.id === id)?.tier)
const requestRoute = (request: string) => ({ name: 'PartnerAdminApprovals', query: { open: request } })
/** A request waits for a second person: what that means until then. */
const notices = computed(() => {
  const name = company.value!.name
  const place = placeRequest.value
  const terms = termsRequest.value
  const unaware = `Until then nothing changes, and ${name} does not know.`
  return [
    ...(place ? [(() => {
      const who = admin.nameOf(place.by, true)
      const due = calendarDay(approveBy(place))
      if (place.what === 'reactivate') return { id: place.id, title: `${who} asked to reactivate this partner`, text: 'A second person has to approve it. Until then it stays suspended.' }
      if (!place.urgent) return { id: place.id, title: `${who} asked to suspend this partner`, text: `A second person has to approve it. ${unaware}` }
      return admin.lateText('approvals', place.id)
        ? { id: place.id, tone: 'warning' as const, title: `${who} suspended this partner at once`, text: `No second person has approved it yet. It was due by ${due}.` }
        : { id: place.id, title: `${who} suspended this partner at once`, text: `A second person still has to approve it, by ${due}.` }
    })()] : []),
    ...(terms ? [{ id: terms.id, title: `${admin.nameOf(terms.by, true)} asked to change the terms of this partner`, text: `A second person has to approve it. ${terms.wish ? 'Until then nothing changes.' : unaware}` }] : []),
  ]
})
const due = computed(() => dueOf(statements.value, true))
const missing = computed(() => payoutGaps(record.value.details).join(', '))
const took = computed(() => admin.takenAway(partnerTopic(id)))
const refused = computed(() => admin.declinedAgain(partnerTopic(id))?.answer)
const refusedTerms = computed(() => admin.refusedTerms(id))

/* ── What can be done: one thing at a time in the header ── */
const actions = computed(() => {
  const told = suspended.value?.told
  if (suspended.value) return placeRequest.value ? 'none' : told ? 'fixed' : 'suspended'
  if (wish.value && !termsRequest.value) return 'wish'
  return ready.value ? 'ready' : 'portal'
})
/** A phone has room for one button beside the menu, which has the other. */
const portalButton = computed(() => canOpen.value && (actions.value === 'portal' || (actions.value === 'ready' && !xs.value)))
const suspending = ref(false)
const tiering = ref(false)
const tierTo = ref<PartnerTier>()
const termsOpen = ref(false)
function changeTier(to?: PartnerTier) {
  tierTo.value = to
  tiering.value = true
}
/** Terms that wait for its signature. */
const offered = computed(() => newTerms(record.value.agreement))
const takingBack = ref(false)
function takeTermsBack() {
  if (admin.takeTermsBack(id)) toast.success(`Taken back. ${company.value!.name} reads that.`)
  else toast.warning(TOO_LATE)
}
type Saying = 'reactivate' | 'changes' | 'keep'
const saying = ref<Saying>('changes')
const sayOpen = ref(false)
function start(what: Saying) {
  saying.value = what
  sayOpen.value = true
}
const SAY = computed(() => {
  const { name } = company.value!
  return {
    reactivate: { title: `Ask to reactivate ${name}`, subtitle: 'A second person has to approve it', label: 'Why?', example: 'Both stores are gone from its page', hint: `${name} does not read this`, send: 'Ask for approval' },
    changes: { title: `Ask ${name} for changes`, subtitle: 'It stays suspended', label: 'What still has to change?', example: 'Take out the last store too', hint: `${name} reads this`, send: 'Send to the partner' },
    keep: { title: `Keep the terms of ${name}`, subtitle: offered.value ? `It can still sign version ${offered.value.version}, and it reads why` : 'Nothing changes, and it reads why', label: 'Why not?', example: 'We can look at it again once you bring three customers', hint: `${name} reads this`, send: 'Send to the partner' },
  }[saying.value]
})
function say(text: string) {
  if (saying.value === 'reactivate') {
    const asked = admin.askToReactivate(id, text)
    if (asked) void router.push(requestRoute(asked))
    else toast.warning(TOO_LATE)
    return
  }
  if (saying.value === 'changes' ? admin.sayPartnerNotFixed(id, text) : admin.keepTerms(id, text)) toast.success(`Sent to ${company.value!.name}.`)
  else toast.warning(TOO_LATE)
}

/* ── What came in ── */
const statements = computed(() => admin.accounts.find((one) => one.company.id === id)?.statements ?? [])
const totals = computed(() => totalsOf(statements.value))
const nothing = computed(() => !totals.value.total && !record.value.referrals.length && !record.value.earlier && record.value.apps.every((app) => app.status === 'Draft'))
const figures = computed(() => {
  const { earlier } = record.value
  const year = 'Last 12 months'
  return [
    ...(makes.value && totals.value.sales ? [
      { label: 'Stores paid for apps', icon: 'receipt', period: year, value: formatCurrency(totals.value.sales) },
      { label: 'Our share', icon: 'piggy-bank', period: year, value: formatCurrency(totals.value.share) },
    ] : []),
    ...(refers.value && (totals.value.commission || activeCustomers(record.value)) ? [
      { label: 'Commission', icon: 'handshake', period: year, value: formatCurrency(totals.value.commission) },
      { label: 'Active customers', icon: 'users', value: activeCustomers(record.value), subStat: earlier ? `${earlier.customers} from before this portal` : undefined },
    ] : []),
  ]
})

const MANY = 10
const everyApp = ref(false)
const thisMonth = computed(() => statements.value[statements.value.length - 1])
/** A draft is the partner's own. */
const apps = computed(() => record.value.apps.filter((app) => app.status !== 'Draft').map((app) => ({
  id: app.id, name: app.name, status: shownStatus(app.status, !!suspended.value), stage: APP_STATUSES.indexOf(app.status), stores: storesAt(app), paying: payingAt(app), sales: thisMonth.value ? salesOf(app.id, [thisMonth.value]).sales : 0, late: admin.lateText('apps', app.id),
})).sort((a, b) => b.sales - a.sales || b.stores - a.stores || b.stage - a.stage))
const shownApps = computed(() => (everyApp.value ? apps.value : apps.value.slice(0, MANY)))
const { visibleHeaders: appHeaders } = useResponsiveTableHeaders([
  { title: 'App', key: 'name', sortable: false },
  { title: 'Stage', key: 'status', sortable: false, hideBelow: 'sm' as const },
  { title: 'Stores', key: 'stores', sortable: false, align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Stores paid', key: 'sales', sortable: false, align: 'end' as const },
])

const sent = computed(() => customersSent(record.value.referrals))
const won = computed(() => `${sent.value.won} of ${sent.value.sent} won, ${sent.value.share}%`)

/* ── Its tier and terms, who to talk to, and what happened ── */
interface Fact { label: string; text: string; note?: string }
const terms = computed((): Fact[] => {
  const one = company.value!
  const own = network.ownIn(id)
  const [now, standard] = [termsOf(one, own), termsOf(one)]
  const { agreement } = record.value
  const since = own ? `Own terms since ${monthOf(ownTermsSince(agreement))}.` : ''
  const waiting = agreementToSign(agreement)
  const signed = agreement.find((version) => version.signedOn)
  const offer = offered.value && { ...now, ...termsOf(one, offered.value.terms) }
  return [
    { label: 'Next tier', text: nextTierText(one, record.value) },
    ...(refers.value ? [{ label: 'Commission', text: commissionText(now), note: own?.commission === undefined ? undefined : `${since} ${one.tier} has ${own.months === standard.months ? percent(standard.commission) : commissionText(standard)}.` }] : []),
    ...(makes.value ? [{ label: 'Our share of app sales', text: shareText(now), note: `${own?.share === undefined ? '' : `${since} The standard is ${percent(standard.share)}. `}Its apps have sold for ${formatCurrency(soldBy(record.value))} so far.` }] : []),
    ...(offer ? [{ label: signed ? 'New terms' : 'Terms to sign', text: waiting!.terms === null ? 'The standard terms again' : [waiting!.terms!.commission !== undefined && commissionText(offer), waiting!.terms!.share !== undefined && `${percent(offer.share)} of app sales above $1 million for us`].filter(Boolean).join(', ') }] : []),
    { label: 'Agreement', text: waiting ? `Version ${waiting.version} waits for its signature since ${calendarDay(waiting.issued)}` : signed ? `Version ${signed.version}, signed ${calendarDay(signed.signedOn)}` : 'Not signed yet' },
  ]
})
const contact = computed(() => ({ name: record.value.team.find((one) => one.admin)?.name, ...record.value.details }))

const SOME = 8
const everyEvent = ref(false)
const history = computed(() => [
  ...(record.value.log ?? []),
  ...record.value.agreement.filter((one) => one.signedOn).map((one) => ({ date: one.signedOn, note: [`Signed version ${one.version} of the agreement`, versionSays(one)].filter(Boolean).join(', ') })),
].sort((a, b) => b.date.localeCompare(a.date)))
</script>

<template>
  <v-card v-if="!company" flat border rounded="lg">
    <MpEmptyState icon="building-2" title="No partner here" description="The address may be wrong." action-label="See all partners" @action="router.push({ name: 'PartnerAdminPartners' })" />
  </v-card>

  <div v-else class="d-flex flex-column gap-5">
    <MpPageHeader :title="company.name" :subtitle="`${typesText(company)} since ${company.since} · Tier: ${company.tier}`" :back-to="back">
      <template v-if="suspended" #title-append><MpStatusChip status="Suspended" type="partner" /></template>
      <template #actions>
        <template v-if="actions === 'fixed'">
          <v-btn v-if="!xs" variant="outlined" class="text-none" @click="start('changes')">Ask for changes</v-btn>
          <v-btn color="primary" variant="flat" class="text-none" @click="start('reactivate')">Ask to reactivate</v-btn>
        </template>
        <v-btn v-else-if="actions === 'suspended'" variant="outlined" class="text-none" @click="start('reactivate')">Ask to reactivate</v-btn>
        <template v-else-if="actions === 'wish'">
          <v-btn v-if="!xs" variant="outlined" class="text-none" @click="start('keep')">Keep the terms</v-btn>
          <v-btn color="primary" variant="flat" class="text-none" @click="termsOpen = true">Change the terms</v-btn>
        </template>
        <template v-else-if="actions !== 'none'">
          <v-btn v-if="portalButton" variant="outlined" prepend-icon="eye" class="text-none" @click="openPortal">See their portal</v-btn>
          <v-btn v-if="ready" color="primary" variant="flat" class="text-none" @click="changeTier(ready)">Raise to {{ ready }}</v-btn>
        </template>
        <MpRowActionsMenu ariaLabel="Partner actions" :itemLabel="company.name">
          <MpMenuItem v-if="xs && actions === 'fixed'" title="Ask for changes" icon="message-square-warning" @click="start('changes')" />
          <MpMenuItem v-if="wish && !termsRequest && (xs || actions !== 'wish')" title="Keep the terms" icon="undo-2" @click="start('keep')" />
          <MpMenuItem v-if="canOpen && !portalButton" title="See their portal" icon="eye" @click="openPortal" />
          <MpMenuItem v-if="isAgency(company)" title="Agency profile" icon="store" :to="{ name: 'PartnerAdminProfile', params: { companyId: id } }" />
          <MpMenuItem title="Change the tier" icon="award" @click="changeTier()" />
          <MpMenuItem v-if="!termsRequest" title="Change the terms" icon="file-signature" @click="termsOpen = true" />
          <MpMenuItem v-if="offered" title="Take back the new terms" icon="undo-2" @click="takingBack = true" />
          <template v-if="!suspended && !placeRequest">
            <v-divider class="my-1" />
            <MpMenuItem title="Ask to suspend" icon="ban" @click="suspending = true" />
          </template>
        </MpRowActionsMenu>
      </template>
    </MpPageHeader>

    <div v-if="notices.length || suspended || wish" class="pp-split">
      <div class="pp-split__main">
        <MpAlert v-for="notice in notices" :key="notice.id" :tone="notice.tone" live="off" :title="notice.title">
          {{ notice.text }}
          <template #actions><v-btn variant="outlined" class="text-none" :to="requestRoute(notice.id)">See the request</v-btn></template>
        </MpAlert>
        <v-card v-if="suspended" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">Suspended since {{ calendarDay(suspended.on) }}</h2>
          <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
            <div><dt>Why</dt><dd>{{ suspended.why }}</dd></div>
            <div><dt>What has to change</dt><dd>{{ suspended.fix }}</dd></div>
            <div v-if="suspended.told"><dt>{{ company.name }} says</dt><dd>{{ suspended.told.note }}</dd></div>
            <div v-if="makes"><dt>Its apps</dt><dd>{{ itsApps(record) }}</dd></div>
            <div v-if="due"><dt>Payouts</dt><dd>{{ formatCurrency(due) }} {{ dueFor(statements, true) }} waits until it is active again{{ missing && `, and for its ${missing}` }}.</dd></div>
            <div v-if="took?.answer"><dt>Who decided</dt><dd>{{ admin.nameOf(took.by, true) }} asked, {{ admin.nameOf(took.answer.by) }} approved. <RouterLink :to="requestRoute(took.id)" class="mp-link">See the request</RouterLink></dd></div>
            <div v-if="refused"><dt>Asked to reactivate</dt><dd>{{ admin.nameOf(refused.by, true) }} declined on {{ calendarDay(refused.on) }}: “{{ refused.note }}”</dd></div>
          </dl>
        </v-card>
        <v-card v-if="wish" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">Asks for other terms since {{ calendarDay(wish.on) }}</h2>
          <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
            <div><dt>Would like to change</dt><dd>{{ wish.text }}</dd></div>
            <div v-if="refusedTerms && !termsRequest"><dt>Declined</dt><dd>{{ admin.nameOf(refusedTerms.by, true) }} on {{ calendarDay(refusedTerms.on) }}: “{{ refusedTerms.note }}”</dd></div>
          </dl>
        </v-card>
      </div>
      <div v-if="suspended" class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-4">Where it stands</h2>
          <PartnerSteps :steps="partnerSteps(suspended, calendarDay, 'maropost')" />
        </v-card>
      </div>
    </div>

    <PartnerFigures v-if="figures.length" :figures="figures" />

    <div class="pp-split">
      <div class="pp-split__main">
        <v-card v-if="nothing" flat border rounded="lg">
          <MpEmptyState :icon="makes ? 'blocks' : 'handshake'" title="Nothing yet" :description="makes && refers ? 'Its sales and customers show here.' : makes ? 'Its sales show here once an app is live.' : 'Its customers show here once it sends one.'" />
        </v-card>

        <MpWidgetCard v-if="apps.length" title="Apps" :subtitle="thisMonth?.month.label">
          <v-data-table :headers="appHeaders" :items="shownApps" item-value="id" hover density="comfortable" :items-per-page="-1" hide-default-footer class="pp-flush-table" @click:row="(_: Event, { item }: { item: { id: string } }) => router.push({ name: 'PartnerAdminApp', params: { appId: item.id } })">
            <template #item.name="{ item }">
              <RouterLink :to="{ name: 'PartnerAdminApp', params: { appId: item.id } }" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
              <div v-if="xs"><MpStatusChip :status="item.status" type="partner" size="sm" /></div>
            </template>
            <template #item.status="{ item }">
              <MpStatusChip :status="item.status" type="partner" size="sm" />
              <div v-if="item.late" class="is-late text-caption">{{ item.late }}</div>
            </template>
            <template #item.stores="{ item }">
              <span class="pp-number">{{ item.stores ? item.stores.toLocaleString('en-US') : '—' }}</span>
              <div v-if="item.paying < item.stores" class="text-caption text-medium-emphasis">{{ payText(item.paying) }}</div>
            </template>
            <template #item.sales="{ item }"><span class="pp-number">{{ item.stores ? formatCurrencyCents(item.sales) : '—' }}</span></template>
          </v-data-table>
          <v-btn v-if="apps.length > shownApps.length" variant="text" color="primary" size="small" class="text-none align-self-start mt-2 ms-n2" @click="everyApp = true">Show {{ apps.length - shownApps.length }} more</v-btn>
        </MpWidgetCard>

        <MpWidgetCard v-if="sent.sent" title="Customers it sent" :subtitle="won">
          <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerAdminSubmissions', query: { find: company.name } }">See submissions</v-btn></template>
          <PartnerFunnel :steps="referralFunnel(record.referrals)" />
        </MpWidgetCard>

        <PartnerMonths v-if="totals.total" :company="company" :statements="statements" />
      </div>

      <div class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">Tier and terms</h2>
          <dl class="mp-label-value partner-terms">
            <div v-for="fact in terms" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.text }}<span v-if="fact.note" class="partner-note">{{ fact.note }}</span></dd></div>
          </dl>
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">Contact</h2>
          <div class="text-body-2">
            <div v-if="contact.name" class="font-weight-medium">{{ contact.name }}</div>
            <a :href="`mailto:${contact.email}`" class="mp-link">{{ contact.email }}</a>
            <div v-if="contact.phone">{{ contact.phone }}</div>
          </div>
        </v-card>
        <v-card v-if="history.length" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">History</h2>
          <ul class="pp-history">
            <li v-for="(event, index) in everyEvent ? history : history.slice(0, SOME)" :key="index">
              <span>{{ event.note }}</span>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(event.date) }}</span>
            </li>
          </ul>
          <v-btn v-if="history.length > SOME && !everyEvent" variant="text" color="primary" size="small" class="text-none mt-2 ms-n2" @click="everyEvent = true">Show more</v-btn>
        </v-card>
      </div>
    </div>

    <TakeAwayDialog v-model="suspending" :company="company" />
    <TierDialog v-model="tiering" :company="company" :to="tierTo" />
    <TermsDialog v-model="termsOpen" :company="company" />
    <MpConfirmDialog v-if="offered" v-model="takingBack" title="Take back the new terms?" :message="`${company.name} can no longer sign version ${offered.version}, and reads that you took it back. ${record.agreement.some((one) => one.signedOn) ? 'Its terms stay as they are.' : 'It signs the standard terms instead.'}`" confirm-label="Take them back" cancel-label="Leave them" @confirm="takeTermsBack" />
    <PartnerSayDialog v-model="sayOpen" v-bind="SAY" @say="say" />
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

/* One under the other: the column is narrow. */
.partner-terms {
  grid-template-columns: 1fr;
  gap: var(--mp-space-14);
}

.partner-note {
  display: block;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
}
</style>
