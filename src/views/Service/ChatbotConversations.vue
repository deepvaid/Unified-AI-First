<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import { useRoute } from 'vue-router'
import { useChatbotLinks } from '@/composables/useChatbotLinks'
import { useChatbotStore } from '@/stores/useChatbot'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSplitPane from '@/components/MpSplitPane.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { mp_layout_inboxListMinWidth, mp_layout_previewPanelWidth } from '@/design-tokens/generated/tokens'

const route = useRoute()
const links = useChatbotLinks()
const accountId = computed(() => route.params.accountId as string)
const chatbotId = computed(() => Number(route.params.id))

const cb = useChatbotStore()
const chatbot = computed(() => cb.getById(chatbotId.value))
const listRoute = computed(() => links.list(accountId.value))

const conversations = computed(() => cb.conversationsFor(chatbotId.value))
const search = ref('')
const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return conversations.value
  return conversations.value.filter(c =>
    c.visitor.toLowerCase().includes(q) ||
    c.topic.toLowerCase().includes(q) ||
    c.messages.some(m => m.text.toLowerCase().includes(q)),
  )
})

// A link may name the conversation to open (a store's Chatbot page does).
const asked = conversations.value.find(c => c.id === route.query.conversation)?.id ?? null
const selectedId = ref<string | null>(asked)
const selected = computed(() => rows.value.find(c => c.id === selectedId.value) ?? null)
// Keep a conversation open: the first one on arrival, and the first match while searching.
watch(rows, list => {
  if (!list.some(c => c.id === selectedId.value)) selectedId.value = list[0]?.id ?? null
}, { immediate: true })

// Side by side with room for both; below that the list, then the conversation picked from it, as in the Service inbox.
const LIST_WIDTH = parseFloat(mp_layout_previewPanelWidth)
const listWidth = ref(LIST_WIDTH)
const { mdAndUp } = useDisplay()
const reading = ref(asked !== null)
const stacked = computed(() => (mdAndUp.value ? null : reading.value && selected.value ? 'end' : 'start'))
const backButton = ref<{ $el: HTMLElement } | null>(null)
const list = ref<HTMLElement | null>(null)
/** The pane that was left is gone, so the keyboard goes on in the one shown now. */
async function open(id: string) {
  selectedId.value = id
  reading.value = true
  await nextTick()
  backButton.value?.$el.focus()
}
async function backToList() {
  reading.value = false
  await nextTick()
  list.value?.querySelector<HTMLElement>('[aria-current="true"]')?.focus()
}

const subtitle = computed(() => {
  if (!chatbot.value) return undefined
  const total = cb.conversationCount(chatbotId.value).toLocaleString()
  return conversations.value.length
    ? `${chatbot.value.store} · the ${conversations.value.length} most recent of ${total}`
    : chatbot.value.store
})
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <!-- A conversation opened from the list takes the page; its own back button returns to the list. -->
    <div v-show="stacked !== 'end'">
      <MpPageHeader title="Conversations" :subtitle="subtitle" :back-to="listRoute" />
    </div>

    <v-card v-if="!chatbot" flat border rounded="lg" class="flex-grow-1 d-flex flex-column justify-center">
      <MpEmptyState
        emphasis="prominent"
        illustration="not-found"
        title="Chatbot not found"
        description="It may have been removed. Go back to your chatbots to pick another."
        action-label="Back to Chatbots"
        @action="$router.push(listRoute)"
      />
    </v-card>

    <v-card v-else-if="!conversations.length" flat border rounded="lg" class="flex-grow-1 d-flex flex-column justify-center">
      <MpEmptyState
        emphasis="prominent"
        illustration="empty-messages"
        title="No conversations yet"
        description="Conversations appear here once shoppers start chatting with this chatbot on your store."
      />
    </v-card>

    <v-card v-else flat border rounded="lg" class="cv flex-grow-1 d-flex flex-column overflow-hidden">
      <div v-show="stacked !== 'end'">
        <MpDataTableToolbar
          v-model:search="search"
          title="Recent conversations"
          search-placeholder="Search by visitor, topic or message..."
          :total-count="rows.length"
        />
      </div>

      <MpSplitPane
        v-model:size="listWidth"
        :default-size="LIST_WIDTH"
        :min="parseFloat(mp_layout_inboxListMinWidth)"
        ariaLabel="Resize conversation list"
        controls="cv-list"
        :stacked="stacked"
        class="cv__body"
      >
        <template #start>
          <div id="cv-list" ref="list" class="cv__list" role="list" aria-label="Conversations">
            <div v-for="c in rows" :key="c.id" role="listitem">
              <MpListRow
                variant="divided"
                clickable
                class="cv__row"
                :class="{ 'cv__row--on': c.id === selectedId }"
                :aria-current="c.id === selectedId ? 'true' : undefined"
                :title="c.visitor"
                :subtitle="c.messages[0]?.text"
                :meta="c.startedAt"
                @click="open(c.id)"
              />
            </div>
            <MpEmptyState
              v-if="!rows.length"
              icon="search-x"
              :title="`No conversations match “${search.trim()}”`"
              description="Try a different search term, or clear it to see every conversation."
              action-label="Clear search"
              @action="search = ''"
            />
          </div>
        </template>

        <template #end>
          <section v-if="selected" class="cv__thread" :aria-label="`Conversation with ${selected.visitor}`">
            <header class="cv__thread-head">
              <v-btn v-if="stacked" ref="backButton" icon="arrow-left" variant="text" size="small" class="flex-shrink-0" aria-label="Back to conversations" @click="backToList" />
              <div class="min-width-0 flex-grow-1">
                <h2 class="text-subtitle-1 font-weight-medium text-truncate">{{ selected.visitor }}</h2>
                <div class="text-body-2 text-medium-emphasis">{{ selected.topic }} · {{ selected.startedAt }}</div>
              </div>
              <MpStatusChip :status="selected.resolved ? 'Resolved' : 'Open'" type="ticket" size="sm" class="flex-shrink-0" />
            </header>
            <div class="cv__messages">
              <MpChatBubble
                v-for="(m, i) in selected.messages"
                :key="i"
                :side="m.from === 'bot' ? 'end' : 'start'"
                :tone="m.from === 'bot' ? 'accent' : 'neutral'"
                :author="m.from === 'bot' ? 'Chatbot' : selected.visitor"
                :time="m.time"
              >{{ m.text }}</MpChatBubble>
            </div>
          </section>
        </template>
      </MpSplitPane>
    </v-card>
  </div>
</template>

<style scoped>
.cv {
  /* Room to read a transcript under the toolbar; a shorter window scrolls the page. */
  min-height: calc(var(--mp-component-state-minHeightProminent) * 2);
}
.cv__body {
  flex: 1 1 0;
  border-top: 1px solid var(--border-subtle);
}
.cv__list {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
}
.cv__row {
  width: 100%;
  padding-inline: var(--mp-component-card-padding);
  text-align: left;
}
.cv__row--on {
  background: var(--accent-soft);
  color: var(--accent-on-container);
}
.cv__thread {
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.cv__thread-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  padding: var(--mp-space-16) var(--mp-component-card-padding);
  border-bottom: 1px solid var(--border-subtle);
}
.cv__messages {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}
</style>
