<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { sourceState } from '@/chatbot/chatbotSettings'
import { useChatbotStore, type ChatbotConversation, type KnowledgeSource } from '@/stores/useChatbot'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'

// A store's Chatbot: the same chatbot that lives under Service › Chatbots, surfaced
// where a channel manager already works. It never edits here — it links to the one
// builder and the one conversations page — and it is where a store without a
// chatbot discovers it (or learns the plan doesn't include one).

const route = useRoute()
const router = useRouter()
const cb = useChatbotStore()
const salesChannels = useSalesChannelsStore()

function param(name: string): string {
  const value = route.params[name]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}
const accountId = computed(() => param('accountId') || '2000290')
const channelId = computed(() => param('channelId'))
const channel = computed(() => salesChannels.getChannel(accountId.value, channelId.value))
const storeName = computed(() => channel.value?.name ?? 'this store')
const chatbot = computed(() => cb.getByChannel(channelId.value))

// The store editor is Commerce-only, and Commerce includes Chatbot — so the only
// plan wall a store can hit here is the number of chatbots (same check as the Chatbots list).
const chatbotLimit = computed(() => cb.usage.limit)
const limitReached = computed(() => chatbotLimit.value !== -1 && cb.usage.used >= chatbotLimit.value)

type View = 'pos' | 'connected' | 'limit' | 'none'
const view = computed<View>(() => {
  if (channel.value && channel.value.type !== 'web_store') return 'pos'
  if (chatbot.value) return 'connected'
  if (limitReached.value) return 'limit'
  return 'none'
})

const activeSources = computed(() =>
  chatbot.value?.config.knowledgeSources.filter(s => sourceState(s) === 'Active').length ?? 0,
)
const builderRoute = computed(() => ({
  name: 'ChatbotBuilder',
  params: { accountId: accountId.value, id: chatbot.value?.id },
  query: { section: 'knowledge' },
}))
const conversationsRoute = computed(() => ({
  name: 'ChatbotConversations',
  params: { accountId: accountId.value, id: chatbot.value?.id },
}))

// The newest chats, each by what the shopper asked first; the link opens that conversation.
const RECENT = 5
const recent = computed(() => (chatbot.value ? cb.conversationsFor(chatbot.value.id).slice(0, RECENT) : []))
const question = (c: ChatbotConversation) => c.messages.find((m) => m.from === 'shopper')?.text ?? c.topic
const conversationRoute = (c: ChatbotConversation) => ({ ...conversationsRoute.value, query: { conversation: c.id } })

/** What a knowledge source covers, by the titles in it; one that is still being read, or has no titles, says how much it holds. */
const covers = (source: KnowledgeSource) =>
  source.entries?.map((entry) => entry.title).join(' · ') || `${source.items} ${source.items === 1 ? 'item' : 'items'} · ${source.meta}`

