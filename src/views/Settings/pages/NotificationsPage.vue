<script setup lang="ts">
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { browserStorage } from '@/stores/demoKeep'
import { LANGUAGES, LANGUAGE_NOTE, useUserProfile } from '@/stores/useUserProfile'
import { formKey, keepForm, readForm } from '@/utils/accountForm'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'

interface NotifPref { key: string; label: string; desc: string; value: boolean }

const prefs = ref<NotifPref[]>([
  { key: 'emailDigest',    label: 'Daily Email Digest',        desc: 'Receive a daily summary of account activity',           value: true },
  { key: 'campaignSent',   label: 'Campaign Sent',             desc: 'Confirm when a campaign has been successfully sent',    value: true },
  { key: 'bounceAlerts',   label: 'Bounce Rate Alerts',        desc: 'Alert when bounce rate exceeds 5%',                     value: true },
  { key: 'newTickets',     label: 'New Support Tickets',       desc: 'Notify when a customer opens a new ticket',             value: true },
  { key: 'weeklyReport',   label: 'Weekly Performance Report', desc: 'Receive weekly analytics summary on Monday',            value: true },
  { key: 'productUpdates', label: 'Product Updates',           desc: 'Be notified about new Maropost features',               value: false },
])

const profileStore = useUserProfile()
const accountId = useAccountsStore().activeId
const zoneKey = formKey('time-zone', accountId)
const zone = ref(readForm(browserStorage(), zoneKey, { timezone: 'America/New_York' }).timezone)

const prefsKey = formKey('notifications', accountId)
const asForm = () => Object.fromEntries(prefs.value.map((p) => [p.key, p.value]))
const kept = readForm(browserStorage(), prefsKey, asForm())
for (const pref of prefs.value) pref.value = kept[pref.key] ?? pref.value

function keepPrefs() {
  if (!keepForm(browserStorage(), prefsKey, asForm()) || !keepForm(browserStorage(), zoneKey, { timezone: zone.value })) {
    toast.warning('This browser is not letting us keep it, so it lasts until you leave this page.', { title: 'Not kept' })
  }
}

const toast = useToast()
const formState = () => JSON.stringify([zone.value, prefs.value])
const savedPrefs = ref(formState())
function save() {
  savedPrefs.value = formState()
  toast.success('Preferences saved')
}
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  useDirtyLeaveGuard(computed(() => formState() !== savedPrefs.value), { beforeUnload: true })
</script>

<template>
  <div class="settings-page">
    <MpPageHeader :level="2" density="compact"
      title="Preferences"
      subtitle="Your time zone, your language and the alerts you get by email. These apply only to you."
    />

    <SettingsSection title="Time zone and language">
      <MpFormGrid :cols="2">
        <v-select v-model="zone" label="Time zone" :items="['America/New_York', 'UTC', 'Europe/London', 'Asia/Tokyo']" />
        <!-- Same setting as Language in the menu under the name: both read and write the store. -->
        <v-select
          label="Language"
          :model-value="profileStore.language"
          :items="LANGUAGES"
          item-title="label"
          item-value="code"
          :hint="`Also in the menu under your name. ${LANGUAGE_NOTE}`"
          persistent-hint
          @update:model-value="profileStore.setLanguage"
        />
      </MpFormGrid>
    </SettingsSection>

    <SettingsSection title="Email Notifications">
      <!-- Divided MpListRows inside the section card: the hairline between rows is
           the only separator, so the list is not a second bordered box in a card. -->
      <div class="notif-list">
        <MpListRow v-for="p in prefs" :key="p.key" variant="divided">
          <span class="notif-row__title">{{ p.label }}</span>
          <span class="notif-row__sub">{{ p.desc }}</span>
          <template #trailing>
            <!-- `hide-details` is deliberate: each switch sits in a list row that
                 already carries its own title and description. -->
            <v-switch
              v-model="p.value"
              hide-details
              inset
              :aria-label="`Toggle ${p.label}`"
            />
          </template>
        </MpListRow>
      </div>
    </SettingsSection>

    <div class="settings-save-bar">
      <v-btn color="primary" variant="flat" class="text-none" @click="save(); keepPrefs()">Save preferences</v-btn>
    </div>

    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />
  </div>
</template>

<style scoped lang="scss">
.notif-row__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
}

.notif-row__sub {
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
  margin-top: var(--mp-space-2);
}
</style>
