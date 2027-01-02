<script setup lang="ts">
// One app: its listing, its keys and the store data it uses, where its review stands, and the stores
// that use it with their reviews. The rules are src/partners/apps.ts.
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useMaySend } from './useMaySend'
import MpAlert from '@/components/MpAlert.vue'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerAppCard from '@/components/partners/PartnerAppCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import PartnerFormProgress from '@/components/partners/PartnerFormProgress.vue'
import PartnerReviews from '@/components/partners/PartnerReviews.vue'
import PartnerSaveBar from '@/components/partners/PartnerSaveBar.vue'
import PartnerSayDialog from '@/components/partners/PartnerSayDialog.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import ProductMediaField from '@/components/products/ProductMediaField.vue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useCopyText } from '@/composables/useCopyText'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import { pictureSrc } from '@/partners/appArt'
import { TOO_LATE, frozenMeans, isNotFixed } from '@/partners/approvals'
import type { AccessLevel, AppListing } from '@/partners/apps'
import {
  ACCESS_AREAS, APP_CATEGORIES, DESCRIPTION_MIN, FEATURES_MAX, FEATURES_MIN, LISTING_PARTS, SUMMARY_MAX, accessLocked, agentChecks, appSalesAt, appSlug,
  canSubmit, listingGaps, listingLocked, listingOf, liveKey, maskedKey, sandboxKey, storesAt, storesOn, storesText, storesWith,
} from '@/partners/apps'
import { ratesNote } from '@/partners/rates'
import { checkState } from '@/partners/maropost'
import { hasUnsentReply, ratingOf } from '@/partners/model'
import { pictureOf } from '@/partners/pictures'
import { appSteps } from '@/partners/steps'
import { shownStatus } from '@/partners/suspension'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()
const maySend = useMaySend()
const { xs } = useDisplay()

const app = computed(() => portal.appById(String(route.params.appId)))
if (!app.value) setPageTitle('App not found')

/* ── Tabs ── */
/** It is in the app store, or was until it was frozen: it has stores and reviews. */
const wasLive = computed(() => app.value?.status === 'Live' || app.value?.frozen?.from === 'Live')
const tabs = computed(() => [
  ...(wasLive.value ? [{ key: 'reviews', label: 'Stores and reviews' }] : []),
  { key: 'listing', label: 'Listing' },
  { key: 'keys', label: 'Keys and access' },
  { key: 'review', label: 'Approval', count: app.value?.requests.filter((request) => !request.done).length },
])
/** An app opens on what matters for it now: a draft on its listing, one on its way on its review, a live one on its stores. */
const firstTab = computed(() => (app.value?.status === 'Live' ? 'reviews' : app.value?.status === 'Draft' ? 'listing' : 'review'))
const tab = computed({
  get: () => tabs.value.find((one) => one.key === route.query.tab)?.key ?? firstTab.value,
  set: (key) => void openTab(key),
})
/** Resolves once the tab is on screen. */
async function openTab(key: string) {
  await router.replace({ query: { tab: key } })
  await nextTick()
}

/* ── The form: the listing, and on its own tab the store data the app uses ── */
const form = ref<AppListing | null>(app.value ? listingOf(app.value) : null)
const saved = computed(() => (app.value ? JSON.stringify(listingOf(app.value)) : ''))
/** What Save keeps: blank lines are left out. */
const typed = computed(() => (form.value
  ? { ...form.value, name: form.value.name.trim(), features: form.value.features.map((feature) => feature.trim()).filter(Boolean) }
  : null))
const dirty = computed(() => !!typed.value && !!app.value && JSON.stringify(typed.value) !== saved.value)
// Changed in another tab, or by a button of this page: the form follows, unless something is being typed.
watch(saved, (_, before) => {
  if (app.value && JSON.stringify(typed.value) === before) form.value = listingOf(app.value)
})

const locked = computed(() => !!app.value && listingLocked(app.value))
const fixedAccess = computed(() => !!app.value && accessLocked(app.value))
const gaps = computed(() => (typed.value ? listingGaps(typed.value) : []))
const inProgress = computed(() => app.value?.status === 'Draft' || app.value?.status === 'Changes requested')
const nameProblem = computed(() => (typed.value ? portal.nameProblem(typed.value.name, app.value?.id) : ''))

