<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpAlert from '@/components/MpAlert.vue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useWizardSteps } from '@/composables/useWizardSteps'
import { useToast } from '@/composables/useToast'
import { useAudience } from '@/composables/useAudience'
import { abCampaignGaps, firstToSend, isEditable, isPastSend, isWaiting, reachText, sentence, splitGroupComplete, stillThere } from '@/marketing/campaignRules'
import { senderOf } from '@/marketing/sender'
import { useAccountsStore } from '@/stores/useAccounts'
import {
  useCampaignsStore,
  type AbSplitGroup,
  type AbWinningCriteria,
  type Campaign,
  type CampaignDraftInput,
} from '@/stores/useCampaigns'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContentStore } from '@/stores/useContent'
import { useMarketingAssetsStore } from '@/stores/useMarketingAssets'

// UAT-parity A/B Email Campaign wizard (/campaigns/new_ab_test): two steps —
// Campaign information + Contacts, then Split groups. Unlike the email wizard,
// UAT gives every split group its own subject, content, from-name, size and
// send date/time; the winner takes the unallocated percentage.
const router = useRouter()
const route = useRoute()
const store = useCampaignsStore()
const cdpStore = useCdpEntitiesStore()
const contentStore = useContentStore()
const assetsStore = useMarketingAssetsStore()
const toast = useToast()

const accountId = computed(() => route.params.accountId as string)
const campaignsRoute = computed(() => ({ name: 'EmailCampaigns', params: { accountId: accountId.value } }))

const stepTitles = ['Campaign information', 'Split groups']
const totalSteps = stepTitles.length
const draftId = ref<number | null>(null)

// ── Step 1 — Campaign information + Contacts ─────────────────────────────────
const sender = senderOf(useAccountsStore().activeAccount)
const name = ref('')
const fromEmail = ref(sender.email)
const replyTo = ref(sender.replyTo)
const brand = ref(sender.brands[0]!)

const audienceListIds = ref<number[]>([])
const audienceSegmentIds = ref<number[]>([])
const suppressListIds = ref<number[]>([])
const suppressSecureListIds = ref<number[]>([])
const suppressSegmentIds = ref<number[]>([])
const suppressJourneyIds = ref<number[]>([])
const tag = ref<string | null>(null)
const address = ref(sender.address)
const language = ref('English (US)')
/** An email has to carry a postal address: the chosen list's, until one is written here. */
function onAudienceListsChanged(ids: number[]) {
  if (!address.value.trim()) address.value = cdpStore.lists.find(l => l.id === ids[ids.length - 1])?.address ?? ''
}
const showPreviewLink = ref(false)
const LANGUAGES = ['English (US)', 'English (UK)', 'French', 'German', 'Spanish', 'Italian']

const tagOptions = computed(() => assetsStore.tags.map(t => t.name))
const contentOptions = computed(() => contentStore.choices(groups.value.map(g => g.contentId)))
/** The group's content, or null when none is chosen or the one chosen has been deleted. */
const contentOf = (group: AbSplitGroup): number | null =>
  group.contentId !== null && contentStore.getItem(group.contentId) ? group.contentId : null

const { listItems, segmentItems, journeyItems, secureListItems, reach, describe, sourceIdsNamed } = useAudience(
  { listIds: audienceListIds, segmentIds: audienceSegmentIds },
  { listIds: suppressListIds, segmentIds: suppressSegmentIds, journeyIds: suppressJourneyIds, secureListIds: suppressSecureListIds },
)
/** There is nobody to pick yet: the step says where to add them. */
const noSources = computed(() => !listItems.value.length && !segmentItems.value.length)
const audienceCount = computed(() => audienceListIds.value.length + audienceSegmentIds.value.length)
const zeroContactAudience = computed(() => audienceCount.value > 0 && reach.value.contacts === 0)

