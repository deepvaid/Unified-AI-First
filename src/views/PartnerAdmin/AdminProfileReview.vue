<script setup lang="ts">
// Reading one agency's profile as merchants will see it, with what changed since the version in the directory, and
// deciding: approve, ask for changes, or refuse (MEI-518). A listed one can be taken out and put back.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useNewButton } from './useNewButton'
import MpAlert from '@/components/MpAlert.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerAgencyPage from '@/components/partners/PartnerAgencyPage.vue'
import PartnerLeaveQuestion from '@/components/partners/PartnerLeaveQuestion.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import { profileChanges } from '@/partners/maropost'
import { slugOf, typesText } from '@/partners/model'
import { inDirectory, lastAnswer, profileState } from '@/partners/profile'
import { shownStatus } from '@/partners/suspension'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { calendarDay } from '@/utils/displayDate'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()

const entry = computed(() => admin.profiles.find((one) => one.company.id === route.params.companyId))
const company = computed(() => entry.value?.company)
if (!company.value) setPageTitle('Agency not found')
const partnerRoute = computed(() => ({ name: 'PartnerAdminPartner', params: { companyId: company.value?.id } }))
const profile = computed(() => entry.value?.profile)
const state = computed(() => (profile.value ? profileState(profile.value, calendarDay) : null))
const waiting = computed(() => profile.value?.status === 'Pending approval')
/** Merchants find it: while its partner is suspended they do not. */
const listed = computed(() => !!profile.value && inDirectory(profile.value))
const shown = computed(() => listed.value && !company.value?.suspended)
const changes = computed(() => (profile.value && waiting.value ? profileChanges(profile.value) : []))
/** What the agency has sent: a draft is its own until then. */
const fields = computed(() => (profile.value?.status === 'Draft' ? profile.value.listed : profile.value?.fields))
const line = computed(() => {
  if (profile.value?.status === 'Draft') return !fields.value ? 'It has not sent a profile yet' : shown.value ? `In the agency directory. Last approved ${calendarDay(profile.value.listedOn)}` : 'Its page is out of the directory'
  if (listed.value && !shown.value && !waiting.value) return `Last approved ${calendarDay(profile.value!.listedOn)}`
  if (!waiting.value) return state.value?.line ?? ''
  if (!profile.value?.listed) return 'Its first version is waiting for you'
  return `A new version is waiting for you. ${!shown.value ? 'Its page is out of the directory' : 'The one before stays in the directory until you decide'}`
})

/** After a decision made here: on to the next that waits. */
const decided = ref(false)
const { fresh, press } = useNewButton()
const next = computed(() => admin.nextAfter('profiles', company.value?.id ?? ''))
function approve() {
  if (!company.value) return
  admin.acceptProfile(company.value.id)
  decided.value = true
  press()
  if (company.value.suspended) toast.success(`${company.value.name}’s profile is approved. It is in the directory once the partner is active again.`)
  else toast.success(`${company.value.name} is in the agency directory.`, { action: { label: 'See it', onClick: () => void router.push({ name: 'PartnerAgency', params: { slug: slugOf(company.value!.name) } }) } })
}
function show(on: boolean) {
  if (!company.value) return
  admin.showProfile(company.value.id, on)
  toast.success(on ? `${company.value.name} is back in the directory.` : `${company.value.name} is out of the directory.`)
}

/* ── Send it back, or refuse it: both need a reason the agency can read ── */
const writing = ref<'changes' | 'refuse' | null>(null)
const open = computed({ get: () => !!writing.value, set: (on) => { if (!on) writing.value = null } })
// The dialog keeps its words while it fades.
const asked = ref<'changes' | 'refuse'>('changes')
const note = ref('')
watch(writing, (kind) => {
  if (!kind) return
  asked.value = kind
  note.value = ''
})
function send() {
  if (!company.value) return
  if (asked.value === 'changes') admin.sendProfileBack(company.value.id, note.value)
  else admin.refuseProfile(company.value.id, note.value)
  writing.value = null
  decided.value = true
  toast.success(`Sent to ${company.value.name}.`)
}
</script>

