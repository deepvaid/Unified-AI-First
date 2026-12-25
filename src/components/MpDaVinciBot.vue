<script setup lang="ts">
import { useUserProfile } from '@/stores/useUserProfile'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'

import DvWidgetDraftCard from './copilot/DvWidgetDraftCard.vue'
import MpMenuItem from './MpMenuItem.vue'
import DvHistoryDrawer from './copilot/DvHistoryDrawer.vue'
import DvToastStack from './copilot/DvToastStack.vue'
import DvIntentCardList from './copilot/voice/DvIntentCardList.vue'
import DvCampaignOnboardingCard from './copilot/DvCampaignOnboardingCard.vue'
import DvSetupOnboardingCard from './copilot/DvSetupOnboardingCard.vue'
import DvLandingHero from './copilot/DvLandingHero.vue'
import DvOrbitOrb from './copilot/voice/DvOrbitOrb.vue'
import DvOrbitVoiceSurface from './copilot/voice/DvOrbitVoiceSurface.vue'
import DvToolSteps, { type DvToolStep } from './copilot/DvToolSteps.vue'
import DvCatalogContextBar from './copilot/DvCatalogContextBar.vue'
import DvCatalogDraftCard from './copilot/DvCatalogDraftCard.vue'
import DvCatalogGateCard from './copilot/DvCatalogGateCard.vue'
import DvInsightCard from './copilot/DvInsightCard.vue'
import PlgTalkToSalesDialog from './plg/PlgTalkToSalesDialog.vue'
import MpConfirmDialog from './MpConfirmDialog.vue'
import MpListRow from './MpListRow.vue'
import type { OrbitState } from './copilot/voice/orbit'
import {
  useCopilotStore,
  type CatalogDraftProps,
  type CatalogGateProps,
  type CatalogNoticeProps,
  type ChatComponent,
  type ChatMessage,
  type AddedWidgetRef,
  type CampaignOnboardingProps,
  type DraftSetProps,
  type IntentCardsProps,
  type SetupOnboardingProps,
  type ThreadHome,
} from '@/stores/useCopilot'
import { useCatalogCopilotStore, type CatalogApplyResult, type CatalogContext } from '@/stores/useCatalogCopilot'
import {
  SIMULATED_TIMEOUT_RE,
  type CatalogDraft,
  type CatalogFieldKey,
  type CatalogGenErrorCode,
  type CatalogGenFailure,
  type CatalogGenSuccess,
} from '@/composables/useCatalogGenerator'
import type { CatalogGateAction } from '@/composables/catalogCopilotConfig'
import { promptLengthBucket } from '@/composables/useCatalogCopilotAnalytics'
import { useDashboardsStore } from '@/stores/useDashboards'
import { geminiHistory, makeId, repliesLive } from '@/davinci/conversation'
import { asksForNewProduct, isAside } from '@/davinci/promptRouting'
import { draftFollowUps, landingPrompts, revenueFollowUps, type Suggestion } from '@/davinci/followUps'
import {
  draftCountLabel,
  useDaVinciResponder,
  type DvAssistantTurn,
  type DvReplyLane,
  type DvFlowResponse,
} from '@/composables/useDaVinciResponder'
import type { DashboardWidgetDraft } from '@/stores/dashboards/types'
import { useDaVinciHistory } from '@/composables/useDaVinciHistory'
import { useDaVinciToasts } from '@/composables/useDaVinciToasts'
import { useKeptFocus } from '@/composables/useKeptFocus'
import { useDaVinciCampaignOnboarding } from '@/composables/useDaVinciCampaignOnboarding'
import { setupHandoffFollowText, useDaVinciSetupOnboarding } from '@/composables/useDaVinciSetupOnboarding'
import { trackDaVinciOnboardingEvent } from '@/composables/useDaVinciOnboardingAnalytics'
import type { DvCardDescriptor } from '@/composables/useDaVinciIntents'
import { useDaVinciVoice, VoiceError } from '@/composables/useDaVinciVoice'
import { isStartedCampaignStage, useDaVinciOnboardingStore } from '@/stores/useDaVinciOnboarding'
import { isStartedSetupStage, useDaVinciSetupStore } from '@/stores/useDaVinciSetup'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { readStored, writeStored } from '@/utils/browserStorage'

interface MpDaVinciBotProps {
  initialChatMode?: boolean
  initialMessages?: ChatMessage[]
  subtitle?: string
  headerless?: boolean
  /**
   * Whether the surface is on screen. The drawer hides without unmounting, so its host says when.
   * A hidden surface takes no queued prompts, resume messages or setup congratulations and shows no
   * toasts — another instance of the same thread (the full-page copilot) owns them.
   */
  visible?: boolean
}

// Greeting follows the signed-in profile (a trial owner without a name is greeted as "there").
const profile = useUserProfile()
const props = withDefaults(defineProps<MpDaVinciBotProps>(), {
  initialChatMode: false,
  initialMessages: () => [],
  subtitle: 'Intelligent AI assistant',
  headerless: false,
  visible: true,
})

const emit = defineEmits<{
  close: []
  expand: []
}>()

const route = useRoute()
const router = useRouter()
const dashboardsStore = useDashboardsStore()
const { pushToast } = useDaVinciToasts()
// One reply path shared with the full-page experience: flows → lane → reply.
const responder = useDaVinciResponder()
const { intents, routeContext } = responder
const campaignOnboarding = useDaVinciCampaignOnboarding()
const setupOnboarding = useDaVinciSetupOnboarding()
const voice = useDaVinciVoice()
const copilot = useCopilotStore()
const catalog = useCatalogCopilotStore()
const onboarding = useDaVinciOnboardingStore()
const setupStore = useDaVinciSetupStore()
const setupGuide = useOnboardingStore()

// The conversation lives in the copilot store so it survives navigation, drawer
// close/reopen, and is shared by the drawer / full-width / full-page surfaces.
const { messages, chatMode, conversationId: currentConversationId } = storeToRefs(copilot)

// Legacy hydration path (DaVinciCopilot cold deep links): seed the store only
// when it holds no live conversation.
if (props.initialMessages.length && messages.value.length === 0) {
  messages.value = [...props.initialMessages]
  chatMode.value = true
}
if (props.initialChatMode) chatMode.value = true

/** Set as the surface goes. Declared first: a line waiting to be said is taken up while this component is still being set up. */
let unmounted = false

const inputText = ref('')
const isTyping = ref(false)
const generatingStatus = ref('')
/** What is being made, for the words on the placeholder. */
const generatingLane = ref<DvReplyLane | null>(null)
const bodyEl = ref<HTMLElement | null>(null)
const historyOpen = ref(false)

// ── Generation lifecycle: live tool steps, stop, queued follow-ups ─────────
/** Bumped on every new generation and on stop — stale callbacks check it and bail. */
let generationSeq = 0
let geminiAbort: AbortController | null = null
const liveSteps = ref<DvToolStep[]>([])
const queuedPrompts = ref<Array<{ text: string; turnId: string }>>([])

// Which account and dashboard this conversation works on (shared with the draft cards).
const { accountId: targetAccountId, dashboard: targetDashboard } = responder.target

// A hand-off link (`?source=davinci`) restores a session the merchant actually started — and never
// creates one: it used to `begin()` a campaign session out of nothing, after which every message in
// the drawer was taken as that campaign's objective.
if (route.query.source === 'davinci' && targetAccountId.value) {
  const setupSession = setupStore.peek(targetAccountId.value)
  const campaignSession = onboarding.peek(targetAccountId.value)
  if (setupSession && isStartedSetupStage(setupSession.stage)) {
    setupStore.begin(targetAccountId.value)
    copilot.open()
    if (!copilot.resumeMessage && messages.value.length === 0) {
      copilot.queueResume(setupHandoffFollowText(setupGuide.taskById(setupSession.currentTaskId)))
    }
  } else if (campaignSession && isStartedCampaignStage(campaignSession.stage)) {
    onboarding.begin(targetAccountId.value)
    copilot.beginOnboarding(targetAccountId.value)
    copilot.open()
    if (!copilot.resumeMessage && messages.value.length === 0) {
      copilot.queueResume(
        'Welcome back. Your Da Vinci campaign checkpoint is restored. This draft is still editable, and nothing has been sent.',
      )
    }
  }
}

// Cold load / account switch anywhere mid-onboarding: silently adopt a STARTED persisted setup
// session for the current account so typed messages keep routing through the guided flow (no
// drawer open, no resume message). A session that never got past the welcome screen is left alone.
watch(
  targetAccountId,
  (accountId) => {
    if (!accountId || setupStore.activeAccountId === accountId) return
    const setupSession = setupStore.peek(accountId)
    if (setupSession && isStartedSetupStage(setupSession.stage)) setupStore.begin(accountId)
  },
  { immediate: true },
)

/** The guided setup flow only answers for the account it belongs to, once it has started. */
const setupFlowActive = computed(() => setupStore.isEngagedFor(targetAccountId.value))

const headerStatus = computed(() => {
  // The context bar names the mode; the header only reports work in progress.
  if (catalog.context && isTyping.value) return generatingStatus.value || 'Drafting…'
  if (!chatMode.value) return props.subtitle
  if (isTyping.value) return generatingStatus.value || 'Drafting widgets…'
  return 'Intelligent AI assistant'
})

/**
 * Pills under the composer: follow-ups derived from the last result, each checked against the router.
 * A catalog reply (or any reply without a draft or a chart) gets none — the pills are analytics
 * follow-ups and would be non sequiturs there.
 */
const suggestionPills = computed<Suggestion[]>(() => {
  const last = [...messages.value].reverse().find((m) => m.role === 'assistant')
  if (!last) return []
  const set = last.componentData?.find((c) => c.type === 'widgetDraftSet')?.props as DraftSetProps | undefined
  if (set?.drafts[0]) return draftFollowUps(set.drafts[0], routeContext.value)
  const cards = (last.componentData?.find((c) => c.type === 'intentCards')?.props as IntentCardsProps | undefined)?.cards
  if (cards?.some((card) => card.type === 'chart')) return revenueFollowUps(routeContext.value)
  return []
})

const landingSuggestions = computed(() => landingPrompts(routeContext.value))

