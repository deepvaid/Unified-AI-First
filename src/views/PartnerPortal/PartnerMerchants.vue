<script setup lang="ts">
// Accounts of merchants who let this partner in, and asking for one: with the account number and the access code the
// merchant gives it (src/partners/access.ts). The merchant answers in Settings › Partner access.
import { computed, nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMaySend } from './useMaySend'
import AccessHistory from '@/components/partners/AccessHistory.vue'
import AccountRightsField from '@/components/partners/AccountRightsField.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { useNewForm, useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { AskForm, AskProblems } from '@/partners/access'
import { askAgain, askProblems, blankAsk, canAsk, rightsText, standingText } from '@/partners/access'
import type { AccessRow } from '@/stores/useAccountAccess'
import { useAccountAccess } from '@/stores/useAccountAccess'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()
const office = usePartnerOffice()
const store = useAccountAccess()
const maySend = useMaySend()

const HEADERS = [
  { title: 'Merchant', key: 'account', minWidth: '200px' },
  { title: 'Status', key: 'status' },
  { title: 'What you can do', key: 'rights', hideBelow: 'sm' as const, sortable: false },
  { title: 'Last opened', key: 'used', hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const, width: '56px' },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const mine = computed(() => store.rowsOf(portal.company.id))
const isIn = ({ status }: AccessRow) => status === 'Active' || status === 'Paused'
const rights = (row: AccessRow) => (row.status === 'Request sent' ? 'Nothing yet' : isIn(row) ? rightsText(row.access.can) : 'Nothing')
const rows = computed(() => mine.value.map((row) => ({ id: row.id, row, account: row.account, number: row.access.accountId, status: row.status, rights: rights(row), used: row.access.used ?? '' })))
type Row = (typeof rows.value)[number]
const shown = computed(() => matchingRows(rows.value, [...HEADERS, { key: 'number' }], search.value))

const summary = computed(() => {
  const count = (status: string) => mine.value.filter((row) => row.status === status).length
  const [open, waiting] = [count('Active'), count('Request sent')]
  return [open && `You can open ${open}`, waiting && `${waiting} ${waiting === 1 ? 'waits' : 'wait'} for the merchant`].filter(Boolean).join(' · ') || 'Work in the account of a merchant who lets you in'
})

const addressOf = (row: AccessRow) => router.resolve({ name: 'Dashboard', params: { accountId: row.access.accountId } }).href
const comers = (row: AccessRow) => store.peopleOf(row.access)
const opens = (row: AccessRow) => row.status === 'Active' && comers(row).length > 0

/* ── One merchant: `?open=` ── */
const { shown: one, drawer, open } = useOpenRecord((id) => mine.value.find((row) => row.id === id))
const note = computed(() => (one.value?.status === 'Declined' ? one.value.access.events[0]?.note : undefined))

/* ── Ask, for the first time or again ── */
const asking = ref(false)
const again = ref<AccessRow>()
const tried = ref(false)
const form = ref<AskForm>(blankAsk())
/** What came back from sending: the two numbers do not go together. It stands until one of them changes. */
const refused = ref<AskProblems & { pair?: string }>({})
const pair = computed(() => `${form.value.accountId}/${form.value.code}`)
const standing = computed(() => mine.value.find((row) => row.access.accountId === form.value.accountId.replace(/\D/g, ''))?.status)
const problems = computed<AskProblems>(() => (tried.value ? { ...(refused.value.pair === pair.value ? refused.value : {}), ...askProblems(form.value, standing.value) } : {}))
const { dirty } = useDrawerGuard(asking, () => form.value)
const team = computed(() => office.team.filter((member) => member.status === 'Active').map(({ id, name, email }) => ({ value: id, title: name, props: { subtitle: email } })))

async function openForm(row?: AccessRow) {
  // The drawer first: it closes with the address, and that would close this form as well.
  if (route.query.open) {
    await router.replace({ query: {} })
    await nextTick()
  }
  again.value = row
  // Nobody to choose from: it is them.
  form.value = row ? askAgain(row.access, office.team) : blankAsk(team.value.length === 1 ? [team.value[0]!.value] : [])
  tried.value = false
  refused.value = {}
  asking.value = true
}
/** The form is longer than the window: what is missing may be out of sight. */
async function toProblem() {
  await nextTick()
  const field = document.querySelector<HTMLElement>('.merchant-ask .v-input--error, .merchant-ask .mp-form-field--error')
  field?.scrollIntoView({ block: 'center' })
  field?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true })
}
function send() {
  tried.value = true
  if (Object.keys(askProblems(form.value, standing.value)).length) return toProblem()
  if (!maySend()) return
  const back = store.ask(portal.company.id, form.value)
  if (Object.keys(back).length) {
    refused.value = { ...back, pair: pair.value }
    return toProblem()
  }
  tried.value = false
  asking.value = false
  toast.success('Request sent. The merchant decides.')
}
useNewForm(() => { if (!portal.locked) openForm() })

