<script setup lang="ts">
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpListRow from '@/components/MpListRow.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { browserStorage } from '@/stores/demoKeep'
import { useUserProfile } from '@/stores/useUserProfile'
import { formKey, keepForm, readForm } from '@/utils/accountForm'
import { GUEST_DISPLAY_NAME, firstNameOf, visitorNameError } from '@/visitor/visitorName'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'

const toast = useToast()

const profileStore = useUserProfile()
const fileInput = ref<HTMLInputElement | null>(null)

// Whoever is signed in is the owner of an account made by signing up, and the visitor on a demo account
// (see useUserProfile): "Sarah Connor" fills First and Last name, a guest reads "Guest". No email is known
// for a visitor, and none is made up. The name is kept where every greeting reads it, the rest per account.
const accountsStore = useAccountsStore()
const owner = accountsStore.activeAccount.owner
const profileKey = formKey('general', accountsStore.activeId)
const nameNow = owner ? (owner.name ?? '') : profileStore.displayName
const profile = ref({
  firstName: firstNameOf(nameNow),
  lastName: nameNow.slice(firstNameOf(nameNow).length).trim(),
  ...readForm(browserStorage(), profileKey, {
    email: owner?.email ?? '',
    phone: owner ? '' : '+1 (555) 000-0000',
  }),
})

const fullName = computed(() => `${profile.value.firstName} ${profile.value.lastName}`.trim())
const nameError = computed(() => (fullName.value === nameNow ? null : visitorNameError(fullName.value)))

function keepProfile() {
  const { email, phone } = profile.value
  if (fullName.value !== GUEST_DISPLAY_NAME) {
    if (fullName.value) profileStore.setName(fullName.value)
    else profileStore.clearName()
  }
  if (owner) accountsStore.updateAccount(accountsStore.activeId, { owner: { ...owner, name: fullName.value || null, email: email.trim() || owner.email } })
  if (!keepForm(browserStorage(), profileKey, { email, phone })) {
    toast.warning('This browser is not letting us keep it, so it lasts until you leave this page.', { title: 'Not kept' })
  }
}

// Save makes the current form the baseline; Discard returns to it (the seeded values until the first Save).
let savedProfile = { ...profile.value }
const formState = () => JSON.stringify(profile.value)
const savedState = ref(formState())
function save() {
  if (nameError.value) return
  savedProfile = { ...profile.value }
  savedState.value = formState()
  toast.success('Profile saved')
  keepProfile()
}
function discard() {
  profile.value = { ...savedProfile }
  savedState.value = formState()
}
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  useDirtyLeaveGuard(computed(() => formState() !== savedState.value), { beforeUnload: true })

/** The middle square of a picture at twice the size it is shown, so the browser has room to keep it. */
async function smallPhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file)
  const side = Math.min(picture.width, picture.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 112
  canvas.getContext('2d')?.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, 112, 112)
  return canvas.toDataURL()
}

// What the live app's Security tab holds. The prototype has no sign-in, so each says so.
const SIGN_IN = [
  { title: 'Password', about: 'What you type to sign in.', action: 'Update' },
  { title: 'Authenticator app', about: 'A code from your phone, asked for after the password.', action: 'Set up' },
  { title: 'Recovery codes', about: 'They let you in when you do not have your phone.', action: 'Get codes' },
]
const noSignIn = () => toast.info('Nobody signs in to this prototype, so there is nothing to change here.')

async function onFile(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  target.value = ''
  try {
    profileStore.setAvatar(await smallPhoto(file))
  } catch {
    toast.error('That file could not be read as a picture. Choose a JPG or PNG.')
  }
}
</script>

<template>
  <div class="settings-page mp-enter">
    <MpPageHeader :level="2" density="compact"
      title="Profile & security"
      subtitle="Your name, your photo and how you sign in. These apply only to you."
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
        <v-text-field label="First Name" v-model="profile.firstName" :error-messages="nameError ?? undefined" />
        <v-text-field label="Last Name" v-model="profile.lastName" />
        <v-text-field label="Email" v-model="profile.email" placeholder="name@company.com" />
        <v-text-field label="Phone" v-model="profile.phone" prepend-inner-icon="phone" />
      </MpFormGrid>
    </SettingsSection>

    <SettingsSection title="Security">
      <MpListRow v-for="way in SIGN_IN" :key="way.title" variant="divided" :title="way.title" :subtitle="way.about">
        <template #trailing>
          <v-btn variant="outlined" size="small" :aria-label="`${way.action}: ${way.title}`" @click="noSignIn">{{ way.action }}</v-btn>
        </template>
      </MpListRow>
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