/** Smooth while a conversation grows; instant when arriving at one (opening, restoring, back from voice). */
function scrollToBottom(smooth = true) {
  nextTick(() => {
    if (bodyEl.value) {
      bodyEl.value.scrollTo({ top: bodyEl.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
    }
  })
}

/**
 * Brings the newest message into view from its start: at the very bottom, a tall card had pushed the answer's own
 * sentence off a phone's screen. A short message still ends up at the bottom, where the browser stops the scroll.
 */
function scrollToAnswer(smooth = true) {
  nextTick(() => {
    const body = bodyEl.value
    const last = [...(body?.querySelectorAll<HTMLElement>('.dv-msg-user, .dv-msg-bot') ?? [])].pop()
    if (!body || !last) return
    const inset = parseFloat(getComputedStyle(body).paddingTop) || 0
    const top = last.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - inset
    body.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
  })
}

// ─── Voice dictation + TTS + text↔voice mode (drawer surface) ──────────
const ttsEnabled = ref(readStored('davinci-drawer-tts') === '1')

// Text is always the default experience — voice mode is an explicit per-session opt-in
const uiMode = ref<'text' | 'voice'>('text')
const isVoiceMode = computed(() => uiMode.value === 'voice')

// The flush DaVinciCopilot page and the drawer can be mounted simultaneously —
// distinct mic owner tokens keep the engine's last-claim-wins arbitration sane.
const voiceOwner = computed(() => (props.headerless ? 'copilot-page' : 'drawer'))

// The drawer hides without unmounting (v-navigation-drawer just translates it
// off-canvas) — its host passes `visible` as the signal for pause/cleanup.
const surfaceVisible = computed(() => props.headerless || props.visible)

// Feature surfaces can queue a prompt (copilot.openWithPrompt) — run it as soon
// as this surface is visible so the panel never opens blank. One that was waiting
// before this mounted runs once everything below is set up, not in the middle of it.
function runPendingPrompt() {
  if (!surfaceVisible.value || !copilot.pendingPrompt) return
  const seeded = copilot.consumePendingPrompt()
  if (seeded) processQuery(seeded)
}
watch([surfaceVisible, () => copilot.pendingPrompt], runPendingPrompt)
onMounted(runPendingPrompt)

watch(
  [surfaceVisible, () => copilot.resumeMessage],
  ([visible, resumeMessage]) => {
    if (!visible || !resumeMessage) return
    const text = copilot.consumeResume()
    if (!text) return
    messages.value.push({ id: makeId('a'), role: 'assistant', text })
    chatMode.value = true
    if (targetAccountId.value) {
      trackDaVinciOnboardingEvent('onboarding_resumed', targetAccountId.value, {
        stage: onboarding.activeSession?.stage ?? 'unknown',
      })
    }
    scrollToBottom()
    maybeSpeak(text)
  },
  { immediate: true },
)

// Voice in → voice out (assistant convention): a mic-dictated query gets a
// spoken reply even in text mode. Typed queries stay silent unless the
// persisted "Read replies aloud" toggle is on. Voice mode always speaks.
const lastInputWasVoice = ref(false)
// Read-aloud can be on because of the menu toggle OR because the full-page voice onboarding switched it
// on (copilot.readAloud) — the menu must show, and be able to turn off, either.
const readAloudOn = computed(() => ttsEnabled.value || copilot.readAloud)
const speakReplies = computed(() => isVoiceMode.value || readAloudOn.value || lastInputWasVoice.value)

const isDictating = computed(
  () => voice.state.value === 'listening' && voice.owner.value === voiceOwner.value,
)

function stopVoiceActivity() {
  if (voice.owner.value === voiceOwner.value) voice.abortListening()
  voice.cancelSpeech()
  voice.setThinking(false)
  resetOrbit()
}

// ─── Orbit voice surface — drawer-local UI state machine ───────────────
const orbitError = ref(false) // dictation resolved silent (didn't catch that)
/** What the voice surface heads an error with; empty for "Didn't catch that". */
const orbitErrorTitle = ref('')
const orbitErrorMessage = ref('It was a bit noisy. Try again, or type your request instead.')
// Persistent voice-failure notice for TEXT mode (voice mode surfaces orbitErrorMessage).
// Replaces the old transient toasts so denial recovery stays visible and instructional.
const voiceNotice = ref('')
const orbitPaused = ref(false) // user stopped the mic without speaking
const orbitLastRequest = ref('') // echo pill while thinking
const orbitResponse = ref<{ draft: DashboardWidgetDraft | null; caption: string; note?: string | null; messageId?: string } | null>(null)
const orbitAdded = ref<AddedWidgetRef | null>(null)
/** The message behind the answer on the voice surface: its cards and quick replies show there too. */
const orbitMessage = computed(() => messages.value.find((message) => message.id === orbitResponse.value?.messageId) ?? null)
const orbitChips = computed(() => {
  const replies = orbitMessage.value && quickRepliesLive(orbitMessage.value) ? getIntentCardsProps(orbitMessage.value)?.quickReplies : undefined
  return replies?.length ? replies.map((reply) => reply.value) : suggestionPills.value.map((pill) => pill.text)
})
let orbitCancelRequested = false

// Deferred reply timers (the "thinking" delay) — tracked so they're cleared on
// unmount / hide; otherwise a late callback can speak a reply after you've left.
const pendingTimers: ReturnType<typeof setTimeout>[] = []
function clearPendingTimers() {
  pendingTimers.forEach((id) => clearTimeout(id))
  pendingTimers.length = 0
}

const orbitState = computed<OrbitState>(() => {
  if (isDictating.value) return 'listening'
  if (voice.state.value === 'thinking' || isTyping.value) return 'thinking'
  if (orbitError.value) return 'error'
  if (orbitPaused.value) return 'paused'
  if (orbitAdded.value) return 'added'
  if (orbitResponse.value) return 'responding'
  return 'ready'
})


function resetOrbit() {
  orbitError.value = false
  orbitErrorMessage.value = 'It was a bit noisy. Try again, or type your request instead.'
  orbitPaused.value = false
  orbitLastRequest.value = ''
  orbitResponse.value = null
  orbitAdded.value = null
  orbitCancelRequested = false
}

/** Footer ghost ✕ while listening — discard the capture, back to ready. */
function orbitCancelListening() {
  orbitCancelRequested = true
  voice.abortListening()
}

function orbitTryAgain() {
  orbitError.value = false
  void toggleMic()
}

function onOrbitWidgetSaved(payload: AddedWidgetRef) {
  // The same draft shows in the transcript when the merchant switches to text mode.
  if (orbitResponse.value?.messageId) copilot.markDraftAdded(orbitResponse.value.messageId, 0, payload)
  orbitAdded.value = payload
}

function orbitUndo() {
  const added = orbitAdded.value
  if (!added) return
  dashboardsStore.removeWidget(added.accountId, added.dashboardId, added.widgetId)
  orbitAdded.value = null
  pushToast({ title: 'Widget removed', sub: added.title })
}

// Here and below: the page first, then close. Closing takes `source=davinci` off the address (App.vue),
// which would cancel a navigation still under way.
async function orbitOpenDashboard() {
  const added = orbitAdded.value
  if (!added) return
  await router.push({ name: 'DashboardDetail', params: { accountId: added.accountId, dashboardId: added.dashboardId } })
  emit('close')
}

function orbitAddAnother() {
  orbitAdded.value = null
  orbitResponse.value = null
  void toggleMic()
}

function setUiMode(mode: 'text' | 'voice') {
  if (mode === uiMode.value) return
  if (mode === 'voice' && !voice.sttSupported) return
  uiMode.value = mode
  if (mode === 'text') stopVoiceActivity()
  else {
    resetOrbit()
    voice.setMuted(false) // asked to talk: voice turned off on the voice page would have left it silent here
  }
  // The parts of the panel are swapped: the keyboard goes to the one that took their place.
  void nextTick(() => {
    if (!document.activeElement || document.activeElement === document.body) focusFirst()
  })
}

function toggleTts() {
  const next = !readAloudOn.value
  ttsEnabled.value = next
  writeStored('davinci-drawer-tts', next ? '1' : '0')
  if (next) voice.setMuted(false) // the same switch as the voice page's
  else copilot.setReadAloud(false)
  if (!next && !isVoiceMode.value) voice.cancelSpeech()
}

// Manual tap-to-talk. Future: auto-relisten loop after TTS ends (deliberate
// non-goal for now — surprise always-open mics are an anti-pattern).
async function toggleMic() {
  voice.unlockSpeech() // prime TTS within the tap (Safari/iOS autoplay)
  if (isDictating.value) {
    // Orbit: stopping the mic before any speech lands = paused, not error
    if (isVoiceMode.value && !voice.interimTranscript.value) orbitPaused.value = true
    voice.stopListening()
    return
  }
  // A fresh capture clears any prior Orbit outcome, and what went wrong with the last one
  voiceNotice.value = ''
  orbitErrorTitle.value = ''
  orbitError.value = false
  orbitPaused.value = false
  orbitResponse.value = null
  orbitAdded.value = null
  orbitCancelRequested = false
  try {
    // The Orbit orb is time-based CSS — no analyser needed in the drawer
    const finalText = await voice.startListening({
      owner: voiceOwner.value,
      withAnalyser: false,
    })
    if (finalText) {
      lastInputWasVoice.value = true // voice in → voice out (spoken reply even in text mode)
      processQuery(finalText)
    } else if (isVoiceMode.value && !orbitCancelRequested && !orbitPaused.value) {
      // Silent resolve the user didn't ask for → "didn't catch that"
      orbitErrorMessage.value = 'It was a bit noisy. Try again, or type your request instead.'
      orbitError.value = true
    }
    orbitCancelRequested = false
  } catch (err) {
    // Persistent, instructional recovery — no transient toasts. The voice surface
    // shows orbitErrorMessage; text mode shows the same copy as a composer notice.
    if (err instanceof VoiceError) orbitErrorTitle.value = { permission: 'Microphone blocked', audio: 'No microphone', network: 'Voice unavailable' }[err.code as string] ?? ''
    if (err instanceof VoiceError && err.code === 'permission') {
      orbitErrorMessage.value = 'Microphone access is blocked. Allow it in browser settings — click the lock icon in the address bar. Typing works fully in the meantime.'
      orbitError.value = true
    } else if (err instanceof VoiceError && err.code === 'audio') {
      orbitErrorMessage.value = 'No microphone was found. Connect one, or continue by typing.'
    } else if (err instanceof VoiceError && err.code === 'network') {
      orbitErrorMessage.value = 'Voice is unavailable right now. Check your connection, or continue by typing.'
    }
    if (err instanceof VoiceError && (err.code === 'permission' || err.code === 'audio' || err.code === 'network')) {
      if (isVoiceMode.value) orbitError.value = true
      else voiceNotice.value = orbitErrorMessage.value
    }
  }
}

// Mirror the live transcript into the composer while dictating in text mode
// (voice mode shows it as the composer caption instead)
watch(voice.interimTranscript, (t) => {
  if (isDictating.value && !isVoiceMode.value && t) inputText.value = t
})

function maybeSpeak(text: string) {
  // Not while the merchant is dictating the next question: the microphone would hear it.
  if (unmounted || !surfaceVisible.value || !speakReplies.value || isDictating.value) return
  void voice.speak(text)
}

// Drawer hidden mid-session → release the mic and stop speech (so nothing talks after you've
// closed it). The reply that is still being worked out is NOT cancelled: it lands silently and
// is waiting when the drawer reopens — closing used to drop it, leaving the merchant's question
// unanswered. The conversation itself lives in the copilot store and survives.
watch(surfaceVisible, (visible) => {
  if (visible) return
  if (isVoiceMode.value) stopVoiceActivity()
  else voice.cancelSpeech()
})

// The component does unmount when a fullPage route replaces the shell — stop any speech and let go
// of the mic; owner-guard only the listen-abort so it never kills the AI experience's own mic
// session. A reply still being worked out is NOT dropped: the thread it was asked in is shared
// (the drawer shows it), so it lands there silently — leaving used to strand the merchant's
// question without an answer.
onBeforeUnmount(() => {
  unmounted = true
  if (isVoiceMode.value) stopVoiceActivity()
  else {
    if (voice.owner.value === voiceOwner.value) voice.abortListening()
    voice.cancelSpeech()
  }
})

/** Renders the classified intent's steps live (pending → running) inside the thinking window. */
function startStepTicker(labels: string[], gen: number, totalMs: number) {
  if (!labels.length) {
    liveSteps.value = []
    return
  }
  liveSteps.value = labels.map((label, i) => ({ label, status: i === 0 ? 'running' : 'pending' }))
  const stepMs = Math.max(250, Math.floor(totalMs / labels.length))
  labels.forEach((_, i) => {
    if (i === 0) return
    pendingTimers.push(
      setTimeout(() => {
        if (gen !== generationSeq) return
        liveSteps.value = labels.map((label, j) => ({
          label,
          status: j < i ? 'done' : j === i ? 'running' : 'pending',
        }))
      }, stepMs * i),
    )
  })
}

/** Reply landed (or was discarded) — clear the working state and run the next queued follow-up. */
function finishGeneration(gen: number) {
  if (gen !== generationSeq) return
  isTyping.value = false
  voice.setThinking(false)
  liveSteps.value = []
  generatingStatus.value = ''
  scrollToAnswer()
  runNextQueued()
}

/** The next queued follow-up, if any. */
function runNextQueued() {
  const next = queuedPrompts.value.shift()
  if (next) answerTurn(next.text, next.turnId)
}

/** The Stop button. It says so in the conversation: questions with no answer under them read as a fault. */
function onStop() {
  const unanswered = queuedPrompts.value.length
  stopGeneration()
  messages.value.push({ id: makeId('a'), role: 'assistant', text: unanswered ? 'Stopped. I didn’t answer the questions after it either: ask again for the ones you still want.' : 'Stopped.' })
  scrollToAnswer()
}

/** Cancels the in-flight reply AND any queued follow-ups. */
function stopGeneration() {
  geminiAbort?.abort()
  clearPendingTimers()
  letGo()
}

/** Goes back to rest without cancelling the reply being worked out: it lands in the conversation it was asked in. */
function letGo() {
  generationSeq++
  geminiAbort = null
  queuedPrompts.value = []
  isTyping.value = false
  voice.setThinking(false)
  liveSteps.value = []
  generatingStatus.value = ''
}

/** A finished reply lands in the transcript (and on the voice surface), then is spoken. */
function landTurn(turn: DvAssistantTurn, gen: number, home: ThreadHome) {
  if (copilot.isElsewhere(home)) return void copilot.land(home, turn.message) // silently: the merchant is in another account
  // Superseded (Stop, a newer turn), or asked in a thread that has since been swapped (New chat, History).
  if (gen !== generationSeq || !copilot.land(home, turn.message)) return
  if (isVoiceMode.value) {
    orbitResponse.value = { draft: turn.draft, caption: turn.caption, note: turn.note, messageId: turn.message.id }
  }
  maybeSpeak(turn.speech)
  finishGeneration(gen)
}

/** A guided-flow response (setup or campaign wizard) as a chat message. */
function appendFlowResponse(res: DvFlowResponse) {
  const message = responder.flowMessage(res)
  messages.value.push(message)
  chatMode.value = true
  if (isVoiceMode.value) orbitResponse.value = { draft: null, caption: res.reply, messageId: message.id }
  if ('onboardingCard' in res && res.onboardingCard && targetAccountId.value) {
    const blockers = res.onboardingCard.items?.filter((item) => item.status !== 'ready').length ?? 0
    trackDaVinciOnboardingEvent('readiness_shown', targetAccountId.value, { blockers })
  }
  scrollToAnswer()
  maybeSpeak(res.speech ?? res.reply)
}

function onSetupOnboardingAction(action: string) {
  const accountId = targetAccountId.value
  if (action.startsWith('open-task:') || action === 'view-all-tasks' || action === 'explore-dashboard') {
    const routeName = setupOnboarding.markHandoff(action)
    if (!accountId || !routeName) return
    copilot.queueResume(
      action.startsWith('open-task:')
        ? setupHandoffFollowText(setupOnboarding.currentTask.value)
        : 'I’m here whenever you need me — pick any task from the guide and I’ll follow along.',
    )
    void router.push({ name: routeName, params: { accountId }, query: { source: 'davinci' } }).then(() => copilot.openBeside())
    return
  }
  const response = setupOnboarding.handleAction(action)
  if (response) {
    appendFlowResponse(response)
    if (response.exitToDashboard && accountId) {
      void router.push({ name: 'Dashboard', params: { accountId } })
    }
  }
}

/** Shows the merchant's turn straight away and returns its id (Gemini history is keyed by it). */
function pushUserTurn(text: string): string {
  const id = makeId('u')
  messages.value.push({ id, role: 'user', text })
  chatMode.value = true
  inputText.value = ''
  scrollToBottom()
  return id
}

function openCampaignDraft(draftId: number) {
  const accountId = targetAccountId.value
  if (!accountId) return
  const refused = intents.refusal('CreateCampaign')
  if (refused) return void pushToast(refused)
  onboarding.markHandoff(draftId)
  trackDaVinciOnboardingEvent('draft_opened', accountId, { draftId })
  copilot.queueResume(campaignOnboarding.openedText(draftId))
  void router.push({
    name: 'CreateCampaign',
    params: { accountId },
    query: { id: String(draftId), source: 'davinci' },
  }).then(() => copilot.openBeside())
}

function openCampaignPrerequisite(action: string, card: CampaignOnboardingProps) {
  const accountId = targetAccountId.value
  const routeName = campaignOnboarding.routeForAction(action, card.items)
  if (!accountId || !routeName) return
  const refused = intents.refusal(routeName)
  if (refused) return void pushToast(refused)
  onboarding.setLastRoute(routeName)
  trackDaVinciOnboardingEvent('prerequisite_opened', accountId, { routeName })
  copilot.queueResume('I’m still with you. Complete this step, then I’ll check campaign readiness again.')
  void router.push({ name: routeName, params: { accountId }, query: { source: 'davinci' } }).then(() => copilot.openBeside())
}

function onCampaignOnboardingAction(action: string, readiness: CampaignOnboardingProps) {
  const pressed = { accountId: targetAccountId.value ?? '', brief: readiness.brief, draftId: readiness.draftId }
  if (action === 'continue-draft') {
    const response = campaignOnboarding.createDraft(pressed)
    appendFlowResponse(response)
    const card = response.cards?.find((item) => item.type === 'campaign')
    if (card?.type === 'campaign' && card.props.draftId && targetAccountId.value) {
      readiness.draftId = card.props.draftId // pressed again, it is this draft, not a second one
      trackDaVinciOnboardingEvent('draft_created', targetAccountId.value, { draftId: card.props.draftId })
    }
    return
  }
  if (action === 'change-brief') {
    if (targetAccountId.value) trackDaVinciOnboardingEvent('brief_corrected', targetAccountId.value)
    appendFlowResponse(campaignOnboarding.changeBrief(pressed))
    return
  }
  if (action.startsWith('open-')) openCampaignPrerequisite(action, readiness)
}

function onIntentCardAction(payload: { card: DvCardDescriptor; action: string }) {
  if (payload.card.type === 'insight' && payload.card.props.ask) return sendSuggestion(payload.card.props.ask)
  if (payload.card.type === 'campaign') {
    const { brief, draftId: ofCard } = payload.card.props
    const pressed = { accountId: targetAccountId.value ?? '', brief, draftId: ofCard }
    if (payload.action === 'review-draft') {
      if (payload.card.props.draftId) {
        openCampaignDraft(payload.card.props.draftId)
        return
      }
      // A campaign card with no draft id can only come from a restored snapshot
      // predating the real-draft flow. Create the draft instead of reporting a
      // success that never happened.
      const draft = campaignOnboarding.createDraft(pressed)
      const draftId = draft.cards?.find((card) => card.type === 'campaign')?.props.draftId
      if (draftId) openCampaignDraft(draftId)
      else appendFlowResponse(draft)
      return
    }
    if (payload.action === 'change-brief') {
      if (targetAccountId.value) trackDaVinciOnboardingEvent('brief_corrected', targetAccountId.value)
      appendFlowResponse(campaignOnboarding.changeBrief(pressed))
      return
    }
  }
  // Shared with the full-page experience: creates the segment / copies the draft and navigates,
  // then reports what actually happened — and stays quiet when nothing did.
  void intents.performCardAction(payload.card, payload.action).then((toast) => {
    if (toast) pushToast(toast)
  })
}

function processQuery(text: string) {
  if (!text) return
  const turnId = pushUserTurn(text)
  // Text mode mid-generation: the turn is already on screen; answer it after the current reply
  // lands (queued follow-up). It is routed then, not now — the reply ahead of it may start a
  // guided flow ("Run a campaign"), and this turn is that flow's next answer.
  if (isTyping.value && !isVoiceMode.value) {
    queuedPrompts.value.push({ text, turnId })
    return
  }
  answerTurn(text, turnId)
}

/**
 * Route one turn already on screen: guided setup → campaign wizard → the normal assistant (the
 * responder's order, shared with the full-page experience). A live catalog context owns the
 * conversation until the merchant leaves it, so the guided flows stand aside while it is open.
 */
function answerTurn(text: string, turnId: string) {
  if (!catalog.context) {
    const accountId = targetAccountId.value
    const flow = responder.flowTurn(text, accountId)
    if (flow.kind !== 'pass') {
      appendFlowResponse(flow.response)
      if (flow.kind === 'setup' && flow.response.exitToDashboard && accountId && !unmounted) {
        void router.push({ name: 'Dashboard', params: { accountId } })
      }
      runNextQueued() // a flow answers at once; whatever queued behind it runs now
      return
    }
    // Either flow pauses itself for off-topic questions; acknowledge the switch
    // once, then answer the actual question through the normal path.
    flow.notices.forEach(appendFlowResponse)
  }
  runGeneration(text, turnId)
}

// A product hook verified the current setup task while the drawer is visible —
// congratulate and advance in place (this is the "user imported contacts and
// Da Vinci noticed" moment).
watch(
  () => {
    const taskId = setupStore.activeSession?.currentTaskId
    return taskId ? setupGuide.completed[taskId] === true : false
  },
  (done) => {
    if (!done || !surfaceVisible.value || !setupFlowActive.value) return
    const taskId = setupStore.activeSession?.currentTaskId
    if (!taskId) return
    const response = setupOnboarding.onTaskAutoCompleted(taskId)
    if (response) appendFlowResponse(response)
  },
)

// "Complete this step, then I'll check campaign readiness again": it does, once the step is done.
watch(
  () => setupGuide.completed['sending-domain'],
  () => {
    if (!surfaceVisible.value || !onboarding.isEngagedFor(targetAccountId.value)) return
    const response = campaignOnboarding.recheck()
    if (response) appendFlowResponse(response)
  },
)

/** Answer `text` (the user turn `turnId` is already in the transcript). */
function runGeneration(text: string, turnId: string) {
  const gen = ++generationSeq
  isTyping.value = true
  generatingStatus.value = 'Working on it…'
  if (isVoiceMode.value) {
    voice.setThinking(true)
    orbitLastRequest.value = text
  }
  scrollToBottom()

  const home = copilot.home()

  // Catalog Co-Pilot. "Add a product called…" from anywhere enters catalog create
  // mode and drafts for real (instead of the canned description card). Inside the
  // context every prompt is a catalog ask — unless it is another job entirely
  // ("how's revenue this week?"), which leaves the context and routes normally.
  // This sits in runGeneration, not processQuery: queued follow-ups land here too.
  // A reply that answers an open clarification ("which engine?") is not a product ask, and a description of a
  // product the shop has is written in the chat: only something new to sell opens create mode.
  if (!catalog.context && !intents.claimsPendingSlot(text) && catalog.ctaVisible && asksForNewProduct(text)) {
    catalog.openCreate('chat', { greet: false })
  }
  if (catalog.context) {
    const kind = intents.classify(text)
    if (kind === 'product' || (kind === 'fallback' && !isAside(text))) {
      runCatalogLane(text, gen, home)
      return
    }
    // A question, or the way to a page, is answered here and leaves the draft as it is; another job ends it.
    if (kind !== 'fallback') catalog.exit()
  }

  // Which lane answers, and what to show while it works — the rules are pure and unit-tested
  // (src/davinci/promptRouting.ts); the responder turns them into a reply.
  const plan = responder.plan(text)
  generatingLane.value = plan.lane
  if (plan.lane !== 'slot') generatingStatus.value = plan.status
  startStepTicker(plan.steps, gen, plan.paceMs)
  // Voice mode has no queue, so generations can overlap: a newer one replaces (and cancels) the older,
  // and only the controller's own generation clears it — a stale `finally` must not null the newer one.
  geminiAbort?.abort()
  const controller = plan.lane === 'gemini' ? new AbortController() : null
  geminiAbort = controller

  // Worked out at once, with the account and the figures of the moment it was asked, and shown when the
  // steps have had their time.
  const work = responder.reply(plan, text, { history: geminiHistory(messages.value, turnId), signal: controller?.signal })
    // Stop aborted it; anything else must not leave the composer stuck.
    .catch(() => (controller?.signal.aborted ? null : responder.offlineTurn()))
  pendingTimers.push(setTimeout(async () => {
    const turn = await work
    if (geminiAbort === controller) geminiAbort = null
    if (!turn) return
    // Asked for in words only the advisor could read: drafted all the same.
    if (turn.newProduct && gen === generationSeq && !copilot.isElsewhere(home) && catalog.ctaVisible) {
      catalog.openCreate('chat', { greet: false })
      runCatalogLane(turn.newProduct, gen, home)
      return
    }
    landTurn(turn, gen, home)
  }, plan.paceMs))
}

// ── Catalog Co-Pilot (Da Vinci Catalog Management) ─────────────────────────
// Da Vinci drafts; the merchant applies; the form's own Save / Publish persists.

const applyingDraftId = ref<string | null>(null)
const talkToSalesOpen = ref(false)

/** Catalog context with a gate up: drafting is blocked and the composer says so. */
const catalogGated = computed(() => !!catalog.context && !!catalog.gateReason)

const composerPlaceholder = computed(() => {
  if (catalogGated.value) return catalog.gateReason === 'role' ? 'Your role can’t draft products' : 'Drafting is unavailable — see the options above'
  if (isTyping.value) return 'Queue a follow-up…'
  if (catalog.context?.mode === 'create') return 'Describe the product, or refine the draft…'
  if (catalog.context) return 'Ask for a change…'
  return 'Ask Da Vinci…'
})

const skeletonEyebrow = computed(() => (catalog.context ? 'Drafting product' : generatingLane.value === 'widget' ? 'Drafting widget' : 'Working on it'))

const NOTICE_HEADLINES: Record<CatalogGenErrorCode, string> = {
  timeout: 'Da Vinci didn’t respond in time',
  missing_title: 'Add a product title first',
  unclear: 'Tell me a little more',
  no_changes: 'Nothing to change',
}

function runCatalogLane(text: string, gen: number, home: ThreadHome) {
  const ctx = catalog.context
  if (!ctx) return
  intents.reset()
  catalog.track('MCC - Da Vinci Catalog - Prompt Submitted', {
    mode: ctx.mode,
    is_preset: catalog.isPreset(text),
    prompt_length_bucket: promptLengthBucket(text),
    conversation_id: currentConversationId.value,
  })
  if (catalog.gateReason) {
    // Policy, not generation: answer at once, never bill.
    catalog.pushGate()
    finishGeneration(gen)
    return
  }
  const started = Date.now()
  const outcome = catalog.generate(text)
  const delay = outcome.ok ? 1400 : outcome.code === 'timeout' ? 2600 : 700
  generatingStatus.value = 'Drafting…'
  startStepTicker(outcome.steps, gen, delay)
  pendingTimers.push(setTimeout(() => {
    // The merchant changed account: the draft lands where it was asked for, for a form that is no longer open.
    if (outcome.ok && copilot.isElsewhere(home)) copilot.land(home, catalogDraftMessage(outcome, ctx, 'inactive'))
    if (gen !== generationSeq) return
    const latency = Date.now() - started
    if (outcome.ok) {
      catalog.track('MCC - Da Vinci Catalog - Draft Returned', {
        mode: ctx.mode,
        latency_ms: latency,
        field_count: outcome.keys.length,
        has_variants: !!outcome.draft.options?.length,
      })
      pushCatalogDraft(outcome)
    } else {
      catalog.track('MCC - Da Vinci Catalog - Draft Failed', { mode: ctx.mode, error_code: outcome.code, latency_ms: latency })
      pushCatalogNotice(outcome, text)
    }
    finishGeneration(gen)
  }, delay))
}

function pushCatalogDraft(outcome: CatalogGenSuccess) {
  if (!catalog.context) {
    messages.value.push({ id: makeId('a'), role: 'assistant', text: 'I stopped drafting because that page was closed. Open the product again and ask once more.' })
    return
  }
  catalog.closeOpenDrafts('superseded')
  catalog.draftShown()
  messages.value.push(catalogDraftMessage(outcome, catalog.context))
  chatMode.value = true
  maybeSpeak(outcome.explanation)
}

function catalogDraftMessage(outcome: CatalogGenSuccess, ctx: CatalogContext, status: CatalogDraftProps['status'] = 'draft'): ChatMessage {
  const card: CatalogDraftProps = {
    draftId: makeId('draft'),
    mode: ctx.mode,
    field: ctx.field,
    productId: ctx.productId,
    product: ctx.product,
    draft: outcome.draft,
    current: outcome.current,
    keys: outcome.keys,
    target: { name: ctx.target.name, params: { ...ctx.target.params } },
    status,
    gaps: outcome.gaps,
    notes: outcome.notes,
  }
  const componentData: ChatComponent[] = [{ type: 'catalogDraft', props: card }]
  if (outcome.refinements.length) {
    componentData.push({
      type: 'intentCards',
      props: {
        cards: [],
        quickReplies: outcome.refinements.map((value) => ({ label: value, value })),
        layout: 'compact',
      },
    })
  }
  // One sentence in the bubble; the card carries the detail. Speech keeps the full version.
  return { id: makeId('a'), role: 'assistant', text: outcome.intro, toolSteps: outcome.steps, componentData }
}

function pushCatalogNotice(outcome: CatalogGenFailure, prompt: string) {
  const notice: CatalogNoticeProps = {
    tone: outcome.code === 'timeout' ? 'error' : 'warning',
    headline: NOTICE_HEADLINES[outcome.code],
    description: outcome.message,
    // The simulated fault is one-shot: Try again re-sends the brief without it.
    retryPrompt: outcome.code === 'timeout' ? prompt.replace(SIMULATED_TIMEOUT_RE, '').replace(/\s{2,}/g, ' ').trim() : undefined,
  }
  messages.value.push({ id: makeId('a'), role: 'assistant', text: '', componentData: [{ type: 'catalogNotice', props: notice }] })
  chatMode.value = true
}

function catalogDrafts(msg: ChatMessage): CatalogDraftProps[] {
  return (msg.componentData ?? []).filter((item) => item.type === 'catalogDraft').map((item) => item.props as CatalogDraftProps)
}

function catalogGates(msg: ChatMessage): CatalogGateProps[] {
  return (msg.componentData ?? []).filter((item) => item.type === 'catalogGate').map((item) => item.props as CatalogGateProps)
}

function catalogNotices(msg: ChatMessage): CatalogNoticeProps[] {
  return (msg.componentData ?? []).filter((item) => item.type === 'catalogNotice').map((item) => item.props as CatalogNoticeProps)
}

async function onCatalogApply(card: CatalogDraftProps, keys: CatalogFieldKey[]) {
  if (card.status !== 'draft' || applyingDraftId.value) return
  catalog.track('MCC - Da Vinci Catalog - Apply Clicked', { mode: card.mode, fields_applied_count: keys.length })
  const fields: CatalogDraft = {}
  for (const key of keys) Object.assign(fields, { [key]: card.draft[key] })
  applyingDraftId.value = card.draftId
  let result: CatalogApplyResult
  try {
    result = await catalog.apply({
      draftId: card.draftId,
      mode: card.mode,
      field: card.field,
      productId: card.productId,
      target: card.target,
      fields,
      keys,
      product: card.product,
    })
  } finally {
    applyingDraftId.value = null
  }
  // Success is confirmed once on the form (its notice) and once here (the card's
  // Applied state) — no toast on top.
  if (result.ok) {
    catalog.markDraft(card.draftId, 'applied', keys)
    copilot.makeWay() // on a phone the form it filled is behind this panel
  } else if (result.reason === 'navigation') {
    pushToast({ tone: 'info', title: 'Nothing was applied', sub: 'You stayed on this page, so no credits were used.' })
  }
  // A gate reason: the store has already posted the gate card.
}

function onCatalogDiscard(card: CatalogDraftProps) {
  if (card.status !== 'draft') return
  catalog.markDraft(card.draftId, 'discarded')
  catalog.finishDraft()
  catalog.track('MCC - Da Vinci Catalog - Discarded', { mode: card.mode, had_draft: true })
}

async function onCatalogGateAction(gate: CatalogGateProps, action: CatalogGateAction) {
  const accountId = targetAccountId.value
  if (action === 'add-manually') {
    catalog.exit()
    if (accountId) await router.push({ name: 'ProductNew', params: { accountId } })
    copilot.close()
    return
  }
  catalog.track('MCC - Da Vinci Catalog - Upgrade Clicked', {
    gate_reason: gate.reason,
    is_trial: gate.wallet.kind === 'trial',
    target: action === 'talk-to-sales' ? 'sales' : action === 'buy-credits' ? 'billing' : 'plans',
  })
  if (action === 'talk-to-sales') {
    talkToSalesOpen.value = true
    return
  }
  if (!accountId) return
  catalog.exit()
  await router.push({ name: action === 'buy-credits' ? 'Billing' : 'Plans', params: { accountId } })
  copilot.close()
}

function onCatalogRetry(notice: CatalogNoticeProps) {
  if (notice.retryPrompt) sendSuggestion(notice.retryPrompt)
}

// Entering catalog context: the voice surface renders no catalog cards, so drop to text.
watch(() => catalog.context, (ctx) => {
  if (!ctx) return
  if (isVoiceMode.value) setUiMode('text')
  scrollToBottom()
})

function sendQuery() {
  voice.unlockSpeech() // prime TTS within the gesture (Safari/iOS autoplay)
  lastInputWasVoice.value = false // typed → silent unless "read aloud" is on
  processQuery(inputText.value.trim())
}

function sendSuggestion(text: string) {
  // The second click of a double-click: that question is on screen and being answered.
  if (isTyping.value && messages.value[messages.value.length - 1]?.text === text) return
  voice.unlockSpeech()
  lastInputWasVoice.value = false
  processQuery(text)
}

function newChat() {
  letGo() // an answer on its way lands in the conversation it was asked in, which the history keeps
  stopVoiceActivity()
  catalog.exit('user')
  copilot.resetConversation()
  inputText.value = ''
  historyOpen.value = false
  pushToast({ title: 'New chat started' })
}

// The thread was swapped — New chat, a conversation chosen from History, one deleted, another account.
// Whatever was still working for the old thread (an open mic, a half-typed line) lets go. A reply on its
// way lands in the thread it was asked in, unless that one was deleted.
watch(
  () => copilot.threadEpoch,
  () => {
    letGo()
    stopVoiceActivity()
    inputText.value = ''
    scrollToAnswer(false)
  },
)

// Arriving at a conversation shows its latest message, not the top of it: on mount (the drawer opens
// on a live thread), back from voice mode (the body is rebuilt), and when a hidden surface reopens
// (replies may have landed silently meanwhile).
onMounted(() => scrollToAnswer(false))
watch(isVoiceMode, (voiceOn) => {
  if (!voiceOn) scrollToAnswer(false)
})
watch(surfaceVisible, (visible) => {
  if (visible) scrollToAnswer(false)
})

function onWidgetSaved(payload: AddedWidgetRef, msg: ChatMessage, index: number) {
  // The payload names the dashboard the widget was actually added to — not the live route
  // target, which can differ when the draft was pinned.
  responder.announceDraftAdded(payload, msg.id, index)
}

function isDraftSetMessage(msg: ChatMessage): msg is ChatMessage & { componentData: [{ type: 'widgetDraftSet'; props: DraftSetProps }] } {
  const comp = msg.componentData?.[0]
  return !!comp && comp.type === 'widgetDraftSet'
}

function getDraftSetProps(msg: ChatMessage): DraftSetProps | null {
  const comp = msg.componentData?.[0]
  if (!comp || comp.type !== 'widgetDraftSet') return null
  return comp.props as DraftSetProps
}

function getIntentCardsProps(msg: ChatMessage): IntentCardsProps | null {
  const comp = msg.componentData?.find((item) => item.type === 'intentCards')
  if (!comp || comp.type !== 'intentCards') return null
  return comp.props as IntentCardsProps
}

/** Quick replies hide once stale: their session ended, or the draft they refine was replaced, applied or discarded. */
function quickRepliesLive(msg: ChatMessage): boolean {
  if (!repliesLive(messages.value, msg)) return false
  return catalogDrafts(msg).every((card) => card.status === 'draft')
}

function getCampaignOnboardingProps(msg: ChatMessage): CampaignOnboardingProps | null {
  const comp = msg.componentData?.find((item) => item.type === 'campaignOnboarding')
  if (!comp || comp.type !== 'campaignOnboarding') return null
  return comp.props as CampaignOnboardingProps
}

function getSetupOnboardingProps(msg: ChatMessage): SetupOnboardingProps | null {
  const comp = msg.componentData?.find((item) => item.type === 'setupOnboarding')
  if (!comp || comp.type !== 'setupOnboarding') return null
  return comp.props as SetupOnboardingProps
}

/** The message holds a card to show, beside its words and quick replies. */
const hasCards = (msg: ChatMessage): boolean =>
  !!getIntentCardsProps(msg)?.cards?.length || !!getCampaignOnboardingProps(msg) || !!getSetupOnboardingProps(msg)

const clearAllOpen = ref(false)

function handleClearAll() {
  clearAllOpen.value = true
}

function confirmClearAll() {
  copilot.deleteAllConversations()
  pushToast({ title: 'All conversations deleted' })
}

// The docked copilot is a panel with a Close button; Escape closes it too. The history panel is a dialog of
// its own that handles Escape itself, and IME composition uses Escape to cancel — leave both alone.
function onPanelKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return
  if (props.headerless || historyOpen.value) return
  // The open menu is the top layer, and closes itself.
  if (document.querySelector('.v-menu.v-overlay--active')) return
  emit('close')
}

const panel = ref<HTMLElement | null>(null)
/** Where the keyboard goes when the panel opens: the message box, or the first button while there is none (voice mode). */
function focusFirst() {
  const box = panel.value?.querySelector<HTMLElement>('.dv-composer__input:enabled, .dv-orbit-micbar__mic') ?? panel.value?.querySelector<HTMLElement>('button')
  box?.focus({ preventScroll: true })
}
defineExpose({ focusFirst, newChat })
// Stop, a pill and Add to dashboard go away or switch off as they are pressed: the keyboard goes on to the message box.
useKeptFocus(panel, () => panel.value?.querySelector<HTMLElement>('.dv-composer__input:enabled, .dv-orbit-micbar__mic') ?? panel.value?.querySelector<HTMLElement>('button:enabled'))

// A browser that keeps nothing (storage full or blocked): said once, not found out after a refresh.
const { cannotKeep } = useDaVinciHistory()
watch(() => cannotKeep.value && surfaceVisible.value, (say) => {
  if (say) pushToast({ tone: 'warning', title: 'This browser can’t keep our conversation', sub: 'It will be gone when you refresh or close this page.' })
}, { immediate: true })

function onComposerKeydown(event: KeyboardEvent) {
  // Enter that confirms an IME candidate (Japanese, Chinese, Korean…) is not a send.
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    sendQuery()
  }
}
</script>

