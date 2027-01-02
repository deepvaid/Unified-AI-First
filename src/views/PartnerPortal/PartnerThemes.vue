<script setup lang="ts">
// The themes this partner makes for Maropost stores: each with its picture, its newest version and where that stands.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerThemeForm from '@/components/partners/PartnerThemeForm.vue'
import { useNewForm } from '@/composables/useOpenRecord'
import { useToast } from '@/composables/useToast'
import { pictureSrc } from '@/partners/appArt'
import { shownStatus } from '@/partners/suspension'
import type { PartnerTheme, ThemeForm } from '@/partners/themes'
import { newest } from '@/partners/themes'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()

const sending = ref(false)
useNewForm(() => { sending.value = !portal.locked })
function send(form: ThemeForm) {
  const id = portal.addTheme(form)
  toast.success(`${form.name.trim()} was sent for review.`)
  void router.push({ name: 'PartnerTheme', params: { themeId: id } })
}
const summary = computed(() => {
  const live = portal.themes.filter((theme) => theme.live).length
  const count = `${portal.themes.length} ${portal.themes.length === 1 ? 'theme' : 'themes'}`
  return portal.themes.length ? (portal.suspended ? count : `${count} · ${live} in the theme store`) : 'The store designs you make for Maropost merchants'
})
const inStore = (theme: PartnerTheme) =>
  theme.live ? `${theme.stores.toLocaleString('en-US')} ${theme.stores === 1 ? 'store uses' : 'stores use'} it${theme.live === newest(theme).version ? '' : `, on version ${theme.live}`}` : 'Not in the theme store'
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Themes" :subtitle="summary">
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="upload" class="text-none" :disabled="portal.locked" @click="sending = true">Send in a theme</v-btn>
      </template>
    </MpPageHeader>

    <ul v-if="portal.themes.length" class="themes">
      <li v-for="theme in portal.themes" :key="theme.id">
        <v-card flat border rounded="lg" :to="{ name: 'PartnerTheme', params: { themeId: theme.id } }" class="theme">
          <img :src="pictureSrc(theme.picture, theme.look.hue)" alt="" class="theme__picture">
          <div class="mp-card-inset theme__body">
            <div class="d-flex align-center justify-space-between gap-3">
              <h2 class="mp-section-title">{{ theme.name }}</h2>
              <MpStatusChip :status="shownStatus(theme.status, !!portal.suspended)" type="partner" size="sm" />
            </div>
            <p class="text-body-2 mb-0">{{ theme.summary }}</p>
            <p class="theme__muted mb-0">Version {{ newest(theme).version }} · {{ inStore(theme) }}</p>
          </div>
        </v-card>
      </li>
    </ul>
    <v-card v-else flat border rounded="lg">
      <MpEmptyState
        icon="palette"
        title="No themes yet"
        description="Send in a theme as a ZIP file. When it is approved, you choose the day it goes into the theme store."
        :action-label="portal.locked ? undefined : 'Send in a theme'"
        action-icon="upload"
        @action="sending = true"
      />
    </v-card>

    <PartnerThemeForm v-model="sending" :blocked="portal.sendNote" :themes="portal.themes" @send="send" />
  </div>
</template>

<style scoped lang="scss">
.themes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--mp-component-card-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.theme {
  height: 100%;
}

.theme__picture {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.theme__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
}

.theme__muted {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
