<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpUsageMeter from '@/components/MpUsageMeter.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import DvTodayRows from '@/components/copilot/DvTodayRows.vue'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import { useDaVinciHistory } from '@/composables/useDaVinciHistory'
import { useDaVinciToday } from '@/composables/useDaVinciToday'
import { formatAgo } from '@/composables/useRelativeTime'
import { useAccountsStore } from '@/stores/useAccounts'
import { useChatbotStore } from '@/stores/useChatbot'
import { useCopilotStore } from '@/stores/useCopilot'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { usePlgStore } from '@/stores/usePlg'

const route = useRoute()
const router = useRouter()
const accounts = useAccountsStore()
const chatbots = useChatbotStore()
const copilot = useCopilotStore()
const merchandising = useMerchandisingStore()
const plg = usePlgStore()
const history = useDaVinciHistory()

const accountId = computed(() => String(route.params.accountId ?? ''))
/** Someone signed up for this account: the demo company's chats and results are not its own. */
const isNew = computed(() => plg.signedUp(accountId.value))
const canAsk = computed(() => accounts.hasSubscription('davinci'))
/** What waits in the shop. Empty without Commerce, and when nothing does. */
const { rows: today } = useDaVinciToday()
/** A row opens the orders it counted, or asks what shows it, as it does in a conversation. */
function openToday(id: string) {
  const row = today.value.find((entry) => entry.id === id)
  if (row?.ask) ask(row.ask)
  else if (row) void router.push({ name: 'SalesOrders', params: { accountId: accountId.value }, query: { show: row.show } })
}

/* ── Ask ──────────────────────────────────────────────────────── */
const question = ref('')
const STARTERS = [
  { label: 'How’s revenue this week?', icon: 'trending-up' },
  { label: 'Draft a flash sale campaign for my VIP customers', icon: 'megaphone' },
  { label: 'Win back customers who haven’t bought in 90 days', icon: 'user-round-check' },
  { label: 'Show me around', icon: 'route' },
]
/** A new conversation, opened on its own page with the question already asked. */
function ask(text: string) {
  const prompt = text.trim()
  if (!prompt) return
  copilot.resetConversation()
  copilot.pendingPrompt = prompt
  void router.push({ name: 'DaVinciCopilot', params: { accountId: accountId.value } })
}

/** Enter sends, except while an input method is still composing a word. */
function onEnter(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  ask(question.value)
}

const recent = computed(() => history.items.value.slice(0, 5))

/* ── Where it works on its own, for shoppers ───────────────────────────── */
const kept = computed(() => chatbots.chatbots.filter((bot) => bot.status !== 'Archived'))
const active = computed(() => kept.value.filter((bot) => bot.status === 'Active'))
const chats = computed(() => kept.value.reduce((sum, bot) => sum + chatbots.conversationCount(bot.id), 0))

interface Surface { title: string; fact: string; icon: string; included: boolean; to: RouteLocationRaw }
const surfaces = computed<Surface[]>(() => [
  {
    title: 'Chatbots',
    // Counts only for an account that has them.
    fact: isNew.value || !accounts.hasAnySubscription(['service', 'commerce']) ? 'Answer questions in a store’s chat, day and night' : `${active.value.length} of ${kept.value.length} answering, ${chats.value.toLocaleString('en-US')} conversations`,
    icon: 'bot',
    included: accounts.hasAnySubscription(['service', 'commerce']),
    to: { name: 'ChatbotList', params: { accountId: accountId.value } },
  },
  {
    title: 'Shopping assistant',
    fact: 'Points shoppers to products inside a store’s chat',
    icon: 'shopping-cart',
    included: accounts.hasSubscription('commerce'),
    to: kept.value[0]
      ? { name: 'ChatbotBuilder', params: { accountId: accountId.value, id: kept.value[0].id }, query: { section: 'shopping' } }
      : { name: 'ChatbotList', params: { accountId: accountId.value } },
  },
])

/* ── What it brought in ───────────────────────────────────────── */
// The recommendations figure is what the store's engines took in the last 30 days, as Merchandising reports it.
const recommended = computed(() => merchandising.ownStoreReport.recommendationsReport.rows.reduce((sum, row) => sum + row.revenue, 0))
const results = computed(() => [
  { title: 'Sales from recommendations', note: 'Last 30 days', value: `$${recommended.value.toLocaleString('en-US')}` },
  { title: 'Orders kept by churn prevention', note: 'Customers who were about to leave', value: '1,402' },
  { title: 'Lift from Smart Send', note: 'Against sending to everyone at once', value: '+14.2%' },
])