// ── Step 2 — Split groups ─────────────────────────────────────────────────────
interface CriteriaOption { title: string; value: AbWinningCriteria; description: string }
// UAT tooltip copy, lightly edited for sentence case.
const WINNING_CRITERIA: CriteriaOption[] = [
  { value: 'top_choices', title: 'Top choices', description: 'Subject line and from name are picked by highest open rate; content by highest click rate.' },
  { value: 'open_rate', title: 'Highest open rate', description: 'Everything is picked by the highest open rate.' },
  { value: 'click_rate', title: 'Highest click rate', description: 'Everything is picked by the highest click rate.' },
  { value: 'manual', title: 'Manual selection', description: 'You pick the winner later, after viewing the split-group reports.' },
  { value: 'click_to_open', title: 'Highest click-to-open rate', description: 'Everything is picked by the highest click-to-open rate.' },
  { value: 'conversion_rate', title: 'Highest conversion rate', description: 'Everything is picked by the highest conversion rate.' },
]
const winningCriteria = ref<AbWinningCriteria | null>(null)
const criteriaDescription = computed(() =>
  WINNING_CRITERIA.find(c => c.value === winningCriteria.value)?.description
  ?? 'How the winning variant is chosen once the split groups have sent.')

const GROUP_LETTERS = ['A', 'B', 'C', 'D']
const MAX_GROUPS = GROUP_LETTERS.length
let nextGroupId = 3

function blankGroup(letter: string): AbSplitGroup {
  return { id: nextGroupId++, name: `Group ${letter}`, contentId: null, subject: '', preheader: '', fromName: sender.name, sizePercent: null, date: '', time: '09:00' }
}
const groups = ref<AbSplitGroup[]>([
  { id: 1, name: 'Group A', contentId: null, subject: '', preheader: '', fromName: sender.name, sizePercent: null, date: '', time: '09:00' },
  { id: 2, name: 'Group B', contentId: null, subject: '', preheader: '', fromName: sender.name, sizePercent: null, date: '', time: '09:00' },
])

function addGroup() {
  if (groups.value.length >= MAX_GROUPS) return
  groups.value.push(blankGroup(GROUP_LETTERS[groups.value.length] ?? String(groups.value.length + 1)))
}
function duplicateGroup(index: number) {
  if (groups.value.length >= MAX_GROUPS) return
  const source = groups.value[index]
  if (!source) return
  groups.value.splice(index + 1, 0, { ...source, id: nextGroupId++, name: `${source.name} (copy)` })
}
function removeGroup(index: number) {
  if (groups.value.length <= 2) return
  groups.value.splice(index, 1)
}

const allocatedPercent = computed(() => groups.value.reduce((sum, g) => sum + (g.sizePercent ?? 0), 0))
const overAllocated = computed(() => allocatedPercent.value > 100)
const winnerPercent = computed(() => Math.max(0, 100 - allocatedPercent.value))

const preSendCalc = ref(false)

// Send test — mock: shows a toast instead of dispatching mail.
const testEmails = ref<string[]>([])
const testListIds = ref<number[]>([])
const canSendTest = computed(() => testEmails.value.length > 0 || testListIds.value.length > 0)
function sendTest() {
  if (!canSendTest.value) return
  toast.success('Test email sent for every split group')
}

// ── Validity ──────────────────────────────────────────────────────────────────
// One list of what is missing, for the steps and both final buttons (src/marketing/campaignRules.ts).
// A function, not only a computed: a date can pass while the page is open.
const findGaps = (action: 'send_now' | 'scheduled') =>
  abCampaignGaps({ ...buildInput(action), splitGroups: groups.value.map(g => ({ ...g, contentId: contentOf(g) })) }, reach.value, new Date())
const sendGaps = computed(() => findGaps('send_now'))
const scheduleGaps = computed(() => findGaps('scheduled'))
const stepValid = computed(() => !scheduleGaps.value.some(g => g.step === step.value))
const stepHint = computed(() => (step.value === totalSteps ? scheduleGaps.value[0] : scheduleGaps.value.find(g => g.step === step.value))?.message)
const groupDateErrors = (group: AbSplitGroup) =>
  (group.date && isPastSend(group.date, group.time, new Date()) ? ['Pick a date and time that haven’t passed yet'] : [])