<template>
  <v-card v-if="!company || !profile || !state" flat border rounded="lg">
    <MpEmptyState icon="store" title="No agency profile here" description="This partner is not an agency, or the address is wrong." action-label="See all agency partners" @action="router.push({ name: 'PartnerAdminProfiles' })" />
  </v-card>

  <div v-else class="d-flex flex-column gap-5">
    <MpPageHeader :title="company.name" :subtitle="line" :back-to="{ name: 'PartnerAdminProfiles' }">
      <template #title-append><MpStatusChip :status="shownStatus(state.status, company.suspended)" type="partner" /></template>
      <template #actions>
        <template v-if="waiting">
          <v-btn variant="outlined" class="text-none" @click="writing = 'changes'">Ask for changes</v-btn>
          <v-btn color="primary" variant="flat" prepend-icon="check" class="text-none" @click="approve">Approve</v-btn>
        </template>
        <v-btn v-else-if="profile.hidden && !company.suspended" variant="outlined" class="text-none" @click="show(true)">Put back in the directory</v-btn>
        <v-btn v-if="decided && next" color="primary" variant="flat" append-icon="arrow-right" class="text-none" :disabled="fresh" :to="{ name: 'PartnerAdminProfile', params: { companyId: next.id } }">Next: {{ next.name }}</v-btn>
        <v-btn v-else-if="decided" variant="outlined" class="text-none" :disabled="fresh" :to="{ name: 'PartnerAdminProfiles' }">Back to agency partners</v-btn>
        <MpRowActionsMenu v-if="waiting || shown" ariaLabel="Profile actions" :itemLabel="company.name">
          <MpMenuItem v-if="shown" title="See it in the directory" icon="store" :to="{ name: 'PartnerAgency', params: { slug: slugOf(company.name) } }" />
          <MpMenuItem v-if="shown" title="Take out of the directory" icon="eye-off" @click="show(false)" />
          <MpMenuItem v-if="waiting && profile.hidden && !company.suspended" title="Put back in the directory" icon="eye" @click="show(true)" />
          <MpMenuItem v-if="waiting" title="Refuse" icon="circle-x" danger @click="writing = 'refuse'" />
        </MpRowActionsMenu>
      </template>
    </MpPageHeader>

    <div class="pp-split">
      <div class="pp-split__main">
        <MpAlert v-if="company.suspended && listed" live="off" :title="`${company.name} is suspended`">
          Its page is out of the directory until it is active again.
          <template #actions><v-btn variant="outlined" class="text-none" :to="partnerRoute">See the partner</v-btn></template>
        </MpAlert>
        <PartnerAgencyPage v-if="fields" :company="company" :fields="fields" :reviews="profile.reviews" />
        <v-card v-else flat border rounded="lg"><MpEmptyState icon="store" title="No profile yet" :description="`It shows here once ${company.name} sends it.`" /></v-card>
      </div>
      <div class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">The partner</h2>
          <div class="d-flex align-center gap-3">
            <PartnerMark :look="company.look" size="sm" />
            <div class="text-body-2 min-width-0 pp-breaks">
              <RouterLink :to="partnerRoute" class="mp-link">{{ company.name }}</RouterLink>
              <div class="text-caption text-medium-emphasis">{{ typesText(company) }} since {{ company.since }}. Tier: {{ company.tier }}</div>
            </div>
          </div>
        </v-card>
        <v-card v-if="changes.length" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-1">What changed</h2>
          <dl class="profile-changes">
            <div v-for="change in changes" :key="change.label">
              <dt>{{ change.label }}</dt>
              <dd v-for="part in change.lines" :key="part.says"><span class="profile-changes__muted">{{ part.says }}</span> {{ part.text }}</dd>
            </div>
          </dl>
        </v-card>
        <v-card v-if="profile.note" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">{{ lastAnswer(profile) === 'Rejected' ? 'Why we refused it' : 'What we asked for' }}</h2>
          <p class="text-body-2 mb-0">{{ profile.note }}</p>
        </v-card>
        <v-card v-if="profile.events.length" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">History</h2>
          <ul class="pp-history">
            <li v-for="(event, index) in profile.events" :key="index">
              <span>{{ event.note ?? event.status }}</span>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(event.date) }}</span>
            </li>
          </ul>
        </v-card>
      </div>
    </div>

    <MpDialog v-model="open" :persistent="!!note.trim()" :title="asked === 'changes' ? `Ask ${company.name} for changes` : `Refuse this profile?`" :subtitle="asked === 'changes' ? 'They change it and send it again' : 'The agency reads your reason'" size="sm">
      <v-textarea v-model="note" :label="asked === 'changes' ? 'What should change? *' : 'Why? *'" rows="4" auto-grow :placeholder="asked === 'changes' ? 'Say how many people work on a project' : 'The company does not build Maropost stores'" />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="writing = null">Cancel</v-btn>
        <v-btn :color="asked === 'changes' ? 'primary' : 'error'" variant="flat" class="text-none" :disabled="!note.trim()" @click="send">{{ asked === 'changes' ? 'Send to the agency' : 'Refuse profile' }}</v-btn>
      </template>
    </MpDialog>
    <PartnerLeaveQuestion :typed="open && !!note.trim()" />
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.profile-changes {
  margin: 0;
  font-size: var(--mp-fontSize-14);
}

.profile-changes > div {
  padding-block: var(--mp-space-10);
}

.profile-changes > div + div {
  border-top: 1px solid var(--border-subtle);
}

.profile-changes > div:last-child {
  padding-bottom: 0;
}

.profile-changes dt {
  font-weight: var(--mp-fontWeight-medium);
}

.profile-changes dd {
  margin: var(--mp-space-2) 0 0;
}

.profile-changes__muted {
  margin-inline-end: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