/** The form's pictures as `<img>` sources, and back: a drawn one keeps its short name. */
const hue = computed(() => app.value?.look.hue ?? 'blue')
const sourceOf = (picture: string) => (app.value ? pictureOf(app.value, picture)?.src : undefined) ?? pictureSrc(picture, hue.value)
const pictures = computed({
  get: () => (form.value?.pictures ?? []).map(sourceOf),
  set: (sources) => {
    if (!form.value) return
    const known = new Map(form.value.pictures.map((picture) => [sourceOf(picture), picture]))
    form.value.pictures = sources.map((source) => known.get(source) ?? source)
  },
})

const payingOn = (planId: string) => (app.value?.held || !app.value ? 0 : storesOn(app.value, planId))
/** A plan that stores have keeps its price, also while the app is stopped for them: they come back to it. */
const planLocked = (planId: string) => !!app.value && !!storesOn(app.value, planId)
function addPlan() {
  form.value?.plans.push({ id: `plan-${Date.now()}`, name: form.value.plans.length ? '' : 'Standard', price: 0, includes: '' })
}

function save(): boolean {
  if (!app.value || !typed.value) return false
  if (nameProblem.value) {
    void goTo('name')
    return false
  }
  // Stores read this listing, or will as soon as it goes live.
  if (gaps.value.length && ['Approved', 'Live', 'Frozen'].includes(app.value.status)) {
    void goTo(gaps.value[0]!.id)
    toast.warning(`${gaps.value[0]!.label}. Stores read this listing.`)
    return false
  }
  portal.saveListing(app.value.id, typed.value)
  form.value = listingOf(app.value)
  toast.success('Changes saved.')
  return true
}
function discard() {
  if (app.value) form.value = listingOf(app.value)
}
/** Replies to reviews that are being written, by review. */
const replies = ref<Record<string, string>>({})
const replying = computed(() => hasUnsentReply(app.value?.reviews ?? [], replies.value))
/** What the partner adds for the reviewer when it sends its changes. */
const word = ref('')
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel, allowNextLeave } = useDirtyLeaveGuard(computed(() => dirty.value || replying.value || !!word.value.trim()), { beforeUnload: true })

const root = ref<HTMLElement | null>(null)
/** Opens the field a gap belongs to. */
async function goTo(id: string) {
  await openTab(id === 'access' ? 'keys' : 'listing')
  const field = root.value?.querySelector<HTMLElement>(`[data-field="${id}"]`)
  field?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  field?.querySelector<HTMLElement>('input:not([type="file"]), textarea, button')?.focus({ preventScroll: true })
}

/* ── Keys ── */
const shownKey = ref(false)
const testKey = computed(() => (app.value ? sandboxKey(app.value) : ''))
const realKey = computed(() => (app.value ? liveKey(app.value) : null))
const copyText = useCopyText()
const copy = (text: string, what: string) => copyText(text, `${what} copied.`)
const LEVELS: { value: AccessLevel; label: string }[] = [{ value: 'none', label: 'None' }, { value: 'view', label: 'View' }, { value: 'edit', label: 'Edit' }]
const levelLabel = (level: AccessLevel) => ({ none: 'No access', view: 'Can view', edit: 'Can view and edit' })[level]

/* ── Approval ── */
const steps = computed(() => (app.value ? appSteps(app.value, calendarDay, 'partner', !!portal.suspended) : []))
const checks = computed(() => {
  const one = app.value
  return one && one.status !== 'Draft' ? agentChecks(one).map((check) => ({ ...check, state: checkState(one, check) })) : []
})
const CHECK_SAID = computed(() => ({ passed: 'Passed', seen: 'Seen by a person', waiting: app.value?.status === 'In review' ? 'With a person' : 'For a person' }))

/* ── Frozen by Maropost ── */
/** What the partner reads at the top: what happened to its app, or that the fix is being looked at. */
const notice = computed(() => {
  const frozen = app.value?.frozen
  if (!frozen || !app.value) return null
  if (frozen.told) return { tone: 'info' as const, title: 'Maropost is checking your fix', text: `You told us on ${calendarDay(frozen.told.on)}. The app stays frozen until we are done.` }
  return { tone: 'error' as const, title: isNotFixed(app.value) ? 'Maropost checked it: it is not fixed yet' : `Maropost froze this app on ${calendarDay(frozen.on)}`, text: frozenMeans(app.value) }
})
const telling = ref(false)
/** Somebody did something with the app while a question about it was open. */
const tooLate = () => void toast.warning(TOO_LATE)
function tell(note: string) {
  if (!app.value) return
  if (!portal.tellFixed(app.value.id, note)) return tooLate()
  tab.value = 'review'
  toast.success('Sent to Maropost.')
}

