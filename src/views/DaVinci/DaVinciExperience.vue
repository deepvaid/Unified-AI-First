<script setup lang="ts">
// Da Vinci AI experience — native port of the "Marojarvis" voice-first prototype
// (formerly linked externally as https://davinci-ai-first.vercel.app).
// fullPage route: the app shell + copilot drawer are unmounted, so this view
// owns the mic exclusively and provides its own exits (Esc / close).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import { storeToRefs } from 'pinia'
import DvOrbCanvas from '@/components/copilot/voice/DvOrbCanvas.vue'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import DvIntentCardList from '@/components/copilot/voice/DvIntentCardList.vue'
import DvCampaignOnboardingCard from '@/components/copilot/DvCampaignOnboardingCard.vue'
import DvDashboardTip from '@/components/copilot/DvDashboardTip.vue'
import DvSetupOnboardingCard from '@/components/copilot/DvSetupOnboardingCard.vue'
import DvToastStack from '@/components/copilot/DvToastStack.vue'
import DvToolSteps from '@/components/copilot/DvToolSteps.vue'
import DvVisitorWelcome from '@/components/copilot/DvVisitorWelcome.vue'
import DvWidgetDraftCard from '@/components/copilot/DvWidgetDraftCard.vue'
import { useDaVinciVoice, VoiceError } from '@/composables/useDaVinciVoice'
import { jobOutcome, type DvCardDescriptor, type DvIntentResult, type DvQuickReply } from '@/composables/useDaVinciIntents'
import { geminiHistory, makeId, repliesLive } from '@/davinci/conversation'
import { pressedWords } from '@/davinci/pressed'
import { describeBrowser } from '@/davinci/browserName'
import { GUEST_GREETING, GUEST_GREETING_CLIP, greetingFor, tourGreetingFor } from '@/davinci/greeting'
import { catalogLines } from '@/davinci/catalogLine'
import { isSignOff } from '@/davinci/phrases'
import { useDaVinciResponder, type DvAssistantTurn, type DvFlowResponse } from '@/composables/useDaVinciResponder'
import {
  useDaVinciCampaignOnboarding,
  type CampaignOnboardingResponse,
} from '@/composables/useDaVinciCampaignOnboarding'
import {
  setupHandoffFollowText,
  useDaVinciSetupOnboarding,
  type SetupOnboardingResponse,
} from '@/composables/useDaVinciSetupOnboarding'
import { trackDaVinciOnboardingEvent } from '@/composables/useDaVinciOnboardingAnalytics'
import { useDaVinciHistory } from '@/composables/useDaVinciHistory'
import { useDaVinciToasts } from '@/composables/useDaVinciToasts'
import { useKeptFocus } from '@/composables/useKeptFocus'
import {
  useCopilotStore,
  type CampaignOnboardingProps,
  type ChatMessage,
  type DraftSetProps,
  type IntentCardsProps,
  type SetupOnboardingProps,
} from '@/stores/useCopilot'
import { useDaVinciOnboardingStore, type DaVinciInputMode } from '@/stores/useDaVinciOnboarding'
import { useDaVinciSetupStore, type SetupEntry } from '@/stores/useDaVinciSetup'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { useUserProfile } from '@/stores/useUserProfile'
import { dashboardTipSeen, markDashboardTipSeen } from '@/visitor/dashboardTip'
import { samePerson } from '@/visitor/visitorName'
import { forgetStartChoice, markStartChosen, startChosen } from '@/visitor/startChoice'
import { useDemoTourNav, useDemoTourStore } from '@/stores/useDemoTour'

const route = useRoute()
const router = useRouter()
const voice = useDaVinciVoice()
// One reply path shared with the drawer: flows → lane → reply.
const responder = useDaVinciResponder()
const { intents } = responder
const campaignOnboarding = useDaVinciCampaignOnboarding()
const setupOnboarding = useDaVinciSetupOnboarding()
const { pushToast } = useDaVinciToasts()
const profile = useUserProfile()
// A tour link (`?tour=b2b`): the greeting names the tour, and one button under it starts it, in place of
// the starter prompts. It shows with a conversation on the page too (a tour link opened from What's new
// after a chat): the tour card waits on this page, so this button is the only way to start. Only on the plain path: the guided setup and campaign pages have their own start.
const tour = useDemoTourStore()
const tourNav = useDemoTourNav()
const tourOffered = computed(() => tour.isOffered && plainPath.value)
const copilot = useCopilotStore()
const onboarding = useDaVinciOnboardingStore()
const setupStore = useDaVinciSetupStore()
const setupGuide = useOnboardingStore()
const { messages, chatMode } = storeToRefs(copilot)

const accountId = computed(() => {
  const id = Array.isArray(route.params.accountId) ? route.params.accountId[0] : route.params.accountId
  return id ?? ''
})

const inputText = ref('')
// What to say first — one prompt per thing Da Vinci does well aloud. Shown until the conversation begins,
// mic live or not: an empty orb gave a first-time visitor (and a presenter) nothing to go on. They used to
// appear only while the text field had focus.
const STARTERS: DvQuickReply[] = [
  { label: 'Show me around', value: 'Show me around', icon: 'route' },
  { label: 'Open a new store', value: 'Open a new store', icon: 'store' },
  { label: 'How’s revenue this week?', value: "How's revenue this week?", icon: 'trending-up' },
  { label: 'What needs my attention today?', value: 'What needs my attention today?', icon: 'list-checks' },
  { label: 'Draft a flash sale campaign for my VIPs', value: 'Draft a flash sale campaign for my VIP customers', icon: 'megaphone' },
  { label: 'Win back customers who haven’t bought in 90 days', value: "Win back customers who haven't bought in 90 days", icon: 'user-round-check' },
]
const captionText = ref('')
const voiceRecoveryMessage = ref('')
const threadEl = ref<HTMLElement | null>(null)
const hasThread = computed(() => messages.value.length > 0)
const busy = computed(() => voice.state.value !== 'idle')
const avatarSpeed = computed(() => ({ idle: 1, listening: 2.4, thinking: 1.6, speaking: 1.4 })[voice.state.value])
// Guided setup (post-signup / post-checkout) is the primary arrival flow;
// `?onboarding=campaign` stays as a back-compat entry to the campaign wizard.
const setupEntry = computed(
  () => route.query.onboarding === 'setup' || (setupStore.activeAccountId === accountId.value && setupStore.isActive),
)
const campaignEntry = computed(
  () => !setupEntry.value
    && (route.query.onboarding === 'campaign' || (onboarding.activeAccountId === accountId.value && onboarding.isActive)),
)
function setupEntryKind(): SetupEntry {
  if (route.query.entry === 'checkout') return 'checkout'
  return route.query.onboarding === 'setup' ? 'signup' : 'manual'
}
// Signup already granted the mic and unlocked audio; while the handoff auto-start
// runs, suppress the welcome so the greeting is captioned instead of hidden behind
// stale buttons.
const voiceHandoff = ref(false)
const welcomeVisible = computed(() => {
  if (voiceHandoff.value) return false
  if (setupEntry.value) {
    const stage = setupStore.activeSession?.stage
    return !stage || stage === 'welcome'
  }
  if (campaignEntry.value) {
    const stage = onboarding.activeSession?.stage
    return !stage || stage === 'welcome' || stage === 'consent'
  }
  return false
})
const welcomeEyebrow = computed(() =>
  setupEntry.value ? 'Your guided setup, with Da Vinci' : 'Your first campaign, guided by Da Vinci',
)
const welcomeTitle = computed(() =>
  setupEntry.value ? 'Let’s get your account working.' : 'Turn your first idea into an editable email campaign.',
)
const welcomeCopy = computed(() => {
  if (!setupEntry.value) {
    return 'I’ll check your setup, explain what’s missing, and prepare a draft. You control the content, timing, and send — I won’t send anything.'
  }
  if (setupEntryKind() === 'checkout') {
    return 'Your plan is live. I’ll explain what matters, take you to the right pages, and keep track as you go — you make every change. I never save, publish, or send anything.'
  }
  return 'I’ll show you around, explain what matters, and take you to the right pages — you make every change. I never save, publish, or send anything.'
})
let micPermissionTracked = false
// Set the moment the view unmounts. Every async step of the voice flow checks it: an `await` that
// resolves after the merchant left must not arm listeners, speak, or open the mic on the next page.
let disposed = false

// ── Live (hands-free) conversation ───────────────────────────────────────────
const liveActive = ref(false)
let loopToken = 0
let autoStarted = false
// True when the cold-load greeting couldn't play (browser blocked autoplay until
// a user gesture). Puts a Start button in the mic's place that speaks the greeting
// on the click — so it works on a fresh load / shared link.
const audioBlocked = ref(false)
// How the first open asks for its one click. Three are built to compare, behind `?start=`; naming one in
// the address also shows it when sound is already allowed. Once one is chosen, the others and this
// switch are deleted.
type StartVariant = 'muted' | 'welcome' | 'orb'
const startForced = computed(() => ['muted', 'welcome', 'orb'].includes(String(route.query.start)))
const startVariant = computed<StartVariant>(() => (startForced.value ? (route.query.start as StartVariant) : 'muted'))
// The first-open state is on screen: sound is held back and nothing has begun. Not with voice switched
// off — there is no sound to turn on, and the line under the mic already says so.
const startShowing = computed(() => audioBlocked.value && !busy.value && !hasThread.value && !voice.muted.value)
// Muted start keeps the page as it is; the other two cover the mic and message box until the click.
const mutedStart = computed(() => startShowing.value && startVariant.value === 'muted')
const startCovers = computed(() => startShowing.value && startVariant.value !== 'muted')
// The mic and the message box are on the page: the orb's ring frames the mic, clear of everything else.
const orbFramesMic = computed(() => !welcomeVisible.value && !startCovers.value && !namePromptOpen.value)

// ── The visitor's name ───────────────────────────────────────────────────────
// The link's first screen (DvVisitorWelcome), once per tab: what to call the visitor, and how they want to
// start, talking to Da Vinci or in Maropost itself. Also on a personal `?name=` link, with the name filled
// in, so every link offers both ways in. Not on the guided setup paths: they arrive from a signup.
const plainPath = computed(() => !setupEntry.value && !campaignEntry.value)
const namePromptOpen = ref(plainPath.value && !startChosen())
const nameCard = ref<InstanceType<typeof DvVisitorWelcome> | null>(null)
// Every attempt at the greeting takes a number. One that wakes from an `await` to find a later attempt,
// or the name card open again, drops out rather than greet by a name that is no longer right.
let greetRun = 0
const greetStale = (run: number) => disposed || run !== greetRun || namePromptOpen.value
// The second click of a double-click on Continue must not land on the mic or a starter that has just
// appeared under the pointer: the page takes no clicks for a moment after the card closes.
const settling = ref(false)
let settleTimer: ReturnType<typeof setTimeout> | null = null
// Muted start: the greeting writes itself out as a caption while the page waits for its click.
const typedGreeting = ref('')
let typeTimer: ReturnType<typeof setInterval> | null = null
let greetProbe: ReturnType<typeof setTimeout> | null = null
// When autoplay is blocked, the first interaction anywhere on the screen speaks
// the greeting — so it plays on every fresh load without hunting for the mic.
let gestureGreetCleanup: (() => void) | null = null
// What a browser takes as leave to play sound, by touch, mouse and keyboard alike.
const GESTURE_EVENTS = ['touchend', 'click', 'keydown'] as const
// Every tap and key press on the page switches sound on from inside itself (a phone allows it nowhere
// else), so the mic, Send and the starters are heard too, and sound comes back after a phone call.
const unlockOnGesture = () => voice.unlockAudio()
// Greeting prefetch handle — the speak paths await this (capped) so an immediate
// auto-greet doesn't race its own cache seed and needlessly stream the greeting.
let greetingPrefetch: Promise<void> | null = null
const greetingReady = () =>
  Promise.race([greetingPrefetch ?? Promise.resolve(), new Promise<void>((r) => setTimeout(r, 600))])