<template>
  <div ref="panel" class="dv-panel" @keydown="onPanelKeydown">
    <!-- ═══ HEADER ═══ -->
    <header v-if="!headerless" class="dv-panel__header">
      <DvOrbitOrb class="dv-panel__avatar" :size="32" :speed="isTyping ? 1.6 : 1" />
      <div class="dv-panel__title">
        <div class="dv-panel__title-name">Da Vinci</div>
        <div class="dv-panel__title-sub">{{ headerStatus }}</div>
      </div>
      <div class="dv-panel__actions">
        <v-btn icon size="34" variant="text" aria-label="Start a new chat" class="dv-panel__icon-btn" @click="newChat">
          <v-icon size="18">square-pen</v-icon>
          <v-tooltip activator="parent" location="bottom">New chat</v-tooltip>
        </v-btn>
        <v-btn
          icon
          size="34"
          variant="text"
          aria-label="Conversation history"
          class="dv-panel__icon-btn"
          @click="historyOpen = !historyOpen"
        >
          <v-icon size="18">history</v-icon>
          <v-tooltip activator="parent" location="bottom">Conversation history</v-tooltip>
        </v-btn>
        <v-btn
          icon
          size="34"
          variant="text"
          :aria-label="copilot.isExpanded ? 'Collapse panel' : 'Expand panel'"
          class="dv-panel__icon-btn dv-panel__expand"
          @click="emit('expand')"
        >
          <v-icon size="18">{{ copilot.isExpanded ? 'chevrons-right' : 'chevrons-left' }}</v-icon>
          <v-tooltip activator="parent" location="bottom">{{ copilot.isExpanded ? 'Collapse' : 'Expand' }}</v-tooltip>
        </v-btn>
        <v-menu offset="6" location="bottom end">
          <template #activator="{ props: menuProps }">
            <v-btn icon size="34" variant="text" aria-label="More" class="dv-panel__icon-btn" v-bind="menuProps">
              <v-icon size="18">more-vertical</v-icon>
            </v-btn>
          </template>
          <v-list density="compact" class="dv-panel__menu" role="menu" aria-label="More">
            <MpMenuItem v-if="copilot.widthMode !== 'full'" icon="maximize-2" title="Full width" @click="copilot.setWidthMode('full')" />
            <MpMenuItem v-else icon="minimize-2" title="Exit full width" @click="copilot.setWidthMode('panel')" />
            <MpMenuItem v-if="isVoiceMode" icon="keyboard" title="Switch to text mode" @click="setUiMode('text')" />
            <MpMenuItem
              v-if="voice.ttsSupported"
              role="menuitemcheckbox"
              :aria-checked="readAloudOn"
              :icon="readAloudOn ? 'volume-2' : 'volume-x'"
              title="Read replies aloud"
              @click="toggleTts"
            >
              <template #append><v-icon v-if="readAloudOn" size="16" color="primary" aria-hidden="true">check</v-icon></template>
            </MpMenuItem>
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete all conversations" danger @click="handleClearAll" />
          </v-list>
        </v-menu>
        <v-btn icon size="34" variant="text" aria-label="Close" class="dv-panel__icon-btn" @click="emit('close')">
          <v-icon size="18">x</v-icon>
        </v-btn>
      </div>
    </header>

    <DvCatalogContextBar
      v-if="catalog.context && !isVoiceMode"
      :mode="catalog.context.mode"
      :field="catalog.context.field"
      :product-name="catalog.context.productName"
      :wallet="catalog.wallet"
      @exit="catalog.exit('user')"
    />

    <!-- Headerless hosts have no button that opens it (the full-page copilot has its own rail). -->
    <DvHistoryDrawer
      v-if="!headerless"
      :open="historyOpen"
      :active-id="currentConversationId ?? undefined"
      @close="historyOpen = false"
      @select="(_id) => (historyOpen = false)"
      @new-chat="newChat"
    />

    <div class="dv-panel__split">
      <!-- Full-width takeover shows the conversation history as a persistent rail
           (same composition as the DaVinciCopilot page). -->
      <aside v-if="!headerless && copilot.widthMode === 'full' && !isVoiceMode" class="dv-panel__rail">
        <DvHistoryDrawer
          :open="true"
          mode="rail"
          :active-id="currentConversationId ?? undefined"
          @new-chat="newChat"
        />
      </aside>

      <div class="dv-panel__main">
    <!-- ═══ ORBIT VOICE SURFACE (voice mode) — owns the whole body + footer ═══ -->
    <DvOrbitVoiceSurface
      v-if="isVoiceMode"
      :state="orbitState"
      :transcript="voice.interimTranscript.value"
      :last-request="orbitLastRequest"
      :caption="orbitResponse?.caption ?? ''"
      :speaking="voice.state.value === 'speaking'"
      :name="profile.firstName"
      :suggestions="landingSuggestions"
      :draft="orbitResponse?.draft ?? null"
      :account-id="targetAccountId ?? ''"
      :dashboard-id="targetDashboard?.id ?? ''"
      :filters="targetDashboard?.filters"
      :draft-note="orbitResponse?.note ?? null"
      :draft-added="orbitAdded"
      :chips="orbitChips"
      :added-to="orbitAdded?.dashboardName ?? ''"
      :error-message="orbitErrorMessage"
      :error-title="orbitErrorTitle"
      @mic="toggleMic"
      @cancel="orbitCancelListening"
      @suggestion="sendSuggestion"
      @try-again="orbitTryAgain"
      @type-instead="setUiMode('text')"
      @undo="orbitUndo"
      @open-dashboard="orbitOpenDashboard"
      @add-another="orbitAddAnother"
      @widget-saved="onOrbitWidgetSaved"
    >
      <template v-if="orbitMessage && hasCards(orbitMessage)" #answer>
        <DvIntentCardList
          v-if="getIntentCardsProps(orbitMessage)?.cards?.length"
          :cards="getIntentCardsProps(orbitMessage)?.cards ?? []"
          @action="onIntentCardAction"
        />
        <DvCampaignOnboardingCard
          v-if="getCampaignOnboardingProps(orbitMessage)"
          v-bind="getCampaignOnboardingProps(orbitMessage)!"
          @action="onCampaignOnboardingAction($event, getCampaignOnboardingProps(orbitMessage)!)"
        />
        <DvSetupOnboardingCard
          v-if="getSetupOnboardingProps(orbitMessage)"
          v-bind="getSetupOnboardingProps(orbitMessage)!"
          @action="onSetupOnboardingAction"
        />
      </template>
    </DvOrbitVoiceSurface>

    <!-- ═══ BODY (text mode) ═══ -->
    <!-- The transcript is a live log: a reply that lands is announced (once it is complete — aria-busy
         holds it back while Da Vinci is still working). -->
    <div
      v-if="!isVoiceMode"
      ref="bodyEl"
      class="dv-panel__body"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="Conversation with Da Vinci"
      :aria-busy="isTyping"
    >
      <!-- Landing state -->
      <DvLandingHero
        :name="profile.firstName"
        v-if="!chatMode"
        class="dv-landing"
        :suggestions="landingSuggestions"
        @suggestion="sendSuggestion"
      />

      <!-- Conversation -->
      <template v-for="msg in messages" :key="msg.id">
        <div v-if="msg.role === 'user'" class="dv-msg-user">
          <div class="dv-msg-user__bubble">{{ msg.text }}</div>
        </div>
        <div v-else class="dv-msg-bot">
          <DvOrbitOrb class="dv-msg-bot__avatar" :size="28" />
          <div class="dv-msg-bot__body">
            <DvToolSteps
              v-if="msg.toolSteps?.length"
              :steps="msg.toolSteps.map((label) => ({ label, status: 'done' as const }))"
            />
            <!-- Every assistant message is plain text, interpolated and never fed to v-html: the draft
                 intro used to be HTML with the dashboard's NAME inside it (a stored-XSS sink). -->
            <div v-if="msg.text && isDraftSetMessage(msg)" class="dv-msg-bot__intro">
              Here’s <strong>{{ draftCountLabel(getDraftSetProps(msg)?.drafts.length ?? 0) }}</strong> I drafted for
              <strong>{{ getDraftSetProps(msg)?.dashboardName ?? 'this dashboard' }}</strong>. Select <em>Add widget</em> to review and confirm.
            </div>
            <div v-else-if="msg.text" class="dv-msg-bot__intro">{{ msg.text }}</div>

            <template v-if="isDraftSetMessage(msg)">
              <div v-if="getDraftSetProps(msg)?.rationale" class="dv-msg-bot__rationale">
                <span class="dv-eyebrow">Why these</span>
                {{ getDraftSetProps(msg)?.rationale }}
              </div>

              <div class="dv-drafts">
                <div class="dv-drafts__meta">
                  <span class="dv-drafts__count">
                    <v-icon size="14" color="primary">sparkles</v-icon>
                    Draft
                  </span>
                </div>

                <DvWidgetDraftCard
                  v-for="(draft, idx) in getDraftSetProps(msg)?.drafts ?? []"
                  :key="`${msg.id}-${idx}`"
                  :account-id="targetAccountId ?? ''"
                  :dashboard-id="targetDashboard?.id ?? ''"
                  :named-dashboard-id="getDraftSetProps(msg)?.dashboardId"
                  :draft="draft"
                  :note="getDraftSetProps(msg)?.notes?.[idx] ?? null"
                  :added="getDraftSetProps(msg)?.added?.[idx] ?? null"
                  @saved="onWidgetSaved($event, msg, idx)"
                />
              </div>
            </template>

            <DvIntentCardList
              v-if="getIntentCardsProps(msg)?.cards?.length"
              :cards="getIntentCardsProps(msg)?.cards ?? []"
              @action="onIntentCardAction"
            />

            <DvCatalogDraftCard
              v-for="card in catalogDrafts(msg)"
              :key="card.draftId"
              :mode="card.mode"
              :field="card.field"
              :draft="card.draft"
              :current="card.current"
              :keys="card.keys"
              :status="card.status"
              :applied-keys="card.appliedKeys"
              :gaps="card.gaps"
              :notes="card.notes"
              :commit-label="card.target.name === 'ProductEdit' ? 'Save' : 'Save as Draft or Publish'"
              :busy="applyingDraftId === card.draftId"
              @apply="(keys) => onCatalogApply(card, keys)"
              @discard="onCatalogDiscard(card)"
            />
            <DvCatalogGateCard
              v-for="(gate, gateIndex) in catalogGates(msg)"
              :key="`${msg.id}-gate-${gateIndex}`"
              :reason="gate.reason"
              :wallet="gate.wallet"
              @action="(action) => onCatalogGateAction(gate, action)"
            />
            <DvInsightCard
              v-for="(notice, noticeIndex) in catalogNotices(msg)"
              :key="`${msg.id}-notice-${noticeIndex}`"
              :headline="notice.headline"
              :description="notice.description"
              :severity="notice.tone"
              :icon="notice.tone === 'error' ? 'circle-alert' : 'triangle-alert'"
              :action-label="notice.retryPrompt ? 'Try again' : undefined"
              @action="onCatalogRetry(notice)"
            />

            <DvCampaignOnboardingCard
              v-if="getCampaignOnboardingProps(msg)"
              v-bind="getCampaignOnboardingProps(msg)!"
              @action="onCampaignOnboardingAction($event, getCampaignOnboardingProps(msg)!)"
            />
            <DvSetupOnboardingCard
              v-if="getSetupOnboardingProps(msg)"
              v-bind="getSetupOnboardingProps(msg)!"
              @action="onSetupOnboardingAction"
            />
            <!-- Quick replies close the message — after every card they belong to. -->
            <!-- Starting points: full-width rows with a hint of what each drafts. -->
            <div
              v-if="getIntentCardsProps(msg)?.quickReplies?.length && quickRepliesLive(msg) && getIntentCardsProps(msg)?.layout === 'list'"
              class="dv-quick-list"
            >
              <MpListRow
                v-for="reply in getIntentCardsProps(msg)?.quickReplies ?? []"
                :key="reply.value"
                variant="boxed"
                density="compact"
                clickable
                class="dv-quick-list__row"
                @click="sendSuggestion(reply.value)"
              >
                <template v-if="reply.icon" #lead>
                  <v-icon size="16" class="dv-quick-list__icon">{{ reply.icon }}</v-icon>
                </template>
                <span class="dv-quick-list__label">{{ reply.label }}</span>
                <span v-if="reply.hint" class="dv-quick-list__hint">{{ reply.hint }}</span>
                <template #trailing>
                  <v-icon size="16" aria-hidden="true">arrow-up</v-icon>
                </template>
              </MpListRow>
            </div>
            <div
              v-else-if="getIntentCardsProps(msg)?.quickReplies?.length && quickRepliesLive(msg)"
              class="dv-quick-replies"
              :class="{ 'dv-quick-replies--compact': getIntentCardsProps(msg)?.layout === 'compact' }"
            >
              <button
                v-for="reply in getIntentCardsProps(msg)?.quickReplies ?? []"
                :key="reply.value"
                type="button"
                class="dv-landing__pill"
                @click="sendSuggestion(reply.value)"
              >
                <v-icon v-if="reply.icon" size="14" color="primary">{{ reply.icon }}</v-icon>
                {{ reply.label }}
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- Generating: live tool steps (Amboras-style) with skeleton -->
      <div v-if="isTyping" class="dv-msg-bot">
        <DvOrbitOrb class="dv-msg-bot__avatar" :size="28" :speed="1.6" arc />
        <div class="dv-msg-bot__body">
          <DvToolSteps v-if="liveSteps.length" :steps="liveSteps" :default-open="true" />
          <div v-else class="dv-status">
            <span class="dv-status__dot" aria-hidden="true"></span>
            {{ generatingStatus }}
          </div>
          <div class="dv-skeleton">
            <div class="dv-skeleton__top">
              <span class="dv-eyebrow">{{ skeletonEyebrow }}</span>
            </div>
            <!-- A catalog draft is a card: the placeholder takes its shape. -->
            <div v-if="catalog.context" class="dv-skeleton__bars">
              <div class="dv-skeleton__bar dv-skeleton__bar--narrow"></div>
              <div class="dv-skeleton__bar"></div>
              <div class="dv-skeleton__bar dv-skeleton__bar--mid"></div>
              <div class="dv-skeleton__bar"></div>
              <div class="dv-skeleton__bar dv-skeleton__bar--mid"></div>
              <div class="dv-skeleton__pill"></div>
            </div>
            <div v-else class="dv-skeleton__bars">
              <div class="dv-skeleton__bar"></div>
              <div class="dv-skeleton__bar dv-skeleton__bar--mid"></div>
              <div class="dv-skeleton__bar dv-skeleton__bar--narrow"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ COMPOSER (text mode) ═══ -->
    <footer v-if="!isVoiceMode" class="dv-panel__composer">
      <div v-if="voiceNotice" class="dv-composer__notice" role="alert">
        <v-icon size="14">mic-off</v-icon>
        <span>{{ voiceNotice }}</span>
        <v-btn icon size="20" variant="text" aria-label="Dismiss voice notice" @click="voiceNotice = ''">
          <v-icon size="14">x</v-icon>
        </v-btn>
      </div>
      <div v-if="chatMode && !catalog.context && suggestionPills.length" class="dv-composer__pills">
        <button
          v-for="pill in suggestionPills"
          :key="pill.text"
          type="button"
          class="dv-composer__pill"
          @click="sendSuggestion(pill.text)"
        >
          <v-icon size="13">{{ pill.icon }}</v-icon>
          {{ pill.text }}
        </button>
      </div>
      <div class="dv-composer__field">
        <input
          v-model="inputText"
          type="text"
          :placeholder="composerPlaceholder"
          :disabled="catalogGated"
          :aria-label="catalog.context ? 'Message Catalog Co-Pilot' : 'Message Da Vinci'"
          class="dv-composer__input"
          @keydown="onComposerKeydown"
        />
        <div class="dv-composer__actions">
          <v-btn
            v-if="voice.sttSupported"
            icon
            size="32"
            variant="text"
            :disabled="catalogGated"
            :aria-label="isDictating ? 'Stop voice input' : 'Start voice input'"
            class="dv-composer__mic"
            :class="{ 'dv-composer__mic--live': isDictating }"
            @click="toggleMic"
          >
            <v-icon size="16">{{ isDictating ? 'mic-off' : 'mic' }}</v-icon>
          </v-btn>
          <v-btn
            v-if="voice.sttSupported && !catalog.context"
            icon
            size="32"
            variant="text"
            aria-label="Switch to voice mode"
            @click="setUiMode('voice')"
          >
            <v-icon size="16">audio-lines</v-icon>
            <v-tooltip activator="parent" location="top">Voice mode</v-tooltip>
          </v-btn>
          <div class="dv-composer__send-group">
            <button
              v-if="isTyping"
              type="button"
              class="dv-composer__send dv-composer__stop"
              aria-label="Stop generating"
              @click="onStop"
            >
              <v-icon size="13" class="dv-composer__stop-icon">square</v-icon>
            </button>
            <button
              type="button"
              class="dv-composer__send"
              aria-label="Send"
              :disabled="!inputText.trim() || catalogGated"
              @click="sendQuery"
            >
              <v-icon size="16" class="dv-on-accent-icon">arrow-up</v-icon>
            </button>
          </div>
        </div>
      </div>
      <p class="dv-composer__note">
        <template v-if="!chatMode">
          You’re chatting with an AI assistant — it drafts and guides, and won’t change your account on
          its own. If you use voice, audio is processed by your browser’s speech service.
        </template>
        <template v-else>Da Vinci can make mistakes. Check important info.</template>
      </p>
    </footer>
      </div>
    </div>

    <PlgTalkToSalesDialog v-model="talkToSalesOpen" />
    <MpConfirmDialog
      v-model="clearAllOpen"
      title="Delete all Da Vinci conversations?"
      message="This cannot be undone."
      confirm-label="Delete All"
      danger
      @confirm="confirmClearAll"
    />
    <DvToastStack v-if="surfaceVisible" />
  </div>
