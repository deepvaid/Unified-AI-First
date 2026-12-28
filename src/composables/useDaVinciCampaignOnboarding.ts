import { isQuestion } from '@/davinci/promptRouting'
import { computed } from 'vue'
import { useCampaignsStore, type CampaignDraftInput } from '@/stores/useCampaigns'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContactsStore } from '@/stores/useContacts'
import { useContentStore } from '@/stores/useContent'
import { useAccountsStore } from '@/stores/useAccounts'
import { useOnboardingStore } from '@/stores/useOnboarding'
import {
  isStartedCampaignStage,
  useDaVinciOnboardingStore,
  type CampaignAudienceSelection,
  type CampaignBrief,
  type CampaignReadinessItem,
  type DaVinciInputMode,
} from '@/stores/useDaVinciOnboarding'
import { useCopilotStore, type CampaignOnboardingProps } from '@/stores/useCopilot'
import { trackDaVinciOnboardingEvent } from '@/composables/useDaVinciOnboardingAnalytics'
import { campaignCopy, isTextCampaign, objectiveKey, OBJECTIVE_LABELS, readCampaignDetails, readCampaignRequest } from '@/davinci/campaignBrief'
import { audienceMeant, audiencesNamed, briefTurn } from '@/davinci/campaignTurn'
import { senderOf } from '@/marketing/sender'
import { isEditable, isWaiting } from '@/marketing/campaignRules'
import { usePlgStore } from '@/stores/usePlg'
import type {
  DvCardDescriptor,
  DvIntentKind,
  DvQuickReply,
} from '@/composables/useDaVinciIntents'

export interface CampaignOnboardingResponse {
  intent: DvIntentKind
  reply: string
  speech?: string
  cards?: DvCardDescriptor[]
  quickReplies?: DvQuickReply[]
  onboardingCard?: CampaignOnboardingProps
}

export const CAMPAIGN_OBJECTIVES: DvQuickReply[] = [
  { label: 'Promote an offer', value: 'Promote an offer', icon: 'badge-percent' },
  { label: 'Announce something', value: 'Announce something', icon: 'megaphone' },
  { label: 'Reconnect with customers', value: 'Reconnect with customers', icon: 'user-round-check' },
  { label: 'Share a newsletter', value: 'Share a newsletter', icon: 'newspaper' },
]

const SKIP_REPLY: DvQuickReply = { label: 'Skip for now', value: 'Skip for now', icon: 'redo-2' }
const CONTINUE_REPLY: DvQuickReply = { label: 'Continue campaign', value: 'Continue campaign', icon: 'play' }

/** "Continue campaign", "resume my campaign": the way back into a brief that waits. */
export const RESUMES_CAMPAIGN = /\b(?:continue|resume)\b.*\bcampaign\b|\bcampaign\b.*\b(?:continue|resume)\b/i

/** The brief a pressed card stands for. A card of an older conversation has none. */
export interface PressedCard {
  accountId: string
  brief?: CampaignBrief
  draftId?: number
}