// Grant re-probe: some browsers permit autoplay without any gesture (enterprise
// AutoplayAllowlist, --autoplay-policy flag, Safari per-site Auto-Play, Chrome MEI).
// While blocked, poll for that grant and greet the moment audio is allowed — zero tap.
let grantProbeCleanup: (() => void) | null = null
// Personalized greeting — spoken aloud on open, and captioned on screen. The words are in
// src/davinci/greeting.ts, shared with the script that records the clip.
const greetingText = computed(() => (tourOffered.value ? tourGreetingFor(profile.firstName, tour.tour!.name) : greetingFor(profile.firstName)))
// Diagnostic overlay: append ?debug=1 to the URL to see voices / chosen voice
// (local vs REMOTE) / last TTS lifecycle event / speaking state on the page itself.
const showDebug = computed(() => route.query.debug === '1')
// One screenshot of the box should answer "why is there no voice on this machine?": the browser and the
// version it loaded, whether voice is on, what became of the greeting, whether sound and the microphone
// are allowed. It used to report only the browser's backup voice, so a working session and a silent one
// read the same.
const greetingStatus = ref(namePromptOpen.value ? 'waiting for a name' : 'not started')
const debugStatic = {
  browser: typeof navigator === 'undefined' ? '' : describeBrowser(navigator.userAgent),
  // The entry script's hashed file name identifies the build a browser is holding on to.
  version:
    Array.from(document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]'))
      .map((script) => script.src)
      .find((src) => src.includes('/assets/'))
      ?.split('/')
      .pop()
      ?.replace(/\.js.*$/, '') ?? 'local development build',
}
const debugLive = ref({
  window: '',
  device: '',
  sound: '',
  readyClips: 0,
  input: null as string | null,
  mic: 'checking…',
})
let debugTimer: ReturnType<typeof setInterval> | null = null
async function refreshDebug() {
  let mic = 'unknown (this browser does not say)'
  try {
    mic = (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state
  } catch {
    /* Firefox and older Safari do not answer for the microphone */
  }
  debugLive.value = { window: `${window.innerWidth}×${window.innerHeight}`, ...voice.diagnostics(), mic }
}
/** The browser has been asked for the microphone and has not opened it: its own question is still unanswered. */
const waitsForMic = ref(false)
let micWait: ReturnType<typeof setTimeout> | null = null
watch(() => voice.isListening.value && !voice.isMicOpen.value, (waiting) => {
  if (micWait) clearTimeout(micWait)
  waitsForMic.value = false
  // Each new listen has a short gap of its own, which is no question.
  if (waiting) micWait = setTimeout(() => { waitsForMic.value = true }, 700)
})
// The words being spoken, as a caption. An answer in the thread is already on screen: only the greeting is not.
const spokenLine = computed(() =>
  (hasThread.value && captionText.value !== greetingText.value ? '' : captionText.value) || 'Speaking…',
)
// Short microcopy beside the mic — invites at rest, mirrors state when busy/live.
const stageHint = computed(() => {
  if (liveActive.value) {
    switch (voice.state.value) {
      case 'listening':
        return voice.interimTranscript.value || (waitsForMic.value ? 'Allow the microphone to talk' : 'Listening…')
      case 'thinking':
        return 'Thinking…'
      case 'speaking':
        return spokenLine.value
      default:
        return 'Starting…'
    }
  }
  if (voice.state.value === 'thinking') return 'Thinking…'
  if (voice.state.value === 'speaking') return spokenLine.value
  if (mutedStart.value) return typedGreeting.value
  // Said in the line itself: the reason used to sit in a tooltip on the mic, which a phone never shows.
  return voice.sttSupported ? 'Tap to talk' : 'Voice input is not available in this browser. Type below.'
})

/** The state of the conversation in words, read out as it changes. Answers are announced by the thread itself. */
const stateSaid = computed(() => {
  if (voice.state.value === 'listening') return waitsForMic.value ? 'Allow the microphone to talk' : 'Listening'
  if (voice.state.value === 'thinking') return 'Thinking'
  if (voice.state.value === 'speaking') return ''
  return hasThread.value && !liveActive.value ? 'Not listening' : ''
})

// A browser that keeps nothing (storage full or blocked): said once, not found out after a refresh.
const { cannotKeep } = useDaVinciHistory()
watch(cannotKeep, (say) => {
  if (say) pushToast({ tone: 'warning', title: 'This browser can’t keep our conversation', sub: 'It will be gone when you refresh or close this page.' })
}, { immediate: true })

// Interrupt, End conversation and the starters go away as they are pressed: the keyboard goes on to the microphone.
const page = ref<HTMLElement | null>(null)
useKeptFocus(page, () => page.value?.querySelector<HTMLElement>('.dvx__centermic:enabled, .dvx__input'))

/**
 * Brings the newest message into view from its START. Scrolling to the very bottom hid a reply's own
 * sentence above a tall card (a revenue reply showed the chart's lower half and nothing else on a laptop
 * screen). A short message still ends up at the bottom — the browser clamps the offset.
 */
function scrollThread() {
  nextTick(() => {
    const thread = threadEl.value
    if (!thread) return
    const target = thread.querySelector<HTMLElement>('.dvx__turn:last-child')
    // Keep the thread's own top inset above the turn, so its label isn't flush against the edge.
    const inset = parseFloat(getComputedStyle(thread).paddingTop) || 0
    const top = target
      ? target.getBoundingClientRect().top - thread.getBoundingClientRect().top + thread.scrollTop - inset
      : thread.scrollHeight
    thread.scrollTo({ top, behavior: 'smooth' })
  })
}

// An answer shows from its first line, so a tall card's button ("Select Add widget…") can be under the fold of the
// thread: said, and one press away.
const moreBelow = ref(false)
function lookBelow() {
  const thread = threadEl.value
  moreBelow.value = !!thread && thread.scrollHeight - thread.clientHeight - thread.scrollTop > 48
}
function showMore() {
  const thread = threadEl.value
  thread?.scrollBy({ top: thread.clientHeight * 0.8, behavior: 'smooth' })
}
let threadSize: ResizeObserver | null = null
watch(threadEl, (thread) => {
  threadSize?.disconnect()
  if (!thread || typeof ResizeObserver === 'undefined') return lookBelow()
  threadSize = new ResizeObserver(lookBelow) // a chart draws itself after the answer has landed
  threadSize.observe(thread)
  for (const turn of thread.children) threadSize.observe(turn)
})
watch(() => messages.value.length, () => nextTick(() => {
  const last = threadEl.value?.lastElementChild
  if (last) threadSize?.observe(last)
  lookBelow()
}))
onBeforeUnmount(() => threadSize?.disconnect())

type ExperienceResponse = CampaignOnboardingResponse | DvIntentResult | SetupOnboardingResponse

function appendAssistantResponse(response: ExperienceResponse) {
  messages.value.push(responder.flowMessage(response))
  chatMode.value = true
  if ('onboardingCard' in response && response.onboardingCard) {
    const blockers = response.onboardingCard.items?.filter((item) => item.status !== 'ready').length ?? 0
    trackDaVinciOnboardingEvent('readiness_shown', accountId.value, { blockers })
  }
  scrollThread()
}

function draftSetFor(message: ChatMessage): DraftSetProps | null {
  const component = message.componentData?.find((item) => item.type === 'widgetDraftSet')
  return component ? component.props as DraftSetProps : null
}

function intentCardsFor(message: ChatMessage): IntentCardsProps | null {
  const component = message.componentData?.find((item) => item.type === 'intentCards')
  return component ? component.props as IntentCardsProps : null
}

function onboardingCardFor(message: ChatMessage): CampaignOnboardingProps | null {
  const component = message.componentData?.find((item) => item.type === 'campaignOnboarding')
  return component ? component.props as CampaignOnboardingProps : null
}

function setupCardFor(message: ChatMessage): SetupOnboardingProps | null {
  const component = message.componentData?.find((item) => item.type === 'setupOnboarding')
  return component ? component.props as SetupOnboardingProps : null
}

// A reply still being worked out is dropped if the merchant starts a New chat (or opens another
// conversation) — it must never land in the fresh thread. If they LEAVE instead, it still lands in
// the thread it was asked in (the drawer shows it), silently: nothing is spoken after they have gone.
let generation = 0
let replyAbort: AbortController | null = null

interface Turn {
  text: string
  turnId: string
  /** The conversation it was asked in. */
  home: ReturnType<typeof copilot.home>
}

/** An answer is being worked out. What is sent meanwhile waits its turn: it used to drop the first question, or itself. */
let working = false
let waiting: Turn[] = []
/** Each run of the conversation takes a number: one that a newer message has taken over neither speaks nor listens. */
let talk = 0
/** The conversation was ended while an answer was on its way: the answer still lands, and is not spoken. */
let hushed = false

/** Puts the merchant's words on screen at once. */
function showTurn(text: string): Turn {
  const turnId = makeId('u')
  messages.value.push({ id: turnId, role: 'user', text })
  chatMode.value = true
  inputText.value = ''
  scrollThread()
  return { text, turnId, home: copilot.home() }
}

/** Works out one answer and shows it. Returns what to say aloud, or null when there is nobody to say it to. */
async function respond({ text, turnId, home }: Turn): Promise<string | null> {
  const gen = ++generation
  const epoch = copilot.threadEpoch
  replyAbort?.abort()

  voice.setThinking(true)
  // Small pacing floor so a cached/canned reply doesn't pop in jarringly. Trimmed from
  // ~620-1040ms → ~200-400ms: real TTS latency now supplies the "processing" beat, and
  // for LLM turns this runs concurrently with the (slower) brain call anyway.
  const minDelay = new Promise<void>((r) => setTimeout(r, 200 + Math.random() * 200))

  // Routing precedence is the responder's, identical to the drawer: guided setup →
  // campaign wizard → widget drafts / canned intents / the advisor (with the workspace context).
  const flow = responder.flowTurn(text, accountId.value)
  let flowResponse: DvFlowResponse | null = null
  let notices: DvFlowResponse[] = []
  let turn: DvAssistantTurn | null = null
  if (flow.kind === 'pass') {
    notices = flow.notices
    const plan = responder.plan(text)
    const controller = plan.lane === 'gemini' ? new AbortController() : null
    replyAbort = controller
    try {
      turn = await responder.reply(plan, text, { history: geminiHistory(messages.value, turnId), signal: controller?.signal, handOverProducts: true })
    } catch {
      turn = responder.offlineTurn()
    } finally {
      // Only this turn's controller: a stale finally must not null a newer turn's.
      if (replyAbort === controller) replyAbort = null
    }
  } else {
    flowResponse = flow.response
  }
  await minDelay
  if (copilot.isElsewhere(home)) {
    if (turn) copilot.land(home, turn.message) // another account, or another conversation, is on screen: the answer stays with the question
    return null
  }
  if (gen !== generation || epoch !== copilot.threadEpoch) return null
  if (disposed) {
    // Left mid-reply: the answer belongs to the thread it was asked in, so it lands — but silently
    // (no speech, no mic, no navigation).
    notices.forEach((notice) => appendAssistantResponse(notice))
    if (flowResponse) appendAssistantResponse(flowResponse)
    else if (turn) copilot.land(home, turn.message)
    return null
  }

  voice.setThinking(false)
  notices.forEach((notice) => appendAssistantResponse(notice))
  if (flowResponse) {
    appendAssistantResponse(flowResponse)
    const speech = flowResponse.speech ?? flowResponse.reply
    if ('exitToDashboard' in flowResponse && flowResponse.exitToDashboard) {
      captionText.value = speech
      exitSetupToDashboard()
      return null
    }
    return speech
  }
  const landed = turn!
  messages.value.push(landed.message)
  chatMode.value = true
  scrollThread()
  return landed.speech
}

/** "I'm done", to a setup task or a campaign check that asked to be told so: no goodbye. */
const reportsDone = (text: string): boolean =>
  /\b(?:done|finished)\b/i.test(text) && (setupStore.isEngagedFor(accountId.value) || onboarding.isEngagedFor(accountId.value))

/**
 * The conversation: answers what was asked, then whatever was sent meanwhile, says the last answer aloud, and in a
 * hands-free session listens again. The one place that opens the microphone after an answer, so it is never open
 * while Da Vinci speaks.
 */
async function converse(first: Turn) {
  owed = null
  const run = ++talk
  hushed = false
  loopToken++ // the listen under way is over
  voice.abortListening()
  voice.cancelSpeech() // and so is the answer being spoken: it is not talked over while the next is worked out
  let turn: Turn | undefined = first
  while (turn) {
    // It waited, and another conversation was begun meanwhile: it is not asked there.
    if (copilot.isElsewhere(turn.home)) return
    if (isSignOff(turn.text) && !reportsDone(turn.text)) {
      if (!waiting.length) return signOff(run)
      turn = waiting.shift() // "that's all", and then one more thing
      continue
    }
    working = true
    let speech: string | null
    try {
      speech = await respond(turn)
    } finally {
      if (run === talk) working = false
    }
    if (run !== talk) return
    turn = waiting.shift()
    if (turn || disposed || hushed || speech === null) continue // on screen; what comes after it is what is heard
    captionText.value = speech
    await voice.speak(speech)
    if (run !== talk) return
  }
  if (!disposed && liveActive.value) void armListening()
}

/**
 * What pressing a card's button did, aloud: whoever talks to this page may not be looking at it. It takes the place
 * of a line still being said, and what was to follow that line follows this one: listening after the greeting, the end after a goodbye.
 */
let owed: 'end' | 'listen' | null = null // kept from one press to the next
async function sayOutcome(line: string) {
  if (working || voice.muted.value) return // an answer is on its way, and is what is heard next
  if (saysGoodbye) owed = 'end'
  else if (voice.state.value === 'speaking' && captionText.value === greetingText.value) owed = 'listen'
  const run = ++talk
  hushed = false
  loopToken++
  voice.abortListening()
  voice.cancelSpeech()
  captionText.value = line
  await voice.speak(line)
  if (run !== talk || disposed) return
  const next = owed
  owed = null
  if (next === 'end') endLive()
  else if (liveActive.value) void armListening()
  else if (next === 'listen') listenAfterGreeting()
}

/** Typed / quick-reply turn. In live mode it interjects, then resumes the listen loop. */
function sendText(raw: string) {
  voice.unlockSpeech() // prime TTS + mic within the gesture (Safari/iOS autoplay)
  const text = raw.trim()
  if (!text) return
  audioBlocked.value = false // this click or key press is the one the browser was waiting for
  greetRun++ // a greeting on its way gives way
  const turn = showTurn(text)
  if (working) waiting.push(turn)
  else void converse(turn)
}

function onSend() {
  sendText(inputText.value)
}

function onQuickReply(value: string) {
  // The second click of a double-click: that question is on screen and being answered.
  if (working && messages.value[messages.value.length - 1]?.text === value) return
  sendText(value)
}

function prepareOnboardingSession() {
  if (setupEntry.value) setupStore.begin(accountId.value, { entry: setupEntryKind() })
  else {
    onboarding.begin(accountId.value)
    copilot.beginOnboarding(accountId.value)
  }
}

/** First flow turn — guided setup on the primary arrival, campaign wizard on back-compat links. */
function startFlowResponse(inputMode: DaVinciInputMode): ExperienceResponse {
  return setupEntry.value
    ? setupOnboarding.start(accountId.value, inputMode, { entry: setupEntryKind() })
    : campaignOnboarding.start(accountId.value, inputMode)
}

/** Greets the user by name before the first question, on both the voice and text paths. */
function appendGreeting() {
  const greeting = greetingText.value
  appendAssistantResponse({ intent: 'fallback', reply: greeting, speech: greeting, cards: [] })
  return greeting
}

function continueByTyping() {
  talk++ // the greeting being said, and the question that would follow it
  prepareOnboardingSession()
  endLive()
  copilot.setReadAloud(false)
  trackDaVinciOnboardingEvent('onboarding_started', accountId.value, { inputMode: 'text' })
  trackDaVinciOnboardingEvent('input_mode_selected', accountId.value, { inputMode: 'text' })
  appendGreeting()
  const response = startFlowResponse('text')
  appendAssistantResponse(response)
  nextTick(() => {
    document.querySelector<HTMLInputElement>('.dvx__input')?.focus()
  })
}

async function enableVoiceOnboarding() {
  if (disposed) return
  const run = ++talk
  /** A press, a typed message or New chat took over: what is left of this neither speaks nor listens. */
  const over = () => disposed || run !== talk
  prepareOnboardingSession()
  voiceRecoveryMessage.value = ''
  copilot.setReadAloud(true)
  trackDaVinciOnboardingEvent('onboarding_started', accountId.value, { inputMode: 'voice' })
  trackDaVinciOnboardingEvent('input_mode_selected', accountId.value, { inputMode: 'voice' })
  trackDaVinciOnboardingEvent('microphone_permission', accountId.value, { outcome: 'requested' })
  voice.setMuted(false)
  voice.unlockSpeech()
  // Greet by name first, then ask the first question — each captioned as it is spoken.
  const greeting = appendGreeting()
  captionText.value = greeting
  await voice.playChime('open')
  if (over()) return
  await voice.speak(greeting)
  if (over()) return
  // From here the conversation is hands-free: a goal pressed while the question is said is answered, and then heard.
  liveActive.value = voice.sttSupported
  const response = startFlowResponse('voice')
  appendAssistantResponse(response)
  captionText.value = response.speech ?? response.reply
  await voice.speak(response.speech ?? response.reply)
  if (over() || !liveActive.value) return
  void armListening()
}

/**
 * Says why the mic stopped. The line under the mic always appears — a session that ended without a word
 * left the presenter looking at "Tap to talk" with no idea the mic was blocked. `quiet` drops only the toast.
 */
function reportVoiceError(err: unknown, { quiet = false } = {}) {
  if (!(err instanceof VoiceError)) return
  const toast = (input: Parameters<typeof pushToast>[0]) => {
    if (!quiet) pushToast(input)
  }
  if (err.code === 'permission') {
    trackDaVinciOnboardingEvent('microphone_permission', accountId.value, { outcome: 'denied' })
    trackDaVinciOnboardingEvent('voice_recovery', accountId.value, { reason: 'permission' })
    voiceRecoveryMessage.value = 'Microphone access is blocked. Allow it in browser settings, or continue by typing.'
    toast({ tone: 'warning', title: 'Microphone blocked', sub: 'Allow microphone access in your browser settings' })
  } else if (err.code === 'network') {
    trackDaVinciOnboardingEvent('voice_recovery', accountId.value, { reason: 'network' })
    voiceRecoveryMessage.value = 'Voice is unavailable right now. Check your connection, or continue by typing.'
    toast({ tone: 'warning', title: 'Voice service unavailable', sub: 'Check your connection — you can type instead' })
  } else if (err.code === 'audio') {
    trackDaVinciOnboardingEvent('voice_recovery', accountId.value, { reason: 'no-microphone' })
    voiceRecoveryMessage.value = 'No microphone was found. Connect one, or continue by typing.'
    toast({ tone: 'warning', title: 'No microphone found' })
  } else if (err.code === 'unknown') {
    voiceRecoveryMessage.value = 'Voice input stopped. Tap the mic to try again, or continue by typing.'
  }
}

// A listen that comes back empty almost at once did not hear silence (that takes the browser several
// seconds): something ended it — another tab or window that starts speech recognition does. Re-arming
// straight away restarted the mic over a thousand times a second, froze the page, and cut the other tab
// off just as often. So the loop waits a little longer each time, and after a few in a row stops and says why.
const CUT_SHORT_MS = 1000
const MAX_CUT_SHORT = 4
let cutShort = 0

/** One listen → respond turn, then re-arm — the continuous hands-free loop.
 *  `silent` suppresses the error toast for the first auto-start arm, where a
 *  cold-load mic may be blocked by the browser until the user interacts. */
async function armListening(silent = false) {
  if (!liveActive.value || disposed) return
  const myToken = ++loopToken
  const startedAt = performance.now()
  let text = ''
  try {
    text = await voice.startListening({ owner: 'experience', withAnalyser: true })
    if (!micPermissionTracked) {
      micPermissionTracked = true
      trackDaVinciOnboardingEvent('microphone_permission', accountId.value, { outcome: 'allowed' })
    }
  } catch (err) {
    if (disposed) return
    reportVoiceError(err, { quiet: silent })
    endLive()
    return
  }
  if (disposed || myToken !== loopToken || !liveActive.value) return // superseded by a typed turn / ended / left
  if (!text) {
    // Silence never ends hands-free — keep listening until the user explicitly
    // ends the conversation (End button / Esc / leaving the page).
    if (performance.now() - startedAt >= CUT_SHORT_MS) {
      cutShort = 0
    } else if (++cutShort >= MAX_CUT_SHORT) {
      cutShort = 0
      voiceRecoveryMessage.value =
        'Voice input keeps being cut off — it may be in use in another tab or window. Close it there, then tap the mic.'
      endLive()
      return
    } else {
      await new Promise((r) => setTimeout(r, 400 * cutShort))
      if (disposed || myToken !== loopToken || !liveActive.value) return
    }
    void armListening()
    return
  }
  cutShort = 0
  void converse(showTurn(text))
}

/** "Thanks, that's all" ends a hands-free session the way it ends a call: a short goodbye, then the mic closes. */
let saysGoodbye = false
async function signOff(run: number) {
  const reply = 'Anytime. I’m here when you need me.'
  appendAssistantResponse({ intent: 'fallback', reply, speech: reply, cards: [] })
  captionText.value = reply
  saysGoodbye = true
  await voice.speak(reply)
  saysGoodbye = false
  if (!disposed && run === talk) endLive()
}

/** Tap to begin a hands-free conversation. */
function startLive() {
  voice.unlockSpeech() // mic permission + iOS audio unlock happen inside the tap
  if (liveActive.value) return
  interruptedAt = performance.now() // the same button now ends it: the second press of a double-click does not
  voiceRecoveryMessage.value = ''
  cutShort = 0
  greetRun++ // a greeting on its way, or being said, gives way: the microphone never opens over Da Vinci's voice
  hushed = false
  liveActive.value = true
  if (working) return // it listens once that answer has been given
  talk++
  voice.cancelSpeech()
  void armListening()
}

/** The greeting is being said: over a conversation too, when somebody comes back to it. */
let greeting = false
/** When Interrupt was pressed: End conversation takes its place, and the second press of a double-click is not for it. */
let interruptedAt = -Infinity
const isSecondPress = () => performance.now() - interruptedAt < 500

/** Interrupt: stops the voice. In a hands-free session, and over the greeting that opens one, it listens at once. */
function interrupt() {
  interruptedAt = performance.now()
  if (!liveActive.value && (greeting || !hasThread.value) && voice.sttSupported) startLive()
  else voice.cancelSpeech()
}

/** `quietly`: without the closing chime, when the page is being left. */
function endLive({ quietly = false } = {}) {
  const wasLive = liveActive.value
  liveActive.value = false
  loopToken++ // any in-flight listen continuation bails
  hushed = true // an answer on its way lands on screen, and is not spoken into a conversation that is over
  voice.abortListening()
  voice.cancelSpeech()
  if (!working) voice.setThinking(false)
  if (wasLive && !quietly) void voice.playChime('close') // comm channel signs off
}

/** Primary live control: interrupt while speaking, otherwise end the conversation. */
function onLiveControl() {
  if (voice.state.value === 'speaking') {
    interruptedAt = performance.now()
    voice.cancelSpeech() // → awaited speak resolves → loop re-listens
  } else if (!isSecondPress()) endLive()
}
/** Enter held down presses a button again and again: once is meant. */
function holdOnce(event: KeyboardEvent) {
  if (event.repeat) event.preventDefault()
}
function onEndPill() {
  if (!isSecondPress()) endLive()
}

/** After the greeting finishes speaking, drop into the hands-free listen loop. */
function listenAfterGreeting() {
  if (disposed || namePromptOpen.value) return
  // A thread carried over from the drawer no longer keeps the mic closed: whoever opens the voice
  // workspace and is greeted expects to be listened to. (A greeting that is interrupted — by a typed
  // message, say — never reaches here: `speak` only reports the end of speech that finished.)
  if (voice.sttSupported && !liveActive.value) {
    voiceRecoveryMessage.value = '' // the microphone is tried again: what was wrong with it is not on screen while it hears
    liveActive.value = true
    void armListening(true) // silent: no toast if the mic arm is blocked
  }
}

/**
 * On open: speak the greeting aloud, then auto-connect the mic (hands-free).
 * Best-effort — browsers block audio without a user gesture, so a cold refresh /
 * shared link stays silent; opening Da Vinci from inside the app carries the
 * gesture and auto-starts. We probe whether audio actually began: if it didn't,
 * we cancel the silent (blocked) utterance and show the Start button
 * (see audioBlocked) so the first click greets the user out loud.
 */
async function autoGreet() {
  if (autoStarted || namePromptOpen.value) return // the name card starts the greeting itself, from its click
  autoStarted = true
  const run = ++greetRun
  if (voice.muted.value) {
    greetingStatus.value = 'skipped — voice is switched off'
    return // respect "Voice off"
  }
  greetingStatus.value = 'starting…'
  voice.unlockSpeech()
  // A link opened cold cannot play sound until the page is clicked. Say so at once with a Start button,
  // rather than sitting silent while the probe below times out.
  if (startForced.value || !(await voice.tryUnlockAudio())) {
    if (!greetStale(run)) offerStart()
    return
  }
  await greetingReady() // let the pre-baked WAV land so the speak is a cache hit
  if (greetStale(run)) return
  await voice.playChime('open') // comm channel connects (no-op while autoplay is blocked)
  if (greetStale(run)) return
  let becameAudible = false
  greeting = true
  void voice.speak(greetingText.value, {
    onAudible: () => {
      becameAudible = true
      greetingStatus.value = 'playing'
      captionText.value = greetingText.value // the words on screen too — a room may not hear them
    },
    onend: () => {
      if (!becameAudible) return
      greetingStatus.value = 'played'
      greetingFinished()
    },
  }).then(greetingOver)
  // If audio never actually began (onAudible / real utterance.onstart), the browser
  // blocked autoplay. Trust becameAudible, NOT speechSynthesis.speaking — Chrome can
  // report speaking===true with no sound. The in-composable watchdog has already
  // retried once by now, so a still-silent greeting means a genuine block: stop the
  // dead utterance and surface tap-to-start. Window is generous so a slow-but-real
  // Chrome onset (after the voices gate + retry) isn't cut off.
  greetProbe = setTimeout(() => {
    greetProbe = null
    if (greetStale(run)) return
    if (!becameAudible && !liveActive.value && messages.value.length === 0) {
      voice.cancelSpeech()
      offerStart()
    }
    // Headroom for the voices gate (≤700ms) + one watchdog retry (450ms) before giving up. A greeting by
    // name has no clip to hand: it comes from the voice service, whose first sound takes about two
    // seconds, and is said by the browser's own voice when that service has not answered within four.
  }, greetingText.value === GUEST_GREETING ? 2400 : 6500)
}

/** The greeting is over, heard to its end or cut off. */
function greetingOver() {
  greeting = false
  if (greetingStatus.value.startsWith('playing')) greetingStatus.value = 'interrupted'
}

/** The greeting was heard to its end: open the mic, and it is now the moment for the dashboard tip. */
function greetingFinished() {
  listenAfterGreeting()
  tryOpenTip()
}

/**
 * Has the greeting's sound ready. The recorded clip is always fetched: it is the greeting for a visitor
 * without a name (the guided setup paths can have one). A greeting by name is never a recording: it is
 * asked of the voice service ahead of time only while the page waits (`ahead`); straight after the first
 * screen it is streamed instead, which starts sooner than a whole clip arrives.
 */
function seedGreeting(ahead: boolean) {
  const text = greetingText.value
  const recorded = voice.prefetchSpeech(GUEST_GREETING, GUEST_GREETING_CLIP)
  greetingPrefetch = text === GUEST_GREETING ? recorded : ahead ? voice.prefetchSpeech(text) : null
}

/** The browser is holding sound back until a click: show the Start button (see `audioBlocked`). */
function offerStart() {
  if (disposed || namePromptOpen.value) return
  // The page now waits for a click: time to have a greeting by name fetched whole.
  if (!greetingPrefetch) seedGreeting(true)
  greetingStatus.value = startForced.value
    ? `waiting for the first click (“${startVariant.value}” asked for in the address)`
    : 'held back by the browser — it plays after one click on the page'
  audioBlocked.value = true
  if (startVariant.value === 'muted') typeGreeting()
  // The first interaction *anywhere* speaks the greeting too, not only the control on screen.
  armGestureGreeting()
  // And keep probing for a no-gesture autoplay grant (policy/flag/Safari
  // setting/MEI) — the moment audio is permitted, greet with zero tap. Not when a variant was asked
  // for by name: sound may already be allowed there, and the probe would greet at once.
  if (!startForced.value) armGrantReprobe()
}

/** Muted start: write the greeting out a letter at a time (all at once under reduced motion). */
function typeGreeting() {
  stopTyping()
  typedGreeting.value = ''
  const full = greetingText.value
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    typedGreeting.value = full
    return
  }
  let shown = 0
  typeTimer = setInterval(() => {
    typedGreeting.value = full.slice(0, ++shown)
    if (shown >= full.length) stopTyping()
  }, 28)
}