/* ── What can be done with it ── */
const asking = ref<'send' | 'live' | 'delete' | 'key' | null>(null)
const ASK = computed(() => {
  const name = app.value?.name ?? ''
  return {
    send: { title: `Send ${name} for review?`, message: 'Its listing is locked while Maropost has it. You can take it back until a person starts testing.', confirm: 'Send for review', danger: false },
    live: { title: `Put ${name} in the app store?`, message: 'Every Maropost store can find it and install it.', confirm: 'Go live', danger: false },
    delete: { title: 'Delete this draft?', message: `${name} and its sandbox key are removed. This cannot be undone.`, confirm: 'Delete draft', danger: true },
    key: { title: 'Replace the sandbox key?', message: 'The key you have now stops working at once.', confirm: 'Replace key', danger: true },
  }
})
const ask = computed(() => ASK.value[asking.value ?? 'send'])
const askOpen = computed({ get: () => !!asking.value, set: (open) => { if (!open) asking.value = null } })
function confirm() {
  const id = app.value?.id
  if (!id) return
  const name = app.value!.name
  if ((asking.value === 'send' || asking.value === 'live') && !maySend()) return
  if (asking.value === 'send') {
    if (!portal.sendApp(id, word.value)) return tooLate()
    word.value = ''
    tab.value = 'review'
    toast.success(app.value?.status === 'Approved' ? `${name} is approved.` : `${name} is with Maropost.`)
  }
  if (asking.value === 'live') {
    if (!portal.goLive(id)) return tooLate()
    toast.success(`${name} is live.`)
  }
  if (asking.value === 'key') {
    portal.replaceSandboxKey(id)
    toast.success('The new sandbox key is ready.')
  }
  if (asking.value === 'delete') {
    allowNextLeave()
    void router.push({ name: 'PartnerApps' }).then(() => {
      portal.deleteDraft(id)
      toast.success(`${name} deleted.`)
    })
  }
}
function takeBack() {
  if (!app.value) return
  if (!portal.takeBackApp(app.value.id)) return tooLate()
  toast.success(`${app.value.name} is back with you.`)
}

/* ── Stores and reviews ── */
const months = computed(() => portal.statements.map(({ month }) => ({ label: month.label, axis: month.short, value: app.value ? storesAt(app.value, month.ago) : 0 })))
const earned = computed(() => portal.statements[portal.statements.length - 1]?.lines.find((line) => line.id === app.value?.id)?.earned ?? 0)
const rating = computed(() => ratingOf(app.value?.reviews ?? []))
const figures = computed(() => (app.value
  ? [
      { label: 'Stores', icon: 'store', value: storesAt(app.value).toLocaleString('en-US'), subStat: app.value.held ? `Stopped for ${storesText(storesWith(app.value))}` : storesAt(app.value, 1) ? `${(storesAt(app.value) - storesAt(app.value, 1)).toLocaleString('en-US')} more than last month` : undefined },
      { label: 'Your revenue this month', icon: 'wallet', value: formatCurrency(earned.value), subStat: `Of ${formatCurrency(appSalesAt(app.value))} stores paid` },
      { label: 'Rating', icon: 'star', value: rating.value ? rating.value.average.toFixed(1) : '—', subStat: rating.value ? `From ${rating.value.count} ${rating.value.count === 1 ? 'review' : 'reviews'}` : 'No reviews yet' },
    ]
  : []))
</script>

