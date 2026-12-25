<script setup lang="ts">
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import SettingsAskAdmin from '@/components/settings/SettingsAskAdmin.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { WEBHOOK_EVENTS, webhookUrlProblem } from '@/settings/accountSetup'
import type { Webhook } from '@/settings/accountSetup'
import { useToast } from '@/composables/useToast'
import { useAccountSetupStore } from '@/stores/useAccountSetup'
import { useAccountsStore } from '@/stores/useAccounts'

const toast = useToast()
const store = useAccountSetupStore()
const accounts = useAccountsStore()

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
  <SettingsAskAdmin v-if="!accounts.canManage" title="HTTP Post URLs" subtitle="Send a message to your own systems when something happens in this account." />
  <div v-else class="settings-page">
    <MpPageHeader :level="2" density="compact"
      title="HTTP Post URLs"
      subtitle="Send a message to your own systems when something happens in this account."
    />

    <SettingsSection title="Webhooks" description="Each one is called as soon as one of its events happens.">
      <template v-if="store.setup.webhooks.length" #actions>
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
      <MpEmptyState
        v-else
        icon="webhook"
        :heading-level="3"
        title="No webhooks yet"
        description="Add one to tell your own systems about new contacts, orders and deliveries."
        action-label="Add Webhook"
        action-icon="plus"
        @action="openWebhook()"
      />
    </SettingsSection>
  </div>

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