function stopTyping() {
  if (typeTimer) clearInterval(typeTimer)
  typeTimer = null
}

/** "Type instead" on the Begin conversation screen: no greeting, straight to the message box. */
function typeInstead() {
  disarmGestureGreeting()
  disarmGrantReprobe()
  audioBlocked.value = false
  nextTick(() => document.querySelector<HTMLInputElement>('.dvx__input')?.focus())
}

/** While blocked, watch for a later autoplay grant and auto-greet the moment audio is
 *  permitted — never gives up: probes every 1s for the first ~30s, then every 3s, until
 *  a conversation starts or the view unmounts. Skips while the user is typing (composer
 *  focused) — the send flow owns that path. */
function armGrantReprobe() {
  if (grantProbeCleanup || disposed) return
  let fired = false
  let tries = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  const atRest = () =>
    !liveActive.value && messages.value.length === 0 && !voice.muted.value && voice.state.value === 'idle'
  const composerFocused = () => !!(document.activeElement as HTMLElement | null)?.closest('.dvx__composer')
  const fire = () => {
    if (disposed) {
      disarmGrantReprobe()
      return
    }
    if (fired || !atRest() || composerFocused()) return
    fired = true
    void startGreeting() // disarms this probe + the gesture listener internally
  }
  const check = async () => {
    if (fired) return
    if (disposed || !atRest()) {
      disarmGrantReprobe()
      return
    }
    if (await voice.tryUnlockAudio()) fire()
  }
  const schedule = () => {
    timer = setTimeout(async () => {
      await check()
      if (grantProbeCleanup && !fired) schedule() // keep probing; back off after ~30s
    }, ++tries <= 30 ? 1000 : 3000)
  }
  const offUnlock = voice.onAudioUnlocked(fire) // Chrome resolves a queued resume() on grant
  const onVis = () => void check()
  document.addEventListener('visibilitychange', onVis)
  grantProbeCleanup = () => {
    if (timer) clearTimeout(timer)
    timer = null
    offUnlock()
    document.removeEventListener('visibilitychange', onVis)
    grantProbeCleanup = null
  }
  void check() // immediate first probe — a policy-granted browser greets right away
  schedule()
}

