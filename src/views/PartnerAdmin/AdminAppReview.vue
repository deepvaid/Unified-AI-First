<script setup lang="ts">
// Reviewing one app: what the review agent found, the checks it left to a person, and the listing a store will
// read. Moved on from here: start testing, approve, or ask the partner for changes. The rules are
// src/partners/maropost.ts.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerAppListing from '@/components/partners/PartnerAppListing.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { useToast } from '@/composables/useToast'
import { agentChecks, appSlug } from '@/partners/apps'
import { canApprove, checkState, reviewStart, suggestedRequests } from '@/partners/maropost'
import { typesText } from '@/partners/model'
import { appSteps } from '@/partners/steps'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

// A draft is the partner's own: nobody at Maropost reads it before it is sent.
const made = computed(() => {
  const one = admin.madeApp(String(route.params.appId))
  return one && one.app.status !== 'Draft' ? one : undefined
})
const app = computed(() => made.value?.app)
const company = computed(() => made.value?.company)

/** What a person has to see comes first. */
const checks = computed(() => {
  const one = app.value
  return one ? agentChecks(one).map((check) => ({ ...check, state: checkState(one, check) })).sort((a, b) => Number(b.result === 'person') - Number(a.result === 'person')) : []
})
const passed = computed(() => checks.value.filter((check) => check.state === 'passed').length)
const testing = computed(() => app.value?.status === 'In review')
const left = computed(() => checks.value.filter((check) => check.state === 'waiting').length)
const steps = computed(() => (app.value ? appSteps(app.value, calendarDay, 'maropost') : []))
const openToChanges = computed(() => app.value?.status === 'Submitted' || testing.value)

/** After a decision made here: on to the next that waits. */
const decided = ref(false)
const next = computed(() => admin.nextAfter('apps', app.value?.id ?? ''))
function begin() {
  if (!app.value) return
  admin.beginTesting(app.value.id)
  toast.success(`You are testing ${app.value.name}.`)
}
function approve() {
  if (!app.value) return
  admin.approve(app.value.id)
  decided.value = true
  toast.success(`${app.value.name} is approved. ${company.value?.name} chooses when it goes live.`)
}

/* ── Ask for changes ── */
const asking = ref(false)
const picked = ref<string[]>([])
const own = ref('')
watch(asking, (open) => {
  if (!open) return
  picked.value = []
  own.value = ''
})
const suggestions = computed(() => (app.value ? suggestedRequests(app.value) : []))
/** One thing a line. */
const texts = computed(() => [...picked.value, ...own.value.split('\n')].map((text) => text.trim()).filter(Boolean))
function ask() {
  if (!app.value) return
  admin.requestChanges(app.value.id, texts.value)
  asking.value = false
  decided.value = true
  toast.success(`Sent to ${company.value?.name}.`)
}
</script>

