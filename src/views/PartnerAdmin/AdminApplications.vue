<script setup lang="ts">
// Who asked to become a partner (the Applied tab of Partners). Approved, a company can sign in at once: it finds its
// details filled in, and the agreement to sign.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { PartnerApplication } from '@/partners/applications'
import { PORTAL_HOME } from '@/partners/menu'
import { PARTNER_TYPE_LABELS, siteHost } from '@/partners/model'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const portal = usePartnerPortal()

const wants = (one: PartnerApplication) => one.types.map((type) => PARTNER_TYPE_LABELS[type]).join(', ')
const rows = computed(() => admin.applications.map((application) => ({ ...application, application, wants: wants(application) })))
type Row = (typeof rows.value)[number]
const HEADERS = [
  { title: 'Company', key: 'business', sortable: false, minWidth: '200px' },
  { title: 'Wants to be', key: 'wants', sortable: false, hideBelow: 'md' as const },
  { title: 'Country', key: 'country', sortable: false, hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Applied', key: 'applied', sortable: false, hideBelow: 'sm' as const },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)

const { record: opened, shown: one, drawer, open } = useOpenRecord((id) => admin.applications.find((application) => application.id === id))

const refusing = ref(false)
const note = ref('')
watch(() => opened.value?.id, () => {
  refusing.value = false
  note.value = ''
})
function approve() {
  if (!opened.value) return
  const { id, business } = opened.value
  admin.decideApplication(id, 'Approved')
  drawer.value = false
  toast.success(`${business} is a partner now.`, { action: { label: 'See their portal', onClick: () => { portal.openCompany(id); void router.push(PORTAL_HOME) } } })
}
function refuse() {
  if (!opened.value || !note.value.trim()) return
  admin.decideApplication(opened.value.id, 'Not accepted', note.value)
  toast.success(`Sent to ${opened.value.name}.`)
  drawer.value = false
}
</script>

<template>
  <v-card flat border rounded="lg" class="overflow-hidden">
    <v-data-table :headers="visibleHeaders" :items="rows" item-value="id" hover density="comfortable" :items-per-page="-1" hide-default-footer @click:row="(_: Event, { item }: { item: Row }) => open(item.id)">
      <template #item.business="{ item }">
        <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.business }}</button>
        <div class="text-caption text-medium-emphasis">{{ siteHost(item.website) }}</div>
      </template>
      <template #item.wants="{ item }"><span class="text-medium-emphasis">{{ item.wants }}</span></template>
      <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="partner" size="sm" />
          <div v-if="admin.lateText('partners', item.id)" class="is-late text-caption">{{ admin.lateText('partners', item.id) }}</div>
        </template>
      <template #item.applied="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.applied) }}</span></template>
      <template #no-data><MpEmptyState icon="user-plus" title="No applications" description="Companies apply on the Become a partner page." /></template>
    </v-data-table>
  </v-card>

  <MpDrawerWrapper v-model="drawer" :guarded="!!note.trim()" :title="one?.business ?? ''" :subtitle="one ? `Applied ${calendarDay(one.applied)}` : ''">
    <template v-if="one">
      <dl class="mp-label-value mp-label-value--inline">
        <div><dt>Wants to be</dt><dd>{{ wants(one) }}</dd></div>
        <div><dt>Where its customers are</dt><dd>{{ one.regions.join(', ') }}</dd></div>
        <div><dt>Industries</dt><dd>{{ one.industries.join(', ') }}</dd></div>
        <div><dt>Website</dt><dd>{{ siteHost(one.website) }}</dd></div>
        <div><dt>Contact</dt><dd>{{ one.name }}<br>{{ one.email }}<template v-if="one.phone"><br>{{ one.phone }}</template></dd></div>
        <div><dt>Address</dt><dd>{{ one.address }}, {{ one.city }}, {{ one.country }}</dd></div>
        <div v-if="one.note"><dt>Why we said no</dt><dd>{{ one.note }}</dd></div>
      </dl>
      <v-textarea v-if="refusing" v-model="note" label="Why? *" rows="3" auto-grow autofocus placeholder="We look for agencies that have built a Maropost store" hint="The applicant reads this" persistent-hint />
    </template>
    <template v-if="opened?.status === 'Waiting'" #footer>
      <template v-if="refusing">
        <v-btn variant="text" class="text-none" @click="refusing = false">Back</v-btn>
        <v-btn color="error" variant="flat" class="text-none" :disabled="!note.trim()" @click="refuse">Refuse</v-btn>
      </template>
      <template v-else>
        <v-btn variant="outlined" class="text-none" @click="refusing = true">Refuse</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="check" class="text-none" @click="approve">Approve</v-btn>
      </template>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';
</style>
