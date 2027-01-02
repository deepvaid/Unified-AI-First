<script setup lang="ts">
// The agency's own profile for the agency directory: written here, sent to Maropost for approval
// (MEI-514, MEI-518), previewed as a merchant will see it, with the reviews customers left.
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMaySend } from './useMaySend'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerAgencyPage from '@/components/partners/PartnerAgencyPage.vue'
import PartnerFormProgress from '@/components/partners/PartnerFormProgress.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerReviews from '@/components/partners/PartnerReviews.vue'
import PartnerSaveBar from '@/components/partners/PartnerSaveBar.vue'
import PartnerWorkField from '@/components/partners/PartnerWorkField.vue'
import { PRODUCT_IMAGE_TYPES, prepareProductImage } from '@/components/products/productMedia'
import { useCopyText } from '@/composables/useCopyText'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { hasUnsentReply, slugOf } from '@/partners/model'
import type { ProfileFields } from '@/partners/profile'
import {
  COUNTRIES, INDUSTRIES, LANGUAGES, MAROPOST_PRODUCTS, PROFILE_SUMMARY_MAX, SERVICES, blankFields, canSubmitProfile, hasNewVersion, newProfile, inDirectory, profileGaps,
  lastAnswer, profileLocked, profileState,
} from '@/partners/profile'
import { shownStatus } from '@/partners/suspension'
import { needsReply } from '@/partners/tasks'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()
const maySend = useMaySend()

const profile = computed(() => portal.profile ?? newProfile())
const state = computed(() => {
  const { status, line } = profileState(profile.value, calendarDay, !!portal.suspended)
  return { status: shownStatus(status, !!portal.suspended), line }
})
const listed = computed(() => inDirectory(profile.value) && !portal.suspended)

const tabs = computed(() => [
  { key: 'profile', label: 'Profile' },
  { key: 'preview', label: 'Preview' },
  { key: 'reviews', label: 'Reviews', count: profile.value.reviews.filter(needsReply).length },
])
const tab = computed({
  get: () => tabs.value.find((one) => one.key === route.query.tab)?.key ?? 'profile',
  set: (key) => void openTab(key),
})
/** Resolves once the tab is on screen. */
async function openTab(key: string) {
  await router.replace({ query: key === 'profile' ? {} : { tab: key } })
  await nextTick()
}

const copyOf = (fields: ProfileFields): ProfileFields => JSON.parse(JSON.stringify(fields)) as ProfileFields
const form = ref<ProfileFields>(copyOf(profile.value.fields))
const saved = computed(() => JSON.stringify(profile.value.fields))
const dirty = computed(() => JSON.stringify(form.value) !== saved.value)
watch(saved, (_, before) => {
  if (JSON.stringify(form.value) === before) form.value = copyOf(profile.value.fields)
})

const locked = computed(() => profileLocked(profile.value))
const gaps = computed(() => profileGaps(form.value))
const PARTS = profileGaps(blankFields()).length
const waiting = computed(() => hasNewVersion(profile.value) || dirty.value)
const answer = computed(() => lastAnswer(profile.value))
const readyText = computed(() => {
  if (portal.sendNote) return portal.sendNote
  if (dirty.value) return 'Save it, then send it for approval.'
  return profile.value.status === 'Rejected' ? 'Change it, save it, then send it again.' : 'You can send it for approval.'
})

function save() {
  portal.saveFields(copyOf(form.value))
  toast.success('Changes saved.')
}
const discard = () => { form.value = copyOf(profile.value.fields) }
/** Replies to reviews that are being written, by review. */
const replies = ref<Record<string, string>>({})
const replying = computed(() => hasUnsentReply(profile.value.reviews, replies.value))
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(computed(() => dirty.value || replying.value), { beforeUnload: true })

const asking = ref(false)
function send() {
  if (!maySend()) return
  portal.sendProfile()
  toast.success('Your profile is with Maropost.')
}
function takeBack() {
  portal.takeBackProfile()
  toast.success('Your profile is back with you.')
}