export function useDaVinciCampaignOnboarding() {
  const onboarding = useDaVinciOnboardingStore()
  const copilot = useCopilotStore()
  const setupGuide = useOnboardingStore()
  const campaigns = useCampaignsStore()
  const cdp = useCdpEntitiesStore()
  const contacts = useContactsStore()
  const content = useContentStore()
  const plg = usePlgStore()

  const session = computed(() => onboarding.activeSession)

  /** Every list and segment of the account, lists first. */
  function audiences(): CampaignAudienceSelection[] {
    return [
      ...cdp.lists.map((list) => ({ kind: 'list' as const, id: list.id, name: list.name, count: list.count })),
      ...contacts.segments.map((segment) => ({ kind: 'segment' as const, id: segment.id, name: segment.name, count: segment.count })),
    ]
  }

  const findAudience = (text: string): CampaignAudienceSelection | null => audienceMeant(text, audiences())

  function audienceReplies(): DvQuickReply[] {
    return audiences().slice(0, 4).map((audience) => ({
      label: audience.name,
      value: `Use ${audience.name}`,
      icon: audience.kind === 'list' ? 'list-checks' : 'users',
    }))
  }

  function readinessItems(): CampaignReadinessItem[] {
    const selectedAudience = session.value?.brief.audience ?? null
    const domainCompletion = setupGuide.completed['sending-domain']
    const domainStatus = session.value?.freshAccount
      ? 'unknown'
      : domainCompletion === true
      ? 'ready'
      : domainCompletion === false
        ? 'needs-setup'
        : 'unknown'
    return [
      {
        id: 'domain',
        label: 'Sending domain',
        description: domainStatus === 'ready'
          ? 'Sending domain authenticated'
          : domainStatus === 'unknown'
            ? 'The sending domain has not been checked yet.'
            : 'The sending domain is not authenticated yet, so recipients may not trust the message.',
        status: domainStatus,
        routeName: 'SettingsDnsSetup',
        actionLabel: domainStatus === 'ready' ? 'Review domain' : 'Check DNS setup',
      },
      {
        id: 'audience',
        label: 'Audience',
        description: selectedAudience
          ? `${selectedAudience.name} has ${selectedAudience.count.toLocaleString()} contacts.`
          : 'Choose a list or segment before the campaign can be sent.',
        status: selectedAudience && selectedAudience.count > 0 ? 'ready' : 'needs-setup',
        routeName: 'ContactLists',
        actionLabel: 'Create an audience',
      },
      {
        id: 'content',
        label: 'Email content',
        description: content.activeItems.length
          ? `${content.activeItems.length} email templates to choose from`
          : 'Create or import email content before scheduling the campaign.',
        status: content.activeItems.length ? 'ready' : 'needs-setup',
        routeName: 'EmailContent',
        actionLabel: 'Browse templates',
      },
    ]
  }

  function start(
    accountId: string,
    inputMode: DaVinciInputMode,
    options: { audienceHint?: string } = {},
  ): CampaignOnboardingResponse {
    // A new brief makes a campaign of its own, whatever became of the one before it.
    onboarding.begin(accountId, { restart: true, freshAccount: onboarding.peek(accountId)?.freshAccount })
    onboarding.setConversation(copilot.ensureConversationId())
    onboarding.setInputMode(inputMode)
    onboarding.setStage('objective')
    const asked = options.audienceHint ?? ''
    onboarding.setAudienceHint(asked || null)
    // What the request already says. "Draft a Black Friday campaign for my VIPs" names the occasion, the
    // goal and the audience — asking "what should this campaign achieve?" next ignored all three.
    const request = readCampaignRequest(asked)
    onboarding.setDetails({ topic: request.topic, ...readCampaignDetails(asked) })
    if (request.objective) return audiencePrompt(OBJECTIVE_LABELS[request.objective])
    const named = asked ? findAudience(asked) : null
    return {
      intent: 'campaign',
      reply: named
        ? `I'll send it to ${named.name}. First, what should this campaign achieve?`
        : 'First, what should this campaign achieve?',
      speech: 'First, what should this campaign achieve?',
      quickReplies: [...CAMPAIGN_OBJECTIVES, SKIP_REPLY],
    }
  }

  /** The goal in the merchant's own words, with the occasion, discount or audience those words name. */
  function takeGoal(text: string): CampaignOnboardingResponse {
    if (!CAMPAIGN_OBJECTIVES.some((reply) => reply.value.toLowerCase() === text.toLowerCase())) {
      const said = Object.fromEntries(Object.entries(readCampaignDetails(text)).filter(([, value]) => value))
      // The occasion of the request ("draft a Christmas campaign") stays while its first goal is given.
      const kept = session.value?.brief.objective ? null : session.value?.brief.topic ?? null
      onboarding.setDetails({ topic: readCampaignRequest(text).topic ?? kept, ...said })
      const named = audiencesNamed(text, audiences())[0]
      if (named) onboarding.setAudienceHint(named.name)
    }
    return audiencePrompt(text)
  }

  /**
   * "the goal is to promote an offer" reads for the quick replies; a merchant's own words don't fit that
   * frame ("to VIP customers" became "the goal is to to vip customers"), so they are quoted instead.
   */
  function goalPhrase(objective: string): string {
    const known = CAMPAIGN_OBJECTIVES.some((reply) => reply.value.toLowerCase() === objective.toLowerCase())
    return known ? `to ${objective.toLowerCase()}` : `“${objective}”`
  }

  /** What was understood, said back: "a Black Friday campaign to promote an offer", "a campaign with the goal “…”". */
  function briefPhrase(objective: string): string {
    const topic = session.value?.brief.topic
    const subject = topic ? `${/^[aeiou]/i.test(topic) ? 'an' : 'a'} ${topic} campaign` : 'a campaign'
    const known = CAMPAIGN_OBJECTIVES.some((reply) => reply.value.toLowerCase() === objective.toLowerCase())
    return known ? `${subject} to ${objective.toLowerCase()}` : `${subject} with the goal ${goalPhrase(objective)}`
  }

  function audiencePrompt(objective: string): CampaignOnboardingResponse {
    onboarding.setObjective(objective)

    // An audience named before we asked ("send a campaign to VIPs") skips this question.
    const hint = session.value?.audienceHint
    const named = hint ? findAudience(hint) : null
    if (named) {
      onboarding.setAudienceHint(null)
      const response = readinessResponse(named)
      // Say back what was understood, so the readiness check doesn't arrive out of nowhere.
      return { ...response, reply: `Got it — ${briefPhrase(objective)}, for ${named.name}.${alsoNamed(hint!, named)} ${response.reply}` }
    }

    return {
      intent: 'campaign',
      reply: `Got it — ${briefPhrase(objective)}. Who should receive it? I’ll use a real audience from this account.`,
      speech: 'Who should receive it?',
      quickReplies: [...audienceReplies(), SKIP_REPLY],
    }
  }

  /** A brief has one audience. A second one the request names is said, not dropped. */
  function alsoNamed(text: string, chosen: CampaignAudienceSelection): string {
    const others = audiencesNamed(text, audiences()).filter((audience) => audience.name !== chosen.name).map((audience) => audience.name)
    return others.length ? ` I start with one audience: add ${others.join(' and ')} in the builder.` : ''
  }

  function readinessResponse(audience: CampaignAudienceSelection): CampaignOnboardingResponse {
    onboarding.setAudience(audience)
    const items = readinessItems()
    onboarding.setReadiness(items)
    return readinessCardResponse(items)
  }

  /** Only an account that has never sent a campaign (guided onboarding) is told it is writing its first. */
  function isFirstCampaign(): boolean {
    return !!session.value?.freshAccount || (plg.hasExplicitState && setupGuide.completed['first-campaign'] !== true)
  }

  function readinessCardResponse(items: CampaignReadinessItem[]): CampaignOnboardingResponse {
    const blockers = items.filter((item) => item.status !== 'ready')
    const brief = session.value?.brief
    return {
      intent: 'campaign',
      reply: blockers.length
        ? `I found ${blockers.length} setup ${blockers.length === 1 ? 'item' : 'items'} to review. We can still save an editable draft without sending anything.`
        : 'Everything is ready for an editable draft. Nothing is sent until you send it.',
      speech: blockers.length
        ? `I found ${blockers.length} setup ${blockers.length === 1 ? 'item' : 'items'} to review. We can still create a draft.`
        : 'Everything needed for a draft is ready.',
      onboardingCard: {
        title: brief ? copyOf(brief).name : 'New campaign',
        description: brief?.audience ? `${brief.audience.name} · ${brief.audience.count.toLocaleString('en-US')} contacts` : undefined,
        // Only a first campaign is walked through as steps.
        step: 3,
        totalSteps: isFirstCampaign() ? 4 : 1,
        // An audience that is ready is the line under the title.
        items: items.filter((item) => item.id !== 'audience' || item.status !== 'ready'),
        // The card's own copy: its buttons act on this campaign, whatever is asked for after it.
        brief: brief && { ...brief },
        primaryAction: {
          label: 'Continue with a draft',
          action: 'continue-draft',
          icon: 'file-pen-line',
        },
        secondaryAction: {
          label: 'Change brief',
          action: 'change-brief',
          icon: 'refresh-cw',
        },
      },
    }
  }

  /** The name, subject and preheader a brief's draft is written with. */
  function copyOf(brief: CampaignBrief) {
    return campaignCopy(objectiveKey(brief.objective), brief.topic ?? null, isFirstCampaign(), brief)
  }

  function buildDraftInput(): CampaignDraftInput | null {
    const active = session.value
    const audience = active?.brief.audience
    if (!active || !audience) return null

    const selectedList = audience.kind === 'list'
      ? cdp.lists.find((list) => list.id === audience.id)
      : cdp.lists[0]
    const first = isFirstCampaign()
    const copy = copyOf(active.brief)
    const sender = senderOf(useAccountsStore().activeAccount)

    return {
      kind: 'email',
      name: copy.name,
      subject: copy.subject,
      preheader: copy.preheader,
      tag: first ? 'Onboarding' : '',
      audienceSummary: audience.name,
      audienceListIds: audience.kind === 'list' ? [audience.id] : [],
      audienceSegmentIds: audience.kind === 'segment' ? [audience.id] : [],
      audienceTableIds: [],
      // A list can be made without a sender.
      brand: selectedList?.brand || sender.brands[0]!,
      senderName: selectedList?.fromName || sender.name,
      senderEmail: selectedList?.fromEmail || sender.email,
      replyTo: selectedList?.replyTo || sender.replyTo,
      language: 'English (US)',
      address: selectedList?.address || sender.address,
      suppressListIds: [],
      suppressJourneyIds: [],
      suppressSegmentIds: [],
      suppressSecureListIds: [],
      contentId: null,
      showPreviewLink: false,
      dynamicPreview: false,
      spamCheckResult: null,
      scheduleType: 'now',
      scheduleDate: null,
      scheduleTime: null,
      timezone: 'America/New_York',
      optimizations: { sto: false, tzo: false, cto: false, preSend: false },
    }
  }

  /**
   * Makes the brief of a pressed card the open one. The buttons of an earlier campaign's card used to act on
   * the newest campaign, and those of a conversation reopened from the history did nothing at all.
   */
  function takeUp(pressed: PressedCard) {
    const { accountId, brief, draftId } = pressed
    const active = session.value?.accountId === accountId ? session.value : null
    if (!brief) {
      if (!active) onboarding.begin(accountId)
    } else if (!active || JSON.stringify(active.brief) !== JSON.stringify(brief) || (draftId && active.draftId !== draftId)) {
      onboarding.adopt(accountId, brief, draftId ?? null)
    }
    onboarding.setConversation(copilot.ensureConversationId())
    onboarding.setPaused(false)
  }

  /**
   * The new brief, written into the draft that is there. The name, subject and audience Da Vinci wrote change with
   * it; what the merchant has written over them since stays.
   */
  function updateDraft(draftId: number, before: CampaignBrief): void {
    const kept = campaigns.getCampaign(draftId)?.config
    const input = buildDraftInput()
    if (!kept || !input) return
    const was = copyOf(before)
    const sameAudience = before.audience?.kind === session.value?.brief.audience?.kind && before.audience?.id === session.value?.brief.audience?.id
    campaigns.updateCampaignDraft(draftId, {
      ...kept,
      name: kept.name === was.name ? input.name : kept.name,
      subject: kept.subject === was.subject ? input.subject : kept.subject,
      preheader: kept.preheader === was.preheader ? input.preheader : kept.preheader,
      ...(sameAudience ? {} : {
        audienceSummary: input.audienceSummary,
        audienceNames: undefined,
        audienceContacts: undefined,
        audienceListIds: input.audienceListIds,
        audienceSegmentIds: input.audienceSegmentIds,
        audienceTableIds: input.audienceTableIds,
      }),
    })
  }

  function createDraft(pressed?: PressedCard): CampaignOnboardingResponse {
    if (pressed) takeUp(pressed)
    const active = session.value
    if (!active?.brief.audience) {
      onboarding.setStage('audience')
      return {
        intent: 'campaign',
        reply: 'Choose an audience before I create the draft.',
        quickReplies: audienceReplies(),
      }
    }

    let draftId = active.draftId
    let updated = false
    if (draftId && campaigns.getCampaign(draftId)?.status === 'Draft') {
      const before = active.draftBrief ?? active.brief
      updated = JSON.stringify(before) !== JSON.stringify(active.brief)
      if (updated) updateDraft(draftId, before)
    } else {
      const input = buildDraftInput()
      if (!input) {
        return { intent: 'campaign', reply: 'I need a campaign objective and audience before creating the draft.' }
      }
      draftId = campaigns.createCampaign(input, false)
    }
    onboarding.setDraft(draftId)

    const campaign = campaigns.getCampaign(draftId)
    const readiness = active.readiness.length ? active.readiness : readinessItems()
    const asked = active.brief.sendTime
    const remaining = ['Email content', asked ? `Send time (you asked for ${asked})` : 'Send time']
    if (readiness.some((item) => item.id === 'domain' && item.status !== 'ready')) remaining.unshift('Sending domain')

    const card: DvCardDescriptor = {
      type: 'campaign',
      props: {
        name: campaign?.name ?? 'New campaign',
        subject: campaign?.config?.subject ?? '',
        audience: active.brief.audience.name,
        audienceSize: active.brief.audience.count,
        sendTime: 'Not scheduled',
        channel: 'Email',
        status: 'Draft',
        draftId,
        remaining,
        brief: { ...active.brief },
      },
    }
    const time = asked ? ` The send time is still yours to set: you asked for ${asked}.` : ''

    return {
      intent: 'campaign',
      reply: updated
        ? `I changed your draft to the new brief. Nothing has been sent or scheduled.${time}`
        : `Your editable draft is ready. I filled the campaign details and audience we agreed on. Nothing has been sent or scheduled.${time}`,
      speech: updated ? 'I changed your draft to the new brief. Nothing has been sent or scheduled.' : `Your editable draft is ready. Nothing has been sent or scheduled.${time}`,
      cards: [card],
    }
  }

  /** What Da Vinci says as it opens the campaign of a card, which may have been scheduled or sent since. */
  function openedText(draftId: number): string {
    campaigns.catchUp()
    const status = campaigns.getCampaign(draftId)?.status
    // Made in another account, or deleted since: the wizard opens empty.
    if (!status) return 'That draft isn’t in this account, so I opened a new campaign.'
    if (!isEditable(status)) return 'This campaign has already started sending, so it can’t be changed. I opened its report.'
    if (isWaiting(status)) return 'This campaign is scheduled. If you change it, it becomes a draft and won’t send until you schedule it again.'
    return 'Your draft is open. I filled the details we agreed on. You still control content, timing, and send. Nothing has been sent.'
  }

  function changeBrief(pressed?: PressedCard): CampaignOnboardingResponse {
    if (pressed) takeUp(pressed)
    onboarding.setAudienceHint(null)
    onboarding.setStage('objective')
    return {
      intent: 'campaign',
      reply: 'What should this campaign achieve instead?',
      speech: 'What should this campaign achieve instead?',
      quickReplies: CAMPAIGN_OBJECTIVES,
    }
  }

  /** One-time notice for the host to show when the wizard paused itself for an off-topic question. */
  let pauseNotice: CampaignOnboardingResponse | null = null

  function consumePauseNotice(): CampaignOnboardingResponse | null {
    const notice = pauseNotice
    pauseNotice = null
    return notice
  }

  /** Who should receive it, asked again. */
  function changeAudience(): CampaignOnboardingResponse {
    onboarding.setStage('audience')
    return { intent: 'campaign', reply: 'Who should receive it instead?', speech: 'Who should receive it instead?', quickReplies: audienceReplies() }
  }

  /** Something was set up on another page while the brief waited at its check: the check is made again, unasked. */
  function recheck(): CampaignOnboardingResponse | null {
    const active = session.value
    if (!active || active.paused || active.stage !== 'readiness') return null
    const items = readinessItems()
    if (items.every((item, i) => item.status === active.readiness[i]?.status)) return null
    onboarding.setReadiness(items)
    return readinessCardResponse(items)
  }

  function pausedResponse(): CampaignOnboardingResponse {
    return {
      intent: 'campaign',
      reply: 'No problem — campaign setup is paused. Ask me anything; say “continue campaign” when you’re ready.',
      speech: 'Campaign setup is paused. Say continue campaign when you are ready.',
      quickReplies: [CONTINUE_REPLY],
    }
  }

  /**
   * An explicit "run a campaign" request. The merchant just asked for a campaign, so a paused wizard
   * resumes (it used to answer "campaign setup is paused" — to the request to run it), and a finished
   * or drafted brief starts over instead of showing the old draft again.
   */
  function requestCampaign(accountId: string, asked: string): CampaignOnboardingResponse {
    const active = session.value?.accountId === accountId ? session.value : null
    const request = readCampaignRequest(asked)
    const namesOne = !!(request.topic || request.objective || findAudience(asked))
    const waits = active && (active.stage === 'audience' || active.stage === 'readiness')
    // "Run a campaign", with one waiting for its audience or its check: that one goes on. A request that says
    // which campaign is another one.
    if (waits && !namesOne) {
      if (active.paused) {
        onboarding.setPaused(false)
        trackDaVinciOnboardingEvent('onboarding_resumed', accountId, { from: 'request' })
      }
      return resume()!
    }
    return start(accountId, active?.inputMode ?? 'text', { audienceHint: asked })
  }

  /** Skip the current question with a sensible default instead of blocking on an answer. */
  function skipStage(): CampaignOnboardingResponse | null {
    const active = session.value
    if (!active) return null
    if (active.stage === 'welcome' || active.stage === 'consent' || active.stage === 'objective') {
      onboarding.setObjective('')
      return {
        intent: 'campaign',
        reply: 'No problem — you can decide the goal in the builder. Who should receive it?',
        speech: 'Who should receive it?',
        quickReplies: [...audienceReplies(), SKIP_REPLY],
      }
    }
    if (active.stage === 'audience') {
      const fallback = audiences()[0]
      if (!fallback) return null
      const response = readinessResponse(fallback)
      return {
        ...response,
        reply: `I’ll start with ${fallback.name} — you can change it in the builder. ${response.reply}`,
        speech: `I’ll start with ${fallback.name}. ${response.speech ?? ''}`.trim(),
      }
    }
    if (active.stage === 'readiness') return createDraft()
    return null
  }

  function handleText(text: string): CampaignOnboardingResponse | null {
    const active = session.value
    if (!active || active.stage === 'complete') return null
    const trimmed = text.trim()
    if (!trimmed) return null

    // The draft exists: the brief has nothing left to ask, so it claims nothing and pauses nothing. The next
    // message ("How's revenue this week?") used to be met with "Campaign setup is paused" first.
    if (active.stage === 'draft' || active.stage === 'handoff') return null

    // Paused: only an explicit "continue campaign" re-enters the wizard.
    if (active.paused) {
      if (!RESUMES_CAMPAIGN.test(trimmed) || isQuestion(trimmed)) return null
      onboarding.setPaused(false)
      trackDaVinciOnboardingEvent('onboarding_resumed', active.accountId, { from: 'paused' })
      return resume()
    }

    // Not paused, and asked to go on: it says where it is, and takes nothing as an answer.
    if (RESUMES_CAMPAIGN.test(trimmed) && !isQuestion(trimmed)) return resume()

    const step = active.stage === 'audience' || active.stage === 'readiness' ? active.stage : 'objective'
    const turn = briefTurn(trimmed, step)
    switch (turn.kind) {
      case 'leave':
        onboarding.setPaused(true)
        trackDaVinciOnboardingEvent('onboarding_skipped', active.accountId, { stage: active.stage, kind: 'paused' })
        return pausedResponse()
      case 'skip': // a sensible default, rather than blocking on an answer
        return skipStage()
      case 'new-campaign':
        // "I want to run a promotion for the new scooters", to "what should it achieve?": that is the goal.
        if (step === 'objective' && !/\b(?:campaign|newsletter)\b/i.test(trimmed)) return takeGoal(trimmed)
        return isTextCampaign(trimmed) ? stepAside() : requestCampaign(active.accountId, trimmed)
      case 'change-goal':
        return turn.goal ? takeGoal(turn.goal) : changeBrief()
      case 'recheck': {
        const items = readinessItems()
        onboarding.setReadiness(items)
        return readinessCardResponse(items)
      }
      case 'create':
        return createDraft()
      case 'send': {
        const goesOn = resume()!
        const line = 'I can’t send or schedule it: I make the draft, and you send it from the campaign builder.'
        return { ...goesOn, reply: `${line} ${goesOn.reply.replace(/^Welcome back\. /, '')}`, speech: `${line} ${(goesOn.speech ?? goesOn.reply).replace(/^Welcome back\. /, '')}` }
      }
      case 'elsewhere':
        return stepAside()
    }

    if (step === 'objective') return takeGoal(trimmed)
    const audience = findAudience(trimmed)
    if (audience) {
      const response = readinessResponse(audience)
      const said = step === 'readiness' ? `It now goes to ${audience.name}.` : ''
      const line = `${said}${alsoNamed(trimmed, audience)}`.trim()
      return line ? { ...response, reply: `${line} ${response.reply}`, speech: `${said} ${response.speech ?? ''}`.trim() } : response
    }
    if (turn.kind === 'change-audience') return changeAudience()
    // The check waits for a yes, a change or a new audience. Anything else is not about it.
    if (step === 'readiness') return stepAside()
    return {
      intent: 'campaign',
      reply: 'I couldn’t match that to an audience in this account. Choose one below, or name another list or segment.',
      speech: 'I couldn’t match that audience. Please choose one below.',
      quickReplies: [...audienceReplies(), SKIP_REPLY],
    }
  }

  /** Another job or a question: the brief waits, the normal assistant answers, and the host says once that it waits. */
  function stepAside(): null {
    onboarding.setPaused(true)
    pauseNotice = {
      intent: 'campaign',
      reply: 'Campaign setup is paused — say “continue campaign” whenever you’re ready.',
      quickReplies: [CONTINUE_REPLY],
    }
    return null
  }

  /**
   * "Continue campaign" with no brief open: after a refresh, or in a conversation reopened from the history.
   * The saved brief is taken up where it was; with none left, a new one begins.
   */
  /** A brief was started here and left: "continue campaign" goes on with it. */
  const hasBrief = (accountId: string): boolean => { const saved = onboarding.peek(accountId); return !!saved && isStartedCampaignStage(saved.stage) }
  function pickUp(accountId: string): CampaignOnboardingResponse {
    const saved = onboarding.peek(accountId)
    if (!saved || !isStartedCampaignStage(saved.stage)) return start(accountId, 'text')
    onboarding.begin(accountId)
    onboarding.setPaused(false)
    return resume() ?? start(accountId, 'text')
  }

  /** Where a readiness row's button goes, read from the card it is on. */
  function routeForAction(action: string, items: CampaignReadinessItem[] = session.value?.readiness ?? []): string | null {
    const itemId = action.replace(/^open-/, '')
    return items.find((item) => item.id === itemId)?.routeName ?? null
  }

  function resume(): CampaignOnboardingResponse | null {
    const active = session.value
    if (!active) return null
    if (active.paused) return pausedResponse()
    if (active.stage === 'objective') {
      return {
        intent: 'campaign',
        reply: 'Welcome back. What should this campaign achieve?',
        speech: 'Welcome back. What should this campaign achieve?',
        quickReplies: [...CAMPAIGN_OBJECTIVES, SKIP_REPLY],
      }
    }
    if (active.stage === 'audience') {
      const goalLine = active.brief.objective ? `The goal is ${goalPhrase(active.brief.objective)}. ` : ''
      return {
        intent: 'campaign',
        reply: `Welcome back. ${goalLine}Who should receive it?`,
        speech: 'Welcome back. Who should receive this campaign?',
        quickReplies: [...audienceReplies(), SKIP_REPLY],
      }
    }
    if (active.stage === 'readiness') {
      const items = readinessItems()
      onboarding.setReadiness(items)
      return readinessCardResponse(items)
    }
    if (active.stage === 'draft' || active.stage === 'handoff') {
      const draft = active.draftId ? campaigns.getCampaign(active.draftId) : undefined
      // Scheduled or sent from its own page meanwhile: that campaign is done.
      return draft && draft.status !== 'Draft' ? start(active.accountId, active.inputMode ?? 'text') : createDraft()
    }
    if (active.stage === 'complete') {
      return {
        intent: 'campaign',
        reply: 'Your campaign onboarding is complete. The draft remains available in Email campaigns.',
      }
    }
    return null
  }

  return {
    session,
    audienceReplies,
    readinessItems,
    start,
    handleText,
    consumePauseNotice,
    requestCampaign,
    createDraft,
    openedText,
    changeBrief,
    recheck,
    pickUp,
    hasBrief,
    routeForAction,
    resume,
  }
}