// ── Persistence ───────────────────────────────────────────────────────────────
function buildInput(finalizeMethod: 'send_now' | 'scheduled' | null = null): CampaignDraftInput {
  const first = groups.value[0]
  const earliest = firstToSend(groups.value)

  return {
    kind: 'ab_email',
    name: name.value,
    subject: first?.subject ?? '',
    preheader: first?.preheader ?? '',
    tag: tag.value ?? '',
    ...describe(),
    audienceListIds: [...audienceListIds.value],
    audienceSegmentIds: [...audienceSegmentIds.value],
    audienceTableIds: [],
    brand: brand.value,
    senderName: first?.fromName ?? '',
    senderEmail: fromEmail.value,
    replyTo: replyTo.value,
    language: language.value,
    address: address.value,
    suppressListIds: [...suppressListIds.value],
    suppressJourneyIds: [...suppressJourneyIds.value],
    suppressSegmentIds: [...suppressSegmentIds.value],
    suppressSecureListIds: [...suppressSecureListIds.value],
    contentId: first?.contentId ?? null,
    showPreviewLink: showPreviewLink.value,
    dynamicPreview: false,
    spamCheckResult: null,
    scheduleType: finalizeMethod === 'send_now' ? 'now' : 'scheduled',
    scheduleMethod: finalizeMethod === 'send_now' ? 'send_now' : 'tzo',
    scheduleDate: earliest?.date ?? null,
    scheduleTime: earliest?.time ?? null,
    timezone: 'America/New_York',
    optimizations: { sto: false, tzo: false, cto: false, preSend: preSendCalc.value },
    winningCriteria: winningCriteria.value ?? undefined,
    splitGroups: groups.value.map(g => ({ ...g })),
  }
}

const savedSnapshot = ref('')
const draftSavedChip = ref(false)
function captureFormSnapshot() { savedSnapshot.value = JSON.stringify(buildInput()) }
const isDirty = computed(() => savedSnapshot.value !== '' && JSON.stringify(buildInput()) !== savedSnapshot.value)
const {
  confirmLeave,
  allowNextLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Leave A/B campaign wizard?',
  message: 'You have unsaved changes. Leaving now will discard them.',
  beforeUnload: true,
})

/** False when the campaign has started sending meanwhile: it stays as it went out, and its report opens. */
function saveProgress(finalize: 'send_now' | 'scheduled' | null = null): boolean {
  if (finalize === null && !isDirty.value) return true
  const input = buildInput(finalize)
  // Also when another tab deleted it meanwhile.
  if (draftId.value == null || !store.getCampaign(draftId.value)) {
    draftId.value = store.createCampaign(input, finalize !== null)
  } else if (!store.updateCampaignDraft(draftId.value, input, finalize !== null)) {
    allowNextLeave()
    toast.error('Your changes weren’t saved.', { title: 'This campaign has already started sending' })
    void router.replace({ name: 'CampaignReport', params: { accountId: accountId.value, id: String(draftId.value) } })
    return false
  }
  captureFormSnapshot()
  draftSavedChip.value = true
  return true
}

const { step, maxStep, goTo: goToStep, prev: prevStep, unlockAll } = useWizardSteps(totalSteps, {
  canAdvance: () => stepValid.value,
  onNavigate: () => {
    if (!saveProgress()) return
    // The address names the draft, so a refresh comes back to it.
    if (draftId.value != null && Number(route.query.id) !== draftId.value) {
      void router.replace({ query: { ...route.query, id: String(draftId.value) } })
    }
  },
})

/** To the page that makes what is missing here. The campaign waits in the list, as a draft. */
function leaveToMake(name: string) {
  if (!saveProgress()) return
  allowNextLeave()
  router.push({ name, params: { accountId: accountId.value } })
}

