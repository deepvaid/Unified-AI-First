<script setup lang="ts">
import { computed, inject, nextTick, reactive, ref, watch } from 'vue'
import { DOCUMENT_ACCEPT, allowedActions, applicationNumber, businessName, canReapply, documentProblem, fileSizeLabel, reapplyFrom, rejectionForApplicant, statusLabel } from '@/b2b/applications'
import type { TradeApplication } from '@/b2b/applications'
import { minOrderAmount } from '@/b2b/ordering'
import { documentsAsked } from '@/b2b/settings'
import type { TradeDocumentKind, TradeSettings } from '@/b2b/settings'
import { placedOn } from '@/storefront/shopperOrders'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontFileField from './StorefrontFileField.vue'
import { STOREFRONT } from './storefrontContext'

// A shopper's trade account application on a store, on their account page and on
// the application's own page: its number, where it stands, when it was sent, and
// what they can do next. In review: how long the store usually takes, and withdraw
// it. More information needed: the store's question, a reply box that also takes a
// new document (the wrong certificate was sent, say), or withdraw. Approved: trade
// prices are on, the store's minimum order, and Quick order. Not approved: the store's
// message, its reason only when the store chose to share it, and when they may apply
// again. Closed: trade access was taken back. The rules are src/b2b/applications.ts;
// this only shows them, and says what the shopper asked for with `withdraw` and
// `reply`. There are no emails yet, so this is where an applicant reads the outcome.
// `summary` is for someone who is not signed in as the applicant: the number, the
// status and the dates, and nothing the store or the applicant wrote.

const props = withDefaults(defineProps<{
  application: TradeApplication
  /** The store's trade settings: its minimum order, and when someone it turned down may apply again. */
  settings: TradeSettings
  /** "YYYY-MM-DD": the day the re-apply rule is read on. */
  today: string
  /** The percentage the buyer's price list takes off today. 0: approved, but no price list gives their group a price. */
  discountPct?: number
  /** Only what anyone with the link may know: no messages, no question, nothing to do. */
  summary?: boolean
  /** The number links to the application's own page (on the account page). */
  linked?: boolean
}>(), {
  discountPct: 0,
  summary: false,
  linked: false,
})

/** A file the applicant chose for a document the store asks for. */
export interface ReplyFile {
  kind: TradeDocumentKind
  file: File
}

const emit = defineEmits<{
  withdraw: []
  reply: [text: string, files: ReplyFile[]]
}>()

const storefront = inject(STOREFRONT)!

type StatusKey = 'pending' | 'info' | 'approved' | 'rejected' | 'withdrawn' | 'closed'
/** The status in the shopper's words, with an icon: never the colour alone. */
const STATUS: Record<ReturnType<typeof statusLabel>, { key: StatusKey; label: string; icon: string }> = {
  Pending: { key: 'pending', label: 'In review', icon: 'clock' },
  'Info requested': { key: 'info', label: 'More information needed', icon: 'message-circle' },
  Approved: { key: 'approved', label: 'Approved', icon: 'circle-check' },
  Rejected: { key: 'rejected', label: 'Not approved', icon: 'circle-x' },
  Withdrawn: { key: 'withdrawn', label: 'Withdrawn', icon: 'undo-2' },
  Revoked: { key: 'closed', label: 'Closed', icon: 'ban' },
}
const status = computed(() => STATUS[statusLabel(props.application)])
const day = (date: string): string => placedOn(date, storefront.ownMoneyFormat.value)
const actions = computed(() => (props.summary ? [] : allowedActions(props.application, 'applicant')))
const reviewDays = computed(() => `${props.settings.reviewDays} working ${props.settings.reviewDays === 1 ? 'day' : 'days'}`)

/** The store's latest question still waiting for an answer. */
const question = computed(() => [...props.application.infoRequests].reverse().find((request) => request.reply === undefined))
const rejection = computed(() => rejectionForApplicant(props.application))
const minimum = computed(() => minOrderAmount(props.settings.minOrder, storefront.currency.value))

// Applying again: while the store takes applications, as its re-apply rule allows.
const mayReapply = computed(() => props.settings.enabled && canReapply(props.application, props.settings, props.today))
const reapplyDay = computed(() => reapplyFrom(props.application, props.settings))

