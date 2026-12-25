<script setup lang="ts">
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { cleanDomain, dnsRecords, domainProblem } from '@/settings/accountSetup'
import type { DomainUse } from '@/settings/accountSetup'
import { useToast } from '@/composables/useToast'
import { useAccountSetupStore } from '@/stores/useAccountSetup'

const toast = useToast()
const store = useAccountSetupStore()

// ── Add ───────────────────────────────────────────────────────────────────────
const addOpen = ref(false)
const addUse = ref<DomainUse>('sending')
const typed = ref('')
const submitted = ref(false)
const problem = computed(() => domainProblem(typed.value, store.setup[addUse.value]))
function openAdd(use: DomainUse) {
  addUse.value = use
  typed.value = ''
  submitted.value = false
  addOpen.value = true
}
function add() {
  submitted.value = true
  if (problem.value) return
  store.addDomain(addUse.value, typed.value)
  addOpen.value = false
  openRecords(addUse.value, cleanDomain(typed.value))
}

// ── Records ───────────────────────────────────────────────────────────────────
const recordsOpen = ref(false)
const recordsOf = ref<{ use: DomainUse; domain: string }>({ use: 'sending', domain: '' })
const records = computed(() => dnsRecords(recordsOf.value.use, recordsOf.value.domain))
const verified = computed(() => !!store.setup[recordsOf.value.use].find((d) => d.domain === recordsOf.value.domain)?.verified)
function openRecords(use: DomainUse, domain: string) {
  recordsOf.value = { use, domain }
  recordsOpen.value = true
}
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copied')
  } catch {
    toast.error('This browser did not allow the copy. Select the text and copy it.')
  }
}
function verify() {
  store.verifyDomain(recordsOf.value.use, recordsOf.value.domain)
  toast.success(`${recordsOf.value.domain} is verified`)
}

// ── Remove ────────────────────────────────────────────────────────────────────
const removeOpen = ref(false)
const removing = ref<{ use: DomainUse; domain: string }>({ use: 'sending', domain: '' })
function askRemove(use: DomainUse, domain: string) {
  removing.value = { use, domain }
  removeOpen.value = true
}
function remove() {
  store.removeDomain(removing.value.use, removing.value.domain)
  toast.success(`${removing.value.domain} removed`)
}
</script>

