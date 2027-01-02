<script setup lang="ts">
// What takes two people (MEI-581): freezing an app, suspending a partner, a partner's own terms, and what undoes them. Every
// request has who asked and who decided. One opens in a drawer, named by `?open=`, and is answered there and nowhere else. `?tab=decided` is the rest.
// The rules are src/partners/approvals.ts.
import { computed, ref, watch } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import ApprovalFacts from './ApprovalFacts.vue'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useTabInAddress } from '@/composables/useTabInAddress'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { Approval, ApprovalKind } from '@/partners/approvals'
import { COLLEAGUES, TOO_LATE, approvalStatus, mayAnswer, mayWithdraw, requestName } from '@/partners/approvals'
import { typesText } from '@/partners/model'
import { sameTerms } from '@/partners/rates'
import { approvalSteps } from '@/partners/steps'
import { monthOf } from '@/partners/terms'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const portal = usePartnerPortal()

type Request = (typeof admin.requests)[number]
/** The app it is about, or the partner. */
const nameOf = ({ app, company }: Request) => (app ?? company).name
const applied = ({ one }: Request) => (network.companyById(one.companyId) ? undefined : network.applications.find(({ id }) => id === one.companyId))

/** The one that is open: `?open=`. */
const { record: opened, shown, missing, drawer, open } = useOpenRecord((id) => admin.requests.find(({ one }) => one.id === id))
/** A link to a request that is not here: its message goes, the list stays. */
function putAway() {
  const { open: _open, ...rest } = route.query
  void router.replace({ query: rest })
}

/* ── The list ── */
/** The latest first, as on the Overview. */
const waiting = computed(() => admin.queues.find((queue) => queue.key === 'approvals')!.every.flatMap(({ id }) => admin.requests.find(({ one }) => one.id === id) ?? []))
const decided = computed(() => admin.requests.filter(({ one }) => one.answer).sort((a, b) => b.one.answer!.on.localeCompare(a.one.answer!.on)))
const tab = useTabInAddress(['waiting', 'decided'], () => missing.value)
const tabs = computed(() => [{ key: 'waiting', label: 'Waiting', count: waiting.value.length }, { key: 'decided', label: 'Decided', count: decided.value.length }])
const rows = computed(() => (tab.value === 'waiting' ? waiting.value : decided.value).map((request) => {
  const { one, app, company } = request
  return {
    id: one.id,
    one,
    name: requestName(one, nameOf(request)),
    about: [app ? company.name : typesText(company), one.urgent && !one.answer && (app ? 'Frozen already' : 'Suspended already'), applied(request) && 'Not in yet'].filter(Boolean).join(' · '),
    status: approvalStatus(one),
    late: admin.lateText('approvals', one.id),
  }
}))
type Row = (typeof rows.value)[number]
const HEADERS = [
  { title: 'Request', key: 'name', sortable: false },
  { title: 'Asked by', key: 'asked', sortable: false, hideBelow: 'sm' as const },
  { title: 'Second person', key: 'second', sortable: false, hideBelow: 'sm' as const },
  { title: 'Status', key: 'status', sortable: false },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)

/* ── One request ── */
/** A link can open one that was decided: the list behind it is the one it is in. */
watch(() => opened.value?.one.id, () => { if (opened.value) tab.value = opened.value.one.answer ? 'decided' : 'waiting' }, { immediate: true })
const mine = computed(() => !!opened.value && mayWithdraw(opened.value.one, admin.acting))
const second = computed(() => !!opened.value && mayAnswer(opened.value.one, admin.acting))
const about = computed(() => {
  if (!shown.value) return ''
  const { app, company } = shown.value
  const application = applied(shown.value)
  return app ? `${company.name} · App ${app.id}` : `${typesText(company)} · ${application ? `Applied ${calendarDay(application.applied)}` : `Tier: ${company.tier}`}`
})
const steps = computed(() => {
  if (!shown.value) return []
  const { one, app, company } = shown.value
  const { signed, lost } = one.answer?.as === 'Approved' ? admin.signingOf(one) : {}
  const application = network.applications.find(({ id }) => id === company.id)
  return approvalSteps(one, {
    app,
    partner: company.name,
    late: !!admin.lateText('approvals', one.id),
    accepted: lost ?? (signed ? { day: calendarDay(signed), month: monthOf(signed) } : undefined),
    // With them a company that applied is in, unless it was before.
    joins: !network.companyById(company.id) || (!!application?.ownTerms && sameTerms(application.ownTerms, one.terms ?? null)),
    away: company.suspended,
  }, (who) => admin.nameOf(who), calendarDay)
})

