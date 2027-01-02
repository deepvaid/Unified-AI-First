<script setup lang="ts">
// The Maropost accounts a partner builds in, and handing a finished one over to its merchant: the merchant gets an
// email, signs up, chooses a plan and pays, and then owns it (src/partners/accounts.ts).
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useMaySend } from './useMaySend'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerLeaveQuestion from '@/components/partners/PartnerLeaveQuestion.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { useNewForm, useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { AccountForm, SandboxAccount } from '@/partners/accounts'
import { TRANSFER_MEANING, accountProblems, blankAccount, canTransfer, isOwn, transferring } from '@/partners/accounts'
import { isEmail } from '@/partners/model'
import { COUNTRIES } from '@/partners/profile'
import { transferSteps } from '@/partners/steps'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { matchingRows } from '@/utils/matchingCount'

const toast = useToast()
const portal = usePartnerPortal()
const maySend = useMaySend()

const HEADERS = [
  { title: 'Account', key: 'name', minWidth: '200px' },
  { title: 'Status', key: 'status' },
  { title: 'Hand-over', key: 'handOver', hideBelow: 'sm' as const },
  { title: 'Created', key: 'created', hideBelow: 'md' as const },
  { title: '', key: 'actions', sortable: false, align: 'end' as const, width: '56px' },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const rows = computed(() => portal.accounts.map((account) => ({ ...account, account, handOver: account.transfer.status })))
type Row = (typeof rows.value)[number]
const shown = computed(() => matchingRows(rows.value, [...HEADERS, { key: 'country' }], search.value))

const summary = computed(() => {
  const all = portal.accounts
  const moving = all.filter(transferring).length
  return all.length ? [`${all.length} ${all.length === 1 ? 'account' : 'accounts'}`, moving && `${moving} on ${moving === 1 ? 'its' : 'their'} way to a merchant`].filter(Boolean).join(' · ') : 'Maropost accounts to build and test in. Hand a finished one over to its merchant'
})

// An account that was just asked for is ready a moment later.
const timers = new Map<string, ReturnType<typeof setTimeout>>()
watch(() => portal.accounts.filter((account) => account.status === 'Setting up'), (waiting) => {
  waiting.filter(({ id }) => !timers.has(id)).forEach(({ id, name }) => timers.set(id, setTimeout(() => {
    timers.delete(id)
    portal.finishAccount(id)
    toast.success(`${name} is ready.`)
  }, 4000)))
}, { immediate: true })
onBeforeUnmount(() => timers.forEach((timer) => clearTimeout(timer)))

/* ── One account: `?open=` ── */
const { shown: one, drawer, open } = useOpenRecord((id) => portal.accounts.find((account) => account.id === id))
const steps = computed(() => (one.value ? transferSteps(one.value, calendarDay) : []))

/* ── Create an account ── */
const creating = ref(false)
const tried = ref(false)
const form = ref<AccountForm>(blankAccount())
const problems = computed(() => (tried.value ? accountProblems(form.value, portal.accountNames) : {}))
const { dirty } = useDrawerGuard(creating, () => form.value)
function openForm() {
  form.value = { ...blankAccount(), country: portal.accounts[0]?.country ?? '' }
  tried.value = false
  creating.value = true
}
function create() {
  tried.value = true
  if (Object.keys(problems.value).length || !maySend()) return
  tried.value = false
  portal.addAccount(form.value)
  creating.value = false
  toast.info(`${form.value.name.trim()} is being set up.`)
}

useNewForm(() => { if (!portal.locked) openForm() })

/* ── Hand one over ── */
const handing = ref<SandboxAccount | null>(null)
const handOpen = computed({ get: () => !!handing.value, set: (on) => { if (!on) handing.value = null } })
const handed = ref<SandboxAccount | null>(null)
const email = ref('')
const emailTried = ref(false)
watch(handing, (account) => {
  if (!account) return
  handed.value = account
  email.value = ''
  emailTried.value = false
})
function handOver() {
  emailTried.value = true
  if (!handing.value || !isEmail(email.value) || !maySend()) return
  portal.handOver(handing.value.id, email.value)
  toast.success(`Invitation sent to ${email.value.trim()}.`)
  handing.value = null
}
function again(account: SandboxAccount) {
  portal.inviteMerchantAgain(account.id)
  toast.success(`Invitation sent again to ${account.transfer.to}.`)
}
function stop(account: SandboxAccount) {
  portal.stopHandOver(account.id)
  toast.success(`${account.name} stays yours.`)
}
const canInviteAgain = (account: SandboxAccount) => account.transfer.status === 'Invitation sent' || account.transfer.status === 'Expired'
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Sandbox accounts" :subtitle="summary">
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" :disabled="portal.locked" @click="openForm">Create account</v-btn>
      </template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-if="portal.accounts.length" v-model:search="search" search-placeholder="Search accounts" :total-count="shown.length" />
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
        <template #item.name="{ item }">
          <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.name }}</button>
          <div class="text-caption text-medium-emphasis">{{ isVisible('handOver') || item.handOver === 'Not started' ? item.country : item.handOver }}</div>
        </template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="partner" size="sm" /></template>
        <template #item.handOver="{ item }"><MpStatusChip :status="item.handOver" type="partner" size="sm" /></template>
        <template #item.created="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.created) }}</span></template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu v-if="isOwn(item.account)" ariaLabel="Account actions" :itemLabel="item.name">
            <MpMenuItem v-if="item.status === 'Active'" title="Open account" icon="external-link" href="/" target="_blank" />
            <MpMenuItem v-if="item.status === 'Failed'" title="Try again" icon="rotate-cw" :disabled="portal.locked" @click="portal.tryAccountAgain(item.id)" />
            <MpMenuItem v-if="canTransfer(item.account)" title="Hand over to the merchant" icon="arrow-right-left" :disabled="portal.locked" @click="handing = item.account" />
            <MpMenuItem v-if="canInviteAgain(item.account)" title="Send the invitation again" icon="mail" :disabled="portal.locked" @click="again(item.account)" />
            <MpMenuItem v-if="transferring(item.account)" title="Take the invitation back" icon="undo-2" @click="stop(item.account)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="!portal.accounts.length"
            icon="flask-conical"
            title="No sandbox accounts yet"
            description="Create one for each store you build. When it is finished, hand it over: the merchant chooses a plan and it becomes theirs."
            :action-label="portal.locked ? undefined : 'Create account'"
            action-icon="plus"
            @action="openForm"
          />
          <MpEmptyState v-else icon="search" title="No accounts match" description="Try another search." />
        </template>
      </v-data-table>
    </v-card>

    <MpDrawerWrapper v-model="drawer" :title="one?.name ?? ''" :subtitle="one ? `${one.country} · Created ${calendarDay(one.created)}` : ''">
      <template v-if="one">
        <div v-if="one.status !== 'Active'" class="d-flex align-center gap-3 text-body-2">
          <MpStatusChip :status="one.status" type="partner" />
          {{ one.status === 'Failed' ? 'It was not created. Try again, and ask us if it fails twice.' : 'This takes a moment.' }}
        </div>
        <template v-else>
          <h3 class="mp-section-title">Handing it over</h3>
          <PartnerSteps v-if="steps.length" :steps="steps" />
          <p v-else class="text-body-2 text-medium-emphasis mb-0">
            {{ TRANSFER_MEANING['Not started'] }} When it is finished, invite the merchant: they sign up, choose a plan and pay, and then the account is theirs. Until they pay, it stays yours.
          </p>
        </template>
      </template>
      <template v-if="one && transferring(one)" #footerStart>
        <v-btn variant="text" class="text-none" @click="stop(one)">Take it back</v-btn>
      </template>
      <template v-if="one && isOwn(one)" #footer>
        <v-btn v-if="one.status === 'Failed'" color="primary" variant="flat" class="text-none" :disabled="portal.locked" @click="portal.tryAccountAgain(one.id)">Try again</v-btn>
        <template v-if="one.status === 'Active'">
          <v-btn v-if="canInviteAgain(one)" variant="outlined" class="text-none" :disabled="portal.locked" @click="again(one)">Send it again</v-btn>
          <v-btn v-if="canTransfer(one)" variant="outlined" class="text-none" :disabled="portal.locked" @click="handing = one">Hand over to the merchant</v-btn>
          <v-btn color="primary" variant="flat" append-icon="external-link" class="text-none" href="/" target="_blank">Open account</v-btn>
        </template>
      </template>
    </MpDrawerWrapper>

    <PartnerFormDrawer v-model="creating" :typed="dirty" title="Create a sandbox account" subtitle="Everything in it works, but nothing is sold for real">
      <v-text-field v-model="form.name" label="Name *" placeholder="Harbour Lane Books" hint="The merchant sees this name when you hand it over" persistent-hint :error-messages="problems.name" @keydown.enter="create" />
      <v-select :model-value="form.country || null" :items="COUNTRIES" label="Country *" placeholder="Choose" :error-messages="problems.country" @update:model-value="form.country = $event ?? ''" />
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="create">Create account</v-btn>
      </template>
    </PartnerFormDrawer>

    <MpDialog v-model="handOpen" :persistent="!!email.trim()" size="sm" :title="`Hand over ${handed?.name}`" subtitle="It stays yours until the merchant has paid">
      <v-text-field v-model="email" type="email" label="Merchant’s email *" placeholder="maya@harbourlanebooks.com" autofocus :error-messages="emailTried && !isEmail(email) ? 'Enter a full email address.' : ''" @keydown.enter="handOver" />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="handing = null">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="handOver">Send invitation</v-btn>
      </template>
    </MpDialog>
    <PartnerLeaveQuestion :typed="handOpen && !!email.trim()" />
  </div>
</template>

<style scoped lang="scss">
@use './portal';
</style>