/* ── Who works in it ── */
const choosing = ref(false)
const chosenFor = ref<AccessRow>()
const chosen = ref<string[]>([])
function choose(row: AccessRow) {
  chosenFor.value = row
  chosen.value = comers(row).map(({ id }) => id)
  choosing.value = true
}
function saveChosen() {
  if (!chosen.value.length) return
  choosing.value = false
  if (store.choosePeople(chosenFor.value!.id, chosen.value)) toast.success(`Saved. ${chosenFor.value!.account} sees who works in the account.`)
}

/* ── Take it back, or end it ── */
function cancel(row: AccessRow) {
  if (store.cancel(row.id)) toast.success(`Your request to ${row.account} is taken back.`)
}
const leaving = ref(false)
const left = ref<AccessRow>()
function askToLeave(row: AccessRow) {
  left.value = row
  leaving.value = true
}
function leave() {
  if (store.quit(left.value!.id)) toast.success(`You no longer have access to ${left.value!.account}.`)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Merchant accounts" :subtitle="summary">
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" :disabled="portal.locked" @click="openForm()">Ask for access</v-btn>
      </template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-if="mine.length" v-model:search="search" search-placeholder="Search merchants" :total-count="shown.length" />
      <v-data-table
        :headers="visibleHeaders"
        :items="shown"
        item-value="id"
        no-filter
        hover
        density="comfortable"
        :items-per-page="25"
        :hide-default-footer="shown.length <= 25"
        @click:row="(_: Event, { item }: { item: Row }) => open(item.id)"
      >
        <template #item.account="{ item }">
          <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.account }}</button>
          <div class="text-caption text-medium-emphasis">{{ isVisible('rights') || !isIn(item.row) ? `Account ${item.number}` : item.rights }}</div>
        </template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="partner" size="sm" /></template>
        <template #item.rights="{ item }"><span :class="{ 'text-medium-emphasis': !isIn(item.row) }">{{ item.rights }}</span></template>
        <template #item.used="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ item.used ? calendarDay(item.used) : 'Never' }}</span></template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Merchant account actions" :itemLabel="item.account">
            <MpMenuItem v-if="opens(item.row)" title="Open account" icon="external-link" :href="addressOf(item.row)" target="_blank" @click="store.visit(item.id)" />
            <MpMenuItem v-if="canAsk(item.status)" title="Ask again" icon="send" :disabled="portal.locked" @click="openForm(item.row)" />
            <MpMenuItem v-if="!canAsk(item.status)" title="Choose who works in it" icon="users" @click="choose(item.row)" />
            <MpMenuItem v-if="item.status === 'Request sent'" title="Take the request back" icon="undo-2" @click="cancel(item.row)" />
            <template v-if="isIn(item.row)">
              <v-divider class="my-1" />
              <MpMenuItem title="End your access" icon="log-out" danger @click="askToLeave(item.row)" />
            </template>
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="!mine.length"
            icon="key-round"
            title="No merchant accounts yet"
            description="Work in a merchant’s own account without sharing a password. Ask them for their account number and access code: they choose what you can do."
            :action-label="portal.locked ? undefined : 'Ask for access'"
            action-icon="plus"
            @action="openForm()"
          />
          <MpEmptyState v-else icon="search" title="No merchants match" description="Try another search." />
        </template>
      </v-data-table>
    </v-card>

    <MpDrawerWrapper v-model="drawer" :title="one?.account ?? ''" :subtitle="one ? `Account ${one.access.accountId}` : ''">
      <template v-if="one">
        <div>
          <MpStatusChip :status="one.status" type="partner" />
          <p class="text-body-2 mt-2 mb-0">{{ standingText(one.access, one.status, 'partner', calendarDay) }}</p>
        </div>
        <MpAlert v-if="note" tone="info" live="off" :icon="false" title="What the merchant wrote">{{ note }}</MpAlert>
        <MpAlert v-if="isIn(one) && !comers(one).length" tone="warning" live="off" title="Nobody can open it">
          The people you chose are no longer in your team.
          <template #actions><v-btn variant="outlined" size="small" class="text-none" @click="choose(one)">Choose who</v-btn></template>
        </MpAlert>

        <AccountRightsField v-if="isIn(one)" :model-value="one.access.can" :asked="one.access.asked" reader="partner" readonly heading label="What you can do" />
        <AccountRightsField v-else :model-value="one.access.asked" readonly heading label="What you asked for" />

        <section>
          <h3 class="mp-section-title mb-1">What you told the merchant</h3>
          <p class="text-body-2 mb-0">{{ one.access.why }}</p>
        </section>
        <section>
          <h3 class="mp-section-title mb-1">{{ isIn(one) ? 'Who works in it' : canAsk(one.status) ? 'Who you named' : 'Who will work in it' }}</h3>
          <p class="text-body-2 mb-0">
            {{ comers(one).map(({ name }) => name).join(', ') || 'Nobody' }}
            <button v-if="!canAsk(one.status)" type="button" class="mp-link ml-2" @click="choose(one)">Change</button>
          </p>
          <p v-if="one.access.used" class="text-body-2 text-medium-emphasis mb-0">Last opened {{ calendarDay(one.access.used) }}</p>
        </section>

        <section>
          <h3 class="mp-section-title mb-1">History</h3>
          <AccessHistory :events="one.access.events" reader="partner" />
        </section>
      </template>
      <template v-if="one && !canAsk(one.status)" #footerStart>
        <v-btn v-if="one.status === 'Request sent'" variant="text" class="text-none" @click="cancel(one)">Take it back</v-btn>
        <v-btn v-else variant="text" color="error" class="text-none" @click="askToLeave(one)">End your access</v-btn>
      </template>
      <template v-if="one" #footer>
        <v-btn v-if="canAsk(one.status)" color="primary" variant="flat" class="text-none" :disabled="portal.locked" @click="openForm(one)">Ask again</v-btn>
        <v-btn v-if="opens(one)" color="primary" variant="flat" append-icon="external-link" class="text-none" :href="addressOf(one)" target="_blank" @click="store.visit(one.id)">Open account</v-btn>
      </template>
    </MpDrawerWrapper>

    <PartnerFormDrawer v-model="asking" :typed="dirty" size="lg" :title="again ? `Ask ${again.account} again` : 'Ask for access'" subtitle="To an account a merchant already has">
      <div class="merchant-ask">
        <MpAlert tone="info" live="off">Ask the merchant for both numbers. They are in the merchant’s account, under Settings › Partner access.</MpAlert>
        <MpFormGrid :cols="2">
          <v-text-field v-model="form.accountId" label="Account number *" placeholder="2000123" inputmode="numeric" autocomplete="off" :readonly="!!again" :class="{ 'mp-field-readonly': again }" :error-messages="problems.accountId" />
          <v-text-field v-model="form.code" label="Access code *" placeholder="123 456" inputmode="numeric" autocomplete="off" :autofocus="!!again" :error-messages="problems.code" />
        </MpFormGrid>
        <AccountRightsField v-model="form.asked" label="What you need" required :error="problems.asked" />
        <v-textarea v-model="form.why" label="What you will do there *" :rows="3" auto-grow placeholder="We set up your spring campaigns and the sign-up form" hint="The merchant reads this, and decides by it" persistent-hint :error-messages="problems.why" />
        <v-select v-model="form.people" :items="team" label="Who will work in it *" placeholder="Choose people from your team" multiple chips closable-chips hint="The merchant sees their names and emails" persistent-hint :error-messages="problems.people" />
      </div>
      <template #footer="{ cancel: close }">
        <v-btn variant="text" class="text-none" @click="close">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="send">Send request</v-btn>
      </template>
    </PartnerFormDrawer>

    <MpDialog v-model="choosing" size="sm" title="Who works in it" :subtitle="chosenFor?.account">
      <v-select v-model="chosen" :items="team" label="People from your team *" multiple chips closable-chips hint="The merchant sees their names and emails" persistent-hint :error-messages="chosen.length ? '' : 'Choose at least one person. To leave, end your access.'" />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="choosing = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!chosen.length" @click="saveChosen">Save</v-btn>
      </template>
    </MpDialog>

    <MpConfirmDialog v-model="leaving" :title="`End your access to ${left?.account}?`" message="Nobody of your team can open the account any more. What you made in it stays with the merchant. To come back, you have to ask again." confirm-label="End access" danger @confirm="leave" />
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.merchant-ask {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-dialog-gap);
}
</style>
