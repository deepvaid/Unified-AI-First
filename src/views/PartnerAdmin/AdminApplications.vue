<script setup lang="ts">
// Who asked to become a partner (the Applied tab of Partners). What fits is in at once, with the standard terms it accepted.
// A person looks at what the review agent could not settle, and at who would like other terms (src/partners/applications.ts).
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import TermsDialog from './TermsDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerSayDialog from '@/components/partners/PartnerSayDialog.vue'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { PartnerApplication } from '@/partners/applications'
import { applicantCompany, problemOf, thingsToLookAt } from '@/partners/applications'
import { TOO_LATE, termsTopic } from '@/partners/approvals'
import { PARTNER_TYPE_LABELS, refersCustomers, sellsApps, siteHost } from '@/partners/model'
import { commissionText, shareText, small, termsOf } from '@/partners/rates'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const portal = usePartnerPortal()
const { xs } = useDisplay()

const wants = (one: PartnerApplication) => one.types.map((type) => PARTNER_TYPE_LABELS[type]).join(', ')
const checksOf = (one: PartnerApplication) => network.checksOf(one, one.id)
/** The ones who wait, the oldest on top; then the rest, the newest on top. */
const rows = computed(() => [...admin.applications]
  .sort((a, b) => Number(b.status === 'Waiting') - Number(a.status === 'Waiting') || (a.status === 'Waiting' ? a.applied.localeCompare(b.applied) : b.applied.localeCompare(a.applied)))
  .map((application) => {
    const asked = admin.openRequest(termsTopic(application.id))
    const look = thingsToLookAt(application, checksOf(application)).filter((one) => !(asked && one === 'Asks for other terms'))
    if (asked) look.push(admin.work.some((one) => one.id === `approvals-${asked.id}`) ? 'New terms for you to decide' : 'New terms wait for a second person')
    return { ...application, wants: wants(application), look: applicantCompany(application).look, why: look.join('. '), ...(asked ? admin.clockOf('approvals', asked.id) : admin.clockOf('applied', application.id)) }
  }))
