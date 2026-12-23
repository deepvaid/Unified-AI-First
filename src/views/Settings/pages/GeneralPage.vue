<script setup lang="ts">
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { LANGUAGES, useUserProfile } from '@/stores/useUserProfile'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'

const toast = useToast()

const profileStore = useUserProfile()
const fileInput = ref<HTMLInputElement | null>(null)

// Whoever is signed in is the visitor (see useUserProfile): "Sarah Connor" fills First and Last name, a
// guest reads "Guest". No email is known for a visitor, and none is made up.
const profile = ref({
  firstName: profileStore.isGuest ? profileStore.displayName : profileStore.firstName,
  lastName: profileStore.isGuest ? '' : profileStore.displayName.slice(profileStore.firstName.length).trim(),
  email: '',
  phone: '+1 (555) 000-0000',
  timezone: 'America/New_York',
})

const security = ref({
  current: '',
  next: '',
  confirm: '',
})


// Save makes the current form the baseline; Discard returns to it (the seeded values until the first Save).
let savedProfile = { ...profile.value }
const formState = () => JSON.stringify([profile.value, security.value])
const savedState = ref(formState())
function save() {
  savedProfile = { ...profile.value }
  savedState.value = formState()
  toast.success('Profile saved')
}
function discard() {
  profile.value = { ...savedProfile }
  security.value = { current: '', next: '', confirm: '' }
  savedState.value = formState()
}
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  useDirtyLeaveGuard(computed(() => formState() !== savedState.value), { beforeUnload: true })

function onFile(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  profileStore.setAvatar(URL.createObjectURL(file))
  target.value = ''
}
</script>

<template>
  <div class="settings-page mp-enter">
    <MpPageHeader :level="2" density="compact"
      eyebrow="Settings · Your preferences"
      title="General"
      subtitle="Personal information and global preferences. These apply only to you."
    />

    <SettingsSection title="Profile Image">
      <div class="profile-image-row">
        <v-avatar size="52" color="primary">
          <v-img v-if="profileStore.hasAvatar" :src="profileStore.avatarUrl" alt="Profile photo" cover>
            <template #error>
              <div class="profile-image-fallback">{{ profileStore.initials }}</div>
            </template>
          </v-img>
          <div v-else class="profile-image-fallback" aria-hidden="true">
            <span v-if="profileStore.initials">{{ profileStore.initials }}</span>
            <v-icon v-else size="26">user</v-icon>
          </div>
        </v-avatar>
        <div class="profile-image-actions">
          <!-- Wraps at narrow widths so Remove is never clipped (WCAG 1.4.10 — W-17). -->
          <div class="d-flex flex-wrap align-center gap-2">
            <v-btn
              variant="outlined"
              size="small"
              density="compact"
              prepend-icon="upload"
              class="text-none"
              @click="fileInput?.click()"
            >
              Upload photo
            </v-btn>
            <v-btn
              variant="text"
              size="small"
              density="compact"
              class="text-none text-medium-emphasis"
              :disabled="!profileStore.hasAvatar"
              @click="profileStore.clearAvatar()"
            >
              Remove
            </v-btn>
            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              class="d-none"
              @change="onFile"
            >
          </div>
          <div class="profile-image-help">JPG or PNG. Max 2MB.</div>
        </div>
      </div>
    </SettingsSection>

    <SettingsSection title="Personal Info">
      <MpFormGrid :cols="2">
        <v-text-field label="First Name" v-model="profile.firstName" />
        <v-text-field label="Last Name" v-model="profile.lastName" />
        <v-text-field label="Email" v-model="profile.email" placeholder="name@company.com" />
        <v-text-field label="Phone" v-model="profile.phone" prepend-inner-icon="phone" />
        <v-select
          label="Timezone"
          v-model="profile.timezone"
          :items="['America/New_York','UTC','Europe/London','Asia/Tokyo']"
        />
        <!-- Same setting as the user menu's Language switch: both read and write the store. -->
        <v-select
          label="Preferred Language"
          v-model="profileStore.language"
          :items="LANGUAGES"
          item-title="label"
          item-value="code"
          hint="You can also switch from the user menu at the top right."
          persistent-hint
        />
      </MpFormGrid>
    </SettingsSection>

    <SettingsSection title="Change Password" description="Pick a strong password you don't use anywhere else.">
      <MpFormGrid :cols="2">
        <v-text-field label="Current Password" v-model="security.current" type="password" class="mp-form-grid__full" />
        <v-text-field label="New Password" v-model="security.next" type="password" />
        <v-text-field label="Confirm Password" v-model="security.confirm" type="password" />
      </MpFormGrid>
    </SettingsSection>

    <div class="settings-save-bar">
      <v-btn variant="text" class="text-none" @click="discard">Discard changes</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" @click="save">Save changes</v-btn>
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
.profile-image-row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-14);
}

.profile-image-actions {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
  min-width: 0;
}

.profile-image-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font-weight: var(--mp-fontWeight-bold);
  font-size: var(--mp-fontSize-18);
}

.profile-image-help {
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
}
</style>