// ── Reply ────────────────────────────────────────────────────────────
// Words, a new document, or both. A document sent here takes the place of the one of its kind sent before.
const answer = ref('')
const tried = ref(false)
const documentKinds = computed(() => documentsAsked(props.settings))
const files = reactive<Partial<Record<TradeDocumentKind, File>>>({})
const chosenFile = (kind: TradeDocumentKind): { name: string; size: string } | null => {
  const file = files[kind]
  return file ? { name: file.name, size: fileSizeLabel(file.size) } : null
}
const fileError = (kind: TradeDocumentKind): string | null => {
  const file = files[kind]
  return file ? documentProblem(file) : null
}
const usableFiles = computed<ReplyFile[]>(() =>
  documentKinds.value.flatMap((asked) => {
    const file = files[asked.kind]
    return file && !documentProblem(file) ? [{ kind: asked.kind, file }] : []
  }))
const hasFileProblem = computed(() => documentKinds.value.some((asked) => fileError(asked.kind)))
const answerError = computed(() => {
  if (!tried.value || answer.value.trim() || usableFiles.value.length) return null
  return documentKinds.value.length ? 'Write your reply or attach a file first.' : 'Write your reply first.'
})
const answerField = ref<HTMLTextAreaElement | null>(null)

function sendReply(): void {
  tried.value = true
  if (answerError.value || hasFileProblem.value) return void answerField.value?.focus()
  emit('reply', answer.value.trim(), usableFiles.value)
  answer.value = ''
  for (const kind of Object.keys(files) as TradeDocumentKind[]) delete files[kind]
  tried.value = false
}

// ── Withdraw ─────────────────────────────────────────────────────────
// Asked once more before it happens, as a subscription's cancel is.
const withdrawing = ref(false)
const confirmButton = ref<HTMLButtonElement | null>(null)
const withdrawButton = ref<HTMLButtonElement | null>(null)

async function askWithdraw(): Promise<void> {
  withdrawing.value = true
  await nextTick()
  confirmButton.value?.focus()
}

async function keep(): Promise<void> {
  withdrawing.value = false
  await nextTick()
  withdrawButton.value?.focus()
}

// The application moved on (the store answered, in the admin's tab): an open question goes with the state it was about.
watch(() => props.application.status, () => {
  withdrawing.value = false
  tried.value = false
})
</script>