/** Saying no asks for the reason first. */
const declining = ref(false)
const note = ref('')
const withdrawing = ref(false)
watch([() => opened.value?.one.id, () => opened.value?.one.answer?.as, () => admin.acting], () => {
  declining.value = false
  withdrawing.value = false
  note.value = ''
})
const EXAMPLES: Record<ApprovalKind, string> = {
  freeze: 'One store had switched it off itself', unfreeze: 'It still happens in one store', suspend: 'Both merchants have the login by now', reactivate: 'One store is still on its page', terms: 'We agreed on 14% in October',
}

/** What an app or a partner is after something urgent was undone, or what was taken away was given back. Nothing of a suspended partner is in the app store. */
function isBack({ app, company }: Request, now = ''): string {
  if (!app) return `${company.name} is active again${now}.`
  const live = (app.frozen?.from ?? app.status) === 'Live'
  if (company.suspended) return `${app.name} is no longer frozen. ${live ? 'It is back in the app store' : 'It can go live'} once ${company.name} is active again.`
  return live ? `${app.name} is back in the app store${now}.` : `${app.name} is no longer frozen, and ${company.name} can put it live.`
}
function outcome(request: Request, yes: boolean): string {
  const { what, urgent } = request.one
  const name = nameOf(request)
  const taken = what === 'suspend' ? 'suspended' : 'frozen'
  if (what === 'terms') return !yes ? 'Nothing has changed.' : applied(request) ? `${name} is in, and can sign its terms.` : `${name} can sign its new terms now.`
  if (what === 'unfreeze' || what === 'reactivate') return yes ? isBack(request) : `${name} stays ${what === 'unfreeze' ? 'frozen' : 'suspended'}.`
  return yes ? `${name} ${urgent ? 'stays' : 'is'} ${taken}.` : urgent ? isBack(request) : 'Nothing has changed.'
}
/** Where the partner reads of it. */
const READS: Partial<Record<ApprovalKind, (request: Request) => RouteLocationRaw>> = {
  freeze: ({ app }) => ({ name: 'PartnerApp', params: { appId: app!.id } }),
  suspend: () => ({ name: 'PartnerHome' }),
  terms: () => ({ name: 'PartnerSettings', query: { tab: 'agreement' } }),
}
function answer(as: NonNullable<Approval['answer']>['as'], why = '') {
  if (!opened.value) return
  const request = opened.value
  const yes = as === 'Approved'
  const became = outcome(request, yes)
  if (!admin.answer(request.one.id, as, why)) return toast.warning(TOO_LATE)
  const reads = yes && !request.one.urgent && portal.companies.some(({ id }) => id === request.company.id) ? READS[request.one.what] : undefined
  toast.success(yes ? became : `${as}. ${became}`, reads && { action: { label: 'See what they read', onClick: () => { portal.openCompany(request.company.id); void router.push(reads(request)) } } })
}
/** What could not wait is undone by taking it back, so that asks first. */
const withdrawMeans = computed(() => (shown.value ? isBack(shown.value, ' at once') : ''))
function withdraw() {
  if (opened.value?.one.urgent) withdrawing.value = true
  else answer('Withdrawn')
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Approvals" subtitle="One person asks, a second person approves">
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter requests by whether they are decided" /></template>
    </MpPageHeader>

    <MpAlert v-if="missing" live="off" title="This request is not here" dismissible @dismiss="putAway">The link may be wrong. Or the request was made in another browser: in this prototype, each one keeps its own.</MpAlert>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <v-data-table :headers="visibleHeaders" :items="rows" item-value="id" hover density="comfortable" :items-per-page="-1" hide-default-footer @click:row="(_: Event, { item }: { item: Row }) => open(item.id)">
        <template #item.name="{ item }">
          <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.name }}</button>
          <div class="text-caption text-medium-emphasis">{{ item.about }}</div>
        </template>
        <template #item.asked="{ item }">
          {{ admin.nameOf(item.one.by, true) }}
          <div class="text-caption text-medium-emphasis">{{ calendarDay(item.one.on) }}</div>
        </template>
        <template #item.second="{ item }">
          <template v-if="item.one.answer && item.one.answer.as !== 'Withdrawn'">
            {{ admin.nameOf(item.one.answer.by, true) }}
            <div class="text-caption text-medium-emphasis">{{ calendarDay(item.one.answer.on) }}</div>
          </template>
          <span v-else class="text-medium-emphasis">{{ item.one.answer ? '—' : 'Nobody yet' }}</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="partner" size="sm" />
          <div v-if="item.late" class="is-late text-caption">{{ item.late }}</div>
        </template>
        <template #no-data>
          <MpEmptyState v-if="tab === 'waiting'" icon="check-check" title="Nothing waits for a second person" description="Freezing an app starts on the app’s page. Suspending a partner and changing its terms start on the partner’s." />
          <MpEmptyState v-else icon="check-check" title="Nothing decided yet" description="A request stays here once it has an answer." />
        </template>
      </v-data-table>
    </v-card>

    <PartnerFormDrawer v-model="drawer" :typed="declining && !!note.trim()" :title="shown ? requestName(shown.one, nameOf(shown)) : ''" :subtitle="about">
      <template v-if="shown">
        <MpAlert v-if="mine" live="off" title="You asked, so a second person has to approve it">
          In this prototype you can be that person too.
          <template #actions>
            <v-btn variant="outlined" class="text-none" @click="admin.actAs(admin.acting === 'you' ? 'odile' : 'you')">{{ admin.acting === 'you' ? `Continue as ${COLLEAGUES.odile}` : 'Back to yourself' }}</v-btn>
          </template>
        </MpAlert>
        <ApprovalFacts :one="shown.one" :company="shown.company" :app="shown.app" />
        <v-divider />
        <PartnerSteps :steps="steps" />
        <v-textarea v-if="declining" v-model="note" label="Why not? *" rows="3" auto-grow autofocus :placeholder="EXAMPLES[shown.one.what]" :hint="`${admin.nameOf(shown.one.by, true)} reads this. ${shown.company.name} does not.`" persistent-hint />
      </template>
      <template v-if="admin.acting === 'odile' && (mine || second)" #footerStart><span class="text-body-2 text-medium-emphasis">As {{ COLLEAGUES.odile }}</span></template>
      <template v-if="mine || second" #footer>
        <v-btn v-if="mine" variant="outlined" class="text-none" @click="withdraw">Withdraw</v-btn>
        <template v-else-if="declining">
          <v-btn variant="text" class="text-none" @click="declining = false">Back</v-btn>
          <v-btn color="error" variant="flat" class="text-none" :disabled="!note.trim()" @click="answer('Declined', note)">Decline</v-btn>
        </template>
        <template v-else>
          <v-btn variant="outlined" class="text-none" @click="declining = true">Decline</v-btn>
          <v-btn color="primary" variant="flat" prepend-icon="check" class="text-none" @click="answer('Approved')">Approve</v-btn>
        </template>
      </template>
    </PartnerFormDrawer>

    <MpConfirmDialog v-model="withdrawing" title="Withdraw this request?" :message="withdrawMeans" confirm-label="Withdraw" :cancel-label="shown?.app ? 'Keep it frozen' : 'Keep it suspended'" @confirm="answer('Withdrawn')" />
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';
</style>