function saveDraft() {
  if (!saveProgress(null)) return
  allowNextLeave()
  if (draftSavedChip.value) toast.success(wasScheduled.value ? 'Draft saved. It won’t send until you schedule it again.' : 'Draft saved')
  router.push(campaignsRoute.value)
}

// ── Finalize ──────────────────────────────────────────────────────────────────
const confirmAction = ref<'send_now' | 'scheduled' | null>(null)
const confirmOpen = computed({
  get: () => confirmAction.value !== null,
  set: (open: boolean) => { if (!open) confirmAction.value = null },
})
const confirmTitle = computed(() => (confirmAction.value === 'send_now' ? 'Send A/B campaign now' : 'Schedule A/B campaign'))
const confirmMessage = computed(() => {
  const audience = reachText(reach.value)
  return confirmAction.value === 'send_now'
    ? `"${name.value}" will start sending its ${groups.value.length} split groups to ${audience} immediately.`
    : `"${name.value}" will send each split group at its selected date and time to ${audience}.`
})
const confirmConsequences = computed(() => [
  `${allocatedPercent.value}% of the audience is allocated across ${groups.value.length} groups`,
  `The remaining ${winnerPercent.value}% receives the winning variant`,
])

/** True, and says why, when something is missing now. */
function refuseIncomplete(action: 'send_now' | 'scheduled'): boolean {
  const missing = findGaps(action)[0]
  if (missing) toast.error(missing.message, { title: 'This campaign can’t go out yet' })
  return !!missing
}
function requestFinalize(action: 'send_now' | 'scheduled') {
  if (!refuseIncomplete(action)) confirmAction.value = action
}
function finalizeCampaign() {
  const action = confirmAction.value
  if (!action || refuseIncomplete(action)) return
  if (!saveProgress(action)) return
  allowNextLeave()
  toast.success(action === 'send_now' ? 'A/B campaign is sending' : 'A/B campaign scheduled')
  router.push(campaignsRoute.value)
}

// ── Edit hydration ────────────────────────────────────────────────────────────
const wasScheduled = ref(false)
/** Its time came while this page was open. */
const hasStarted = computed(() => draftId.value !== null && !isEditable(store.getCampaign(draftId.value)?.status ?? 'Draft'))

function hydrateFrom(campaign: Campaign) {
  draftId.value = campaign.id
  wasScheduled.value = isWaiting(campaign.status)
  const c = campaign.config
  if (!c) {
    name.value = campaign.name
    const audience = sourceIdsNamed(campaign.listName)
    audienceListIds.value = audience.listIds
    audienceSegmentIds.value = audience.segmentIds
    return
  }
  name.value = c.name
  fromEmail.value = c.senderEmail
  replyTo.value = c.replyTo
  brand.value = c.brand
  audienceListIds.value = stillThere(c.audienceListIds, listItems.value)
  audienceSegmentIds.value = stillThere(c.audienceSegmentIds, segmentItems.value)
  suppressListIds.value = stillThere(c.suppressListIds, listItems.value)
  suppressSecureListIds.value = stillThere(c.suppressSecureListIds, secureListItems.value)
  suppressSegmentIds.value = stillThere(c.suppressSegmentIds, segmentItems.value)
  suppressJourneyIds.value = stillThere(c.suppressJourneyIds, journeyItems.value)
  tag.value = c.tag || null
  address.value = c.address
  language.value = c.language
  showPreviewLink.value = c.showPreviewLink
  preSendCalc.value = c.optimizations.preSend
  winningCriteria.value = c.winningCriteria ?? null
  if (c.splitGroups?.length) {
    groups.value = c.splitGroups.map(g => ({ ...g }))
    nextGroupId = Math.max(...groups.value.map(g => g.id)) + 1
  }
}

const editingExisting = ref(false)