type Row = (typeof rows.value)[number]
const HEADERS = [
  { title: 'Company', key: 'business', sortable: false, minWidth: '200px' },
  { title: 'Wants to be', key: 'wants', sortable: false, hideBelow: 'lg' as const },
  { title: 'What to look at', key: 'why', sortable: false, hideBelow: 'sm' as const },
  { title: 'Answer', key: 'status', sortable: false },
  { title: 'Applied', key: 'applied', sortable: false, hideBelow: 'md' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)

const { record: opened, shown: one, drawer, open } = useOpenRecord((id) => admin.applications.find((application) => application.id === id))
/** What does not fit comes first, by what is wrong with it. */
const checks = computed(() => {
  const all = one.value ? checksOf(one.value) : []
  return [
    { title: 'What does not fit', rows: all.filter((check) => !check.passed).map((check) => ({ ...check, label: problemOf(check) })) },
    { title: 'What fits', rows: all.filter((check) => check.passed) },
  ].filter((group) => group.rows.length)
})
const company = computed(() => one.value && applicantCompany(one.value))
const request = computed(() => (one.value ? admin.openRequest(termsTopic(one.value.id)) : undefined))
const refusedTerms = computed(() => (one.value?.status === 'Waiting' ? admin.refusedTerms(one.value.id) : undefined))
const standard = computed(() => {
  if (!company.value) return ''
  const terms = termsOf(company.value)
  return [refersCustomers(company.value) && commissionText(terms), sellsApps(company.value) && `we keep ${small(shareText(terms))} of app sales`].filter(Boolean).join(', ')
})
const letIn = computed(() => {
  const { answered, answeredBy } = one.value ?? {}
  return !answered ? '' : answeredBy === 'agent' ? 'By the review agent, at once' : `${answeredBy ? `By ${admin.nameOf(answeredBy)}, ` : ''}${calendarDay(answered)}`
})

const refusing = ref(false)
const note = ref('')
watch(() => opened.value?.id, () => {
  refusing.value = false
  note.value = ''
})
function seePortal(id: string) {
  portal.openCompany(id)
  void router.push({ name: 'PartnerHome' })
}
function welcome({ id, business }: PartnerApplication) {
  drawer.value = false
  toast.success(`${business} is a partner now.`, { action: { label: 'See their portal', onClick: () => seePortal(id) } })
}
function approve() {
  if (!opened.value) return
  const application = opened.value
  if (admin.decideApplication(application.id, 'Approved')) welcome(application)
  else toast.warning(TOO_LATE)
}
function refuse() {
  if (!opened.value || !note.value.trim()) return
  const { id, name } = opened.value
  if (admin.decideApplication(id, 'Not accepted', note.value)) toast.success(`Sent to ${name}.`)
  else toast.warning(TOO_LATE)
  drawer.value = false
}

/* ── It would like other terms ── */
const termsOpen = ref(false)
const keeping = ref(false)
function keep(text: string) {
  if (!opened.value) return
  const application = opened.value
  if (admin.keepTerms(application.id, text)) welcome(application)
  else toast.warning(TOO_LATE)
}
</script>

<template>
  <v-card flat border rounded="lg" class="overflow-hidden">
    <v-data-table :headers="visibleHeaders" :items="rows" item-value="id" hover density="comfortable" :items-per-page="25" :hide-default-footer="rows.length <= 25" @click:row="(_: Event, { item }: { item: Row }) => open(item.id)">
      <template #item.business="{ item }">
        <div class="d-flex align-center gap-3">
          <PartnerMark :look="item.look" size="sm" />
          <div class="min-width-0">
            <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.business }}</button>
            <div class="text-caption text-medium-emphasis">{{ [!isVisible('wants') && item.wants, (!isVisible('why') && item.why) || siteHost(item.website)].filter(Boolean).join(' · ') }}</div>
          </div>
        </div>
      </template>
      <template #item.wants="{ item }"><span class="text-medium-emphasis">{{ item.wants }}</span></template>
      <template #item.why="{ item }"><span :class="{ 'text-medium-emphasis': !item.why || item.status !== 'Waiting' }">{{ item.why || '—' }}</span></template>
      <template #item.status="{ item }">
        <!-- One that waits says by when; that it waits says nothing. -->
        <span v-if="item.when" :class="item.late ? 'is-late' : 'text-medium-emphasis'">{{ item.when }}</span>
        <template v-else>
          <MpStatusChip :status="item.status" type="partner" size="sm" />
          <div v-if="item.answeredBy === 'agent'" class="text-caption text-medium-emphasis">At once</div>
        </template>
      </template>
      <template #item.applied="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.applied) }}</span></template>
      <template #no-data><MpEmptyState icon="user-plus" title="No applications" description="Companies apply on the Become a partner page." /></template>
    </v-data-table>
  </v-card>

  <PartnerFormDrawer v-model="drawer" :typed="refusing && !!note.trim()" :title="one?.business ?? ''" :subtitle="one ? `Applied ${calendarDay(one.applied)}` : ''">
    <template v-if="one">
      <section v-for="group in checks" :key="group.title">
        <h3 class="mp-section-title mb-2">{{ group.title }}</h3>
        <MpListRow v-for="check in group.rows" :key="check.id" variant="divided" :title="check.label" :subtitle="check.detail">
          <template #lead><v-icon size="20" role="img" :class="check.passed ? 'text-success' : 'text-medium-emphasis'" :aria-label="check.passed ? 'Fits' : 'For a person'">{{ check.passed ? 'circle-check' : 'user-round-search' }}</v-icon></template>
        </MpListRow>
      </section>
      <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
        <div v-if="one.status === 'Approved' && letIn"><dt>Let in</dt><dd>{{ letIn }}</dd></div>
        <template v-if="one.wish">
          <div><dt>Would like to change</dt><dd>{{ one.wish }}</dd></div>
          <div><dt>Standard terms</dt><dd>{{ standard }}</dd></div>
          <div v-if="refusedTerms && !request"><dt>Declined</dt><dd>{{ admin.nameOf(refusedTerms.by, true) }} on {{ calendarDay(refusedTerms.on) }}: “{{ refusedTerms.note }}”</dd></div>
        </template>
        <div v-else><dt>Terms</dt><dd>Accepted the standard terms</dd></div>
        <div><dt>Wants to be</dt><dd>{{ wants(one) }}</dd></div>
        <div><dt>Where its customers are</dt><dd>{{ one.regions.join(', ') }}</dd></div>
        <div><dt>Industries</dt><dd>{{ one.industries.join(', ') }}</dd></div>
        <div><dt>Website</dt><dd><a :href="`https://${siteHost(one.website)}`" target="_blank" rel="noopener" class="mp-link">{{ siteHost(one.website) }}</a></dd></div>
        <div><dt>Contact</dt><dd>{{ one.name }}<br>{{ one.email }}<template v-if="one.phone"><br>{{ one.phone }}</template></dd></div>
        <div><dt>Address</dt><dd>{{ one.address }}, {{ one.city }}, {{ one.country }}</dd></div>
        <div v-if="one.note"><dt>{{ one.status === 'Approved' ? 'Why its terms stay' : 'Why we said no' }}</dt><dd>{{ one.note }}</dd></div>
      </dl>
      <v-textarea v-if="refusing" v-model="note" label="Why? *" rows="3" auto-grow autofocus placeholder="We look for agencies that have built a Maropost store" hint="The applicant reads this" persistent-hint />
    </template>
    <template v-if="opened?.status === 'Waiting' && opened.wish && !request && !refusing" #footerStart><v-btn variant="text" class="text-none" @click="refusing = true">Refuse</v-btn></template>
    <template v-if="opened && opened.status !== 'Not accepted'" #footer>
      <v-btn v-if="opened.status === 'Approved'" variant="outlined" class="text-none" :to="{ name: 'PartnerAdminPartner', params: { companyId: opened.id } }">See the partner</v-btn>
      <v-btn v-else-if="request" variant="outlined" class="text-none" :to="{ name: 'PartnerAdminApprovals', query: { open: request.id } }">See the request</v-btn>
      <template v-else-if="refusing">
        <v-btn variant="text" class="text-none" @click="refusing = false">Back</v-btn>
        <v-btn color="error" variant="flat" class="text-none" :disabled="!note.trim()" @click="refuse">Refuse</v-btn>
      </template>
      <template v-else-if="opened.wish">
        <v-btn variant="outlined" class="text-none" @click="keeping = true">Keep the terms</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="termsOpen = true">Change the terms</v-btn>
      </template>
      <template v-else>
        <v-btn variant="outlined" class="text-none" @click="refusing = true">Refuse</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="check" class="text-none" @click="approve">Approve</v-btn>
      </template>
    </template>
  </PartnerFormDrawer>

  <template v-if="one && company">
    <TermsDialog v-model="termsOpen" :company="company" />
    <PartnerSayDialog v-model="keeping" :title="`Keep the standard terms for ${one.business}`" subtitle="It is in, and signs the standard terms first" label="Why not?" example="We can look at it again once you bring three customers" :hint="`${one.name} reads this`" send="Let it in" @say="keep" />
  </template>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';
</style>