</template>

<style scoped lang="scss">
.dv-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: rgb(var(--v-theme-surface));
  min-height: 0;
  /* clip, not hidden: `hidden` is still a scroll container, so focusing a control inside the
     translated-off history panel scrolled the whole copilot sideways (scrollLeft 156). */
  overflow: clip;
  /* Clip header/composer corners when hosted in the rounded copilot drawer */
  border-radius: inherit;
}

/* ─── Header ───────────────────────────────────────────────────────── */
/* gap is 6, not 10: the orb's halo already pads it (a 32px orb in a 46px box). */
.dv-panel__header {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
  padding: var(--mp-space-8) var(--mp-space-8) var(--mp-space-8) var(--mp-space-16);
  height: var(--mp-space-48);
  background: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgb(var(--v-theme-outline-variant));
  flex-shrink: 0;
}

.dv-panel__avatar {
  flex-shrink: 0;
}

.dv-on-accent-icon :deep(.v-icon),
.dv-on-accent-icon :deep(svg) {
  color: var(--dv-on-accent) !important;
}

.dv-panel__title {
  flex: 1;
  min-width: 0;
}

.dv-panel__title-name {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.2;
  color: rgb(var(--v-theme-on-surface));
}

.dv-panel__title-sub {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
  color: rgb(var(--v-theme-on-surface-variant));
  margin-top: var(--mp-space-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* One tight icon cluster: the 34px buttons carry their own padding, so a wide
   gap only took room from the title — the status line truncated even at 400px. */
.dv-panel__actions {
  display: flex;
  align-items: center;
  gap: var(--mp-space-2);
  flex-shrink: 0;
}

.dv-panel__icon-btn {
  flex-shrink: 0;
}

/* Phones: the drawer already spans nearly the whole viewport, so Expand gains
   next to nothing — drop it, and tighten the header so "Da Vinci" and its status
   get the room instead of wrapping and truncating. */
@media (max-width: #{$mp-layout-breakpointCompact - 0.02px}) {
  .dv-panel__header {
    padding-left: var(--mp-space-12);
  }

  .dv-panel__expand {
    display: none;
  }
}

.dv-panel__icon-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.dv-panel__menu {
  min-width: 220px;
  border-radius: var(--mp-radius-12) !important;
  background: rgb(var(--v-theme-surface)) !important;
  border: 1px solid rgb(var(--v-theme-outline-variant));
}

/* ─── Split: optional history rail (full-width mode) + main column ──── */
.dv-panel__split {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
}

.dv-panel__rail {
  width: var(--mp-layout-sectionRailWidth);
  flex: 0 0 var(--mp-layout-sectionRailWidth);
  background: rgb(var(--v-theme-surface-variant));
  border-right: 1px solid rgb(var(--v-theme-outline-variant));
  overflow-y: auto;
}

.dv-panel__main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* ─── Body ─────────────────────────────────────────────────────────── */
.dv-panel__body {
  /* Sticky card footers (DvCatalogDraftCard) pin to the scrollport edge, not the padding. */
  --dv-sticky-bottom: calc(-1 * var(--mp-space-24));
  flex: 1;
  overflow-y: auto;
  padding: var(--mp-space-20) var(--mp-space-20) var(--mp-space-24);
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-20);
  min-height: 0;
}

.dv-panel__body::-webkit-scrollbar {
  width: var(--mp-space-6);
}

.dv-panel__body::-webkit-scrollbar-thumb {
  background: rgb(var(--v-theme-outline-variant));
  border-radius: var(--mp-radius-full);
}

/* Landing */
.dv-landing {
  padding: var(--mp-space-24) var(--mp-space-8) var(--mp-space-8);
}

/* Quick-reply pills (shared with conversation quick replies) */
.dv-landing__pill {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
  padding: var(--mp-space-10) var(--mp-space-14);
  border-radius: var(--mp-radius-full);
  border: 1px solid var(--dv-border);
  background: rgb(var(--v-theme-surface));
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  color: rgb(var(--v-theme-on-surface));
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
  text-align: left;
}

.dv-landing__pill:hover {
  background: var(--dv-accent-soft);
  border-color: var(--dv-accent);
}

/* User bubble */
.dv-msg-user {
  display: flex;
  justify-content: flex-end;
}

.dv-msg-user__bubble {
  overflow-wrap: anywhere; /* a pasted web address wraps instead of widening the conversation */
  max-width: 88%;
  padding: var(--mp-space-10) var(--mp-space-14);
  background: var(--dv-accent);
  color: var(--dv-on-accent);
  border-radius: var(--mp-component-card-radius) var(--mp-component-card-radius)
    var(--mp-radius-4) var(--mp-component-card-radius);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.45;
}

/* Bot reply */
.dv-msg-bot {
  display: flex;
  gap: var(--mp-space-10);
}

.dv-msg-bot__avatar {
  flex-shrink: 0;
  margin-top: var(--mp-space-2);
}

.dv-msg-bot__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.dv-msg-bot__intro {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.5;
  color: rgb(var(--v-theme-on-surface));
}

.dv-msg-bot__intro strong {
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-msg-bot__rationale {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-regular);
  line-height: 1.5;
  color: var(--dv-text-secondary);
  padding: var(--mp-space-10) var(--mp-space-12);
  background: var(--dv-accent-soft);
  border-radius: var(--mp-radius-12);
  border-left: 2px solid var(--dv-accent);
}

.dv-eyebrow {
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: rgb(var(--v-theme-on-surface));
  display: block;
  margin-bottom: var(--mp-space-4);
}

/* Drafts row */
.dv-drafts {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-10);
}