onMounted(() => {
  const idParam = route.query.id ?? route.params.id
  const existing = idParam ? store.getCampaign(Number(idParam)) : undefined
  if (existing) {
    if (existing.config && existing.config.kind !== 'ab_email') {
      void router.replace({ name: 'CreateEmailCampaign', params: { accountId: accountId.value }, query: route.query })
      return
    }
    if (!isEditable(existing.status)) {
      void router.replace({ name: 'CampaignReport', params: { accountId: accountId.value, id: String(existing.id) } })
      return
    }
    hydrateFrom(existing)
    editingExisting.value = true
    unlockAll()
  }
  captureFormSnapshot()
})

// "New" for the whole creation session — autosaving a draft mid-wizard must not
// flip the header to "Edit" (that only happens when re-entering from the index).
const pageTitle = computed(() => (editingExisting.value ? 'Edit A/B email campaign' : 'New A/B email campaign'))
</script>

<template>
  <MpWizardShell
    :title="pageTitle"
    :steps="stepTitles"
    :current="step"
    :max-step="maxStep"
    :clickable="maxStep > 1"
    :back-to="campaignsRoute"
    measure="md"
    :hint="stepValid ? undefined : stepHint"
    @select="goToStep"
    @back="prevStep"
  >
    <template #actions>
      <v-chip v-if="draftSavedChip && !isDirty" size="small" variant="tonal" color="success" class="font-weight-medium">Draft saved</v-chip>
      <v-btn variant="text" class="text-none text-medium-emphasis" @click="saveDraft">Save &amp; exit</v-btn>
    </template>

    <div class="d-flex flex-column ga-6">
        <MpAlert v-if="hasStarted && !draftSavedChip" tone="warning">
          This campaign has started sending, so your changes can’t be saved.
        </MpAlert>
        <MpAlert v-else-if="wasScheduled && !draftSavedChip" tone="info" live="off">
          This campaign is scheduled. If you change it, it becomes a draft and won’t send until you schedule it again.
        </MpAlert>

        <!-- Step 1: Campaign information + Contacts -->
        <MpWizardStepCard v-if="step === 1" title="Campaign information" description="Name the test and set the sender emails shared by every split group.">
          <MpFormGrid :cols="2">
            <v-text-field
              v-model="name"
              class="mp-form-grid__full"
              label="Campaign name *"
              placeholder="e.g. Subject line test — spring sale"
              hint="Internal name, not shown to recipients. Emojis are not supported."
              persistent-hint
            />
            <v-text-field v-model="fromEmail" label="From email *" type="email" />
            <v-text-field v-model="replyTo" label="Reply to *" type="email" />

            <MpFormSection title="Contacts" description="Choose who receives this campaign — at least one list or segment." />
            <v-select v-model="brand" class="mp-form-grid__full" label="Brand" :items="sender.brands" />
            <v-select v-model="audienceListIds" :items="listItems" :label="`Select lists (${audienceListIds.length})`" multiple chips closable-chips @update:model-value="onAudienceListsChanged" />
            <v-select v-model="audienceSegmentIds" :items="segmentItems" :label="`Select segments (${audienceSegmentIds.length})`" multiple chips closable-chips />
            <MpAlert v-if="noSources && audienceCount === 0" tone="info" live="off" class="mp-form-grid__full" title="You have no lists or segments yet">
              Put the people you write to in a list first. This campaign waits for you as a draft.
              <template #actions>
                <v-btn variant="text" class="text-none" append-icon="arrow-right" @click="leaveToMake('CreateList')">Create a list</v-btn>
              </template>
            </MpAlert>
            <v-alert v-else-if="audienceCount === 0" type="info" variant="tonal" density="compact" rounded="lg" class="mp-form-grid__full text-body-2">
              Select at least one list or segment.
            </v-alert>
            <v-alert v-else-if="zeroContactAudience" type="warning" variant="tonal" density="compact" rounded="lg" class="mp-form-grid__full text-body-2">
              Nobody would receive this campaign: the selected sources have 0 contacts, or are suppressed below.
            </v-alert>
            <v-alert v-else type="success" variant="tonal" density="compact" rounded="lg" class="mp-form-grid__full text-body-2" icon="user-check">
              {{ sentence(reachText(reach)) }} across {{ reach.sources }} source{{ reach.sources === 1 ? '' : 's' }}.
            </v-alert>

            <MpFormSection title="Suppress contacts" description="Contacts in these sources will not receive any split group." />
            <v-select v-model="suppressListIds" :items="listItems" :label="`Suppress lists (${suppressListIds.length})`" multiple chips closable-chips />
            <v-select v-model="suppressSecureListIds" :items="secureListItems" :label="`Suppress secure lists (${suppressSecureListIds.length})`" multiple chips closable-chips />
            <v-select v-model="suppressSegmentIds" :items="segmentItems" :label="`Suppress segments (${suppressSegmentIds.length})`" multiple chips closable-chips />
            <v-select v-model="suppressJourneyIds" :items="journeyItems" :label="`Suppress journeys (${suppressJourneyIds.length})`" multiple chips closable-chips />

            <MpFormSection title="Delivery details" />
            <v-combobox v-model="tag" label="Campaign tags" :items="tagOptions" clearable />
            <v-select v-model="language" label="Language" :items="LANGUAGES" />
            <v-text-field v-model="address" class="mp-form-grid__full" label="Address *" />
            <v-switch
              v-model="showPreviewLink"
              class="mp-form-grid__full"
              label="Show email preview link"
              hint='Adds "Having trouble viewing this email?" to the top of every variant.'
              persistent-hint
            />
          </MpFormGrid>
        </MpWizardStepCard>

        <!-- Step 2: Split groups -->
        <template v-if="step === 2">
          <MpWizardStepCard title="Split groups" description="Define two or more variants. The percentage you don't allocate goes to the winner group automatically.">
            <MpFormGrid>
              <v-select
                v-model="winningCriteria"
                label="Winning criteria *"
                :items="WINNING_CRITERIA"
                :hint="criteriaDescription"
                persistent-hint
              />
            </MpFormGrid>

            <MpAlert v-if="!contentOptions.length" tone="info" live="off" class="mt-6" title="You have no email content yet">
              Write the emails you want to test first, then choose one for each group. This campaign waits for you as a draft.
              <template #actions>
                <v-btn variant="text" class="text-none" append-icon="arrow-right" @click="leaveToMake('ContentTemplates')">Create email content</v-btn>
              </template>
            </MpAlert>

            <div class="d-flex align-center mt-6 mb-3">
              <h3 class="text-subtitle-1 font-weight-bold mb-0">Groups</h3>
              <v-spacer />
              <v-btn
                variant="text"
                class="text-none"
                prepend-icon="plus"
                :disabled="groups.length >= MAX_GROUPS"
                @click="addGroup"
              >
                Add group
              </v-btn>
            </div>

            <div class="d-flex flex-column ga-4">
              <v-card v-for="(group, index) in groups" :key="group.id" variant="flat" border rounded="lg" class="pa-5">
                <div class="d-flex align-center mb-4">
                  <v-chip size="small" variant="tonal" color="primary" class="font-weight-bold">{{ group.name }}</v-chip>
                  <v-chip v-if="splitGroupComplete({ ...group, contentId: contentOf(group) })" size="small" variant="tonal" color="success" prepend-icon="check" class="ml-2">Complete</v-chip>
                  <v-spacer />
                  <v-btn icon="copy" size="small" variant="text" :disabled="groups.length >= MAX_GROUPS" :aria-label="`Duplicate ${group.name}`" @click="duplicateGroup(index)" />
                  <v-btn icon="trash-2" size="small" variant="text" :disabled="groups.length <= 2" :aria-label="`Delete ${group.name}`" @click="removeGroup(index)" />
                </div>
                <MpFormGrid :cols="2">
                  <v-text-field v-model="group.name" label="Name *" />
                  <v-autocomplete
                    :model-value="contentOf(group)"
                    :items="contentOptions"
                    label="Content name *"
                    :error-messages="group.contentId !== null && contentOf(group) === null ? 'The content chosen before is no longer available. Choose another.' : []"
                    @update:model-value="group.contentId = $event"
                  />
                  <v-text-field v-model="group.subject" label="Subject *" />
                  <v-text-field v-model="group.preheader" label="Pre-header" />
                  <v-text-field v-model="group.fromName" label="From name *" />
                  <v-text-field
                    v-model.number="group.sizePercent"
                    label="Size (%) *"
                    type="number"
                    min="1"
                    max="100"
                    suffix="%"
                  />
                  <v-text-field v-model="group.date" label="Select date *" type="date" :error-messages="groupDateErrors(group)" />
                  <v-text-field v-model="group.time" label="Select time *" type="time" />
                </MpFormGrid>
              </v-card>
            </div>

            <v-alert
              :type="overAllocated ? 'error' : 'info'"
              variant="tonal"
              density="compact"
              rounded="lg"
              class="text-body-2 mt-4"
            >
              <template v-if="overAllocated">
                Split groups total {{ allocatedPercent }}% — the sum of allocations cannot exceed 100%.
              </template>
              <template v-else>
                {{ allocatedPercent }}% allocated across {{ groups.length }} groups · the remaining {{ winnerPercent }}% receives the winning variant.
              </template>
            </v-alert>
          </MpWizardStepCard>

          <MpWizardStepCard title="Send test email" description="Send every variant to yourself or teammates first — up to 10 addresses, or lists totalling 20 contacts." :heading-level="3">
            <MpFormGrid :cols="2">
              <v-combobox v-model="testEmails" label="Enter email" multiple chips closable-chips hint="Press Enter after each address" persistent-hint />
              <v-select v-model="testListIds" :items="listItems" :label="`Select list (${testListIds.length})`" multiple chips closable-chips />
              <div class="mp-form-grid__full">
                <v-btn variant="outlined" class="text-none" prepend-icon="send" :disabled="!canSendTest" @click="sendTest">Send test</v-btn>
              </div>

              <MpFormSection title="Pre-send calculation" />
              <v-switch
                v-model="preSendCalc"
                class="mp-form-grid__full"
                label="Pre-send calculation"
                hint="Starts calculating the audience 3 hours ahead of the send time so large campaigns are not delayed."
                persistent-hint
              />
            </MpFormGrid>
          </MpWizardStepCard>
        </template>
    </div>

    <template #footer>
      <v-btn v-if="step < totalSteps" color="primary" variant="flat" class="text-none" append-icon="arrow-right" :disabled="!stepValid" @click="goToStep(2)">
        Continue
      </v-btn>
      <template v-else>
        <v-btn variant="outlined" class="text-none" @click="saveDraft">Save draft</v-btn>
        <v-btn variant="outlined" class="text-none" :disabled="sendGaps.length > 0" @click="requestFinalize('send_now')">Send now</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="calendar-clock" :disabled="scheduleGaps.length > 0" @click="requestFinalize('scheduled')">
          Schedule campaign
        </v-btn>
      </template>
    </template>
  </MpWizardShell>

  <MpConfirmDialog
    v-model="confirmOpen"
    :title="confirmTitle"
    :message="confirmMessage"
    :confirm-label="confirmAction === 'send_now' ? 'Send now' : 'Schedule'"
    :consequences="confirmConsequences"
    @confirm="finalizeCampaign"
  />

  <MpConfirmDialog
    v-model="confirmLeave"
    danger
    :title="leaveTitle"
    :message="leaveMessage"
    :confirm-label="leaveConfirmLabel"
    @confirm="discardAndLeave"
  />
</template>
