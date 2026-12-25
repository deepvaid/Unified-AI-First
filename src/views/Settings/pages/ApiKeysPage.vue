<script setup lang="ts">
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import SettingsAskAdmin from '@/components/settings/SettingsAskAdmin.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { howToCall, keyText } from '@/settings/accountSetup'
import type { ApiKey } from '@/settings/accountSetup'
import { useToast } from '@/composables/useToast'
import { useAccountSetupStore } from '@/stores/useAccountSetup'
import { useAccountsStore } from '@/stores/useAccounts'
import { useRbacStore } from '@/stores/useRbac'
import { shortDate } from '@/utils/displayDate'

const toast = useToast()
const store = useAccountSetupStore()
const accounts = useAccountsStore()
// The keys on this account were made by whoever is signed in.
const rbac = useRbacStore()

const callFacts = computed(() => howToCall(accounts.activeId))
async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(done)
  } catch {
    toast.error('This browser did not allow the copy. Select the text and copy it.')
  }
}

const addKeyDrawer = ref(false)
const newKeyLabel = ref('')
const newKeyEnv = ref<string | null>('production')
const envItems = [
  { value: 'production', label: 'Production' },
  { value: 'test', label: 'Test / Staging' },
]

/** The key just made, in full: shown this once. */
const newKey = ref('')
const newKeyDialog = ref(false)

function generateKey() {
  newKey.value = keyText(store.createKey(newKeyLabel.value.trim(), newKeyEnv.value as ApiKey['environment']))
  addKeyDrawer.value = false
  newKeyLabel.value = ''
  newKeyEnv.value = 'production'
  newKeyDialog.value = true
}

const revoking = ref<ApiKey | null>(null)
const revokeOpen = ref(false)
function askRevoke(key: ApiKey) {
  revoking.value = key
  revokeOpen.value = true
}
function revoke() {
  store.revokeKey(revoking.value!.id)
  toast.success(`${revoking.value!.label} revoked`)
}
</script>

<template>
  <SettingsAskAdmin v-if="!accounts.canManage" title="API keys" subtitle="Keys let your own programs and partners use the Maropost API for this account." />
  <div v-else class="settings-page">
    <MpPageHeader :level="2" density="compact"
      title="API keys"
      subtitle="Keys let your own programs and partners use the Maropost API for this account."
    />

    <SettingsSection title="How to call the API" description="What every request needs, with one of the keys below.">
      <dl class="mp-label-value mp-label-value--inline">
        <div v-for="fact in callFacts" :key="fact.label">
          <dt>{{ fact.label }}</dt>
          <dd class="call-fact">
            <code class="connection-row__value">{{ fact.value }}</code>
            <v-btn icon="copy" variant="text" size="small" :aria-label="`Copy the ${fact.label.toLowerCase()}`" @click="copy(fact.value, 'Copied')" />
          </dd>
        </div>
      </dl>
      <a class="mp-link text-body-2 d-inline-block mt-4" href="https://galaxy.maropost.com/s/" target="_blank" rel="noopener">Full guide in the help center</a>
    </SettingsSection>

    <SettingsSection title="Keys" description="Keep them secret. Only the account owner or an Admin can add or revoke a key.">
      <template v-if="store.setup.apiKeys.length" #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="addKeyDrawer = true">
          Generate Key
        </v-btn>
      </template>

      <!-- Divided rows inside the section card — a hairline between rows is the only
           separator, so a key is not a second bordered box inside a bordered card. -->
      <div v-if="store.setup.apiKeys.length" class="connection-list">
        <div v-for="k in store.setup.apiKeys" :key="k.id" class="connection-row">
          <div class="connection-row__header">
            <div>
              <div class="connection-row__title">{{ k.label }}</div>
              <div class="connection-row__sub">User: {{ rbac.myName }}</div>
            </div>
            <div class="connection-row__actions">
              <MpStatusChip status="Active" type="general" size="sm" />
              <v-tooltip text="Revoke key" location="top">
                <template #activator="{ props: tipProps }">
                  <v-btn v-bind="tipProps" icon="trash-2" variant="text" size="small" color="error" :aria-label="`Revoke ${k.label}`" @click="askRevoke(k)" />
                </template>
              </v-tooltip>
            </div>
          </div>
          <code class="connection-row__value">{{ keyText(k, true) }}</code>
          <div class="connection-row__meta">Created {{ shortDate(k.created) }} · {{ k.lastUsed ? `Last used ${shortDate(k.lastUsed)}` : 'Not used yet' }}</div>
        </div>
      </div>
      <MpEmptyState
        v-else
        icon="key-round"
        :heading-level="3"
        title="No API keys yet"
        description="Generate one for each program or partner that uses the API."
        action-label="Generate Key"
        action-icon="plus"
        @action="addKeyDrawer = true"
      />
    </SettingsSection>
  </div>

  <!-- Generate Key Drawer -->
  <MpDrawerWrapper v-model="addKeyDrawer" title="Generate API Key" subtitle="Create a new key for server-to-server access.">
    <MpFormGrid>
      <v-text-field
        v-model="newKeyLabel"
        label="Key label *"
        placeholder="e.g. Warehouse sync"
      />
      <MpFormField label="Environment">
        <MpSegmentedControl v-model="newKeyEnv" :items="envItems" ariaLabel="Environment" />
      </MpFormField>
    </MpFormGrid>
    <template #footer>
      <v-spacer />
      <v-btn variant="text" class="text-none" @click="addKeyDrawer = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" :disabled="!newKeyLabel.trim()" @click="generateKey">Generate Key</v-btn>
    </template>
  </MpDrawerWrapper>

  <MpDialog v-model="newKeyDialog" title="Copy your key" subtitle="It is shown only now. If you lose it, revoke it and generate another." size="sm">
    <v-text-field class="mp-field-readonly" label="API key" :model-value="newKey" hint="A sample key: it opens nothing." persistent-hint readonly />
    <template #footer>
      <v-btn variant="text" class="text-none" @click="newKeyDialog = false">Done</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" prepend-icon="copy" @click="copy(newKey, 'Key copied')">Copy key</v-btn>
    </template>
  </MpDialog>

  <MpConfirmDialog
    v-model="revokeOpen"
    danger
    title="Revoke this key?"
    :message="`Anything that uses “${revoking?.label}” loses access. This cannot be undone.`"
    confirm-label="Revoke key"
    @confirm="revoke"
  />
</template>

<style scoped lang="scss">
.connection-row {
  padding-block: var(--mp-space-16);
}

.connection-row + .connection-row {
  border-top: 1px solid var(--border-subtle);
}

.connection-row__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mp-space-12);
  margin-bottom: var(--mp-space-8);
}

.connection-row__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
}

.connection-row__sub {
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
  margin-top: var(--mp-space-2);
}

.connection-row__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  flex-shrink: 0;
}

.connection-row__value {
  display: block;
  padding: var(--mp-space-8) var(--mp-space-12);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-secondary);
  color: var(--on-surface);
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-12);
  word-break: break-all;
}

.connection-row__meta {
  margin-top: var(--mp-space-8);
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.call-fact {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.call-fact .connection-row__value {
  flex: 1;
  min-width: 0;
  font-weight: var(--mp-fontWeight-regular);
}

@media (max-width: $mp-layout-breakpointCompact) {
  /* Label over value: an address needs the width. */
  .mp-label-value--inline {
    grid-template-columns: minmax(0, 1fr);
    row-gap: var(--mp-space-6);
  }

  .connection-row__header {
    flex-direction: column;
  }

  .connection-row__actions {
    align-self: stretch;
    flex-wrap: wrap;
  }
}
</style>