function disarmGrantReprobe() {
  grantProbeCleanup?.()
}

/** Arm a one-shot listener: the first gesture anywhere (except typing in the
 *  composer or tapping the mic, which have their own flows) speaks the greeting. */
function armGestureGreeting() {
  if (gestureGreetCleanup || disposed) return
  const handler = (e: Event) => {
    const target = e.target as HTMLElement | null
    // Keys used to move around or leave must not start it: someone on a keyboard has to be able to
    // reach "Type instead" or the voice switch in silence.
    if (e instanceof KeyboardEvent && ['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(e.key)) return
    // Typing, the mic, the first-open controls and the top bar have their own handlers.
    if (target?.closest('.dvx__composer, .dvx__centermic, .dvx__start, .dvx__topbar')) return
    if (liveActive.value || messages.value.length > 0 || voice.muted.value) {
      disarmGestureGreeting()
      return
    }
    void startGreeting() // disarms internally + speaks within this gesture
  }
  // The finger lifting, not landing: a browser takes a touch as leave to play sound only on `touchend` or
  // `click`. `pointerdown` counted for a mouse alone, so on a phone the first tap began a greeting that
  // could not sound and took the "Sound is off" line away with it.
  for (const type of GESTURE_EVENTS) document.addEventListener(type, handler, true)
  gestureGreetCleanup = () => {
    for (const type of GESTURE_EVENTS) document.removeEventListener(type, handler, true)
    gestureGreetCleanup = null
  }
}

function disarmGestureGreeting() {
  gestureGreetCleanup?.()
}

/** Start the greeting (gesture-driven or grant-driven): speak it, then listen. */
async function startGreeting({ offerOnBlock = false } = {}) {
  if (namePromptOpen.value) return
  const run = ++greetRun
  disarmGestureGreeting()
  disarmGrantReprobe() // one greeting only — a racing grant/statechange must not re-fire it
  voice.unlockAudio() // synchronously within the gesture, before any await
  // The tap did not count with the browser (a scroll ending, say): keep the "Sound is off" line and wait
  // for the next one, rather than greeting in silence.
  if (!(await voice.tryUnlockAudio())) {
    if (greetStale(run)) return
    if (!audioBlocked.value) {
      // Straight from the name card (Enter on a keyboard can fail to count): say so and wait for a click.
      if (offerOnBlock) offerStart()
      return
    }
    armGestureGreeting()
    if (!startForced.value) armGrantReprobe()
    return
  }
  if (greetStale(run)) return
  stopTyping()
  audioBlocked.value = false
  await greetingReady() // cache-hit the pre-baked WAV instead of streaming
  if (greetStale(run)) return
  await voice.playChime('open') // comm channel connects
  if (greetStale(run)) return
  captionText.value = greetingText.value // the words on screen too — a room may not hear them
  greetingStatus.value = 'playing (after a click)'
  greeting = true
  void voice.speak(greetingText.value, {
    onend: () => {
      greetingStatus.value = 'played (after a click)'
      greetingFinished()
    },
  }).then(greetingOver)
}

// ── The first screen's two ways in, and "Not you?" ────────────────────────────

/** The name that "Not you?" was pressed on, until the next one is given. */
let askedAgain = ''

/** Keeps who the visitor is: the name the first screen sent. It needs one for either way in. */
function keepVisitor(name: string): boolean {
  if (!profile.setName(name)) return false
  // Someone else: the conversation on screen is not theirs. It stays in the history. A corrected spelling keeps it.
  if (askedAgain && !samePerson(askedAgain, name)) {
    dropWork()
    intents.reset()
    copilot.resetConversation()
  }
  askedAgain = ''
  markStartChosen()
  // The first screen offered the application already: the "New here?" tip that points at it would repeat it.
  markDashboardTipSeen()
  return true
}

/** "Talk to Da Vinci": greet the visitor here, by name. */
function onStartTalk(name: string) {
  voice.unlockAudio() // first, and inside the click: this is the browser's leave to play sound
  if (keepVisitor(name)) finishNameStep()
}

/** "Open Maropost": straight to the dashboard, the way into the application. */
function onStartApp(name: string) {
  if (!keepVisitor(name)) return
  namePromptOpen.value = false
  exitExperience()
}

function finishNameStep() {
  namePromptOpen.value = false
  autoStarted = true // the greeting below is this page's one greeting
  settling.value = true
  if (settleTimer) clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    settleTimer = null
    settling.value = false
    // The card took the focus with it. Once the page takes keys again, they land on the mic, or on the
    // message box where there is no voice input, unless the visitor is somewhere already.
    nextTick(() => {
      if (document.activeElement === document.body) document.querySelector<HTMLElement>('.dvx__centermic:enabled, .dvx__input')?.focus()
    })
  }, 350)
  seedGreeting(false)
  armTip()
  if (voice.muted.value) {
    greetingStatus.value = 'skipped — voice is switched off'
    return // no chime and no open mic for someone who switched voice off
  }
  // Same tick as the click: `startGreeting` unlocks sound before its first `await`.
  void startGreeting({ offerOnBlock: true })
}

/** "Not you?" / "Add your name": forget the name, stop what is going on, and ask again. */
function reopenNamePrompt() {
  forgetStartChoice() // a refresh asks for the name again
  voiceRecoveryMessage.value = ''
  greetRun++ // anything in flight drops out
  endLive()
  voice.cancelSpeech()
  disarmGestureGreeting()
  disarmGrantReprobe()
  if (greetProbe) clearTimeout(greetProbe)
  greetProbe = null
  stopTyping()
  typedGreeting.value = ''
  audioBlocked.value = false
  captionText.value = ''
  greetingPrefetch = null
  closeTipForNow()
  askedAgain = profile.isGuest ? '' : profile.displayName
  profile.clearName()
  greetingStatus.value = 'waiting for a name'
  namePromptOpen.value = true
  nextTick(() => nameCard.value?.focus())
}

// ── "New here?": the tip under Go to dashboard ────────────────────────────────
// Shown once per browser tab, when the greeting ends or six seconds after Da Vinci is on screen,
// whichever is first. Never over the name card, and not on the guided setup paths. Someone already in a
// conversation is not shown it either: it is for the visitor who has not found their way in yet.
const tipOpen = ref(false)
const dashButton = ref<{ $el: HTMLElement } | null>(null)
// On a phone the tip hangs over the mic. Where it would cover the centre column, the column starts below
// it for as long as the tip is open: the bottom edge of the tip, measured once it is on screen.
const tipClear = ref(0)
watch(tipOpen, async (open) => {
  tipClear.value = 0
  if (!open) return
  await nextTick()
  const tip = document.querySelector('.dv-dashboard-tip__card')?.getBoundingClientRect()
  const column = document.querySelector('.dvx__stage, .dvx__thread-shell')?.getBoundingClientRect()
  if (tip && column && column.top < tip.bottom && column.right > tip.left) tipClear.value = Math.ceil(tip.bottom)
})
let tipTimer: ReturnType<typeof setTimeout> | null = null
let tipPassed = false

function tryOpenTip() {
  if (tipOpen.value || tipPassed || disposed || !plainPath.value || namePromptOpen.value || dashboardTipSeen()) return
  if (hasThread.value) {
    tipPassed = true
    return
  }
  tipOpen.value = true
}

/** Da Vinci is on screen: the six seconds start now. */
function armTip() {
  if (tipTimer) clearTimeout(tipTimer)
  tipTimer = setTimeout(() => {
    tipTimer = null
    tryOpenTip()
  }, 6000)
}

/** The name card is back: the tip goes, without counting as seen, and its six seconds start afresh after. */
function closeTipForNow() {
  if (tipTimer) clearTimeout(tipTimer)
  tipTimer = null
  tipOpen.value = false
}

/** "Got it", or Esc. */
function dismissTip() {
  const hadFocus = !!(document.activeElement as HTMLElement | null)?.closest('.dv-dashboard-tip')
  tipOpen.value = false
  markDashboardTipSeen()
  // The button that was pressed is gone; the control the tip pointed at is the place to carry on from.
  if (hadFocus) dashButton.value?.$el.focus()
}

/** Focal mic tap. While live it interrupts/ends; at rest it either greets-then-listens
 *  (when the cold-load greeting was blocked) or starts the live conversation. */
function onCenterMic() {
  if (liveActive.value) {
    onLiveControl()
  } else if (audioBlocked.value) {
    void startGreeting()
  } else {
    startLive()
  }
}

function appendAndSpeak(response: ExperienceResponse) {
  appendAssistantResponse(response)
  if (copilot.readAloud) {
    captionText.value = response.speech ?? response.reply
    void voice.speak(response.speech ?? response.reply)
  }
}

/** "Just explore" — leave the conversation, keep Da Vinci reachable from the drawer. */
function exitSetupToDashboard() {
  endLive()
  copilot.queueResume('I’m here if you need me — the Get Started guide in the sidebar has your full setup list.')
  copilot.openBeside()
  void router.push({ name: 'Dashboard', params: { accountId: accountId.value } })
}