<template>
  <div class="sf-trade" :class="{ 'sf-trade--sections': storefront.sectionsDrawing.value }">
    <div class="sf-trade__top">
      <div class="sf-trade__what">
        <h3 class="sf-trade__name">{{ businessName(application) }}</h3>
        <p class="sf-muted">
          <StorefrontAnchor v-if="linked" :href="`/trade/applications/${application.id}`" class="sf-trade__number">Application {{ applicationNumber(application) }}</StorefrontAnchor>
          <template v-else>Application {{ applicationNumber(application) }}</template>
          · Applied {{ day(application.submittedAt) }}
        </p>
      </div>
      <span class="sf-trade__status" :class="`sf-trade__status--${status.key}`">
        <v-icon size="16" aria-hidden="true">{{ status.icon }}</v-icon>
        {{ status.label }}
      </span>
    </div>

    <!-- ── In review ──────────────────────────────────────────── -->
    <p v-if="status.key === 'pending'" class="sf-trade__text">
      We are reviewing your application, and usually answer within {{ reviewDays }}. You’ll see the answer here.
    </p>

    <!-- ── The store asked something ──────────────────────────── -->
    <template v-else-if="status.key === 'info'">
      <p class="sf-trade__text">We need a little more information before we can decide.<template v-if="summary"> Sign in to read our question and answer it.</template></p>
      <form v-if="question && actions.includes('reply')" class="sf-trade__ask" novalidate @submit.prevent="sendReply">
        <p class="sf-trade__question">
          <span class="sf-trade__question-label">Our question</span>
          {{ question.question }}
        </p>
        <div class="sf-field">
          <label :for="`sf-trade-reply-${application.id}`">Your reply</label>
          <textarea
            :id="`sf-trade-reply-${application.id}`"
            ref="answerField"
            v-model="answer"
            class="sf-input sf-trade__reply"
            rows="3"
            :aria-invalid="!!answerError"
            :aria-describedby="answerError ? `sf-trade-reply-err-${application.id}` : undefined"
          />
          <span v-if="answerError" :id="`sf-trade-reply-err-${application.id}`" class="sf-field__error">{{ answerError }}</span>
        </div>
        <StorefrontFileField
          v-for="asked in documentKinds"
          :id="`sf-trade-file-${asked.kind}-${application.id}`"
          :key="asked.kind"
          :label="`Send a new ${asked.label.toLowerCase()} (optional)`"
          :chosen="chosenFile(asked.kind)"
          :accept="DOCUMENT_ACCEPT"
          hint="A PDF, JPG or PNG of 10 MB or less. It takes the place of the one you sent before."
          :error="fileError(asked.kind)"
          @pick="(file: File) => { files[asked.kind] = file }"
          @remove="delete files[asked.kind]"
        />
        <div class="sf-trade__actions">
          <button type="submit" class="sf-button">Send reply</button>
        </div>
      </form>
    </template>

    <!-- ── Approved ───────────────────────────────────────────── -->
    <template v-else-if="status.key === 'approved'">
      <p class="sf-trade__text">
        <template v-if="discountPct > 0">Trade prices are on. The prices you see on this store while signed in are your trade prices.</template>
        <template v-else>Your trade account is approved.</template>
        <template v-if="minimum"> Trade orders start at {{ storefront.formatExact(minimum) }}.</template>
      </p>
      <p v-if="application.approvalMessage && !summary" class="sf-trade__message">{{ application.approvalMessage }}</p>
      <div v-if="!summary" class="sf-trade__actions">
        <StorefrontAnchor href="/quick-order" class="sf-button">Quick order</StorefrontAnchor>
      </div>
    </template>

    <!-- ── Trade access taken back ────────────────────────────── -->
    <template v-else-if="status.key === 'closed'">
      <p class="sf-trade__text">
        <!-- A store that shows prices to approved trade buyers only shows this shopper none now. -->
        <template v-if="settings.access === 'approved'">Your trade account was closed on {{ day(application.revoked!.at) }}, so this store no longer shows you its prices.</template>
        <template v-else>Trade prices are off. Your trade account was closed on {{ day(application.revoked!.at) }}, so you now see the store’s usual prices.</template>
      </p>
    </template>

    <!-- ── Not approved ───────────────────────────────────────── -->
    <template v-else-if="status.key === 'rejected'">
      <p class="sf-trade__text">We couldn’t approve this application.</p>
      <template v-if="!summary">
        <p v-if="rejection?.message" class="sf-trade__message">{{ rejection.message }}</p>
        <p v-if="rejection?.reason" class="sf-trade__text"><strong>Reason:</strong> {{ rejection.reason }}</p>
      </template>
    </template>

    <!-- ── Withdrawn ──────────────────────────────────────────── -->
    <p v-else class="sf-trade__text">You withdrew this application.</p>

    <!-- Applying again, for an application the store or the applicant closed. -->
    <template v-if="!summary && (status.key === 'rejected' || status.key === 'closed' || status.key === 'withdrawn')">
      <div v-if="mayReapply" class="sf-trade__actions">
        <StorefrontAnchor href="/trade/apply" class="sf-button sf-button--secondary">Apply again</StorefrontAnchor>
      </div>
      <p v-else-if="settings.enabled && reapplyDay" class="sf-trade__text sf-muted">You can apply again from {{ day(reapplyDay) }}.</p>
      <p v-else-if="settings.enabled && status.key !== 'withdrawn'" class="sf-trade__text sf-muted">To have it looked at again, contact the store.</p>
    </template>

    <!-- ── Withdraw ───────────────────────────────────────────── -->
    <template v-if="actions.includes('withdraw')">
      <div v-if="withdrawing" class="sf-trade__ask">
        <p>Withdraw this application? We’ll stop reviewing it.</p>
        <div class="sf-trade__actions">
          <button ref="confirmButton" type="button" class="sf-button" @click="emit('withdraw')">Withdraw application</button>
          <button type="button" class="sf-button sf-button--secondary" @click="keep">Keep it</button>
        </div>
      </div>
      <button v-else ref="withdrawButton" type="button" class="sf-trade__link" @click="askWithdraw">Withdraw application</button>
    </template>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Every painted surface
   here sets its own text colour, so a dark theme cannot put dark text on it. The
   card, its question box and its status follow the account page's subscription card. */