<template>
  <v-card v-if="!app || !company" flat border rounded="lg">
    <MpEmptyState icon="blocks" title="No app to review here" description="It may have been deleted, or the partner has not sent it yet." action-label="See all apps" @action="router.push({ name: 'PartnerAdminApps' })" />
  </v-card>

  <div v-else class="d-flex flex-column gap-5">
    <MpPageHeader :title="app.name" :subtitle="[company.name, `Sent ${calendarDay(reviewStart(app, network.today()))}`, admin.lateText('apps', app.id)].filter(Boolean).join(' · ')" :back-to="{ name: 'PartnerAdminApps' }">
      <template #title-append><MpStatusChip :status="app.status" type="partner" /></template>
      <template #actions>
        <v-btn v-if="openToChanges" variant="outlined" class="text-none" @click="asking = true">Ask for changes</v-btn>
        <v-btn v-if="app.status === 'Submitted'" color="primary" variant="flat" class="text-none" @click="begin">Start testing</v-btn>
        <v-btn v-if="testing" color="primary" variant="flat" prepend-icon="check" class="text-none" :disabled="!canApprove(app)" @click="approve">Approve</v-btn>
        <v-btn v-if="app.status === 'Live'" variant="outlined" prepend-icon="store" class="text-none" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }">See it in the app store</v-btn>
        <v-btn v-if="decided && next" color="primary" variant="flat" append-icon="arrow-right" class="text-none" :to="{ name: 'PartnerAdminApp', params: { appId: next.id } }">Next: {{ next.name }}</v-btn>
        <v-btn v-else-if="decided" variant="outlined" class="text-none" :to="{ name: 'PartnerAdminApps' }">Back to apps</v-btn>
      </template>
    </MpPageHeader>

    <div class="pp-split">
      <div class="pp-split__main">
        <v-card v-if="app.requests.length" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">What we asked for</h2>
          <ul class="pp-history">
            <li v-for="request in app.requests" :key="request.id">
              <span>{{ request.text }}</span>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ request.done ? 'Done' : 'Not yet' }}</span>
            </li>
          </ul>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title">What the review agent found</h2>
          <p class="text-body-2 text-medium-emphasis mt-1 mb-0">
            It passed {{ passed }} of {{ checks.length }}.
            <template v-if="left && testing">Tick the {{ left === 1 ? 'other' : `other ${left}` }} when you have tested {{ left === 1 ? 'it' : 'them' }}, then approve.</template>
            <template v-else-if="left && app.status === 'Submitted'">{{ left === 1 ? 'One is' : `${left} are` }} for a person: start testing to go through {{ left === 1 ? 'it' : 'them' }}.</template>
            <template v-else-if="app.status === 'Submitted'">Nothing is left for a person.</template>
            <template v-else-if="passed < checks.length && !left">A person tested the {{ checks.length - passed === 1 ? 'other' : `other ${checks.length - passed}` }}.</template>
          </p>
          <ul class="review-checks">
            <li v-for="check in checks" :key="check.id">
              <v-checkbox-btn
                v-if="check.result === 'person' && testing"
                :model-value="check.state === 'seen'"
                :aria-label="`Tested: ${check.label}`"
                class="review-checks__tick"
                @update:model-value="(on: boolean) => admin.markSeen(app!.id, check.id, on)"
              />
              <v-icon v-else size="20" :class="check.state === 'waiting' ? 'text-medium-emphasis' : 'text-success'" aria-hidden="true">{{ check.state === 'waiting' ? 'user-round-search' : 'circle-check' }}</v-icon>
              <div>
                <div class="font-weight-medium">{{ check.label }}</div>
                <div class="text-medium-emphasis">{{ check.detail }}</div>
              </div>
              <span class="text-caption text-medium-emphasis">{{ check.state === 'passed' ? 'Passed' : check.state === 'seen' ? 'Tested' : 'For a person' }}</span>
            </li>
          </ul>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <div class="review-listing__head">
            <PartnerMark :look="app.look" />
            <div>
              <h2 class="mp-section-title">The listing</h2>
              <p class="text-body-2 mb-0">{{ app.summary }}</p>
              <p class="text-caption text-medium-emphasis mb-0">{{ app.category }}</p>
            </div>
          </div>
          <PartnerAppListing :app="app" />
        </v-card>
      </div>

      <div class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-4">Where it stands</h2>
          <PartnerSteps :steps="steps" />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">Made by</h2>
          <div class="d-flex align-center gap-3">
            <PartnerMark :look="company.look" size="sm" />
            <div class="text-body-2">
              <div class="font-weight-medium">{{ company.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ typesText(company) }} since {{ company.since }}. Tier: {{ company.tier }}</div>
            </div>
          </div>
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

    <MpDialog v-model="asking" :persistent="!!texts.length" :title="`Ask ${company.name} for changes`" :subtitle="`${app.name} goes back to them until every one is done`">
      <div v-if="suggestions.length">
        <h3 class="mp-section-title mb-1">Suggested by the review agent</h3>
        <v-checkbox v-for="text in suggestions" :key="text" v-model="picked" :value="text" :label="text" hide-details class="review-suggestion ms-n2" />
      </div>
      <v-textarea v-model="own" label="In your own words" rows="3" auto-grow placeholder="The size window cannot be closed with the keyboard" hint="One thing a line. The partner ticks each off." persistent-hint />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="asking = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!texts.length" @click="ask">Send {{ texts.length > 1 ? `${texts.length} changes` : 'it' }} to the partner</v-btn>
      </template>
    </MpDialog>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.review-checks {
  margin: var(--mp-space-12) 0 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
  list-style: none;
}

.review-checks li {
  display: grid;
  grid-template-columns: var(--mp-space-24) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--mp-space-12);
  padding-block: var(--mp-space-12);
}

.review-checks li + li {
  border-top: 1px solid var(--border-subtle);
}

.review-checks li:last-child {
  padding-bottom: 0;
}

/* Vuetify names a grid area for the box; here it takes the first column, its middle where the other rows' icon is. */
.review-checks__tick {
  grid-area: auto;
  justify-self: center;
}

.review-listing__head {
  display: flex;
  gap: var(--mp-space-14);
  margin-bottom: var(--mp-space-20);
}

.review-suggestion :deep(.v-label) {
  opacity: 1;
  white-space: normal;
}
</style>