/** Guided-setup deep link: queue the follow-up, open the drawer, then navigate —
 *  the drawer survives the route change and speaks the queued line on arrival. */
function openSetupRoute(routeName: string, action: string) {
  endLive()
  const followText = action.startsWith('open-task:')
    ? setupHandoffFollowText(setupOnboarding.currentTask.value)
    : 'I’m here whenever you need me — pick any task from the guide and I’ll follow along.'
  copilot.queueResume(followText)
  copilot.openBeside()
  void router.push(setupOnboarding.destinationOf(action, routeName, accountId.value))
}

function onSetupAction(action: string) {
  if (action.startsWith('open-task:') || action === 'view-all-tasks' || action === 'explore-dashboard') {
    const routeName = setupOnboarding.markHandoff(action)
    if (routeName) openSetupRoute(routeName, action)
    return
  }
  const response = setupOnboarding.handleAction(action)
  if (response) {
    appendAndSpeak(response)
    if (response.exitToDashboard) exitSetupToDashboard()
  }
}

function openProductRoute(routeName: string) {
  const refused = intents.refusal(routeName)
  if (refused) return void pushToast(refused)
  endLive()
  onboarding.setLastRoute(routeName)
  trackDaVinciOnboardingEvent('prerequisite_opened', accountId.value, { routeName })
  copilot.queueResume('I’m still with you. Complete this step, then return here and I’ll check your campaign readiness again.')
  copilot.openBeside()
  void router.push({ name: routeName, params: { accountId: accountId.value }, query: { source: 'davinci' } })
}

function reviewDraft(draftId: number) {
  const refused = intents.refusal('CreateCampaign')
  if (refused) return void pushToast(refused)
  endLive()
  onboarding.markHandoff(draftId)
  trackDaVinciOnboardingEvent('draft_opened', accountId.value, { draftId })
  copilot.queueResume(campaignOnboarding.openedText(draftId))
  copilot.openBeside()
  void router.push({
    name: 'CreateCampaign',
    params: { accountId: accountId.value },
    query: { id: String(draftId), source: 'davinci' },
  })
}

function onOnboardingAction(action: string, readiness: CampaignOnboardingProps) {
  const pressed = { accountId: accountId.value, brief: readiness.brief, draftId: readiness.draftId }
  if (action === 'continue-draft') {
    const response = campaignOnboarding.createDraft(pressed)
    appendAndSpeak(response)
    const card = response.cards?.find((item) => item.type === 'campaign')
    if (card?.type === 'campaign' && card.props.draftId) {
      readiness.draftId = card.props.draftId // pressed again, it is this draft, not a second one
      trackDaVinciOnboardingEvent('draft_created', accountId.value, { draftId: card.props.draftId })
    }
    return
  }
  if (action === 'change-brief') {
    trackDaVinciOnboardingEvent('brief_corrected', accountId.value)
    appendAndSpeak(campaignOnboarding.changeBrief(pressed))
    return
  }
  if (action.startsWith('open-')) {
    const routeName = campaignOnboarding.routeForAction(action, readiness.items)
    if (routeName) openProductRoute(routeName)
  }
}

function onCardAction(payload: { card: DvCardDescriptor; action: string }) {
  if (payload.card.type === 'insight' && payload.card.props.ask) return sendText(payload.card.props.ask)
  if (payload.action.startsWith('ask:')) return onQuickReply(payload.action.slice('ask:'.length))
  if (payload.card.type === 'campaign') {
    const { brief, draftId: ofCard } = payload.card.props
    const pressed = { accountId: accountId.value, brief, draftId: ofCard }
    if (payload.action === 'review-draft') {
      if (payload.card.props.draftId) {
        reviewDraft(payload.card.props.draftId)
        return
      }
      // A campaign card with no draft id can only come from a restored snapshot
      // predating the real-draft flow. Create the draft instead of reporting a
      // success that never happened.
      const draft = campaignOnboarding.createDraft(pressed)
      const draftId = draft.cards?.find((card) => card.type === 'campaign')?.props.draftId
      if (draftId) reviewDraft(draftId)
      else appendAndSpeak(draft)
      return
    }
    if (payload.action === 'change-brief') {
      trackDaVinciOnboardingEvent('brief_corrected', accountId.value)
      appendAndSpeak(campaignOnboarding.changeBrief(pressed))
      return
    }
  }
  // A button that opens a page ("Open Profit", an insight's action): this page is full-screen, so going
  // there leaves it. Da Vinci goes along, docked beside the page it opens, and says where they are.
  const destination = intents.cardDestination(payload.card, payload.action)
  if (destination && !('refused' in destination)) {
    // Where the drawer would cover the page it stays closed, and opens when the page has been used: "nothing has changed yet" is untrue by then.
    handOffTo(destination.to, destination.onArrival && copilot.overlays ? null : destination.line, destination.prompt)
    return
  }
  // A tour leaves this page too, as its own Start button does.
  if (payload.action.startsWith('tour:')) endLive()
  // Shared with the drawer: creates the segment / copies the draft and navigates, then reports
  // what actually happened — and stays quiet when nothing did.
  void intents.performCardAction(payload.card, payload.action).then((toast) => {
    const outcome = jobOutcome(payload, toast)
    if (outcome) void sayOutcome(outcome)
    if (!toast) return
    // "Open product editor" leaves this page, and a toast is left behind with it: Da Vinci comes along and says it there.
    const left = payload.card.type === 'content' && payload.action === 'use' && !toast.tone
    if (!left) return void pushToast(toast)
    endLive({ quietly: true })
    copilot.queueResume([toast.title, toast.sub].filter(Boolean).join('. '))
    copilot.openBeside()
  })
}

/** Leaves for a page of the app with Da Vinci docked beside it: the queued line is said on arrival. */
function handOffTo(to: RouteLocationRaw, line: string | null, prompt?: string) {
  // Da Vinci's own full page holds the same conversation: nothing goes along, and no drawer waits for the page after it.
  if (router.resolve(to).name === 'DaVinciCopilot') {
    endLive({ quietly: true })
    void router.push(to)
    return
  }
  endLive({ quietly: true })
  if (!prompt && line) copilot.queueResume(line)
  copilot.openBeside()
  // Asked again there, once the page is on screen: its answer belongs to that page.
  void router.push(to).then(() => { if (prompt) copilot.openWithPrompt(prompt) })
}

/** A reply still being worked out is let go: it lands in the conversation it was asked in, not in a fresh one. */
function dropWork() {
  generation++
  replyAbort = null // it goes on there, and the next question must not stop it
  talk++
  waiting = []
  working = false
}

function newChat() {
  dropWork()
  endLive()
  intents.reset()
  copilot.resetConversation()
  if (setupEntry.value) {
    setupStore.reset(accountId.value)
    setupStore.begin(accountId.value, { restart: true, entry: setupEntryKind() })
  } else if (campaignEntry.value) {
    onboarding.reset(accountId.value)
    // Only the guided first-campaign arrival starts over at its welcome screen. A brief that began with
    // "run a campaign" in an ordinary conversation simply ends with the thread — New chat used to answer
    // it with the "Turn your first idea into an editable email campaign" welcome.
    if (route.query.onboarding === 'campaign' || copilot.activeOnboardingAccountId === accountId.value) {
      onboarding.begin(accountId.value, { restart: true })
      copilot.beginOnboarding(accountId.value)
    }
  }
  inputText.value = ''
  captionText.value = ''
  audioBlocked.value = false // user has interacted by now — audio is unlocked
  pushToast({ title: 'New chat started' })
}

/** "Go to dashboard" and Esc leave for the dashboard, the page most people came from, not the Da Vinci landing page. */
function exitExperience() {
  endLive({ quietly: true }) // silent now, not when the next page has loaded
  markDashboardTipSeen() // going there is what the tip asked for
  router.push({ name: 'Dashboard', params: { accountId: accountId.value } })
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented) return
  // A Refine / Expand dialog or a menu is open: Esc belongs to it. Vuetify closes overlays from a
  // window listener that runs after this document one, so without this check Esc left the page first.
  if (document.querySelector('.v-dialog.v-overlay--active, .v-menu.v-overlay--active')) return
  // Before a name is given, Esc does nothing: the card's own two controls are the ways on.
  if (namePromptOpen.value) return
  // The tip is the top thing on screen: Esc closes it, and the page stays.
  if (tipOpen.value) {
    dismissTip()
    return
  }
  // In the message box, Esc clears what was typed, then lets go of the field — it must not leave the page
  // mid-sentence.
  const field = (e.target as HTMLElement | null)?.closest<HTMLInputElement>('.dvx__input')
  if (field) {
    if (inputText.value) inputText.value = ''
    else field.blur()
    return
  }
  exitExperience()
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  if (hasThread.value) scrollThread() // arriving with a conversation shows its latest message, not its first
  for (const type of GESTURE_EVENTS) document.addEventListener(type, unlockOnGesture, true)
  if (showDebug.value) {
    void refreshDebug()
    debugTimer = setInterval(() => void refreshDebug(), 1000)
  }
  // Seed the greeting audio from the recorded WAV so it plays INSTANTLY in the natural voice on the
  // first gesture (no ~5s synth wait). The speak paths await this handle (capped). With the name card
  // open the visitor is still "there", so this fetches the recorded clip and nothing by name.
  seedGreeting(!namePromptOpen.value)
  // Warm the HTTP cache for the session earcons (decode happens on first playChime).
  void fetch('/davinci/chime-open.wav').catch(() => {})
  void fetch('/davinci/chime-close.wav').catch(() => {})
  if (route.query.onboarding === 'setup') {
    // Guided setup arrival — the primary post-signup / post-checkout flow.
    trackDaVinciOnboardingEvent('onboarding_viewed', accountId.value)
    const session = setupStore.begin(accountId.value, { entry: setupEntryKind() })
    // Voice-first signup handoff: the mic was already granted and audio unlocked
    // in this document, so skip the welcome screen and start speaking.
    // If the unlock probe fails we fall through to the normal welcome — never a dead end.
    if (route.query.voice === 'granted' && voice.sttSupported && session.stage === 'welcome') {
      voiceHandoff.value = true
      void (async () => {
        const unlocked = await voice.tryUnlockAudio()
        if (disposed) return
        if (unlocked) void enableVoiceOnboarding()
        else voiceHandoff.value = false // autoplay still blocked → normal welcome, never a dead end
      })()
      return
    }
    if (session.stage !== 'welcome' && messages.value.length === 0) {
      trackDaVinciOnboardingEvent('onboarding_resumed', accountId.value, { stage: session.stage })
      appendAssistantResponse(setupOnboarding.resume())
    }
  } else if (route.query.onboarding === 'campaign') {
    // Back-compat: pre-guided-setup links still open the campaign wizard.
    trackDaVinciOnboardingEvent('onboarding_viewed', accountId.value)
    const session = onboarding.begin(accountId.value)
    copilot.beginOnboarding(accountId.value)
    if (route.query.voice === 'granted' && voice.sttSupported && session.stage === 'welcome') {
      voiceHandoff.value = true
      void (async () => {
        const unlocked = await voice.tryUnlockAudio()
        if (disposed) return
        if (unlocked) void enableVoiceOnboarding()
        else voiceHandoff.value = false // autoplay still blocked → normal welcome, never a dead end
      })()
      return
    }
    if (session.stage !== 'welcome' && session.stage !== 'consent' && messages.value.length === 0) {
      trackDaVinciOnboardingEvent('onboarding_resumed', accountId.value, { stage: session.stage })
      const response = campaignOnboarding.resume()
      if (response) appendAssistantResponse(response)
    }
  } else if (!namePromptOpen.value) {
    armTip()
    void autoGreet() // Returning/general experience keeps the existing hands-free entry.
  }
  // With the first screen open nothing starts here: Talk to Da Vinci does, from inside its click.
})

// A product hook verified the current setup task while this surface is open
// (e.g. the user finished it in another tab) — congratulate and advance in place.
watch(
  () => {
    const taskId = setupStore.activeSession?.currentTaskId
    return taskId ? setupGuide.completed[taskId] === true : false
  },
  (done) => {
    if (!done || !setupStore.isActive || setupStore.activeAccountId !== accountId.value) return
    const taskId = setupStore.activeSession?.currentTaskId
    if (!taskId) return
    const response = setupOnboarding.onTaskAutoCompleted(taskId)
    if (response) appendAndSpeak(response)
  },
)

onBeforeUnmount(() => {
  disposed = true // a reply in flight still lands in the shared thread, silently — see respond()
  document.removeEventListener('keydown', onKeydown)
  for (const type of GESTURE_EVENTS) document.removeEventListener(type, unlockOnGesture, true)
  if (greetProbe) clearTimeout(greetProbe)
  if (tipTimer) clearTimeout(tipTimer)
  if (settleTimer) clearTimeout(settleTimer)
  if (debugTimer) clearInterval(debugTimer)
  stopTyping()
  disarmGestureGreeting()
  disarmGrantReprobe()
  liveActive.value = false
  loopToken++
  voice.disposeVoice()
})
</script>

