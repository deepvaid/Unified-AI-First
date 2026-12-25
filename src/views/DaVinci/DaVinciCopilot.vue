<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpDaVinciBot from '@/components/MpDaVinciBot.vue'
import DvHistoryDrawer from '@/components/copilot/DvHistoryDrawer.vue'
import { useDaVinciToasts } from '@/composables/useDaVinciToasts'
import { useCopilotStore } from '@/stores/useCopilot'

// The live conversation is shared via the copilot store, so opening this page simply continues
// the drawer's thread. The address follows the thread (`/da-vinci/copilot/:conversationId`), and a
// link — or a reload — restores the conversation it names from the history.
const route = useRoute()
const router = useRouter()
const copilot = useCopilotStore()
const { pushToast } = useDaVinciToasts()

const routeConversationId = computed(() => (route.params.conversationId as string | undefined) || null)

function setAddress(conversationId: string | null) {
  void router.replace({
    name: 'DaVinciCopilot',
    params: { accountId: route.params.accountId, ...(conversationId ? { conversationId } : {}) },
  })
}

watch(
  routeConversationId,
  (id) => {
    if (!id || id === copilot.conversationId) return
    if (copilot.restoreConversation(id)) return
    pushToast({ tone: 'warning', title: 'That conversation is no longer available' })
    setAddress(copilot.conversationId)
  },
  { immediate: true },
)

watch(
  [() => copilot.conversationId, () => route.params.accountId] as const,
  ([id]) => {
    // Changing account: the other one's conversation is on screen before its address is, and an address
    // written now would cancel the change. It is written once the account's own address is there.
    if (copilot.threadAccountId !== route.params.accountId) return
    if (id !== routeConversationId.value) setAddress(id)
  },
  { immediate: true },
)

const activeConversationId = computed(() => copilot.conversationId)
const bot = ref<InstanceType<typeof MpDaVinciBot> | null>(null)
/** The conversation's own New chat, the same as the drawer's: it also ends what the old one had begun. */
function startNewChat() {
  historyOpen.value = false
  bot.value?.newChat()
}

/** Too narrow for the history beside the conversation: it opens over it, from a button. */
const { mdAndDown: narrow } = useDisplay()
const historyOpen = ref(false)

// Asked from the landing page, the box that was typed in is gone: the next question can be typed at once.
// Not on a touch screen, where that would open its keyboard.
onMounted(async () => {
  await nextTick()
  if (window.matchMedia?.('(pointer: fine)').matches && (!document.activeElement || document.activeElement === document.body)) bot.value?.focusFirst()
})
</script>

<template>
  <div class="davinci-copilot">
    <h1 class="d-sr-only">Da Vinci</h1>
    <!-- One button for a new chat: in the bar of a narrow window, in the history column's head otherwise. -->
    <header v-if="narrow" class="davinci-copilot__topbar">
      <v-btn variant="text" size="small" prepend-icon="history" :aria-expanded="historyOpen" @click="historyOpen = !historyOpen">Conversations</v-btn>
      <v-btn icon="square-pen" variant="text" size="small" aria-label="Start new chat" class="davinci-copilot__newchat" @click="startNewChat" />
    </header>
    <DvHistoryDrawer v-if="narrow" :open="historyOpen" :active-id="activeConversationId ?? undefined" @close="historyOpen = false" @select="historyOpen = false" />

    <div class="davinci-copilot__body">
      <aside v-if="!narrow" class="davinci-copilot__rail" aria-label="Conversations">
        <DvHistoryDrawer :open="true" mode="rail" :active-id="activeConversationId ?? undefined">
          <template #head>
            <v-btn variant="outlined" size="small" prepend-icon="square-pen" class="davinci-copilot__newchat" @click="startNewChat">Start new chat</v-btn>
          </template>
        </DvHistoryDrawer>
      </aside>

      <!-- A div, not <main>: v-main is already the page's main landmark (WCAG W-18). -->
      <div class="davinci-copilot__main">
        <MpDaVinciBot
          ref="bot"
          :headerless="true"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.davinci-copilot {
  position: relative;
  /* The closed history waits beside the page: clipped, not scrolled to. */
  overflow: clip;
  display: flex;
  flex-direction: column;
  /* Exactly the space under the app bar (and under the trial banner, which publishes its height as
     --mp-banner-offset): the conversation scrolls inside it and the composer stays put.
     It used to be `height: 100%; min-height: …` — with nothing bounding the parent the page grew with the
     conversation, the whole document scrolled, and the composer sat thousands of pixels below the fold. */
  height: calc(100dvh - var(--v-layout-top, var(--mp-layout-appbarHeight)) - var(--mp-banner-offset, 0px));
  min-height: 0;
  background: var(--surface-primary);
}

.davinci-copilot__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--mp-space-48);
  padding: 0 var(--mp-space-8);
  background: var(--surface-primary);
  border-bottom: 1px solid var(--border-subtle);
  flex: 0 0 auto;
}

/* In the column's head it takes the width the menu beside it leaves. */
.davinci-copilot__rail .davinci-copilot__newchat {
  flex: 1 1 auto;
}

.davinci-copilot__body {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
}

.davinci-copilot__rail {
  width: var(--mp-layout-sectionRailWidth);
  flex: 0 0 var(--mp-layout-sectionRailWidth);
  background: var(--surface-secondary);
  border-right: 1px solid var(--border-subtle);
  overflow-y: auto;
}

.davinci-copilot__main {
  flex: 1 1 auto;
  min-width: 0;
  background: var(--surface-primary);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
</style>
