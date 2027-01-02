<script setup lang="ts">
// Themes partners sent in, the ones waiting first. A person tries each in a sandbox store, then approves it, asks for
// changes or says no; the partner chooses when an approved one goes into the theme store.
import { computed, ref, watch } from 'vue'
import { fileSizeLabel } from '@/b2b/applications'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { useNewButton } from './useNewButton'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useTabInAddress } from '@/composables/useTabInAddress'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { pictureSrc } from '@/partners/appArt'
import { themeSteps } from '@/partners/steps'
import type { PartnerCompany } from '@/partners/model'
import { shownStatus } from '@/partners/suspension'
import type { PartnerTheme } from '@/partners/themes'
import { newest } from '@/partners/themes'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'

const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

/** The one that is open: `?open=`. */
const { record: opened, shown: one, missing, drawer, open } = useOpenRecord((id) => network.themes.find(({ theme }) => theme.id === id))

interface Entry { theme: PartnerTheme; company: PartnerCompany }
/** One with a newer version on its way is in the store too, but nothing of a suspended partner is. */
const GROUPS: { key: string; label: string; holds: (entry: Entry) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  { key: 'waiting', label: 'Waiting for us', holds: ({ theme: { status } }) => status === 'Submitted' || status === 'In review' },
  { key: 'partner', label: 'With the partner', holds: ({ theme: { status }, company }) => ['Changes requested', 'Approved', 'Unpublished', 'Rejected'].includes(status) || (status === 'Published' && !!company.suspended) },
  { key: 'store', label: 'In the theme store', holds: ({ theme, company }) => !!theme.live && !company.suspended },
]
const tab = useTabInAddress(GROUPS.map(({ key }) => key), () => missing.value)
const tabs = computed(() => GROUPS.map(({ key, label, holds }) => ({ key, label, count: admin.themeQueue.filter(holds).length })))
const rows = computed(() => admin.themeQueue.filter(GROUPS.find((group) => group.key === tab.value)!.holds)
  .map(({ theme, company }) => ({ id: theme.id, theme, name: theme.name, partner: company.name, version: newest(theme).version, status: shownStatus(theme.status, company.suspended), sent: newest(theme).sent })))
type Row = (typeof rows.value)[number]
const HEADERS = [
  { title: 'Theme', key: 'name', sortable: false, minWidth: '220px' },
  { title: 'Partner', key: 'partner', sortable: false, hideBelow: 'sm' as const },
  { title: 'Version', key: 'version', sortable: false, hideBelow: 'md' as const },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Sent', key: 'sent', sortable: false, hideBelow: 'md' as const },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)

/* ── One theme ── */
/** Sending it back or saying no asks for the reason first. */
const answer = ref<'Changes requested' | 'Rejected' | null>(null)
const note = ref('')
watch([() => opened.value?.theme.id, () => opened.value?.theme.status], () => {
  answer.value = null
  note.value = ''
})
const { fresh, press } = useNewButton()
function begin() {
  if (!opened.value) return
  admin.beginThemeReview(opened.value.theme.id)
  press()
}
function approve() {
  if (!opened.value) return
  const { theme, company } = opened.value
  admin.acceptTheme(theme.id)
  toast.success(`${theme.name} is approved. ${company.name} chooses when it goes into the theme store.`)
}
function sendBack() {
  if (!opened.value || !answer.value || !note.value.trim()) return
  const { theme, company } = opened.value
  admin.returnTheme(theme.id, answer.value, note.value)
  toast.success(`Sent to ${company.name}.`)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Themes" subtitle="Every theme is tried in a sandbox store before a merchant sees it">
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter themes by who has them" /></template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <v-data-table :headers="visibleHeaders" :items="rows" item-value="id" hover density="comfortable" :items-per-page="-1" hide-default-footer @click:row="(_: Event, { item }: { item: Row }) => open(item.id)">
        <template #item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <img :src="pictureSrc(item.theme.picture, item.theme.look.hue)" alt="" class="theme-thumb">
            <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.name }}</button>
          </div>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="partner" size="sm" />
          <div v-if="admin.lateText('themes', item.id)" class="is-late text-caption">{{ admin.lateText('themes', item.id) }}</div>
        </template>
        <template #item.sent="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.sent) }}</span></template>
        <template #no-data><MpEmptyState icon="palette" title="No themes here" description="No theme is at this stage." /></template>
      </v-data-table>
    </v-card>

    <PartnerFormDrawer v-model="drawer" :typed="!!answer && !!note.trim()" :title="one ? `${one.theme.name} ${newest(one.theme).version}` : ''" :subtitle="one ? `By ${one.company.name} · ${one.theme.industry}` : ''">
      <template v-if="one">
        <img :src="pictureSrc(one.theme.picture, one.theme.look.hue)" :alt="`${one.theme.name}, the home page`" class="theme-picture">
        <dl class="mp-label-value">
          <div><dt>What is new</dt><dd>{{ newest(one.theme).notes }}</dd></div>
          <div><dt>File</dt><dd>{{ newest(one.theme).file.name }}, {{ fileSizeLabel(newest(one.theme).file.size) }}</dd></div>
          <div><dt>In the theme store now</dt><dd>{{ one.theme.live && one.company.suspended ? 'Not while its partner is suspended' : one.theme.live ? `Version ${one.theme.live}, in ${one.theme.stores} ${one.theme.stores === 1 ? 'store' : 'stores'}` : 'Not yet' }}</dd></div>
          <div v-if="one.theme.note"><dt>{{ one.theme.status === 'Rejected' ? 'Why we said no' : 'What we asked for' }}</dt><dd>{{ one.theme.note }}</dd></div>
        </dl>
        <v-divider />
        <PartnerSteps :steps="themeSteps(one.theme, calendarDay, 'maropost', one.company.suspended)" />
        <v-textarea v-if="answer" v-model="note" :label="answer === 'Rejected' ? 'Why? *' : 'What should change? *'" rows="3" auto-grow autofocus placeholder="The menu cannot be opened with the keyboard" hint="The partner reads this" persistent-hint />
      </template>
      <template v-if="opened && (opened.theme.status === 'Submitted' || opened.theme.status === 'In review')" #footer>
        <v-btn v-if="opened.theme.status === 'Submitted'" color="primary" variant="flat" class="text-none" @click="begin">Start testing</v-btn>
        <template v-else-if="answer">
          <v-btn variant="text" class="text-none" @click="answer = null">Back</v-btn>
          <v-btn :color="answer === 'Rejected' ? 'error' : 'primary'" variant="flat" class="text-none" :disabled="!note.trim()" @click="sendBack">{{ answer === 'Rejected' ? 'Refuse the theme' : 'Send to the partner' }}</v-btn>
        </template>
        <template v-else>
          <v-btn variant="text" class="text-none" :disabled="fresh" @click="answer = 'Rejected'">Refuse</v-btn>
          <v-btn variant="outlined" class="text-none" :disabled="fresh" @click="answer = 'Changes requested'">Ask for changes</v-btn>
          <v-btn color="primary" variant="flat" prepend-icon="check" class="text-none" :disabled="fresh" @click="approve">Approve</v-btn>
        </template>
      </template>
    </PartnerFormDrawer>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.theme-thumb {
  width: 64px;
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-radius-8);
  outline: 1px solid color-mix(in srgb, var(--on-surface) 10%, transparent);
  outline-offset: -1px;
  object-fit: cover;
}

.theme-picture {
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-radius-12);
  outline: 1px solid color-mix(in srgb, var(--on-surface) 10%, transparent);
  outline-offset: -1px;
}
</style>