<template>
  <div
    ref="page"
    class="dvx"
    :class="{ 'dvx--framed': orbFramesMic }"
    :style="tipClear > 0 ? { '--dvx-tip-clear': `${tipClear}px` } : undefined"
    :data-orb-state="voice.state.value"
    :data-live="liveActive"
  >
    <!-- Diagnostic overlay (append ?debug=1) — voice path visibility without DevTools -->
    <div v-if="showDebug" class="dvx__debug">
      <div><strong>Da Vinci voice debug</strong></div>
      <div>browser: {{ debugStatic.browser }} · window {{ debugLive.window }}</div>
      <div>version: {{ debugStatic.version }}</div>
      <div>voice: {{ voice.muted.value ? 'OFF — switch it on at the top right' : 'on' }}</div>
      <div>greeting: {{ greetingStatus }}</div>
      <div>visitor: {{ profile.isGuest ? 'guest' : 'named' }} · name card {{ namePromptOpen ? 'open' : 'closed' }}</div>
      <div>device: {{ debugLive.device }}</div>
      <div>sound: {{ debugLive.sound }}<span v-if="audioBlocked"> · waiting for a click</span></div>
      <div>cloud voice: {{ voice.voiceDebug.value.cloud }} · {{ debugLive.readyClips }} clips ready</div>
      <div>
        backup voice: {{ voice.voiceDebug.value.chosen }} ({{ voice.voiceDebug.value.voices }} available) · last:
        {{ voice.voiceDebug.value.lastEvent }}
      </div>
      <div>
        microphone: permission {{ debugLive.mic }} · voice input
        {{ voice.sttSupported ? 'supported' : 'NOT supported in this browser' }}
      </div>
      <div>
        listening: {{ voice.voiceDebug.value.stt }}<span v-if="debugLive.input"> · open now: {{ debugLive.input }}</span>
      </div>
      <div v-for="(line, i) in voice.voiceDebug.value.sttLog" :key="i">&nbsp;&nbsp;{{ line }}</div>
      <div>state: {{ voice.state.value }} · hands-free {{ liveActive ? 'on' : 'off' }} · {{ messages.length }} messages</div>
      <div v-if="voiceRecoveryMessage || voice.micNotice.value">
        notice: {{ voiceRecoveryMessage || voice.micNotice.value?.text }}
      </div>
    </div>

    <!-- Orb backdrop -->
    <div class="dvx__backdrop" :class="{ 'dvx__backdrop--asleep': startShowing && startVariant === 'orb' }">
      <DvOrbCanvas :state="voice.state.value" :audio-source="voice.getVoiceFrame" class="dvx__orb" />
    </div>

    <!-- Luminous light pools the diffusion field refracts (same as signup) -->
    <div class="dv-aura" aria-hidden="true">
      <div class="dv-aura__blob dv-aura__blob--violet"></div>
      <div class="dv-aura__blob dv-aura__blob--blue"></div>
      <div class="dv-aura__blob dv-aura__blob--cyan"></div>
    </div>

    <!-- Top bar -->
    <header class="dvx__topbar">
      <div class="dvx__wordmark">
        <DvOrbitOrb class="dvx__avatar" :size="30" :speed="avatarSpeed" />
        <span>Da Vinci</span>
      </div>
      <div class="dvx__top-actions">
        <v-btn
          v-if="hasThread"
          variant="outlined"
          size="small"
          rounded="pill"
          prepend-icon="plus"
          aria-label="Start a new chat"
          class="dvx__ghost-btn dvx__ghost-btn--icon-on-phone"
          @click="newChat"
        >
          <span class="dvx__btn-label">New chat</span>
        </v-btn>
        <v-btn
          icon
          size="small"
          variant="text"
          :aria-label="voice.muted.value ? 'Turn voice on' : 'Turn voice off'"
          @click="voice.setMuted(!voice.muted.value)"
        >
          <v-icon size="18">{{ voice.muted.value ? 'volume-x' : 'volume-2' }}</v-icon>
          <v-tooltip activator="parent" location="bottom">
            {{ voice.muted.value ? 'Voice is off' : 'Voice is on' }}
          </v-tooltip>
        </v-btn>
        <!-- Says where it goes. It was a bare ×, whose only label was a tooltip a phone never shows.
             The "New here?" tip hangs under it, so its two buttons are the next Tab stops. Not on the
             first screen: its own "Open Maropost" is the way there, and asks for the name first. -->
        <span v-if="!namePromptOpen" class="dvx__exit">
          <v-btn
            ref="dashButton"
            variant="outlined"
            size="small"
            rounded="pill"
            prepend-icon="layout-dashboard"
            class="dvx__ghost-btn"
            :class="{ 'dvx__ghost-btn--tipped': tipOpen }"
            @click="exitExperience"
          >
            Go to dashboard
          </v-btn>
          <DvDashboardTip :open="tipOpen" @open-dashboard="exitExperience" @dismiss="dismissTip" />
        </span>
      </div>
    </header>

    <!-- Centered content over the orb -->
    <!-- A div, not <main>: v-main is already the page's main landmark (WCAG W-18). -->
    <div
      class="dvx__center"
      :class="{ 'dvx__center--thread': hasThread && orbFramesMic }"
      :inert="settling"
    >
      <h1 v-if="!namePromptOpen && !welcomeVisible && !(startShowing && startVariant === 'welcome')" class="d-sr-only">Da Vinci</h1>

      <!-- The link's first screen: a name, and a choice. Talk to Da Vinci starts the greeting; Open Maropost leaves. -->
      <DvVisitorWelcome
        v-if="namePromptOpen"
        ref="nameCard"
        :initial-name="profile.isGuest ? '' : profile.displayName"
        @talk="onStartTalk"
        @open-app="onStartApp"
      />

      <section v-if="welcomeVisible" class="dvx__welcome dv-glass-field" aria-labelledby="dvx-welcome-title">
        <div class="dvx__welcome-eyebrow">
          <v-icon size="16">sparkles</v-icon>
          {{ welcomeEyebrow }}
        </div>
        <h1 id="dvx-welcome-title" class="dvx__welcome-title">
          {{ welcomeTitle }}
        </h1>
        <p class="dvx__welcome-copy">
          {{ welcomeCopy }}
        </p>

        <div class="d-flex flex-wrap ga-3">
          <v-btn
            color="primary"
            variant="flat"
            size="large"
            prepend-icon="mic"
            :disabled="!voice.sttSupported"
            @click="enableVoiceOnboarding"
          >
            Start with voice
          </v-btn>
          <v-btn variant="outlined" size="large" prepend-icon="keyboard" @click="continueByTyping">
            Continue by typing
          </v-btn>
        </div>

        <p v-if="!voice.sttSupported" class="text-caption text-medium-emphasis mt-3 mb-0">
          Voice input is unavailable in this browser. You can complete the same onboarding by typing.
        </p>

        <p v-if="voiceRecoveryMessage" class="text-caption text-error mt-4 mb-0" role="alert">
          {{ voiceRecoveryMessage }}
        </p>

        <p class="dvx__welcome-disclosure mt-3 mb-0">
          You’re chatting with an AI assistant. If you use voice, audio is processed by your browser’s
          speech service.
        </p>
      </section>

      <!-- First open, "Begin conversation": the browser's one click, asked for as joining a conversation. -->
      <section
        v-if="startShowing && startVariant === 'welcome'"
        class="dvx__welcome dvx__start dv-glass-field"
        aria-labelledby="dvx-start-title"
      >
        <div class="dvx__welcome-eyebrow">
          <v-icon size="16">sparkles</v-icon>
          Your AI guide to Maropost
        </div>
        <h1 id="dvx-start-title" class="dvx__welcome-title">Meet Da Vinci</h1>
        <p class="dvx__welcome-copy">Ask about your store out loud and get answers, charts and drafts.</p>
        <div class="d-flex flex-wrap align-center ga-3">
          <v-btn color="primary" variant="flat" size="large" prepend-icon="mic" @click="startGreeting()">
            Begin conversation
          </v-btn>
          <v-btn variant="text" size="large" @click="typeInstead()">Type instead</v-btn>
        </div>
        <p class="dvx__welcome-disclosure mt-3 mb-0">
          You’re chatting with an AI assistant. If you use voice, audio is processed by your browser’s
          speech service.
        </p>
      </section>

      <!-- First open, "the orb is the button": nothing on the page but the orb, dimmed until the tap. -->
      <button
        v-else-if="startShowing && startVariant === 'orb'"
        type="button"
        class="dvx__start dvx__orbwake"
        @click="startGreeting()"
      >
        Tap the orb to talk to Da Vinci
      </button>

      <!-- Conversation thread -->
      <div v-if="!welcomeVisible && !namePromptOpen && hasThread" class="dvx__thread-shell dv-glass-field">
        <section ref="threadEl" class="dvx__thread" :class="{ 'dvx__thread--more': moreBelow }" aria-live="polite" @scroll.passive="lookBelow">
        <div
          v-for="(msg, i) in messages"
          :key="msg.id"
          class="dvx__turn"
          :class="msg.role === 'user' ? 'dvx__turn--user' : 'dvx__turn--ai'"
        >
          <!-- The side and the bubble say who speaks; the words are for a screen reader. -->
          <span class="d-sr-only">{{ msg.role === 'user' ? 'You' : 'Da Vinci' }}</span>
          <p v-if="msg.text" class="dvx__msg">{{ msg.role === 'user' ? pressedWords(messages, i) : msg.text }}</p>
          <!-- Product drafts are worked on in the drawer, beside the product form: here they are a line. -->
          <p v-for="line in catalogLines(msg)" :key="line" class="dvx__msg">{{ line }}</p>
          <div v-if="draftSetFor(msg)" class="dvx__drafts">
            <p v-if="draftSetFor(msg)?.rationale" class="dvx__rationale">{{ draftSetFor(msg)?.rationale }}</p>
            <DvWidgetDraftCard
              v-for="(draft, idx) in draftSetFor(msg)?.drafts ?? []"
              :key="`${msg.id}-${idx}`"
              :account-id="accountId"
              :dashboard-id="responder.target.dashboard.value?.id ?? ''"
              :named-dashboard-id="draftSetFor(msg)?.dashboardId"
              :draft="draft"
              :note="draftSetFor(msg)?.notes?.[idx] ?? null"
              :added="draftSetFor(msg)?.added?.[idx] ?? null"
              @saved="responder.announceDraftAdded($event, msg.id, idx)"
            />
          </div>
          <DvIntentCardList
            v-if="intentCardsFor(msg)?.cards.length"
            :cards="intentCardsFor(msg)!.cards"
            class="dvx__cards"
            @action="onCardAction"
          />
          <DvCampaignOnboardingCard
            v-if="onboardingCardFor(msg)"
            v-bind="onboardingCardFor(msg)!"
            class="dvx__cards"
            @action="onOnboardingAction($event, onboardingCardFor(msg)!)"
          />
          <DvSetupOnboardingCard
            v-if="setupCardFor(msg)"
            v-bind="setupCardFor(msg)!"
            class="dvx__cards"
            @action="onSetupAction"
          />
          <DvToolSteps
            v-if="msg.toolSteps?.length"
            :steps="msg.toolSteps.map((label) => ({ label, status: 'done' as const }))"
          />
          <div v-if="intentCardsFor(msg)?.quickReplies?.length && repliesLive(messages, msg)" class="dvx__quick">
            <button
              v-for="reply in intentCardsFor(msg)!.quickReplies"
              :key="reply.value"
              type="button"
              class="dvx__chip"
              @click="onQuickReply(reply.value)"
            >
              <v-icon v-if="reply.icon" size="16">{{ reply.icon }}</v-icon>
              {{ reply.label }}
            </button>
          </div>
        </div>
        </section>
        <button v-if="moreBelow" type="button" class="dvx__live-btn dvx__more" @click="showMore">
          <v-icon size="16">chevron-down</v-icon>
          More below
        </button>
      </div>

      <!-- Focal voice control — inside the orb's ring, or beside the message box once there is a thread -->
      <div v-if="orbFramesMic" class="dvx__stage">
        <button
          type="button"
          class="dvx__centermic"
          :class="{
            'dvx__centermic--active': liveActive || busy,
            'dvx__centermic--disabled': !voice.sttSupported,
          }"
          :disabled="!voice.sttSupported"
          :aria-label="
            liveActive
              ? voice.state.value === 'speaking'
                ? 'Interrupt'
                : 'End conversation'
              : 'Start voice conversation'
          "
          @click="onCenterMic()"
          @keydown.enter="holdOnce"
        >
          <v-icon :size="26">{{ liveActive && voice.state.value === 'speaking' ? 'square' : 'mic' }}</v-icon>
          <v-tooltip v-if="!voice.sttSupported" activator="parent" location="top">
            Voice input needs Chrome, Edge or Safari — you can type below
          </v-tooltip>
        </button>
        <!-- What the hint shows, for a screen reader: the state only, not every word being heard. -->
        <p class="d-sr-only" role="status">{{ stateSaid }}</p>
        <div class="dvx__state">
          <p
            class="dvx__hint"
            aria-hidden="true"
            :class="{
              'dvx__hint--live': liveActive && voice.state.value === 'listening',
              'dvx__hint--caption': (voice.state.value === 'speaking' && !!captionText) || mutedStart,
            }"
          >
            {{ stageHint }}
          </p>
          <!-- First open, "muted start": the page is already going; this only says why it is silent. -->
          <button v-if="mutedStart" type="button" class="dvx__start dvx__live-btn" @click="startGreeting()">
            <v-icon size="16">volume-x</v-icon>
            Sound is off · tap anywhere
          </button>
          <p v-if="voiceRecoveryMessage" class="dvx__mic-notice text-error mb-0" role="alert">
            {{ voiceRecoveryMessage }}
          </p>
          <!-- The microphone being heard on is silent, or Da Vinci moved to one that is not (useDaVinciVoice). -->
          <p
            v-else-if="voice.micNotice.value"
            class="dvx__mic-notice mb-0"
            :class="voice.micNotice.value.tone === 'warning' ? 'text-error' : 'text-medium-emphasis'"
            role="status"
          >
            {{ voice.micNotice.value.text }}
          </p>
          <!-- "Voice off" is remembered between visits and silences the greeting and every reply. Nothing on
               the page said so, and the top-right button's label reads like something to press. -->
          <p v-else-if="voice.muted.value" class="dvx__mic-notice text-medium-emphasis mb-0" role="status">
            Voice is off, so Da Vinci won’t speak. Switch it on at the top right.
          </p>
          <div v-if="liveActive || voice.state.value === 'speaking'" class="dvx__live-controls">
            <button v-if="voice.state.value === 'speaking'" type="button" class="dvx__live-btn" @keydown.enter="holdOnce" @click="interrupt">
              <v-icon size="16">square</v-icon>
              Interrupt
            </button>
            <button v-if="liveActive" type="button" class="dvx__live-btn dvx__live-btn--end" @keydown.enter="holdOnce" @click="onEndPill">
              <v-icon size="16">x</v-icon>
              End conversation
            </button>
          </div>
        </div>
      </div>

      <!-- Text composer (secondary) — type any time -->
      <div v-if="orbFramesMic" class="dvx__composer">
        <form class="dvx__inputrow" @submit.prevent="onSend">
          <input
            v-model="inputText"
            type="text"
            placeholder="Message Da Vinci…"
            aria-label="Message Da Vinci"
            class="dvx__input"
          />
          <button
            type="submit"
            class="dvx__iconbtn dvx__iconbtn--send"
            aria-label="Send"
            :disabled="!inputText.trim()"
          >
            <v-icon size="18">arrow-up</v-icon>
            <v-tooltip activator="parent" location="top">Send</v-tooltip>
          </button>
        </form>

        <!-- Starting points, until the conversation begins — also while the mic is live, which is when
             someone new to Da Vinci needs to know what they can say. -->
        <div v-if="tourOffered" class="dvx__starters">
          <span class="dvx__starters-label">A tour for you</span>
          <div class="dvx__chips">
            <v-btn color="primary" variant="flat" size="large" prepend-icon="route" @click="tourNav.start()">
              Start the {{ tour.tour!.name }}
            </v-btn>
            <v-btn variant="text" size="large" @click="tourNav.end()">Not now</v-btn>
          </div>
        </div>
        <div v-else-if="!hasThread" class="dvx__starters">
          <span class="dvx__starters-label">{{ voice.sttSupported ? 'Try saying' : 'Try asking' }}</span>
          <div class="dvx__chips dvx__chips--strip">
            <button
              v-for="chip in STARTERS"
              :key="chip.value"
              type="button"
              class="dvx__chip"
              @click="onQuickReply(chip.value)"
            >
              <v-icon v-if="chip.icon" size="16">{{ chip.icon }}</v-icon>
              {{ chip.label }}
            </button>
          </div>
        </div>

        <!-- Who Da Vinci takes the visitor to be, and the way to change it. The spoken greeting is gone
             in seconds; this is the one place the name stays on the page. -->
        <p v-if="plainPath" class="dvx__whoami">
          <span v-if="!profile.isGuest">Hi {{ profile.firstName }} ·</span>
          <button
            type="button"
            class="mp-link dvx__whoami-btn"
            :disabled="voice.state.value === 'thinking'"
            @click="reopenNamePrompt"
          >
            {{ profile.isGuest ? 'Add your name' : 'Not you?' }}
          </button>
        </p>
      </div>
    </div>

    <DvToastStack />
  </div>
