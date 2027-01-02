<script setup lang="ts">
// The partners (agencies, app makers, Trusted Advisors) who work in this account or ask to, and the two numbers that let
// one ask. What a partner asks for, it asks on its page Merchant accounts (rules: src/partners/access.ts).
import { computed, ref, watch } from 'vue'
import AccessHistory from '@/components/partners/AccessHistory.vue'
import AccountRightsField from '@/components/partners/AccountRightsField.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import SettingsAskAdmin from '@/components/settings/SettingsAskAdmin.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useToast } from '@/composables/useToast'
import type { AccountRights } from '@/partners/access'
import { hasRights, noRights, rightsText, sameRights, seesPeople, spacedCode, standingText, wentUnused } from '@/partners/access'
import { listedAgencies } from '@/partners/directory'
import { slugOf, typesText } from '@/partners/model'
import type { AccessRow } from '@/stores/useAccountAccess'
import { useAccountAccess } from '@/stores/useAccountAccess'
import { useAccountsStore } from '@/stores/useAccounts'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'

const TITLE = 'Partner access'
const SUBTITLE = 'Agencies and app makers who work in your account, with your permission.'

const accounts = useAccountsStore()
const store = useAccountAccess()
const network = usePartnerNetwork()
const toast = useToast()

const accountId = computed(() => accounts.activeId)
const rows = computed(() => store.rowsAt(accountId.value))
const isIn = ({ status }: AccessRow) => status === 'Active' || status === 'Paused'
const waits = ({ status }: AccessRow) => status === 'Request sent'
const now = computed(() => rows.value.filter((row) => waits(row) || isIn(row)))
const earlier = computed(() => rows.value.filter((row) => !now.value.includes(row)))
/** The partner sent something; here it waits for an answer. */
const chip = (row: AccessRow) => (waits(row) ? 'Waiting' : row.status)
const says = (row: AccessRow) => (waits(row) ? `Asks to: ${lower(rightsText(row.access.asked))}` : isIn(row) ? `Can: ${lower(rightsText(row.access.can))}` : typesText(row.partner))
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const when = (row: AccessRow) => (isIn(row) ? (row.access.used ? `Last opened ${calendarDay(row.access.used)}` : 'Not opened yet') : calendarDay(row.access.events[0]!.date))

/* ── The two numbers ── */
const code = computed(() => store.codeAt(accountId.value))
async function copy(text: string, said: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(said)
  } catch {
    toast.warning('Your browser did not allow copying. Select the text instead.')
  }
}
const both = computed(() => `Maropost account number ${accountId.value}, access code ${spacedCode(code.value)}`)
const renewing = ref(false)
function renew() {
  store.newCode(accountId.value)
  toast.success('There is a new access code. The old one no longer works.')
}

/* ── One partner: `?open=` ── */
const { record, shown: one, drawer, open } = useOpenRecord((id) => rows.value.find((row) => row.id === id))
const people = computed(() => (one.value ? store.peopleOf(one.value.access) : []))
const asks = computed(() => !!one.value && waits(one.value))
const unused = computed(() => !!one.value && wentUnused(one.value.access, one.value.status))
const answerable = computed(() => asks.value || unused.value || (!!one.value && isIn(one.value)))
const rights = ref<AccountRights>(noRights())
const first = computed(() => (!one.value ? noRights() : one.value.access.state === 'asked' ? one.value.access.asked : one.value.access.can))
watch(() => record.value?.id, (id) => { if (id) rights.value = { ...first.value } }, { immediate: true })
const changed = computed(() => !!record.value && answerable.value && !sameRights(rights.value, first.value))
const page = computed(() => {
  const agency = listedAgencies(network.agencies).find(({ company }) => company.id === one.value?.partner.id)
  return agency && { name: 'PartnerAgency', params: { slug: slugOf(agency.company.name) } }
})

function allow() {
  const row = one.value!
  if (!store.allow(row.id, rights.value)) return
  drawer.value = false
  toast.success(`${row.partner.name} can open your account now.`)
}
function save() {
  const row = one.value!
  if (!store.setRights(row.id, rights.value)) return
  drawer.value = false
  toast.success(`Saved what ${row.partner.name} can do.`)
}