.sf-trade {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 24px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-radius, 8px);
}

.sf-trade p {
  margin: 0;
}

.sf-trade__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  width: 100%;
}

.sf-trade__what {
  min-width: 0;
}

.sf-trade__what p {
  margin-top: 4px;
  font-size: 14px;
}

.sf-trade__number {
  color: inherit;
  text-decoration: underline;
}

.sf-trade__name {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.sf-trade__status {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  padding: 4px 12px 4px 10px;
  border-radius: 999px;
  background: #ececec;
  color: #3d3d3d;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.sf-trade__status--pending {
  background: #eef1f6;
  color: #23364f;
}

.sf-trade__status--info {
  background: #fff1cc;
  color: #6b4300;
}

.sf-trade__status--approved {
  background: #e3f2e6;
  color: #1b4d20;
}

.sf-trade__status--rejected {
  background: #fde4e4;
  color: #8f1414;
}

.sf-trade__text {
  font-size: 15px;
  line-height: 22px;
}

/* What the store wrote to the applicant, set apart from the page's own words. */
.sf-trade__message {
  padding-left: 14px;
  border-left: 2px solid var(--sf-input-border, #c9c9c9);
  font-size: 15px;
  line-height: 22px;
}

.sf-trade__ask {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-self: stretch;
  padding: 20px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: #121011;
}

/* The box sits on its own light surface, so its secondary button takes this surface's text colour. */
.sf-trade__ask .sf-button--secondary {
  color: #121011 !important;
}

.sf-trade__question {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 15px;
  line-height: 22px;
}

.sf-trade__question-label {
  color: #5f5f5f;
  font-size: 13px;
  font-weight: 600;
}

.sf-trade__reply {
  height: auto;
  min-height: 96px;
  padding: 12px 14px;
  line-height: 22px;
  resize: vertical;
}

.sf-trade__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.sf-trade__actions .sf-button {
  height: 44px;
  padding: 0 18px;
  font-size: 14px;
}

.sf-trade__link {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  text-decoration: underline;
  cursor: pointer;
}

.sf-trade__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

/* ── The sections drawing ─────────────────────────────────────────
   The card's heading in the theme's heading type, and the status on the theme's quiet
   surface in its text colour, with only the icon in the status's colour. */
.sf-trade--sections .sf-trade__name {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 24px;
  font-weight: var(--sf-heading-weight, 600);
  line-height: 1.2;
  text-transform: var(--sf-heading-case, none);
}

.sf-trade--sections .sf-trade__status {
  --sf-status-tone: var(--sf-muted, #5f5f5f);
  padding: 3px 10px 3px 8px;
  border: 1px solid var(--sf-divider, #e3e3e0);
  border-radius: var(--sf-corner, 0px);
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #121011);
  font-weight: 500;
}

.sf-trade--sections .sf-trade__status :deep(.v-icon) {
  color: var(--sf-status-tone);
}

.sf-trade--sections .sf-trade__status--pending { --sf-status-tone: #2f5d8a; }
.sf-trade--sections .sf-trade__status--info { --sf-status-tone: #8a5a00; }
.sf-trade--sections .sf-trade__status--approved { --sf-status-tone: #2e6b34; }
.sf-trade--sections .sf-trade__status--rejected { --sf-status-tone: #b3261e; }

.sf-trade--sections .sf-trade__ask {
  color: var(--sf-text, #121011);
}

.sf-trade--sections .sf-trade__ask .sf-button--secondary {
  color: var(--sf-text, #121011) !important;
}

.sf-trade--sections .sf-trade__question-label {
  color: var(--sf-muted, #5f5f5f);
}

@media (max-width: 640px) {
  .sf-trade {
    padding: 16px;
  }

  .sf-trade__top {
    flex-direction: column;
  }
}
</style>