</template>

<style scoped>
/* Diagnostic overlay (?debug=1) — intentionally plain; never shipped to users.
   WP-F3 z-index hygiene: must stay visible above modals/dialogs while
   debugging their state, so it shares the toast tier (the only documented
   layer above Vuetify's own modal z-index) rather than an undocumented
   literal — reference-only per tokens.json, this is a hand-rolled overlay. */
/* Under the top bar (it used to cover the wordmark), wrapping within the viewport so every line
   survives a screenshot on a small screen. */
.dvx__debug {
  position: fixed;
  top: var(--mp-space-64);
  left: 8px;
  z-index: var(--mp-zIndex-toast);
  max-width: min(560px, calc(100vw - var(--mp-space-16)));
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.82);
  color: #d6fcd6;
  font: 12px/1.5 ui-monospace, 'SF Mono', SFMono-Regular, Menlo, monospace;
  pointer-events: none;
}

.dvx {
  /* One measure for the conversation: its text, its cards and the message box (a measure sizes a surface to its
     content, so it stays off the spacing scale). */
  --dvx-measure: 600px;
  --dvx-gutter: var(--mp-space-20);
  /* The top bar, or the "New here?" tip where it hangs over the column (a phone): the page starts under it. */
  --dvx-head: max(var(--dvx-bar), calc(var(--dvx-tip-clear, 0px) + var(--mp-component-coachmark-offset)));
  --dvx-bar: calc(var(--mp-layout-appbarHeight) + var(--mp-space-16));
  /* The orb's ring and where it stands. The mic, its state and its buttons are laid out inside it, and the message
     box and the suggestions under it, so nothing is read across the ring. `--dvx-below` is the room those take. */
  --dvx-below: 270px;
  --dvx-spare: calc(100dvh - var(--dvx-head) - var(--dvx-below));
  --dvx-ring: clamp(250px, var(--dvx-spare), min(500px, 88vw));
  --dvx-ring-top: calc(var(--dvx-head) + max(0px, (var(--dvx-spare) - var(--dvx-ring)) / 2));
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: var(--dv-experience-bg);
  color: rgb(var(--v-theme-on-surface));
}

.dvx__backdrop {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 100%;
  height: 100%;
  transform: translate(-50%, -50%);
  z-index: 0;
  pointer-events: none;
  transition:
    opacity var(--dur-slow) var(--ease),
    top var(--dur-slow) var(--ease);
}

/* The engine draws the ring at 0.65 of its canvas's shorter side: the canvas is sized from the ring, and its dust
   fades out before the canvas ends. */
.dvx--framed .dvx__backdrop {
  --dvx-canvas: calc(var(--dvx-ring) / 0.65);
  top: calc(var(--dvx-ring-top) + var(--dvx-ring) / 2);
  width: max(100vw, var(--dvx-canvas));
  height: var(--dvx-canvas);
  mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 84%, transparent);
}

.dvx__orb {
  width: 100%;
  height: 100%;
}

/* "The orb is the button": the orb waits dimmed, and comes up when it is tapped. */
.dvx__backdrop--asleep {
  opacity: 0.45;
}

/* The round target laid over the orb. Transparent: the orb behind it is the button's face. */
.dvx__orbwake {
  width: min(56vmin, 100%);
  aspect-ratio: 1;
  padding: var(--mp-space-24);
  border: 0;
  border-radius: var(--mp-radius-full);
  background: transparent;
  color: var(--dv-text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
}

/* ─── Top bar ─────────────────────────────────────────────────────────── */
.dvx__topbar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 clamp(22px, 4vw, 48px);
  min-height: var(--dvx-bar);
}

.dvx__wordmark {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  font-weight: var(--mp-fontWeight-heavy);
  font-size: var(--mp-fontSize-16);
  letter-spacing: 0.01em;
  user-select: none;
}

.dvx__avatar {
  flex-shrink: 0;
}

.dvx__top-actions {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
}

/* prototype ghost buttons — white pill, hairline border, quiet ink */
.dvx__top-actions .dvx__ghost-btn {
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--dv-border);
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: 0;
  transition:
    border-color var(--dur-fast) var(--ease),
    transform var(--dur-fast) var(--ease);
}

.dvx__top-actions .dvx__ghost-btn:hover {
  border-color: var(--dv-text-secondary);
}

.dvx__top-actions .dvx__ghost-btn:active {
  transform: scale(0.97);
}

/* Go to dashboard and the tip that points at it share one positioned box. */
.dvx__exit {
  position: relative;
  display: inline-flex;
}

/* While the tip is open, the pill it points at draws the eye: a ring that spreads and fades. */
.dvx__top-actions .dvx__ghost-btn--tipped {
  animation: dvx-tip-ring 1.8s ease-out infinite;
}

@keyframes dvx-tip-ring {
  0% {
    box-shadow: 0 0 0 0 color-mix(in oklch, var(--dv-accent) 45%, transparent);
  }
  70%,
  100% {
    box-shadow: 0 0 0 var(--mp-space-8) transparent;
  }
}

/* ─── Center column ───────────────────────────────────────────────────── */
.dvx__center {
  position: relative;
  z-index: 1;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(18px, 3vh, 30px);
  padding: 96px 22px 30px;
}

/* The mic is in the ring, and what is under the ring follows it. */
.dvx--framed .dvx__center {
  justify-content: flex-start;
  gap: var(--mp-space-20);
  padding: var(--dvx-ring-top) var(--dvx-gutter) var(--mp-space-20);
  overflow: hidden auto;
}

/* A conversation: the thread takes the height there is, over the state of the mic and one row with the mic and the
   message box. All of it on one measure. */
.dvx--framed .dvx__center--thread {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  align-items: center;
  gap: var(--mp-space-12);
  padding-block-start: var(--dvx-head);
  padding-inline: max(var(--dvx-gutter), (100% - var(--dvx-measure)) / 2);
  overflow: hidden;
}

.dvx__center--thread .dvx__stage,
.dvx__center--thread .dvx__composer {
  display: contents;
}

/* ─── Thread (diffusion field over the orb) ───────────────────────────── */
/* Shell carries the diffusion field; the thread scrolls INSIDE it so the
   feathered pseudo-layers aren't clipped by an overflow container. */
.dvx__thread-shell {
  grid-column: 1 / -1;
  align-self: end;
  min-width: 0;
  max-height: 100%;
  display: flex;
  flex-direction: column;
}

/* Where there is no free space beside the thread, the frost has nowhere to fade out sideways and the ring crossed the
   text at both edges: here it spans the window, fading in above the thread. */
@media (max-width: 900px) {
  .dvx__thread-shell::before {
    display: none;
  }

  .dvx__thread-shell::after {
    inset: calc(-1 * var(--mp-space-80)) calc(50% - 50vw) calc(-2 * var(--mp-space-80));
    background: color-mix(in srgb, rgb(var(--v-theme-surface)) 64%, transparent);
    mask-image: linear-gradient(to bottom, transparent, #000 var(--mp-space-80));
    -webkit-mask-image: linear-gradient(to bottom, transparent, #000 var(--mp-space-80));
  }
}

/* More of the thread is under its lower edge: it fades out there, over the way down. */
.dvx__thread--more {
  --dvx-fade-end: var(--mp-space-48);
}

.dvx__more {
  flex: none;
  align-self: center;
}

.dvx__thread {
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  padding-block: var(--mp-space-16) var(--mp-space-12);
  scrollbar-width: thin;
  /* What has scrolled up dissolves under the top bar. */
  mask-image: linear-gradient(
    to bottom,
    transparent,
    #000 var(--mp-space-16) calc(100% - var(--dvx-fade-end, 0px)),
    transparent
  );
}

.dvx__turn {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  animation: dvx-rise 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.dvx__msg {
  overflow-wrap: anywhere; /* a pasted web address wraps instead of widening the thread */
  font-size: var(--mp-fontSize-15);
  line-height: var(--mp-lineHeight-normal);
  margin: 0;
}

/* What was asked stands on the other side, in a quiet bubble. */
.dvx__turn--user .dvx__msg {
  align-self: flex-end;
  max-width: var(--mp-component-bubble-maxWidth);
  padding: var(--mp-component-bubble-paddingBlock) var(--mp-component-bubble-paddingInline);
  border: 1px solid var(--dv-border);
  border-radius: var(--mp-component-bubble-radius);
  border-end-end-radius: var(--mp-component-bubble-tailRadius);
  background: rgb(var(--v-theme-surface));
  color: var(--dv-text-primary);
}

.dvx__cards,
.dvx__drafts {
  width: 100%;
  margin-top: var(--mp-space-4);
}

.dvx__drafts {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-10);
}

.dvx__rationale {
  margin: 0;
  font-size: var(--mp-fontSize-13);
  line-height: 1.5;
  color: var(--dv-text-secondary);
}

/* ─── First-run campaign welcome ─────────────────────────────────────── */
/* Sizing only — the frost comes from .dv-glass-field in src/styles/dv-diffusion.css */
.dvx__welcome {
  width: min(640px, 92vw);
  padding: clamp(28px, 4vw, 46px);
}

.dvx__welcome-eyebrow {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  margin-bottom: var(--mp-space-16);
  color: var(--dv-accent);
  font-weight: var(--mp-fontWeight-semibold);
}

.dvx__welcome-title {
  margin: 0;
  /* ink, not brand navy — matches the register (signup) typography on glass */
  color: var(--dv-ink);
  line-height: 1.12;
  font-size: clamp(var(--mp-fontSize-28), 5vw, var(--mp-display-md-fontSize));
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: var(--mp-letterSpacing-tight);
}

.dvx__welcome-copy {
  margin: var(--mp-space-16) 0 var(--mp-space-24);
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-16);
  line-height: 1.6;
}

.dvx__welcome-disclosure {
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-12);
  line-height: 1.5;
  max-width: 60ch;
}