<template>
  <v-card v-if="!app || !form" flat border rounded="lg">
    <MpEmptyState icon="blocks" title="This app is not here" :description="`${portal.company.name} has no app with this ID. It may have been deleted, or belong to another partner.`" action-label="See my apps" @action="router.push({ name: 'PartnerApps' })" />
  </v-card>

  <div v-else ref="root" class="d-flex flex-column gap-5">
    <MpPageHeader :title="app.name" :subtitle="[`App ID ${app.id}`, app.category].filter(Boolean).join(' · ')" :back-to="{ name: 'PartnerApps' }">
      <template #title-append><MpStatusChip :status="shownStatus(app.status, !!portal.suspended)" type="partner" /></template>
      <template #actions>
        <v-btn v-if="inProgress" color="primary" variant="flat" prepend-icon="send" class="text-none" :disabled="dirty || !canSubmit(app) || portal.locked" @click="asking = 'send'">Send for review</v-btn>
        <v-btn v-else-if="app.status === 'Submitted'" variant="outlined" prepend-icon="undo-2" class="text-none" @click="takeBack">Take back</v-btn>
        <v-btn v-else-if="app.status === 'Approved'" color="primary" variant="flat" prepend-icon="rocket" class="text-none" :disabled="dirty || portal.locked" @click="asking = 'live'">Go live</v-btn>
        <v-btn v-else-if="app.status === 'Live' && !portal.suspended" variant="outlined" prepend-icon="store" class="text-none" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }">See it in the app store</v-btn>
        <v-btn v-else-if="app.frozen && !app.frozen.told" color="primary" variant="flat" prepend-icon="send" class="text-none" @click="telling = true">Tell Maropost it is fixed</v-btn>
        <MpRowActionsMenu v-if="app.status === 'Draft'" ariaLabel="App actions" :itemLabel="app.name">
          <MpMenuItem title="Delete draft" icon="trash-2" danger @click="asking = 'delete'" />
        </MpRowActionsMenu>
      </template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Parts of the app" /></template>
    </MpPageHeader>

    <!-- Listing -->
    <div v-if="tab === 'listing'" class="pp-split pp-split--form">
      <div class="pp-split__main">
        <MpAlert v-if="locked" live="off">
          {{ app.status === 'Submitted' ? 'Maropost has this listing. Take it back to change it.' : 'A person at Maropost is testing this app. You can change the listing when they are done.' }}
        </MpAlert>
        <v-form :disabled="locked" @submit.prevent>
          <v-card flat border rounded="lg" class="mp-card-inset">
            <MpFormGrid :cols="2">
              <MpFormSection title="What it is" :heading-level="2" />
              <v-text-field v-model="form.name" data-field="name" label="Name *" :error-messages="dirty ? nameProblem : ''" />
              <v-select :model-value="form.category || null" data-field="category" label="Category *" placeholder="Choose" :items="APP_CATEGORIES" @update:model-value="(category: string) => { if (form) form.category = category }" />
              <v-text-field v-model="form.summary" data-field="summary" class="mp-form-grid__full" label="One-line summary *" placeholder="Let shoppers pick a delivery day and time" :maxlength="SUMMARY_MAX" :counter="SUMMARY_MAX" />
              <v-textarea v-model="form.description" data-field="description" class="mp-form-grid__full" label="Description *" rows="5" auto-grow :hint="`What it does and for whom, in at least ${DESCRIPTION_MIN} characters`" persistent-hint />
              <MpFormField class="mp-form-grid__full" data-field="features" label="What it does" required :hint="`${FEATURES_MIN} to ${FEATURES_MAX} short lines`">
                <div class="d-flex flex-column gap-2">
                  <div v-for="(_, index) in form.features" :key="index" class="d-flex gap-2">
                    <v-text-field v-model="form.features[index]" :aria-label="`Line ${index + 1}`" placeholder="A delivery calendar at checkout" hide-details />
                    <v-btn icon="x" variant="text" class="mp-btn--icon" :disabled="locked" :aria-label="`Remove line ${index + 1}`" @click="form.features.splice(index, 1)" />
                  </div>
                  <v-btn v-if="form.features.length < FEATURES_MAX && !locked" variant="outlined" prepend-icon="plus" class="text-none align-self-start" @click="form.features.push('')">Add a line</v-btn>
                </div>
              </MpFormField>
              <div class="mp-form-grid__full" data-field="pictures">
                <ProductMediaField v-if="!locked" v-model="pictures" />
                <div v-else class="pp-pictures"><img v-for="(src, index) in pictures" :key="src" :src="src" :alt="`Picture ${index + 1}`"></div>
              </div>

              <MpFormSection title="Price" description="Stores pay through Maropost, on the same bill as their plan" :heading-level="2" />
              <div class="mp-form-grid__full d-flex flex-column gap-4" data-field="plans">
                <div v-for="(plan, index) in form.plans" :key="plan.id" class="pp-plan">
                  <v-text-field v-model="plan.name" label="Plan" placeholder="Standard" />
                  <v-text-field
                    :model-value="plan.price"
                    label="Price a month"
                    type="number"
                    min="0"
                    prefix="$"
                    :disabled="locked || planLocked(plan.id)"
                    :hint="planLocked(plan.id) ? `${storesText(storesOn(app, plan.id))} ${storesOn(app, plan.id) === 1 ? 'is' : 'are'} on this plan` : '0 is free'"
                    persistent-hint
                    @update:model-value="(price: string) => { plan.price = Math.max(0, Number(price) || 0) }"
                  />
                  <v-text-field v-model="plan.includes" label="What is included" placeholder="Any number of orders" />
                  <v-btn icon="x" variant="text" class="mp-btn--icon pp-plan__remove" :disabled="locked || planLocked(plan.id)" :aria-label="`Remove plan ${plan.name || index + 1}`" @click="form.plans.splice(index, 1)" />
                </div>
                <v-btn v-if="form.plans.length < 4 && !locked" variant="outlined" prepend-icon="plus" class="text-none align-self-start" @click="addPlan">Add a plan</v-btn>
              </div>

              <MpFormSection title="Help and rules" :heading-level="2" />
              <v-text-field v-model="form.supportEmail" data-field="supportEmail" label="Support email *" type="email" placeholder="help@yourcompany.com" />
              <v-text-field v-model="form.docsUrl" data-field="docsUrl" label="Set-up guide *" placeholder="https://yourcompany.com/set-up" />
              <v-text-field v-model="form.privacyUrl" data-field="privacyUrl" label="Privacy policy *" placeholder="https://yourcompany.com/privacy" />
            </MpFormGrid>
          </v-card>
        </v-form>
      </div>
      <div class="pp-split__side">
        <PartnerFormProgress v-if="inProgress" :total="LISTING_PARTS" :gaps="gaps" :ready-text="portal.sendNote || (dirty ? 'Save it, then send it for review.' : app.requests.some((request) => !request.done) ? 'Tick off the requested changes under Approval, then send it back.' : 'You can send it for review.')" @go="goTo" />
        <div>
          <h2 class="mp-section-title mb-3">In the app store</h2>
          <PartnerAppCard :app-id="app.id" :name="form.name" :maker="portal.company.name" :look="app.look" :summary="form.summary" :pictures="form.pictures" :plans="form.plans" :reviews="app.reviews" />
        </div>
      </div>
    </div>

    <!-- Keys and access -->
    <div v-else-if="tab === 'keys'" class="d-flex flex-column gap-5 pp-narrow">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <h2 class="mp-section-title mb-2">App ID and keys</h2>
        <div class="pp-key">
          <div class="pp-key__body">
            <div class="font-weight-medium">App ID</div>
            <code class="pp-key__value">{{ app.id }}</code>
          </div>
          <v-btn variant="outlined" size="small" prepend-icon="copy" class="text-none" @click="copy(app.id, 'App ID')">Copy</v-btn>
        </div>
        <div class="pp-key">
          <div class="pp-key__body">
            <div class="font-weight-medium">Sandbox key</div>
            <code class="pp-key__value">{{ shownKey ? testKey : maskedKey(testKey) }}</code>
            <div class="text-caption text-medium-emphasis">For testing. It only works with your sandbox stores.</div>
          </div>
          <v-btn variant="text" size="small" class="text-none" :aria-pressed="shownKey" @click="shownKey = !shownKey">{{ shownKey ? 'Hide' : 'Show' }}</v-btn>
          <v-btn variant="outlined" size="small" prepend-icon="copy" class="text-none" @click="copy(testKey, 'Sandbox key')">Copy</v-btn>
          <v-btn variant="text" size="small" class="text-none" @click="asking = 'key'">Replace</v-btn>
        </div>
        <div class="pp-key">
          <div class="pp-key__body">
            <div class="font-weight-medium">Live key</div>
            <code v-if="realKey" class="pp-key__value">{{ maskedKey(realKey) }}</code>
            <div class="text-caption text-medium-emphasis">{{ realKey ? 'For real stores. Keep it on your server.' : app.held ? 'It does not work while the app is stopped.' : 'You get it when Maropost approves the app.' }}</div>
          </div>
          <v-btn v-if="realKey" variant="outlined" size="small" prepend-icon="copy" class="text-none" @click="copy(realKey, 'Live key')">Copy</v-btn>
          <v-icon v-else size="18" class="text-medium-emphasis" aria-hidden="true">lock</v-icon>
        </div>
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset" data-field="access">
        <h2 class="mp-section-title">Store data it uses</h2>
        <p class="text-body-2 text-medium-emphasis mt-1 mb-2">{{ fixedAccess ? 'Reviewed with the app, so it cannot be changed here.' : 'Ask only for what the app needs. A store sees this list before it installs.' }}</p>
        <div v-for="area in ACCESS_AREAS" :key="area.id" class="pp-key">
          <div class="pp-key__body">
            <div class="font-weight-medium">{{ area.label }}</div>
            <div class="text-caption text-medium-emphasis">{{ area.detail }}</div>
          </div>
          <span v-if="fixedAccess" :class="{ 'text-medium-emphasis': form.access[area.id] === 'none' }">{{ levelLabel(form.access[area.id]) }}</span>
          <MpSegmentedControl v-else size="sm" :ariaLabel="area.label" :items="LEVELS" :model-value="form.access[area.id]" @update:model-value="(level) => { if (level && form) form.access[area.id] = level as AccessLevel }" />
        </div>
      </v-card>
    </div>

    <!-- Approval -->
    <div v-else-if="tab === 'review'" class="pp-split">
      <div class="pp-split__main">
        <MpAlert v-if="app.status === 'Approved'" tone="success" live="off" title="Approved">{{ portal.suspended ? 'Put it live once you are active again.' : 'Put it in the app store when you are ready.' }}</MpAlert>
        <template v-if="app.frozen && notice">
          <MpAlert :tone="notice.tone" live="off" :title="notice.title">{{ notice.text }}</MpAlert>
          <v-card flat border rounded="lg" class="mp-card-inset">
            <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
              <div><dt>Why</dt><dd>{{ app.frozen.why }}</dd></div>
              <div><dt>What has to change</dt><dd>{{ app.frozen.fix }}</dd></div>
              <div v-if="app.frozen.told"><dt>What you changed</dt><dd>{{ app.frozen.told.note }}</dd></div>
            </dl>
          </v-card>
        </template>
        <v-card v-if="app.requests.length" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title">{{ inProgress ? 'Changes Maropost asked for' : 'What you changed' }}</h2>
          <template v-if="inProgress">
            <p class="text-body-2 text-medium-emphasis mt-1 mb-2">Tick each one when it is done, then send the app back.</p>
            <div class="pp-requests">
              <v-checkbox
                v-for="request in app.requests"
                :key="request.id"
                :model-value="request.done"
                :label="request.text"
                hide-details
                class="pp-request ms-n2"
                @update:model-value="(done) => portal.setRequestDone(app!.id, request.id, !!done)"
              />
            </div>
            <v-textarea v-model="word" class="mt-4" label="Note to the reviewer" rows="2" auto-grow placeholder="The window closes with the Escape key now" hint="It goes with the app when you send it" persistent-hint />
          </template>
          <ul v-else class="pp-history mt-2">
            <li v-for="request in app.requests" :key="request.id"><span>{{ request.text }}</span><v-icon size="18" class="text-success" aria-label="Done">check</v-icon></li>
          </ul>
        </v-card>
        <PartnerFormProgress v-if="app.status === 'Draft'" :total="LISTING_PARTS" :gaps="gaps" :ready-text="portal.sendNote || (dirty ? 'Save it, then send it for review.' : 'You can send it for review.')" @go="goTo" />
        <v-card v-if="checks.length && !app.frozen && app.status !== 'Changes requested'" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title">What the review agent checked</h2>
          <ul class="pp-checks">
            <li v-for="check in checks" :key="check.id">
              <v-icon size="20" :class="check.state === 'waiting' ? 'text-medium-emphasis' : 'text-success'" aria-hidden="true">{{ check.state === 'waiting' ? 'user-round-search' : 'circle-check' }}</v-icon>
              <div>
                <div class="font-weight-medium">{{ check.label }}</div>
                <div class="text-medium-emphasis">{{ check.detail }}</div>
              </div>
              <span class="text-caption text-medium-emphasis">{{ CHECK_SAID[check.state] }}</span>
            </li>
          </ul>
        </v-card>
      </div>
      <div class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-4">Where it stands</h2>
          <PartnerSteps :steps="steps" />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">History</h2>
          <ul class="pp-history">
            <li v-for="(event, index) in app.events" :key="index">
              <span>{{ event.note ?? event.status }}</span>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(event.date) }}</span>
            </li>
          </ul>
        </v-card>
      </div>
    </div>

    <!-- Stores and reviews -->
    <template v-else>
      <PartnerFigures :figures="figures" />
      <div class="pp-split">
        <div class="pp-split__main">
          <MpWidgetCard title="Reviews">
            <PartnerReviews v-model:drafts="replies" :reviews="app.reviews" :subject="app.name" @reply="(id, text) => portal.replyOnApp(app!.id, id, text)" />
          </MpWidgetCard>
        </div>
        <div class="pp-split__side">
          <MpWidgetCard title="Stores using it" subtitle="Last 12 months">
            <MpColumnChart :columns="months" series-label="Stores" :ariaLabel="`Stores using ${app.name}, last 12 months`" />
          </MpWidgetCard>
          <MpWidgetCard title="By plan" subtitle="This month">
            <ul class="pp-history">
              <li v-for="plan in app.plans" :key="plan.id">
                <span>{{ plan.name }}<span class="text-caption text-medium-emphasis d-block">{{ payingOn(plan.id).toLocaleString('en-US') }} {{ payingOn(plan.id) === 1 ? 'store' : 'stores' }} at {{ formatCurrency(plan.price) }}</span></span>
                <span class="pp-number">{{ formatCurrency(plan.price * payingOn(plan.id)) }}</span>
              </li>
            </ul>
            <template #footer><p class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company, portal.ownTerms, 'apps') }}</p></template>
          </MpWidgetCard>
        </div>
      </div>
    </template>

    <PartnerSaveBar v-if="dirty" :note="app.status === 'Live' ? (portal.suspended ? 'Stores see this once you are active again' : 'Stores see this as soon as you save') : app.frozen?.from === 'Live' ? 'Stores see this once it is back' : 'Changes not saved'" @save="save" @discard="discard" />

    <PartnerSayDialog v-model="telling" title="Tell Maropost it is fixed" subtitle="We check it before it goes back" label="What did you change?" example="An order is marked once, since version 2.4" hint="A person at Maropost reads this" send="Send to Maropost" @say="tell" />
    <MpConfirmDialog v-model="askOpen" :title="ask.title" :message="ask.message" :confirm-label="ask.confirm" :danger="ask.danger" @confirm="confirm" />
    <MpConfirmDialog v-model="confirmLeave" :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" cancel-label="Keep editing" danger @confirm="discardAndLeave" />
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.pp-narrow {
  max-width: var(--mp-layout-formMaxWidth);
}

