<script setup lang="ts">
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { WEBHOOK_EVENTS, keyText, webhookUrlProblem } from '@/settings/accountSetup'
import type { ApiKey, Webhook } from '@/settings/accountSetup'
import { useToast } from '@/composables/useToast'
import { useAccountSetupStore } from '@/stores/useAccountSetup'
import { useUserProfile } from '@/stores/useUserProfile'
import { shortDate } from '@/utils/displayDate'

const toast = useToast()
const store = useAccountSetupStore()
// The keys on this account were made by whoever is signed in: the visitor.
const profile = useUserProfile()

// ── API keys ──────────────────────────────────────────────────────────────────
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

async function copyNewKey() {
  try {
    await navigator.clipboard.writeText(newKey.value)
    toast.success('Key copied')
  } catch {
    toast.error('This browser did not allow the copy. Select the key and copy it.')
  }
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

// ── Webhooks ──────────────────────────────────────────────────────────────────
const webhookDrawer = ref(false)
const editingId = ref<string>()
const webhookForm = ref({ label: '', url: '', events: [] as string[] })
const webhookSubmitted = ref(false)
const webhookErrors = computed(() => ({
  label: webhookForm.value.label.trim() ? null : 'Enter a name',
  url: webhookUrlProblem(webhookForm.value.url),
  events: webhookForm.value.events.length ? null : 'Choose at least one event',
}))
const shown = (error: string | null) => (webhookSubmitted.value && error ? [error] : [])

function openWebhook(webhook?: Webhook) {
  editingId.value = webhook?.id
  webhookForm.value = { label: webhook?.label ?? '', url: webhook?.url ?? '', events: [...(webhook?.events ?? [])] }
  webhookSubmitted.value = false
  webhookDrawer.value = true
}
function saveWebhook() {
  webhookSubmitted.value = true
  if (Object.values(webhookErrors.value).some(Boolean)) return
  store.saveWebhook({ label: webhookForm.value.label.trim(), url: webhookForm.value.url.trim(), events: webhookForm.value.events }, editingId.value)
  toast.success(editingId.value ? 'Webhook saved' : 'Webhook added')
  webhookDrawer.value = false
}

const deleting = ref<Webhook | null>(null)
const deleteOpen = ref(false)
function askDelete(webhook: Webhook) {
  deleting.value = webhook
  deleteOpen.value = true
}
function deleteWebhook() {
  store.deleteWebhook(deleting.value!.id)
  toast.success(`${deleting.value!.label} deleted`)
}
</script>

<template>
  <div class="settings-page">
    <MpPageHeader :level="2" density="compact"
      title="Connections"
      subtitle="REST API keys and HTTP Post URLs used by integrations and custom apps."
    />

    <SettingsSection title="API Keys" description="Generate keys for server-to-server access. Keep them secret.">
      <template #actions>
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
              <div class="connection-row__sub">User: {{ profile.displayName }}</div>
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
      <p v-else class="text-body-2 text-medium-emphasis mb-0">No API keys.</p>
    </SettingsSection>

    <SettingsSection title="HTTP Post URLs" description="Receive real-time event notifications via webhook callbacks.">
      <template #actions>
        <v-btn variant="outlined" prepend-icon="plus" class="text-none" @click="openWebhook()">Add Webhook</v-btn>
      </template>

      <div v-if="store.setup.webhooks.length" class="connection-list">
        <div v-for="w in store.setup.webhooks" :key="w.id" class="connection-row">
          <div class="connection-row__header">
            <div class="connection-row__title">{{ w.label }}</div>
            <div class="connection-row__actions">
              <MpStatusChip status="Active" type="general" size="sm" />
              <v-tooltip text="Edit" location="top">
                <template #activator="{ props: tipProps }">
                  <v-btn v-bind="tipProps" icon="pencil" variant="text" size="small" :aria-label="`Edit ${w.label}`" @click="openWebhook(w)" />
                </template>
              </v-tooltip>
              <v-tooltip text="Delete" location="top">
                <template #activator="{ props: tipProps }">
                  <v-btn v-bind="tipProps" icon="trash-2" variant="text" size="small" color="error" :aria-label="`Delete ${w.label}`" @click="askDelete(w)" />
                </template>
              </v-tooltip>
            </div>
          </div>
          <code class="connection-row__value">{{ w.url }}</code>
          <div class="connection-row__chips">
            <v-chip v-for="ev in w.events" :key="ev" size="x-small" variant="tonal" color="secondary">{{ ev }}</v-chip>
          </div>
        </div>
      </div>
      <p v-else class="text-body-2 text-medium-emphasis mb-0">No webhooks.</p>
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
      <v-btn color="primary" variant="flat" class="text-none" prepend-icon="copy" @click="copyNewKey">Copy key</v-btn>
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

  <!-- Webhook Drawer -->
  <MpDrawerWrapper v-model="webhookDrawer" :title="editingId ? 'Edit webhook' : 'Add webhook'" subtitle="Where to send a message when something happens in this account.">
    <MpFormGrid>
      <v-text-field v-model="webhookForm.label" label="Name *" placeholder="e.g. Order updates" :error-messages="shown(webhookErrors.label)" />
      <v-text-field v-model="webhookForm.url" label="URL *" placeholder="https://api.yourstore.com/webhooks/orders" :error-messages="shown(webhookErrors.url)" />
      <v-select v-model="webhookForm.events" label="Events *" :items="WEBHOOK_EVENTS" multiple chips closable-chips :error-messages="shown(webhookErrors.events)" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="webhookDrawer = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" @click="saveWebhook">{{ editingId ? 'Save' : 'Add webhook' }}</v-btn>
    </template>
  </MpDrawerWrapper>

  <MpConfirmDialog
    v-model="deleteOpen"
    danger
    title="Delete this webhook?"
    :message="`${deleting?.url} stops receiving messages.`"
    confirm-label="Delete"
    @confirm="deleteWebhook"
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

.connection-row__chips {
  display: flex;
  gap: var(--mp-space-6);
  flex-wrap: wrap;
  margin-top: var(--mp-space-8);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .connection-row__header {
    flex-direction: column;
  }

  .connection-row__actions {
    align-self: stretch;
    flex-wrap: wrap;
  }
}
</style>