/* ─── Composer ────────────────────────────────────────────────────────── */
.dvx__composer {
  position: relative;
  width: min(var(--dvx-measure), 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-16);
}

/* Who the visitor is taken to be, under the message box: quiet, one line. */
.dvx__whoami {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
  margin: 0;
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-13);
}

/* A link that is a button: it reopens the name card, it does not go anywhere. */
.dvx__whoami-btn {
  min-height: var(--mp-space-24);
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
}

.dvx__whoami-btn:disabled {
  color: var(--dv-text-secondary);
  cursor: default;
}

/* ─── Stage: focal mic centered in the orb ────────────────────────────────── */
.dvx__stage {
  flex: none;
  width: var(--dvx-ring);
  height: var(--dvx-ring);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-16);
  text-align: center;
}

/* What the mic is doing, in words, and the buttons that go with it. */
.dvx__state {
  /* Inside the ring, where it is widest: a caption keeps clear of the curve. */
  max-width: 72%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-12);
}

/* In a conversation the words and the buttons are one line over the message box. */
.dvx__center--thread .dvx__state {
  grid-area: 2 / 1 / auto / -1;
  max-width: none;
  flex-flow: row wrap;
  justify-content: space-between;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
}

/* Small mic — the primary "tap to talk" affordance, with a soft accent glow */
.dvx__centermic {
  position: relative;
  flex: none;
  width: var(--mp-space-80);
  height: var(--mp-space-80);
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--dv-accent) 30%, var(--dv-border));
  background: rgb(var(--v-theme-surface));
  color: var(--dv-accent);
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow:
    0 10px 30px -12px color-mix(in srgb, var(--dv-accent) 55%, transparent),
    0 2px 8px rgba(24, 27, 33, 0.06);
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s, background 0.2s, color 0.2s,
    border-color 0.2s;
}

/* Beside the message box, as tall as it is. */
.dvx__center--thread .dvx__inputrow {
  grid-area: 3 / 2;
}

.dvx__center--thread .dvx__centermic {
  grid-area: 3 / 1;
  width: var(--mp-layout-appbarHeight);
  height: var(--mp-layout-appbarHeight);
}

.dvx__centermic:hover:not(:disabled) {
  transform: translateY(-2px) scale(1.04);
  box-shadow:
    0 16px 38px -12px color-mix(in srgb, var(--dv-accent) 70%, transparent),
    0 2px 8px rgba(24, 27, 33, 0.08);
}

.dvx__centermic:active:not(:disabled) {
  transform: scale(0.96);
}

/* Active (live or busy): filled accent + pulsing ring */
.dvx__centermic--active {
  background: var(--dv-accent);
  color: var(--dv-on-accent);
  border-color: var(--dv-accent);
}

.dvx__centermic--active::after {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 1.5px solid var(--dv-accent);
  opacity: 0.5;
  animation: dvx-livepulse 1.6s ease-out infinite;
}

.dvx__centermic--disabled {
  cursor: default;
  opacity: 0.5;
  box-shadow: none;
}

/* The mic's state in words, or the words being heard or spoken. */
.dvx__hint {
  margin: 0;
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.5;
  color: var(--dv-text-secondary);
  overflow-wrap: anywhere;
  text-wrap: pretty;
  transition: color 0.3s;
}

.dvx__hint--live,
.dvx__hint--caption {
  color: var(--dv-text-primary);
}

/* What is being heard stays inside the ring: the last lines of it. */
.dvx__stage .dvx__hint--live {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  overflow: hidden;
  max-height: 5lh;
}

.dvx__center--thread .dvx__hint {
  flex: 1 1 0;
  text-align: start;
  min-width: 0;
  font-size: var(--mp-fontSize-14);
}

/* A line about the microphone or the voice. */
.dvx__mic-notice {
  font-size: var(--mp-fontSize-13);
  line-height: 1.5;
  text-wrap: pretty;
}

.dvx__center--thread .dvx__mic-notice {
  order: 1;
  text-align: start;
  flex-basis: 100%;
}

/* ─── Live conversation controls ──────────────────────────────────────────── */
.dvx__live-controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  justify-content: center;
}

.dvx__live-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  min-height: var(--mp-component-control-height);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--dv-border);
  color: var(--dv-text-secondary);
  border-radius: var(--mp-radius-full);
  padding: var(--mp-space-8) var(--mp-space-16);
  cursor: pointer;
  transition:
    border-color var(--dur-fast) var(--ease),
    color var(--dur-fast) var(--ease),
    transform var(--dur-fast) var(--ease);
}

.dvx__live-btn:hover {
  border-color: var(--dv-text-primary);
  color: var(--dv-text-primary);
}

.dvx__live-btn:active {
  transform: scale(0.97);
}

.dvx__live-btn--end:hover {
  border-color: rgb(var(--v-theme-error));
  color: rgb(var(--v-theme-error));
}

@keyframes dvx-livepulse {
  0% {
    transform: scale(1);
    opacity: 0.5;
  }
  100% {
    transform: scale(1.5);
    opacity: 0;
  }
}

/* ─── Input row ───────────────────────────────────────────────────────── */
.dvx__inputrow {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  background: color-mix(in srgb, rgb(var(--v-theme-surface)) 72%, transparent);
  backdrop-filter: blur(12px) saturate(140%);
  -webkit-backdrop-filter: blur(12px) saturate(140%);
  border: 1px solid var(--dv-border);
  border-radius: var(--mp-radius-full);
  padding: var(--mp-space-6) var(--mp-space-6) var(--mp-space-6) var(--mp-space-20);
  box-shadow: 0 1px 2px rgba(24, 27, 33, 0.03), 0 18px 44px -28px rgba(24, 27, 33, 0.45);
  transition:
    border-color var(--dur-base) var(--ease),
    box-shadow var(--dur-base) var(--ease);
}

.dvx__inputrow:focus-within {
  border-color: var(--dv-accent);
  box-shadow: 0 1px 2px rgba(24, 27, 33, 0.03), 0 0 0 4px var(--dv-accent-soft);
}

.dvx__input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: 0;
  outline: 0;
  font-size: var(--mp-fontSize-16);
  /* explicit ink — theme-var indirection left typed text near-invisible on white */
  color: var(--dv-text-primary);
  caret-color: var(--dv-accent);
  padding: 9px 0;
}

.dvx__input::placeholder {
  color: var(--dv-text-secondary);
  opacity: 1;
}

.dvx__iconbtn {
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 0;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition:
    background var(--dur-fast) var(--ease),
    transform var(--dur-fast) var(--ease),
    color var(--dur-fast) var(--ease);
}

.dvx__iconbtn:active {
  transform: scale(0.94);
}

.dvx__iconbtn--send {
  background: var(--dv-accent);
  color: var(--dv-on-accent);
}

.dvx__iconbtn--send:disabled {
  /* neutral gray when empty (prototype #e7e8eb) — accent only when actionable */
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 8%, rgb(var(--v-theme-surface)));
  color: var(--dv-text-secondary);
  cursor: default;
  transform: none;
}

/* ─── Chips / quick replies ───────────────────────────────────────────── */
/* Wider than the message box: five suggestions are two rows, not three. */
.dvx__starters {
  width: min(720px, 100vw - 2 * var(--dvx-gutter));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-10);
}

.dvx__center--thread .dvx__starters,
.dvx__center--thread .dvx__whoami {
  grid-column: 1 / -1;
  width: auto;
  justify-self: center;
}

.dvx__starters-label {
  font-size: var(--mp-fontSize-13);
  color: var(--dv-text-secondary);
}

.dvx__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  justify-content: center;
}

.dvx__quick {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-6);
}

.dvx__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--dv-border);
  color: var(--dv-text-secondary);
  border-radius: var(--mp-radius-full);
  padding: var(--mp-space-8) var(--mp-space-14);
  cursor: pointer;
  transition:
    border-color var(--dur-fast) var(--ease),
    color var(--dur-fast) var(--ease),
    background var(--dur-fast) var(--ease),
    transform var(--dur-fast) var(--ease);
}

/* Quiet hover — border and words firm to ink; no accent fill */
.dvx__chip:hover {
  border-color: var(--dv-text-primary);
  color: var(--dv-text-primary);
}

.dvx__chip:active {
  transform: scale(0.97);
}

@keyframes dvx-rise {
  from {
    transform: translateY(10px);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}

/* A small screen used by hand: the suggestions are two rows that slide sideways, so the page fits without scrolling. */
@media (pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px) {
  .dvx__chips--strip {
    display: grid;
    grid-auto-flow: column;
    grid-template-rows: repeat(2, auto);
    justify-content: start;
    justify-items: start;
    max-width: calc(100% + 2 * var(--dvx-gutter));
    margin-inline: calc(-1 * var(--dvx-gutter));
    padding: var(--mp-space-4) var(--dvx-gutter);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .dvx__chips--strip .dvx__chip {
    white-space: nowrap;
  }
}

/* A window with little height (200% zoom, a phone held sideways): the ring stands beside the message box, not over it,
   and a conversation keeps room for an answer while the page scrolls. */
@media (max-height: 600px) {
  .dvx__center {
    justify-content: safe center;
    overflow: hidden auto;
    padding-top: var(--mp-space-80);
  }

  .dvx--framed .dvx__center--thread {
    grid-template-rows: minmax(var(--mp-component-state-minHeight), 1fr);
    grid-auto-rows: max-content;
    overflow: hidden auto;
  }

  .dvx__stage .dvx__hint--live {
    max-height: 2lh;
  }
}

@media (max-height: 600px) and (min-width: 600px) {
  .dvx {
    --dvx-below: var(--mp-space-20);
    --dvx-ring: min(var(--dvx-spare), 44vw);
  }

  .dvx--framed .dvx__backdrop {
    left: calc(var(--dvx-gutter) + var(--dvx-ring) / 2);
  }

  .dvx--framed .dvx__center:not(.dvx__center--thread) {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-content: start;
    align-items: center;
  }

  /* Beside a taller column the mic stays in the ring, which is drawn at the top. */
  .dvx__stage {
    align-self: start;
  }

  .dvx__starters {
    width: 100%;
  }
}

@media (max-width: 560px) {
  .dvx {
    --dvx-bar: var(--mp-layout-appbarHeight);
    --dvx-gutter: var(--mp-space-16);
  }

  .dvx__welcome {
    padding: var(--mp-space-20);
  }

  .dvx__welcome .v-btn {
    width: 100%;
  }

  /* The frost spans the window here too, so the dust does not run through the ends of the lines. */
  .dvx__welcome::after {
    inset: calc(-1 * var(--mp-space-80)) calc(50% - 50vw);
    background: color-mix(in srgb, rgb(var(--v-theme-surface)) 64%, transparent);
    --dvx-frost: linear-gradient(to bottom, transparent, #000 var(--mp-space-80) calc(100% - var(--mp-space-80)), transparent);
    mask-image: var(--dvx-frost);
    -webkit-mask-image: var(--dvx-frost);
  }

  /* What does not fit a short phone starts under the top bar and scrolls. */
  .dvx__center {
    justify-content: safe center;
    overflow: hidden auto;
  }

  /* The words, Interrupt and End conversation on one line. */
  .dvx__center--thread .dvx__live-controls .v-icon {
    display: none;
  }

  /* Topbar fits 375px: keep the orb, drop the wordmark text, tighten the pills
     so all actions stay reachable instead of overflowing off-screen. */
  .dvx__topbar {
    padding: 0 var(--mp-space-12);
    gap: var(--mp-space-8);
  }

  .dvx__wordmark span {
    display: none;
  }

  .dvx__top-actions {
    gap: var(--mp-space-6);
    min-width: 0;
  }

  /* Icon-only pills on mobile so every action fits without overflow */
  .dvx__btn-label {
    display: none;
  }

  .dvx__top-actions .dvx__ghost-btn--icon-on-phone {
    min-width: 0;
    padding-inline: 9px;
  }

  .dvx__top-actions .dvx__ghost-btn--icon-on-phone :deep(.v-btn__prepend) {
    margin-inline: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dvx__turn,
  .dvx__centermic--active::after,
  .dvx__top-actions .dvx__ghost-btn--tipped {
    animation: none;
  }

  .dvx__backdrop {
    transition: none;
  }
}
</style>