.dv-drafts__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  color: rgb(var(--v-theme-on-surface-variant));
}

.dv-drafts__count {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
}

/* Generating status + skeleton */
.dv-status {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-13);
  color: rgb(var(--v-theme-on-surface-variant));
}

.dv-status__dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: rgb(var(--v-theme-primary));
  animation: dvPulse 1.4s ease-in-out infinite;
}

.dv-skeleton {
  border: 1px solid rgb(var(--v-theme-outline-variant));
  border-radius: var(--mp-radius-12);
  background: rgb(var(--v-theme-surface));
  padding: var(--mp-space-14);
}

.dv-skeleton__top {
  margin-bottom: var(--mp-space-12);
}

.dv-skeleton__bars {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.dv-skeleton__bar {
  height: var(--mp-space-14);
  border-radius: var(--mp-component-chip-radius);
  background: rgb(var(--v-theme-surface-variant));
  width: 100%;
  animation: dvShimmer 1.4s ease-in-out infinite;
}

.dv-skeleton__bar--mid { width: 80%; }
.dv-skeleton__bar--narrow { width: 55%; }

@keyframes dvPulse {
  0%, 100% { opacity: 0.55; transform: scale(0.92); }
  50% { opacity: 1; transform: scale(1.08); }
}

/* ─── Voice dictation + quick replies ─────────────────────────────── */
.dv-composer__mic--live {
  color: var(--dv-accent);
  animation: dvPulse 1.4s ease infinite;
}

.dv-quick-replies {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-8);
}

