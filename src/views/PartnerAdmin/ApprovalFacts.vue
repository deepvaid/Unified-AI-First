<script setup lang="ts">
// What the second person reads before deciding on a request: why, what has to change, and what it means for stores, for
// money and for the partner. While it waits that is said as what it will do.
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useDisplay } from 'vuetify'
import type { Approval } from '@/partners/approvals'
import { forStores, topicOf } from '@/partners/approvals'
import { liveSince } from '@/partners/appStore'
import type { PartnerApp } from '@/partners/apps'
import { dueFor, dueOf, nextPayoutDay } from '@/partners/earnings'
import type { PartnerCompany } from '@/partners/model'
import { sellsApps } from '@/partners/model'
import { payoutGaps } from '@/partners/office'
import { termsLines } from '@/partners/rates'
import { forItsApps } from '@/partners/suspension'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

const props = defineProps<{ one: Approval; company: PartnerCompany; app?: PartnerApp }>()

const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const { xs } = useDisplay()

interface Fact { label: string; text: string; now?: string; link?: { text: string; to: RouteLocationRaw } }
/** None for a company that applied and is not in yet. */
const record = computed(() => (network.companyById(props.one.companyId) ? network.recordOf(props.one.companyId) : undefined))
/** It is what holds the app or the partner now: a later one may have taken its place, or it is undone. */
const holds = computed(() => (props.app ? !!props.app.frozen : !!record.value?.suspended) && admin.takenAway(topicOf(props.one))?.id === props.one.id)
const says = (told?: { note: string }): Fact[] => (told && !props.one.answer ? [{ label: `${props.company.name} says`, text: told.note }] : [])

const aboutApp = computed((): Fact[] => {
  const { one, app } = props
  if (!app) return []
  const since = app.frozen ? `frozen since ${calendarDay(app.frozen.on)}` : app.status === 'Live' ? `live since ${calendarDay(liveSince(app))}` : app.status.toLowerCase()
  return [
    ...(one.what === 'freeze' ? [{ label: 'What has to change', text: one.fix }] : [{ label: 'What was wrong', text: admin.undoneBy(one)?.why ?? '' }]),
    ...says(app.frozen?.told),
    { label: 'Stores that have it', text: forStores(one, app, holds.value, !!record.value?.suspended?.stops) },
    { label: 'The app', link: { text: app.name, to: { name: 'PartnerAdminApp', params: { appId: app.id } } }, text: `, ${since}` },
  ]
})

/** What it is owed for months that are over. */
const statements = computed(() => admin.accounts.find((one) => one.company.id === props.one.companyId)?.statements ?? [])
const due = computed(() => dueOf(statements.value))
const payouts = computed((): Fact[] => {
  const { what, urgent, answer } = props.one
  if (!due.value || !record.value) return []
  const money = `${formatCurrency(due.value)} ${dueFor(statements.value)}`
  const missing = payoutGaps(record.value.details).join(', ')
  if (what === 'suspend') return !answer || holds.value ? [{ label: 'Payouts', text: `${money} ${!answer && !urgent ? 'will wait' : 'waits'} until it is active again${missing && `, and for its ${missing}`}.` }] : []
  return answer ? [] : [{ label: 'Payouts', text: missing ? `${money} waits for its ${missing}.` : `${money} will go out on the next payout day, ${calendarDay(nextPayoutDay(network.today()))}.` }]
})
const aboutPartner = computed((): Fact[] => {
  const { one, company } = props
  if (!record.value) return []
  return [
    ...(one.what === 'suspend' ? [{ label: 'What has to change', text: one.fix }] : [{ label: 'What was wrong', text: admin.undoneBy(one)?.why ?? '' }]),
    ...says(record.value.suspended?.told),
    ...(sellsApps(company) ? [{ label: 'Its apps', text: forItsApps(one, record.value, holds.value) }] : []),
    ...payouts.value,
  ]
})

/** What it will be over what it is; a decided one says what it was decided on. */
const terms = computed((): Fact[] => {
  const { one, company } = props
  const { own, tier } = one.was ?? admin.termsNow(one.companyId)
  const figures = one.answer ? null : admin.lastMonthWith(one.companyId, one.terms ?? null)
  // It may have asked, or asked again, since this was written.
  const wish = (one.answer ? undefined : admin.wishOf(one.companyId)?.text) ?? one.wish
  return [
    ...termsLines({ ...company, tier }, one.terms ?? null, own).map(({ label, will, now }) => ({ label, text: will, now })),
    ...(figures ? [{ label: `By ${figures.month}’s figures`, text: `It would earn ${formatCurrency(figures.would)} a month, now ${formatCurrency(figures.now)}.` }] : []),
    ...(wish ? [{ label: 'It would like', text: wish }] : []),
  ]
})
const applied = computed(() => (record.value ? undefined : network.applications.find((one) => one.id === props.one.companyId)))
const partner = computed((): Fact => ({
  label: 'The partner',
  link: { text: props.company.name, to: applied.value ? { name: 'PartnerAdminPartners', query: { tab: 'applied', open: applied.value.id } } : { name: 'PartnerAdminPartner', params: { companyId: props.company.id } } },
  text: applied.value ? `, applied ${calendarDay(applied.value.applied)}` : `, partner since ${props.company.since}`,
}))

const facts = computed((): Fact[] => {
  const why = { label: 'Why', text: props.one.why }
  if (props.one.what === 'terms') return [...terms.value, why, partner.value]
  return props.one.appId ? [why, ...aboutApp.value] : [why, ...aboutPartner.value, partner.value]
})
</script>

<template>
  <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
    <div v-for="fact in facts" :key="fact.label">
      <dt>{{ fact.label }}</dt>
      <dd><RouterLink v-if="fact.link" :to="fact.link.to" class="mp-link">{{ fact.link.text }}</RouterLink>{{ fact.text }}<span v-if="fact.now" class="approval-now">{{ fact.now }}</span></dd>
    </div>
  </dl>
</template>

<style scoped>
.approval-now {
  display: block;
  color: var(--on-surface-muted);
  font-weight: var(--mp-fontWeight-regular);
}
</style>