function viewPlans() { router.push({ name: 'Billing', params: { accountId: accountId.value } }) }
// Creating from a store links the two and then follows the normal creation flow (Appearance first).
function createChatbot() {
  if (!channel.value) return
  const domain = channel.value.webStore?.domain
  const id = cb.create(channel.value.name, domain ? `https://${domain}` : '', channel.value.id)
  router.push({ name: 'ChatbotBuilder', params: { accountId: accountId.value, id } })
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Chatbot" :subtitle="`The assistant that answers shoppers on ${storeName}`" />

    <v-card v-if="view === 'pos'" flat border rounded="lg">
      <MpEmptyState
        icon="store"
        title="Chatbots run on web stores"
        description="This sales channel sells in person, so there is no storefront for a chatbot to sit on."
        :heading-level="2"
      />
    </v-card>

    <template v-else-if="view === 'connected' && chatbot">
    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="sc-bot__head">
        <div class="sc-bot__mark" aria-hidden="true"><v-icon size="20">bot-message-square</v-icon></div>
        <div class="min-width-0 flex-grow-1">
          <div class="d-flex align-center ga-2">
            <h2 class="text-subtitle-1 font-weight-medium text-truncate">{{ chatbot.store }}</h2>
            <MpStatusChip :status="chatbot.status" size="sm" class="flex-shrink-0" />
          </div>
          <div class="text-body-2 text-medium-emphasis text-truncate">{{ chatbot.storeUrl }}</div>
        </div>
        <div class="sc-bot__actions">
          <v-btn variant="text" class="text-none" prepend-icon="messages-square" :to="conversationsRoute">View conversations</v-btn>
          <v-btn color="primary" variant="flat" class="text-none" prepend-icon="pencil" :to="builderRoute">Manage chatbot</v-btn>
        </div>
      </div>

      <v-divider class="my-4" />

      <dl class="mp-label-value sc-bot__facts">
        <div>
          <dt>Conversations</dt>
          <dd><RouterLink :to="conversationsRoute" class="mp-link">{{ cb.conversationCount(chatbot.id).toLocaleString() }}</RouterLink></dd>
        </div>
        <div>
          <dt>Knowledge sources</dt>
          <dd>{{ activeSources }} active of {{ chatbot.config.knowledgeSources.length }}</dd>
        </div>
        <div>
          <dt>Last modified</dt>
          <dd>{{ chatbot.lastModified }}</dd>
        </div>
      </dl>
    </v-card>

    <div class="sc-bot__work">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="What shoppers asked last" :heading-level="2" />
        <div v-if="recent.length" class="mt-2">
          <MpListRow
            v-for="c in recent"
            :key="c.id"
            variant="divided"
            :to="conversationRoute(c)"
            :title="question(c)"
            :subtitle="`${c.visitor} · ${c.startedAt}`"
          >
            <template #trailing>
              <MpStatusChip :status="c.resolved ? 'Resolved' : 'Open'" type="ticket" size="sm" />
            </template>
          </MpListRow>
        </div>
        <p v-else class="text-body-2 text-medium-emphasis mt-2 mb-0">No shopper has written to it yet. Their questions appear here once they do.</p>
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="What it answers from" :heading-level="2" />
        <div v-if="chatbot.config.knowledgeSources.length" class="mt-2">
          <MpListRow
            v-for="source in chatbot.config.knowledgeSources"
            :key="source.id"
            variant="divided"
            :title="source.name"
            :subtitle="covers(source)"
          >
            <template #trailing>
              <MpStatusChip :status="sourceState(source)" type="general" size="sm" />
            </template>
          </MpListRow>
        </div>
        <p v-else class="text-body-2 text-medium-emphasis mt-2 mb-0">It has no knowledge sources yet. Add your help pages or a file with Manage chatbot.</p>
      </v-card>
    </div>
    </template>

    <v-card v-else-if="view === 'limit'" flat border rounded="lg">
      <MpEmptyState
        emphasis="prominent"
        illustration="no-access"
        :title="chatbotLimit === 0 ? 'Not included in your plan' : 'You’ve used all the chatbots on your plan'"
        :description="chatbotLimit === 0
          ? `Your current plan doesn’t include a chatbot. Upgrade to add one to ${storeName}.`
          : `Your plan includes ${chatbotLimit} ${chatbotLimit === 1 ? 'chatbot' : 'chatbots'}. Upgrade to add one to ${storeName}.`"
        action-label="View plans"
        action-icon="arrow-right"
        :heading-level="2"
        @action="viewPlans"
      />
      <div class="d-flex justify-center pb-8">
        <v-btn variant="text" class="text-none" href="mailto:sales@maropost.com?subject=Chatbot%20%E2%80%94%20plan%20upgrade">Talk to sales</v-btn>
      </div>
    </v-card>

    <v-card v-else flat border rounded="lg">
      <MpEmptyState
        emphasis="prominent"
        illustration="empty-messages"
        :title="`Add a chatbot to ${storeName}`"
        description="Answer shoppers’ questions from your own content, help them find products and check on orders — around the clock."
        action-label="Create chatbot"
        action-icon="plus"
        :heading-level="2"
        @action="createChatbot"
      />
    </v-card>
  </div>
</template>

<style scoped>
.sc-bot__head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--mp-component-card-gap);
}
.sc-bot__mark {
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  border-radius: var(--mp-component-chip-radius);
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--accent-soft);
  color: var(--accent-on-container);
}
.sc-bot__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}
/* Questions beside knowledge where both have room, one under the other where they do not. */
.sc-bot__work {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-drawer-width-sm)), 1fr));
  gap: var(--mp-component-card-gap);
  align-items: start;
}
.sc-bot__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: var(--mp-component-card-gap);
}
</style>