/* Follow-up refinements: lighter than a starting point, several to a row. */
.dv-quick-replies--compact {
  gap: var(--mp-space-6);
  margin-top: 0;
}

.dv-quick-replies--compact .dv-landing__pill {
  min-height: var(--mp-component-segmented-height-sm);
  padding: var(--mp-space-4) var(--mp-space-12);
  gap: var(--mp-space-6);
}

.dv-quick-list {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
  margin-top: var(--mp-space-4);
}

/* Scoped under .dv-quick-list so these beat MpListRow's own boxed styles. */
.dv-quick-list .dv-quick-list__row {
  padding-block: var(--mp-space-8);
  border-color: var(--dv-border);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
}

.dv-quick-list .dv-quick-list__row:hover,
.dv-quick-list .dv-quick-list__row:focus-visible {
  border-color: var(--dv-accent);
  background: var(--dv-accent-soft);
  color: var(--dv-text-primary);
}

.dv-quick-list__icon {
  color: var(--dv-text-primary);
}

.dv-quick-list__label {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-compact);
}

.dv-quick-list__hint {
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-compact);
  color: var(--on-surface-muted);
}

.dv-quick-list__row:hover .dv-quick-list__hint,
.dv-quick-list__row:focus-visible .dv-quick-list__hint {
  color: var(--dv-text-secondary);
}