<template>
  <div class="settings-page">
    <MpPageHeader :level="2" density="compact"
      title="DNS Setup"
      subtitle="Verify sending domains and configure custom link-tracking subdomains."
    />

    <SettingsSection title="Sending Domains" description="DKIM, SPF, and DMARC verification for the domains you send from.">
      <template v-if="store.setup.sending.length" #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="openAdd('sending')">Add Domain</v-btn>
      </template>

      <MpEmptyState
        v-if="!store.setup.sending.length"
        icon="mail"
        :heading-level="3"
        title="No sending domain yet"
        description="Add the domain you send from, so your emails arrive under your own name."
        action-label="Add Domain"
        action-icon="plus"
        @action="openAdd('sending')"
      />
      <!-- Divided rows inside the section card — a hairline between rows is the only
           separator, so a domain is not a second bordered box inside a bordered card. -->
      <div v-else class="domain-list">
        <div v-for="d in store.setup.sending" :key="d.domain" class="domain-row">
          <div class="domain-row__header">
            <div class="domain-row__title-wrap">
              <v-icon size="16" color="primary">mail</v-icon>
              <span class="domain-row__title">{{ d.domain }}</span>
              <v-chip v-if="d.isDefault" size="x-small" variant="tonal" color="primary">Default</v-chip>
            </div>
            <div class="domain-row__actions">
              <MpStatusChip :status="d.verified ? 'Verified' : 'Pending'" type="general" size="sm" />
              <v-tooltip text="View DNS records" location="top">
                <template #activator="{ props: tipProps }">
                  <v-btn v-bind="tipProps" icon="server" variant="text" size="small" :aria-label="`View DNS records for ${d.domain}`" @click="openRecords('sending', d.domain)" />
                </template>
              </v-tooltip>
              <!-- The default domain stays: campaigns with no domain of their own send from it. -->
              <v-tooltip v-if="!d.isDefault" text="Remove domain" location="top">
                <template #activator="{ props: tipProps }">
                  <v-btn v-bind="tipProps" icon="trash-2" variant="text" size="small" color="error" :aria-label="`Remove ${d.domain}`" @click="askRemove('sending', d.domain)" />
                </template>
              </v-tooltip>
            </div>
          </div>
          <dl class="domain-row__checks">
            <div v-for="key in ['DKIM', 'SPF', 'DMARC']" :key="key" class="domain-check">
              <dt class="domain-check__label">{{ key }}</dt>
              <dd class="domain-check__value"><MpStatusChip :status="d.verified ? 'Pass' : 'Pending'" type="general" size="sm" /></dd>
            </div>
          </dl>
        </div>
      </div>
      <MpAlert v-if="store.setup.sending.length" tone="info" live="off" class="mt-4">
        <strong>DNS propagation</strong> can take up to 48 hours after adding records to your DNS provider.
      </MpAlert>
    </SettingsSection>

    <SettingsSection title="Link Tracking Domains" description="Custom subdomains for click and open tracking.">
      <template v-if="store.setup.tracking.length" #actions>
        <v-btn variant="outlined" prepend-icon="plus" class="text-none" @click="openAdd('tracking')">Add Tracking Domain</v-btn>
      </template>

      <MpEmptyState
        v-if="!store.setup.tracking.length"
        icon="link"
        :heading-level="3"
        title="No tracking domain yet"
        description="Links in your emails use Maropost’s address until you add your own."
        action-label="Add Tracking Domain"
        action-icon="plus"
        @action="openAdd('tracking')"
      />
      <div v-else class="domain-list">
        <div v-for="d in store.setup.tracking" :key="d.domain" class="domain-row">
          <div class="domain-row__header">
            <div class="domain-row__title-wrap">
              <v-icon size="16" color="secondary">link</v-icon>
              <span class="domain-row__title">{{ d.domain }}</span>
              <v-chip v-if="d.isDefault" size="x-small" variant="tonal" color="primary">Default</v-chip>
            </div>
            <div class="domain-row__actions">
              <MpStatusChip :status="d.verified ? 'SSL Active' : 'SSL Pending'" type="general" size="sm" />
              <MpStatusChip :status="d.verified ? 'Verified' : 'Pending'" type="general" size="sm" />
              <v-tooltip text="View DNS records" location="top">
                <template #activator="{ props: tipProps }">
                  <v-btn v-bind="tipProps" icon="server" variant="text" size="small" :aria-label="`View DNS records for ${d.domain}`" @click="openRecords('tracking', d.domain)" />
                </template>
              </v-tooltip>
              <v-tooltip v-if="!d.isDefault" text="Remove domain" location="top">
                <template #activator="{ props: tipProps }">
                  <v-btn v-bind="tipProps" icon="trash-2" variant="text" size="small" color="error" :aria-label="`Remove ${d.domain}`" @click="askRemove('tracking', d.domain)" />
                </template>
              </v-tooltip>
            </div>
          </div>
        </div>
      </div>
    </SettingsSection>
  </div>

  <MpDialog v-model="addOpen" :title="addUse === 'sending' ? 'Add sending domain' : 'Add tracking domain'" size="sm">
    <v-text-field
      v-model="typed"
      label="Domain *"
      :placeholder="addUse === 'sending' ? 'mail.yourstore.com' : 'links.yourstore.com'"
      :error-messages="submitted && problem ? [problem] : []"
      autofocus
      @keydown.enter="add"
    />
    <template #footer>
      <v-btn variant="text" class="text-none" @click="addOpen = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" @click="add">Add domain</v-btn>
    </template>
  </MpDialog>

  <MpDrawerWrapper v-model="recordsOpen" title="DNS records" :subtitle="recordsOf.domain">
    <MpAlert v-if="verified" tone="success" live="polite">This domain is verified. Keep the records in place.</MpAlert>
    <p v-else class="text-body-2 text-medium-emphasis mb-0">Add these where your domain is registered, then check them here. The values are samples.</p>
    <div v-for="record in records" :key="record.name">
      <h3 class="mp-section-title mb-2">{{ record.name }} · {{ record.type }}</h3>
      <div v-for="[part, text] in [['Host', record.host], ['Value', record.value]]" :key="part" class="dns-part">
        <div class="dns-part__text">
          <div class="domain-check__label">{{ part }}</div>
          <code>{{ text }}</code>
        </div>
        <v-btn icon="copy" variant="text" size="small" :aria-label="`Copy the ${record.name} ${part!.toLowerCase()}`" @click="copy(text!)" />
      </div>
    </div>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="recordsOpen = false">Close</v-btn>
      <v-btn v-if="!verified" color="primary" variant="flat" class="text-none" @click="verify">Check records</v-btn>
    </template>
  </MpDrawerWrapper>

  <MpConfirmDialog
    v-model="removeOpen"
    danger
    title="Remove this domain?"
    :message="removing.use === 'sending' ? `You can no longer send email from ${removing.domain}.` : `New emails no longer use ${removing.domain} for their links.`"
    confirm-label="Remove domain"
    @confirm="remove"
  />
</template>

<style scoped lang="scss">
.domain-row {
  padding-block: var(--mp-space-16);
}

.domain-row + .domain-row {
  border-top: 1px solid var(--border-subtle);
}

.domain-row__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
}

.domain-row__title-wrap {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-width: 0;
  flex-wrap: wrap;
}

.domain-row__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.domain-row__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  flex-wrap: wrap;
  justify-content: flex-end;
}

.domain-row__checks {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-24);
  margin: var(--mp-space-12) 0 0;
}

/* Key/value pairs: sentence-case muted 12px label over the value (recipe C2). */
.domain-check__label {
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
  margin-bottom: var(--mp-space-4);
}

.domain-check__value {
  margin: 0;
}

.dns-part {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-6);
}

.dns-part__text {
  flex: 1;
  min-width: 0;
  font-size: var(--mp-fontSize-13);
  overflow-wrap: anywhere;
}

.dns-part code {
  font-family: var(--mp-fontFamily-mono);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .domain-row__header {
    align-items: flex-start;
    flex-direction: column;
  }

  .domain-row__actions {
    justify-content: flex-start;
  }
}
</style>