const root = ref<HTMLElement | null>(null)
async function goTo(id: string) {
  await openTab('profile')
  const field = root.value?.querySelector<HTMLElement>(`[data-field="${id}"]`)
  field?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  field?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true })
}

/** To send to a customer, who can write a review there. */
const copyText = useCopyText()
const copyPage = () => copyText(new URL(router.resolve({ name: 'PartnerAgency', params: { slug: slugOf(portal.company.name) } }).href, window.location.origin).href, 'Link copied. Send it to a customer.')

/* ── Logo ── */
const picker = ref<HTMLInputElement | null>(null)
async function pickLogo(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!PRODUCT_IMAGE_TYPES.includes(file.type)) {
    toast.warning('Choose a PNG, JPG or WEBP picture.')
    return
  }
  try {
    form.value.logo = await prepareProductImage(file)
  } catch {
    toast.warning(`${file.name} could not be read.`)
  }
}

const LISTS = [
  { id: 'services', label: 'Services *', items: SERVICES },
  { id: 'products', label: 'Maropost products you work with *', items: MAROPOST_PRODUCTS },
  { id: 'industries', label: 'Industries *', items: INDUSTRIES },
  { id: 'countries', label: 'Countries you serve *', items: COUNTRIES },
  { id: 'languages', label: 'Languages *', items: LANGUAGES },
] as const
</script>