.dv-quick-list__row :deep(.mp-list-row__trailing .v-icon) {
  transform: rotate(45deg);
}

.dv-skeleton__pill {
  width: var(--mp-space-80);
  height: var(--mp-space-28);
  margin-top: var(--mp-space-4);
  border-radius: var(--mp-radius-full);
  background: rgb(var(--v-theme-surface-variant));
  animation: dvShimmer 1.4s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .dv-composer__mic--live {
    animation: none;
  }
}

@keyframes dvShimmer {
  0%, 100% { opacity: 0.65; }
  50% { opacity: 1; }
}

/* ─── Composer ─────────────────────────────────────────────────────── */
.dv-panel__composer {
  /* Matches body/header surface — the border-top hairline carries separation */
  flex-shrink: 0;
  padding: var(--mp-space-16) var(--mp-space-16) var(--mp-space-16);
  background: rgb(var(--v-theme-surface));
  border-top: 1px solid rgb(var(--v-theme-outline-variant));
}

.dv-composer__notice {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  margin-bottom: var(--mp-space-10);
  padding: var(--mp-space-6) var(--mp-space-8) var(--mp-space-6) var(--mp-space-12);
  border-radius: var(--mp-component-input-radius);
  border: 1px solid rgb(var(--v-theme-error), 0.28);
  background: rgb(var(--v-theme-error), 0.06);
  color: rgb(var(--v-theme-error));
  font-size: var(--mp-fontSize-13);
  line-height: 1.45;
}