.pp-plan {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 130px minmax(0, 2fr) var(--mp-component-control-height);
  gap: var(--mp-space-12);
  align-items: start;
}

/* On the fields' own centre line, under their labels. */
.pp-plan__remove {
  margin-top: calc(var(--mp-component-field-labelHeight) + var(--mp-component-field-labelGap));
}

.pp-pictures {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-12);
}

.pp-pictures img {
  width: 160px;
  border-radius: var(--mp-radius-12);
}

.pp-key {
  display: flex;
  font-size: var(--mp-fontSize-14);
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-14);
}

.pp-key + .pp-key {
  border-top: 1px solid var(--border-subtle);
}

.pp-key:last-child {
  padding-bottom: 0;
}

.pp-key__body {
  flex: 1 1 220px;
  min-width: 0;
}

.pp-key__value {
  font-size: var(--mp-fontSize-13);
  overflow-wrap: anywhere;
}

.pp-requests {
  display: grid;
  gap: var(--mp-space-12);
}

.pp-request :deep(.v-label) {
  opacity: 1;
  white-space: normal;
}

.pp-checks {
  margin: var(--mp-space-12) 0 0;
  font-size: var(--mp-fontSize-14);
  padding: 0;
  list-style: none;
}

.pp-checks li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--mp-space-12);
  padding-block: var(--mp-space-12);
}

.pp-checks li + li {
  border-top: 1px solid var(--border-subtle);
}

.pp-checks li:last-child {
  padding-bottom: 0;
}

@media (max-width: 600px) {
  .pp-plan {
    grid-template-columns: minmax(0, 1fr) var(--mp-component-control-height);
  }

  .pp-plan > :not(.pp-plan__remove) {
    grid-column: 1;
  }

  .pp-plan__remove {
    grid-row: 1;
    grid-column: 2;
  }
}
</style>