/* ── No ── */
const refusing = ref(false)
const word = ref('')
const withNewCode = ref(false)
function askToRefuse() {
  word.value = ''
  withNewCode.value = false
  refusing.value = true
}
function refuse() {
  const row = one.value!
  refusing.value = false
  if (!store.refuse(row.id, word.value)) return
  if (withNewCode.value) store.newCode(accountId.value)
  drawer.value = false
  toast.success(`${row.partner.name} was told no.${withNewCode.value ? ' Your access code is a new one.' : ''}`)
}
const ending = ref(false)
function end() {
  const row = one.value!
  if (!store.end(row.id)) return
  drawer.value = false
  toast.success(`${row.partner.name} can no longer open your account.`)
}
</script>

<template>
  <SettingsAskAdmin v-if="!accounts.canManage" :title="TITLE" :subtitle="SUBTITLE" />
  <div v-else class="settings-page">
    <MpPageHeader :level="2" density="compact" :title="TITLE" :subtitle="SUBTITLE" />

    <SettingsSection title="Partners" description="They are not users: they do not count in your plan, and billing, users and payouts are never open to them.">
      <template v-if="rows.length">
        <p v-if="!now.length" class="text-body-2 text-medium-emphasis mb-0">No partner can open your account now.</p>
        <MpListRow
          v-for="row in now"
          :key="row.id"
          variant="divided"
          clickable
          class="partner-row"
          :title="row.partner.name"
          :subtitle="says(row)"
          @click="open(row.id)"
        >
          <template #lead><PartnerMark :look="row.partner.look" /></template>
          <template #actions>
            <span class="partner-row__end">
              <span class="partner-row__when">{{ when(row) }}</span>
              <v-btn v-if="waits(row)" color="primary" variant="tonal" size="small" class="text-none" :aria-label="`Review the request of ${row.partner.name}`" @click="open(row.id)">Review request</v-btn>
              <MpStatusChip v-else :status="chip(row)" type="partner" size="sm" />
            </span>
          </template>
        </MpListRow>
        <template v-if="earlier.length">
          <h4 class="partner-earlier">Earlier</h4>
          <MpListRow v-for="row in earlier" :key="row.id" variant="divided" clickable class="partner-row" :title="row.partner.name" :subtitle="says(row)" @click="open(row.id)">
            <template #lead><PartnerMark :look="row.partner.look" /></template>
            <template #trailing>
              <span class="partner-row__end">
                <span class="partner-row__when">{{ when(row) }}</span>
                <MpStatusChip :status="chip(row)" type="partner" size="sm" />
              </span>
            </template>
          </MpListRow>
        </template>
      </template>
      <MpEmptyState
        v-else
        icon="handshake"
        :heading-level="4"
        title="No partner works in your account"
        description="When an agency helps you, it can work in here without your password. Give it the two numbers below, and it can ask."
      />
    </SettingsSection>

    <SettingsSection title="Let a partner ask" description="Give both numbers to a partner you trust. With them it can ask to work in your account. You decide.">
      <dl class="mp-label-value mp-label-value--inline">
        <div>
          <dt>Account number</dt>
          <dd class="partner-number">{{ accountId }}</dd>
        </div>
        <div>
          <dt>Access code</dt>
          <dd class="partner-number">{{ spacedCode(code) }}</dd>
        </div>
      </dl>
      <div class="d-flex flex-wrap ga-2 mt-4">
        <v-btn variant="outlined" prepend-icon="copy" class="text-none" @click="copy(both, 'Both numbers copied')">Copy both</v-btn>
        <v-btn variant="text" prepend-icon="refresh-cw" class="text-none" @click="renewing = true">Make a new code</v-btn>
      </div>
    </SettingsSection>
  </div>

  <PartnerFormDrawer v-model="drawer" :typed="changed" size="lg" :title="one?.partner.name ?? ''" :subtitle="one ? `${typesText(one.partner)} · ${one.partner.tier} · Partner since ${one.partner.since}` : ''">
    <template v-if="one">
      <div>
        <div class="d-flex align-center flex-wrap ga-3">
          <MpStatusChip :status="chip(one)" type="partner" />
          <router-link v-if="page" :to="page" target="_blank" class="mp-link text-body-2">See its page and reviews</router-link>
        </div>
        <p class="text-body-2 mt-2 mb-0">{{ standingText(one.access, one.status, 'merchant', calendarDay) }}</p>
      </div>
      <MpAlert v-if="one.partner.suspended && one.status !== 'Paused'" tone="warning" live="off" title="Suspended by Maropost">You can let this partner in once it is active again.</MpAlert>

      <section>
        <h3 class="mp-section-title mb-1">What they will do</h3>
        <p class="text-body-2 mb-0">{{ one.access.why }}</p>
      </section>
      <section>
        <h3 class="mp-section-title mb-1">{{ isIn(one) ? 'Who works in your account' : asks ? 'Who will work in your account' : 'Who they named' }}</h3>
        <p v-for="person in people" :key="person.id" class="text-body-2 mb-0">{{ person.name }} <span class="text-medium-emphasis">{{ person.email }}</span></p>
        <p v-if="!people.length" class="text-body-2 mb-0">Nobody at the moment</p>
        <p v-if="one.access.used" class="text-body-2 text-medium-emphasis mb-0">Last opened {{ calendarDay(one.access.used) }}</p>
      </section>

      <AccountRightsField v-if="answerable" v-model="rights" :asked="one.access.asked" heading label="What they can do" :error="hasRights(rights) ? '' : asks ? 'Choose at least one thing, or decline.' : 'Choose at least one thing, or end the access.'" />
      <AccountRightsField v-else :model-value="one.access.asked" readonly heading label="What they asked for" />
      <MpAlert v-if="answerable && seesPeople(rights)" tone="info" live="off" icon="contact">They will see names, emails or addresses of your customers.</MpAlert>

      <section>
        <h3 class="mp-section-title mb-1">History</h3>
        <AccessHistory :events="one.access.events" reader="merchant" />
      </section>
    </template>
    <template v-if="one && (asks || isIn(one))" #footerStart>
      <v-btn v-if="asks" variant="text" color="error" class="text-none" @click="askToRefuse">Decline</v-btn>
      <v-btn v-else variant="text" color="error" class="text-none" @click="ending = true">End access</v-btn>
    </template>
    <template v-if="one" #footer="{ cancel }">
      <v-btn variant="text" class="text-none" @click="cancel">{{ answerable ? 'Cancel' : 'Close' }}</v-btn>
      <v-btn v-if="asks || unused" color="primary" variant="flat" class="text-none" :disabled="!hasRights(rights) || one.partner.suspended" @click="allow">{{ unused ? 'Let them in again' : 'Let them in' }}</v-btn>
      <v-btn v-else-if="isIn(one)" color="primary" variant="flat" class="text-none" :disabled="!changed || !hasRights(rights)" @click="save">Save</v-btn>
    </template>
  </PartnerFormDrawer>

  <MpDialog v-model="refusing" size="sm" :persistent="!!word.trim()" :title="`Decline ${one?.partner.name}?`" subtitle="They cannot open your account">
    <v-textarea v-model="word" label="A word for them" :rows="3" auto-grow placeholder="We work with another agency at the moment" hint="They read this. You can leave it empty" persistent-hint />
    <v-checkbox v-model="withNewCode" label="Make a new access code too, so they cannot ask again with the old one" hide-details />
    <template #footer>
      <v-btn variant="text" class="text-none" @click="refusing = false">Cancel</v-btn>
      <v-btn color="error" variant="flat" class="text-none" @click="refuse">Decline</v-btn>
    </template>
  </MpDialog>

  <MpConfirmDialog v-model="ending" :title="`End access for ${one?.partner.name}?`" message="They can no longer open your account from this moment. What they made in it stays. To come back, they have to ask again." confirm-label="End access" danger @confirm="end" />
  <MpConfirmDialog v-model="renewing" title="Make a new access code?" message="The old code stops working at once. Partners who can open your account keep their access." confirm-label="Make a new code" @confirm="renew" />
</template>

<style scoped lang="scss">
/* On a phone the name needs the width: what stands at the end goes under it. */
@media (max-width: $mp-layout-breakpointCompact) {
  .partner-row {
    flex-wrap: wrap;
  }

  .partner-row :deep(.mp-list-row__body) {
    flex: 1 1 0;
  }

  .partner-row :deep(.mp-list-row__actions),
  .partner-row :deep(.mp-list-row__trailing) {
    flex-basis: 100%;
  }

  .partner-row .partner-row__end {
    flex-direction: row-reverse;
  }
}

.partner-row__end {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--mp-space-4) var(--mp-space-12);
}

.partner-row__when {
  font-size: var(--mp-fontSize-12);
  color: var(--text-muted);
}

.partner-earlier {
  margin-top: var(--mp-space-24);
  margin-bottom: var(--mp-space-4);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--text-muted);
}

.partner-number {
  font-variant-numeric: tabular-nums;
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