<template>
  <div ref="root" class="d-flex flex-column gap-5">
    <MpPageHeader title="Agency profile" :subtitle="state.line">
      <template #title-append><MpStatusChip :status="state.status" type="partner" /></template>
      <template #actions>
        <v-btn v-if="locked" variant="outlined" prepend-icon="undo-2" class="text-none" @click="takeBack">Take back</v-btn>
        <v-btn v-else-if="(hasNewVersion(profile) || dirty) && profile.status !== 'Rejected'" color="primary" variant="flat" prepend-icon="send" class="text-none" :disabled="dirty || !canSubmitProfile(profile) || portal.locked" @click="asking = true">Send for approval</v-btn>
        <v-btn v-else-if="listed" variant="outlined" prepend-icon="store" class="text-none" :to="{ name: 'PartnerAgency', params: { slug: slugOf(portal.company.name) } }">See it in the directory</v-btn>
      </template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Parts of the profile" /></template>
    </MpPageHeader>

    <div v-if="tab === 'profile'" class="pp-split pp-split--form">
      <div class="pp-split__main">
        <MpAlert v-if="answer && !locked" tone="warning" live="off" :title="answer === 'Rejected' ? 'Maropost did not accept it' : 'Maropost asked for changes'">{{ profile.note }}</MpAlert>
        <MpAlert v-if="locked" live="off">Maropost has this profile. Take it back to change it.</MpAlert>
        <v-form :disabled="locked" @submit.prevent>
          <v-card flat border rounded="lg" class="mp-card-inset">
            <MpFormGrid :cols="2">
              <MpFormSection title="Who you are" :heading-level="2" />
              <MpFormField class="mp-form-grid__full" label="Logo" :hint="form.logo || portal.company.look.logo ? 'PNG, JPG or WEBP.' : 'PNG, JPG or WEBP. Your initials show without one.'">
                <div class="d-flex align-center gap-3">
                  <PartnerMark :look="portal.company.look" :src="form.logo || undefined" size="lg" />
                  <v-btn variant="outlined" class="text-none" :disabled="locked" @click="picker?.click()">{{ form.logo ? 'Change logo' : 'Upload logo' }}</v-btn>
                  <v-btn v-if="form.logo" variant="text" class="text-none" :disabled="locked" @click="form.logo = ''">Remove</v-btn>
                  <input ref="picker" type="file" hidden :accept="PRODUCT_IMAGE_TYPES.join(',')" @change="pickLogo">
                </div>
              </MpFormField>
              <v-text-field v-model="form.summary" data-field="summary" class="mp-form-grid__full" label="One-line summary *" placeholder="Theme design for food and drink brands" :maxlength="PROFILE_SUMMARY_MAX" :counter="PROFILE_SUMMARY_MAX" />
              <v-textarea v-model="form.description" data-field="description" class="mp-form-grid__full" label="Description *" rows="5" auto-grow hint="What you do, for whom, and how you work with a new client" persistent-hint />

              <MpFormSection title="How to reach you" :heading-level="2" />
              <v-text-field v-model="form.website" data-field="website" label="Website *" placeholder="https://youragency.com" />
              <v-text-field v-model="form.email" data-field="email" label="Contact email *" type="email" placeholder="hello@youragency.com" />
              <v-text-field v-model="form.phone" label="Phone" type="tel" placeholder="+1 416 555 0142" />

              <MpFormSection title="What merchants compare" description="Agencies that show a price and their work are easier to choose" :heading-level="2" />
              <v-text-field :model-value="form.projectsFrom || ''" type="number" min="0" step="100" label="Projects from" prefix="$" placeholder="4000" hint="What a small project costs. Leave it empty if you would rather talk first" persistent-hint @update:model-value="(price: string) => { form.projectsFrom = Math.max(0, Math.round(Number(price) || 0)) }" />
              <MpFormField class="mp-form-grid__full" label="Stores you built" hint="Up to three, each with a picture and a line about what you did">
                <PartnerWorkField v-model="form.work" :hue="portal.company.look.hue" :disabled="locked" />
              </MpFormField>

              <MpFormSection title="What merchants filter by" description="Choose what you really do: it decides which searches find you" :heading-level="2" />
              <v-select
                v-for="list in LISTS"
                :key="list.id"
                v-model="form[list.id]"
                :data-field="list.id"
                :class="{ 'mp-form-grid__full': list.id === 'services' }"
                :label="list.label"
                :items="[...list.items]"
                multiple
                chips
                closable-chips
                placeholder="Choose"
              />
            </MpFormGrid>
          </v-card>
        </v-form>
      </div>
      <div class="pp-split__side">
        <PartnerFormProgress v-if="waiting && !locked" :total="PARTS" :gaps="gaps" :ready-text="readyText" @go="goTo" />
        <v-card v-if="profile.events.length" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">History</h2>
          <ul class="pp-history">
            <li v-for="(event, index) in profile.events" :key="index">
              <span>{{ event.note ?? event.status }}</span>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(event.date) }}</span>
            </li>
          </ul>
        </v-card>
      </div>
    </div>

    <template v-else-if="tab === 'preview'">
      <p class="text-body-2 text-medium-emphasis mb-0">What a merchant sees in the agency directory{{ portal.suspended ? ' once you are active again' : '' }}{{ dirty ? ', with the changes you have not saved' : '' }}.</p>
      <PartnerAgencyPage :company="portal.company" :fields="form" :reviews="profile.reviews" />
    </template>

    <div v-else class="pp-reviews">
      <MpWidgetCard title="Reviews">
        <PartnerReviews v-model:drafts="replies" :reviews="profile.reviews" :subject="portal.company.name" @reply="portal.replyOnProfile">
          <template v-if="listed" #action>
            <v-btn variant="outlined" prepend-icon="copy" class="text-none" @click="copyPage">Copy the link to your page</v-btn>
          </template>
        </PartnerReviews>
      </MpWidgetCard>
    </div>

    <PartnerSaveBar v-if="dirty" note="Changes not saved" @save="save" @discard="discard" />

    <MpConfirmDialog v-model="asking" title="Send your profile for approval?" message="It is locked while Maropost reads it. You can take it back at any time." confirm-label="Send for approval" @confirm="send" />
    <MpConfirmDialog v-model="confirmLeave" :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" cancel-label="Keep editing" danger @confirm="discardAndLeave" />
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.pp-reviews {
  max-width: var(--mp-layout-formMaxWidth);
}
</style>
