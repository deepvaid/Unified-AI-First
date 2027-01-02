<script setup lang="ts">
// One theme: what it looks like, where its newest version stands, what Maropost asked for, and every version sent in.
// What can be done next follows the status (src/partners/themes.ts).
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import PartnerThemeForm from '@/components/partners/PartnerThemeForm.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import { pictureSrc } from '@/partners/appArt'
import { themeSteps } from '@/partners/steps'
import { shownStatus } from '@/partners/suspension'
import type { ThemeForm } from '@/partners/themes'
import { canSendVersion, newest } from '@/partners/themes'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { fileSizeLabel } from '@/b2b/applications'
import { calendarDay } from '@/utils/displayDate'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()

const theme = computed(() => portal.themeById(String(route.params.themeId)))
if (!theme.value) setPageTitle('Theme not found')
const last = computed(() => (theme.value ? newest(theme.value) : null))
const steps = computed(() => (theme.value ? themeSteps(theme.value, calendarDay, 'partner', !!portal.suspended) : []))

const sending = ref(false)
function send(form: ThemeForm) {
  if (!theme.value) return
  portal.addThemeVersion(theme.value.id, form)
  toast.success(`Version ${form.version.trim()} was sent for review.`)
}
function publish() {
  if (!theme.value) return
  portal.putThemeUp(theme.value.id)
  toast.success(`${theme.value.name} is in the theme store.`)
}

/** Taking a version back, or the theme out of the store. */
const asking = ref<'back' | 'down' | null>(null)
const asked = computed({ get: () => !!asking.value, set: (on) => { if (!on) asking.value = null } })
const ASK = computed(() => (asking.value === 'down'
  ? { title: `Take ${theme.value?.name} out of the theme store?`, message: 'Stores that use it keep it. No new store can choose it until you put it back.', confirm: 'Take it out' }
  : { title: `Take version ${last.value?.version} back?`, message: theme.value?.versions.length === 1 ? 'It is the only version, so the theme goes too.' : 'The version before it stays as it is.', confirm: 'Take it back' }))
function confirm() {
  const one = theme.value
  if (!one) return
  if (asking.value === 'down') {
    portal.takeThemeDown(one.id)
    toast.success(`${one.name} is out of the theme store.`)
    return
  }
  portal.takeBackTheme(one.id)
  toast.success(`Version ${newest(one).version} is back with you.`)
  if (!portal.themeById(one.id)) void router.replace({ name: 'PartnerThemes' })
}
</script>

<template>
  <v-card v-if="!theme || !last" flat border rounded="lg">
    <MpEmptyState icon="palette" title="No theme here" description="It may have been taken back." action-label="See all themes" @action="router.push({ name: 'PartnerThemes' })" />
  </v-card>

  <div v-else class="d-flex flex-column gap-5">
    <MpPageHeader :title="theme.name" :subtitle="theme.summary" :back-to="{ name: 'PartnerThemes' }">
      <template #title-append><MpStatusChip :status="shownStatus(theme.status, !!portal.suspended)" type="partner" /></template>
      <template #actions>
        <v-btn v-if="theme.status === 'Submitted'" variant="outlined" class="text-none" @click="asking = 'back'">Take it back</v-btn>
        <v-btn v-if="theme.status === 'Published'" variant="outlined" class="text-none" @click="asking = 'down'">Take out of the store</v-btn>
        <v-btn v-if="canSendVersion(theme)" :variant="theme.status === 'Approved' || theme.status === 'Unpublished' ? 'outlined' : 'flat'" :color="theme.status === 'Approved' || theme.status === 'Unpublished' ? undefined : 'primary'" prepend-icon="upload" class="text-none" :disabled="portal.locked" @click="sending = true">Send a new version</v-btn>
        <v-btn v-if="theme.status === 'Approved' || theme.status === 'Unpublished'" color="primary" variant="flat" prepend-icon="rocket" class="text-none" :disabled="portal.locked" @click="publish">Put in the theme store</v-btn>
      </template>
    </MpPageHeader>

    <MpAlert v-if="theme.note && canSendVersion(theme)" tone="warning" live="off" :title="theme.status === 'Rejected' ? 'Why Maropost said no' : 'What Maropost asked for'">{{ theme.note }}</MpAlert>

    <div class="pp-split">
      <div class="pp-split__main">
        <img :src="pictureSrc(theme.picture, theme.look.hue)" :alt="`${theme.name}, the home page`" class="theme-picture">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">Versions</h2>
          <ul class="pp-history">
            <li v-for="(version, index) in theme.versions" :key="version.version">
              <span>
                <span class="font-weight-medium">{{ version.version }}</span>
                <span class="theme-notes">{{ version.notes }}</span>
                <span class="text-caption text-medium-emphasis d-block">{{ version.file.name }}, {{ fileSizeLabel(version.file.size) }}. Sent {{ calendarDay(version.sent) }}</span>
              </span>
              <MpStatusChip :status="version.version === theme.live ? shownStatus('Published', !!portal.suspended) : index === 0 ? theme.status : 'Replaced'" type="partner" size="sm" />
            </li>
          </ul>
        </v-card>
      </div>
      <div class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-4">Version {{ last.version }}</h2>
          <PartnerSteps :steps="steps" />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">In the theme store</h2>
          <dl class="mp-label-value">
            <div><dt>Version</dt><dd>{{ theme.live || 'None yet' }}</dd></div>
            <div><dt>Stores that use it</dt><dd>{{ theme.stores.toLocaleString('en-US') }}</dd></div>
            <div><dt>Made for</dt><dd>{{ theme.industry }}</dd></div>
          </dl>
        </v-card>
      </div>
    </div>

    <PartnerThemeForm v-model="sending" :blocked="portal.sendNote" :theme="theme" :themes="portal.themes" @send="send" />
    <MpConfirmDialog v-model="asked" :title="ASK.title" :message="ASK.message" :confirm-label="ASK.confirm" @confirm="confirm" />
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.theme-picture {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-component-card-radius);
  outline: 1px solid color-mix(in srgb, var(--on-surface) 10%, transparent);
  outline-offset: -1px;
}

.theme-notes {
  margin-inline-start: var(--mp-space-8);
}
</style>