const tokens = computed(() => plg.usage.aiTokens)
const billing = computed(() => ({ name: 'Billing', params: { accountId: accountId.value } }))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Da Vinci AI" subtitle="Ask a question, hand over a task, or see where it’s already working.">
      <template v-if="canAsk" #actions>
        <v-btn variant="outlined" prepend-icon="audio-lines" :to="{ name: 'DaVinciExperience', params: { accountId } }">Talk to it</v-btn>
      </template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--spacious">
      <form v-if="canAsk" class="dv-ask" @submit.prevent="ask(question)">
        <h2 class="dv-ask__title"><DvOrbitOrb :size="32" />What do you need?</h2>
        <!-- hide-details: a question box. Nothing in it can be wrong. -->
        <v-textarea
          v-model="question"
          aria-label="Ask Da Vinci"
          placeholder="Ask about your store, or say what to make"
          rows="2"
          max-rows="8"
          auto-grow
          hide-details
          @keydown.enter.exact="onEnter"
        >
          <template #append-inner>
            <v-btn type="submit" icon="arrow-up" size="small" color="primary" variant="flat" aria-label="Ask" :disabled="!question.trim()" @click.stop />
          </template>
        </v-textarea>
        <div class="dv-ask__ideas">
          <v-btn v-for="starter in STARTERS" :key="starter.label" variant="outlined" size="small" :prepend-icon="starter.icon" @click="ask(starter.label)">{{ starter.label }}</v-btn>
        </div>
      </form>
      <div v-else class="d-flex align-center justify-space-between flex-wrap ga-4">
        <div>
          <h2 class="mp-section-title mb-1">Da Vinci isn’t in your plan yet</h2>
          <p class="text-body-2 text-medium-emphasis mb-0">Add it to ask questions about your store and have campaigns, segments and charts drafted for you.</p>
        </div>
        <div class="d-flex ga-2">
          <v-btn variant="text" href="mailto:sales@maropost.com?subject=Da%20Vinci%20AI%20upgrade">Talk to sales</v-btn>
          <v-btn variant="flat" color="primary" :to="billing">View plans</v-btn>
        </div>
      </div>
    </v-card>

    <div :class="{ 'dv-row': canAsk }">
      <MpWidgetCard v-if="canAsk && today.length" title="Today">
        <DvTodayRows :rows="today" @select="openToday" />
      </MpWidgetCard>

      <MpWidgetCard title="For your shoppers">
        <MpListRow v-for="s in surfaces" :key="s.title" variant="divided" :to="s.included ? s.to : billing" :title="s.title" :subtitle="s.fact">
          <template #lead><v-icon size="18" class="text-medium-emphasis">{{ s.icon }}</v-icon></template>
          <template #trailing>
            <v-icon v-if="s.included" size="16" aria-hidden="true">chevron-right</v-icon>
            <MpStatusChip v-else status="Not in your plan" type="general" size="sm" />
          </template>
        </MpListRow>
      </MpWidgetCard>

      <MpWidgetCard v-if="canAsk" title="What it brought in">
        <p v-if="isNew" class="text-body-2 text-medium-emphasis mb-0">Nothing yet. This is for sales that come from Da Vinci’s recommendations.</p>
        <MpListRow v-for="r in isNew ? [] : results" :key="r.title" variant="divided" :title="r.title" :subtitle="r.note">
          <template #trailing><strong class="dv-result">{{ r.value }}</strong></template>
        </MpListRow>
        <template #footer>
          <MpUsageMeter v-if="plg.entitlements.davinciAi" label="Da Vinci tokens this month" :used="tokens.used" :limit="tokens.limit" density="compact" class="w-100" />
          <div v-else class="d-flex align-center flex-wrap ga-2 w-100">
            <span class="text-body-2 me-auto">Your plan has no Da Vinci tokens.</span>
            <v-btn variant="text" size="small" href="mailto:sales@maropost.com?subject=Da%20Vinci%20AI%20upgrade">Talk to sales</v-btn>
            <v-btn variant="text" size="small" color="primary" :to="billing">View plans</v-btn>
          </div>
        </template>
      </MpWidgetCard>

      <MpWidgetCard v-if="canAsk" title="Your conversations" :class="{ 'dv-row__wide': !today.length }">
        <template v-if="recent.length" #actions>
          <v-btn variant="text" color="primary" size="small" :to="{ name: 'DaVinciCopilot', params: { accountId } }">All conversations</v-btn>
        </template>
        <MpListRow
          v-for="conversation in recent"
          :key="conversation.id"
          variant="divided"
          :to="{ name: 'DaVinciCopilot', params: { accountId, conversationId: conversation.id } }"
          :title="conversation.title"
          :subtitle="history.subtitleFor(conversation)"
          :meta="formatAgo(conversation.updatedAt)"
        />
        <p v-if="!recent.length" class="text-body-2 text-medium-emphasis mb-0">Nothing yet. What you ask is kept here, so you can pick it up again.</p>
      </MpWidgetCard>
    </div>
  </div>
</template>

<style scoped>
/* The button stays beside the last line as the question grows, and past eight lines the box scrolls. */
.dv-ask :deep(.v-field__append-inner) {
  align-self: flex-end;
  padding-block-end: var(--mp-space-8);
}

.dv-ask {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.dv-ask__title {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-tight);
}

.dv-ask__ideas {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

/* A long question wraps on a phone instead of running off it. */
.dv-ask__ideas .v-btn {
  max-width: 100%;
  height: auto;
  min-height: var(--mp-space-32);
  padding-block: var(--mp-space-6);
}

.dv-ask__ideas .v-btn :deep(.v-btn__content) {
  white-space: normal;
  text-align: start;
}

.dv-result {
  font-size: var(--mp-fontSize-16);
  color: var(--on-surface);
}

.dv-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-20);
}

/* Straight lines between the rows of every card here. */
.dv-row :deep(.mp-list-row) {
  border-radius: 0;
}

.dv-row__wide {
  grid-column: 1 / -1;
}

@media (max-width: 1100px) {
  .dv-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
