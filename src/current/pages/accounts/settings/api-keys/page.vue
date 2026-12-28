<script setup lang="ts">
// API keys — live /accounts/:accountId/settings/api-keys (docs/current-app/specs/settings-api-keys.md). Live's
// page was never opened, as it shows real keys: this is the one the One account menu proposal draws, with what
// a request needs above the account's keys. Every key is a sample.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { howToCall, keyText } from '@/settings/accountSetup'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { useTrialAccount } from '../../../../kit/trialAccount'
import { cur } from '../../../../paths'
import { useCurrentAccounts } from '../../../../shell/accounts'

interface KeyRow {
  id: number
  name: string
  /** The role of whoever made it. */
  madeBy: string
  last4: string
  on: boolean
}

const accountId = String(useRoute().params.accountId)
const { account } = useCurrentAccounts(accountId)
const { account: trialAccount } = useTrialAccount()
const toast = useToast()

const callFacts = howToCall(accountId)
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copied')
  } catch {
    toast.error('This browser did not allow the copy. Select the text and copy it.')
  }
}

// An account someone signed up for has made none yet.
const keys = ref<KeyRow[]>(trialAccount.value ? [] : [
  { id: 1, name: 'Website sign-up form', madeBy: 'Owner', last4: 'g1Eg', on: true },
  { id: 2, name: 'Warehouse sync', madeBy: 'Admin', last4: 'dV1A', on: true },
])
const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Made by', key: 'madeBy', sortable: false },
  { title: 'Key', key: 'last4', sortable: false },
  { title: 'Status', key: 'on', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'center' as const },
]

const addOpen = ref(false)
const name = ref('')
/** The key just made, in full: shown this once. */
const newKey = ref('')
const newKeyOpen = ref(false)
function add() {
  const last4 = Math.random().toString(36).slice(2, 6).padEnd(4, '0')
  keys.value.push({ id: Date.now(), name: name.value.trim(), madeBy: account.value.role, last4, on: true })
  newKey.value = keyText({ environment: 'production', last4 })
  addOpen.value = false
  name.value = ''
  newKeyOpen.value = true
}

const deleting = ref<KeyRow | null>(null)
const deleteOpen = computed({ get: () => !!deleting.value, set: (open) => { if (!open) deleting.value = null } })
function remove() {
  keys.value = keys.value.filter((key) => key.id !== deleting.value?.id)
  deleting.value = null
}
</script>

<template>
  <CurPage
    title="API keys"
    subtitle="Keys let your own programs and partners use the Maropost API for this account."
    :breadcrumb="[{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'API keys' }]"
  >
    <template #actions>
      <v-btn color="primary" variant="flat" @click="addOpen = true">Add key</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="How to call the API" />
      <dl class="mp-label-value mp-label-value--inline api-call">
        <div v-for="fact in callFacts" :key="fact.label">
          <dt>{{ fact.label }}</dt>
          <dd class="api-call__fact">
            <code class="api-call__value">{{ fact.value }}</code>
            <v-btn icon="copy" variant="text" size="small" :aria-label="`Copy the ${fact.label.toLowerCase()}`" @click="copy(fact.value)" />
          </dd>
        </div>
      </dl>
      <a class="mp-link text-body-2 d-inline-block mt-4" href="https://galaxy.maropost.com/s/" target="_blank" rel="noopener noreferrer">Full guide in the help center</a>
    </v-card>

    <CurTable
      :headers="headers"
      :items="keys"
      title="Keys"
      empty-text="No API keys yet"
      empty-description="Add one for each program or partner that uses the API."
      empty-icon="key-round"
    >
      <template #filters>
        <p class="text-body-2 text-medium-emphasis">Only the account owner or an Admin can add, switch off or delete keys.</p>
      </template>
      <template #item.last4="{ item }"><code class="api-key">••••{{ item.last4 }}</code></template>
      <template #item.on="{ item }"><MpStatusChip :status="item.on ? 'Active' : 'Inactive'" type="general" size="sm" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-center">
          <MpRowActionsMenu ariaLabel="Key actions" :itemLabel="item.name">
            <MpMenuItem :title="item.on ? 'Switch off' : 'Switch on'" icon="power" @click="item.on = !item.on" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="deleting = item" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="addOpen" title="Add key" subtitle="Name it after the program or partner that will use it.">
      <v-text-field v-model="name" label="Name *" placeholder="Warehouse sync" />
      <template #footer>
        <v-btn variant="text" @click="addOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!name.trim()" @click="add">Add key</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDialog v-model="newKeyOpen" title="Copy your key" subtitle="It is shown only now. If you lose it, delete it and add another." size="sm">
      <v-text-field class="mp-field-readonly" label="API key" :model-value="newKey" hint="A sample key: it opens nothing." persistent-hint readonly />
      <template #footer>
        <v-btn variant="text" @click="newKeyOpen = false">Done</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="copy" @click="copy(newKey)">Copy key</v-btn>
      </template>
    </MpDialog>

    <MpConfirmDialog
      v-model="deleteOpen"
      danger
      title="Delete this key?"
      :message="`Anything that uses “${deleting?.name}” loses access. This cannot be undone.`"
      confirm-label="Delete key"
      @confirm="remove"
    />
  </CurPage>
</template>

<style scoped lang="scss">
.api-key {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-13);
}

.api-call__fact {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.api-call__value {
  flex: 1;
  min-width: 0;
  padding: var(--mp-space-8) var(--mp-space-12);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-secondary);
  color: var(--on-surface);
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-regular);
  word-break: break-all;
}

/* Label over value: an address needs the width. */
@media (max-width: $mp-layout-breakpointCompact) {
  .api-call {
    grid-template-columns: minmax(0, 1fr);
    row-gap: var(--mp-space-6);
  }
}
</style>