.dv-composer__notice span {
  flex: 1;
}

.dv-composer__pills {
  display: flex;
  gap: var(--mp-space-6);
  margin-bottom: var(--mp-space-10);
  flex-wrap: wrap;
}

.dv-composer__pill {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  padding: var(--mp-space-6) var(--mp-space-12);
  border-radius: var(--mp-radius-full);
  border: 1px solid rgb(var(--v-theme-outline-variant));
  background: rgb(var(--v-theme-surface));
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  color: rgb(var(--v-theme-on-surface-variant));
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.dv-composer__pill:hover {
  background: rgb(var(--v-theme-surface-variant));
  border-color: rgb(var(--v-theme-outline));
  color: rgb(var(--v-theme-on-surface));
}

/* Gemini-style composer: tall rounded box — text on top, action row at bottom */
.dv-composer__field {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--mp-space-4);
  padding: var(--mp-space-10) var(--mp-space-10) var(--mp-space-8) var(--mp-space-14);
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgb(var(--v-theme-outline-variant));
  border-radius: var(--mp-radius-20);
  box-shadow: inset 0 0 0 1px rgb(var(--v-theme-outline-variant));
  transition: border-color 120ms ease, box-shadow 120ms ease;
}

.dv-composer__field:focus-within {
  border-color: var(--dv-accent);
  box-shadow: inset 0 0 0 2px var(--dv-accent);
}

.dv-composer__input {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  font-size: var(--mp-fontSize-14);
  line-height: 1.4;
  color: rgb(var(--v-theme-on-surface));
  padding: var(--mp-space-6) var(--mp-space-4) var(--mp-space-2);
  font-family: inherit;
}

.dv-composer__actions {
  display: flex;
  align-items: center;
  gap: var(--mp-space-2);
}

/* Stop and Send travel together, at the end of the row (a margin on each split the free space between them). */
.dv-composer__send-group {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
  margin-left: auto;
}

.dv-composer__note {
  margin: var(--mp-space-8) 0 0;
  text-align: center;
  font-size: var(--mp-fontSize-12);
  line-height: 1.3;
  color: rgb(var(--v-theme-on-surface-variant));
}

.dv-composer__input::placeholder {
  color: var(--dv-text-secondary);
}

.dv-composer__send {
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border-radius: var(--mp-radius-full);
  border: none;
  background: var(--dv-grad);
  /* P5.5: the gradient is a fill, so it states its own ink. --dv-on-accent
     exists for exactly this and was not being applied — the icon inherited
     the composer's text color instead. */
  color: var(--dv-on-accent);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: filter 120ms ease, opacity 120ms ease;
}

.dv-composer__send:hover {
  filter: brightness(1.05);
}

.dv-composer__send:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.dv-composer__send:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Stop button — same round footprint as Send, neutral fill */
.dv-composer__stop {
  background: rgb(var(--v-theme-on-surface));
}

.dv-composer__stop:hover {
  filter: brightness(1.2);
}

.dv-composer__stop .dv-composer__stop-icon,
.dv-composer__stop .dv-composer__stop-icon :deep(svg) {
  color: rgb(var(--v-theme-surface)) !important;
}
</style>
