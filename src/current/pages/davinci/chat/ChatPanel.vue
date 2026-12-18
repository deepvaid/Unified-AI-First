<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import { SAMPLE_USER } from '../../../kit/seed'
import { chatFor, suggestions, time, type Conversation } from './chat'

const props = withDefaults(defineProps<{ accountId: string; docked?: boolean }>(), { docked: false })
const emit = defineEmits<{ close: []; expand: [] }>()
const { chat, send, remove } = chatFor(props.accountId, props.docked)
const { smAndDown, xs } = useDisplay()
const compact = computed(() => props.docked || smAndDown.value)
const historyOpen = ref(false)
const confirmNew = ref(false)
const editing = ref<Conversation>()
const title = ref('')
const rows = computed(() => {
  const query = chat.search.trim().toLowerCase()
  return chat.history.filter((row) => row.title.toLowerCase().includes(query))
})

const history = ref<HTMLElement>()
const search = ref<{ focus(): void }>()
const composer = ref<{ focus(): void }>()
const transcript = ref<HTMLElement>()
function scrollToLatest() {
  if (transcript.value) transcript.value.scrollTop = chat.active.messages.length ? transcript.value.scrollHeight : 0
}
function focusChat() {
  scrollToLatest()
  composer.value?.focus()
}
onMounted(focusChat)
watch([() => chat.active, () => chat.active.messages.length], scrollToLatest, { flush: 'post' })

async function toggleHistory() {
  editing.value = undefined
  historyOpen.value = !historyOpen.value
  await nextTick()
  if (historyOpen.value) search.value?.focus()
  else focusChat()
}

async function select(thread: Conversation) {
  editing.value = undefined
  chat.active = thread
  historyOpen.value = false
  await nextTick()
  focusChat()
}

function startNew() {
  chat.search = ''
  void select(chat.empty)
}

function requestNew() {
  if (chat.active.messages.length) confirmNew.value = true
  else startNew()
}

async function finishRename(save: boolean) {
  const row = editing.value
  if (!row || (save && !title.value.trim())) return
  if (save) row.title = title.value.trim()
  editing.value = undefined
  await nextTick()
  const button = history.value?.querySelector<HTMLButtonElement>(`[data-rename="${row.id}"]`)
  if (button) button.focus()
  else search.value?.focus()
}

function escape() {
  if (editing.value) void finishRename(false)
  else if (compact.value && historyOpen.value) void toggleHistory()
  else if (props.docked) emit('close')
}

function submit(prompt?: string) {
  send(prompt)
  composer.value?.focus()
}

const copyStatus = ref('')
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copyStatus.value = 'Message copied'
  } catch {
    copyStatus.value = 'Could not copy message'
  }
}
</script>

<template>
  <div class="ad-frame d-flex flex-column" :class="docked ? 'ad-frame--dock h-100' : 'mp-frame-fill'" @keydown.esc.stop="escape">
    <header v-if="compact" class="ad-head d-flex align-center flex-shrink-0" :class="docked ? 'ps-4 pe-2' : 'ga-1 px-3 py-2'">
      <template v-if="docked">
        <DvOrbitOrb :size="32" />
        <div class="ad-identity flex-grow-1">
          <h2>DaVinci</h2>
          <div class="text-truncate">Intelligent AI assistant</div>
        </div>
        <v-btn icon="square-pen" size="small" density="comfortable" variant="text" aria-label="New Conversation" title="New Conversation" @click="requestNew" />
      </template>
      <v-btn icon="history" size="small" :density="docked ? 'comfortable' : 'default'" variant="text" aria-label="Conversations" title="Conversations" :aria-expanded="historyOpen" @click="toggleHistory" />
      <template v-if="docked">
        <v-btn icon="chevrons-left" size="small" density="comfortable" variant="text" aria-label="Expand to full screen" title="Expand to full screen" @click="emit('expand')" />
        <v-btn icon="x" size="small" density="comfortable" variant="text" aria-label="Close" title="Close" @click="emit('close')" />
      </template>
      <v-btn v-else class="ms-auto" variant="outlined" @click="requestNew">New Conversation</v-btn>
    </header>

    <div class="ad-card d-flex flex-grow-1 overflow-hidden">
      <aside v-if="!compact || historyOpen" ref="history" class="ad-list d-flex flex-column" aria-label="Conversation history">
        <div class="d-flex flex-column ga-3 pa-4 pb-2">
          <h2 class="mp-section-title border-b pb-3">Conversation history</h2>
          <v-text-field
            ref="search"
            v-model="chat.search"
            placeholder="Search conversations..."
            aria-label="Search conversations"
            @focus="editing = undefined"
          />
          <div v-if="rows.length" class="text-overline text-medium-emphasis">Today</div>
        </div>
        <nav class="ad-list__rows flex-grow-1 overflow-y-auto" aria-label="Conversations">
          <MpEmptyState v-if="!rows.length" icon="messages-square" :title="chat.search.trim() ? 'No matching conversations' : 'No conversations'" />
          <template v-for="row in rows" :key="row.id">
            <div v-if="editing === row" class="d-flex align-center">
              <v-text-field v-model="title" aria-label="Conversation name" autofocus @keydown.enter.prevent="finishRename(true)" />
              <v-btn icon="check" size="small" variant="text" aria-label="Save name" :disabled="!title.trim()" @click="finishRename(true)" />
              <v-btn icon="x" size="small" variant="text" aria-label="Cancel" @click="finishRename(false)" />
            </div>
            <MpListRow
              v-else
              :title="row.title"
              :subtitle="time"
              emphasis="prominent"
              clickable
              class="ad-row"
              :aria-current="row === chat.active"
              @click="select(row)"
            >
              <template #actions>
                <span class="ad-row__tools d-flex" @click.stop>
                  <v-btn icon="pencil" size="small" variant="text" aria-label="Rename" :data-rename="row.id" @click="editing = row; title = row.title" />
                  <v-btn icon="trash-2" size="small" variant="text" aria-label="Delete" @click="remove(row); search?.focus()" />
                </span>
              </template>
            </MpListRow>
          </template>
        </nav>
      </aside>

      <section v-if="!compact || !historyOpen" class="ad-pane d-flex flex-column flex-grow-1" aria-label="Conversation">
        <div v-if="!compact" class="d-flex justify-end px-5 py-3">
          <v-btn variant="outlined" @click="requestNew">New Conversation</v-btn>
        </div>
        <div ref="transcript" class="flex-grow-1 overflow-y-auto" role="log" aria-label="Messages">
          <div v-if="chat.active.messages.length" class="ad-thread d-flex flex-column ga-4">
            <div class="ad-day d-flex align-center ga-3 text-caption text-medium-emphasis font-weight-medium">Today</div>
            <MpChatBubble
              v-for="(message, index) in chat.active.messages"
              :key="`${chat.active.id}-${index}`"
              class="ad-msg"
              :side="message.mine ? 'end' : 'start'"
              :tone="message.mine ? (docked ? 'solid' : 'accent') : 'neutral'"
              :author="message.mine ? undefined : 'DaVinci'"
              :time="time"
            >
              <template v-if="!message.mine" #avatar>
                <DvOrbitOrb v-if="docked" :size="28" />
                <v-avatar v-else color="primary" rounded="lg" size="small"><v-icon icon="message-square" size="small" /></v-avatar>
              </template>
              <span v-if="message.mine" class="d-sr-only">{{ SAMPLE_USER.name }}: </span>{{ message.text }}
              <template #actions>
                <v-btn icon="copy" size="small" variant="text" aria-label="Copy message" class="ad-msg__copy" @click="copy(message.text)" />
              </template>
            </MpChatBubble>
          </div>
          <div v-else class="ad-welcome d-flex flex-column mx-auto" :class="docked ? 'align-center text-center' : 'ga-3'">
            <template v-if="docked">
              <DvOrbitOrb :size="xs ? 64 : 104" />
              <span class="ad-greeting" :class="xs ? 'mt-3' : 'mt-8'">Hi there,</span>
            </template>
            <div v-else class="d-flex align-center ga-2">
              <v-avatar color="primary" rounded="lg" size="small"><v-icon icon="message-square" size="small" /></v-avatar>
              <strong>DaVinci</strong>
            </div>
            <h2 class="mp-section-title">How can we help?</h2>
            <div v-if="docked" class="ad-suggestions">
              <button v-for="item in suggestions" :key="item" type="button" class="ad-prompt" @click="submit(item)">{{ item }}</button>
            </div>
            <div v-else class="ad-suggestions">
              <v-btn v-for="item in suggestions" :key="item" variant="outlined" rounded="lg" @click="submit(item)">{{ item }}</v-btn>
            </div>
          </div>
        </div>

        <div class="ad-composer d-flex flex-column ga-2 pb-4" :class="docked ? 'pt-4' : 'pt-3'">
          <div v-if="docked" class="ad-input d-flex flex-column ga-1">
            <input
              id="current-dock-message"
              ref="composer"
              v-model="chat.active.draft"
              placeholder="Write a message..."
              aria-label="Message"
              @keydown.enter.exact="!$event.isComposing && submit()"
            >
            <div class="d-flex align-center justify-space-between">
              <v-btn icon="mic" size="small" density="comfortable" variant="text" aria-label="Dictate" disabled />
              <button type="button" class="ad-send" aria-label="Send" :disabled="!chat.active.draft.trim()" @click="submit()">
                <v-icon size="small" icon="arrow-up" />
              </button>
            </div>
          </div>
          <div v-else class="d-flex align-center ga-2">
            <v-text-field
              id="current-chat-message"
              ref="composer"
              v-model="chat.active.draft"
              placeholder="Write a message..."
              aria-label="Message"
              @keydown.enter.exact="!$event.isComposing && submit()"
            />
            <v-btn icon="mic" size="small" variant="text" aria-label="Dictate" disabled />
            <v-btn icon="send" size="small" rounded="lg" variant="flat" color="primary" aria-label="Send" :disabled="!chat.active.draft.trim()" @click="submit()" />
          </div>
          <div class="text-caption text-medium-emphasis text-center">Powered by Maropost</div>
          <span role="status" class="d-sr-only">{{ copyStatus }}</span>
        </div>
      </section>
    </div>
    <MpConfirmDialog
      v-model="confirmNew"
      title="New Conversation"
      :message="chat.active.title"
      confirm-label="Start new"
      cancel-label="Keep this one"
      @confirm="startNew"
    />
  </div>
</template>

<style scoped lang="scss">
.ad-frame--dock .ad-head {
  height: var(--mp-space-48);
  gap: var(--mp-space-2);
  border-bottom: 1px solid var(--border-subtle);
}

.ad-identity {
  min-width: 0;
  margin-inline: var(--mp-space-4);
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.ad-identity h2 {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.2;
  color: var(--on-surface);
}

.ad-frame--dock .mp-chat-bubble--neutral {
  --mp-bubble-border: transparent;
  --mp-component-bubble-paddingInline: 0;
  --mp-component-bubble-paddingBlock: 0;
}

.ad-frame--dock .ad-composer {
  padding-inline: var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);
}

.ad-input {
  padding: var(--mp-space-10) var(--mp-space-10) var(--mp-space-8) var(--mp-space-14);
  border-radius: var(--mp-radius-20);
  border: 1px solid var(--border-subtle);
  box-shadow: inset 0 0 0 1px var(--border-subtle);
}

.ad-input:focus-within {
  border-color: var(--dv-accent);
  box-shadow: inset 0 0 0 2px var(--dv-accent);
}

.ad-input input {
  min-width: 0;
  outline: none;
  font-size: var(--mp-fontSize-14);
  line-height: 1.4;
  padding: var(--mp-space-6) var(--mp-space-4) var(--mp-space-2);
}

.ad-input input::placeholder {
  color: var(--dv-text-secondary);
}

.ad-send {
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border-radius: var(--mp-radius-full);
  background: var(--dv-grad);
  color: var(--dv-on-accent);
}

.ad-send:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ad-list {
  flex: 0 0 var(--mp-layout-sectionRailWidth);
  border-inline-end: 1px solid var(--border-subtle);
}

.ad-list:only-child {
  flex-basis: 100%;
  border: 0;
}

.ad-list__rows {
  padding-inline: var(--mp-component-card-padding);
}

.ad-row[aria-current="true"] {
  background: var(--accent-soft);
  color: var(--text-primary);
}

@media (hover: hover) and (pointer: fine) {
  .ad-row:not(:hover, :focus-within) .ad-row__tools,
  .ad-msg:not(:hover, :focus-within) .ad-msg__copy {
    opacity: 0;
  }
}

.ad-pane {
  min-width: 0;
}

.ad-thread,
.ad-composer {
  width: 100%;
  max-width: var(--mp-layout-formMaxWidth);
  margin-inline: auto;
  padding-inline: var(--mp-component-card-padding);
}

.ad-thread {
  padding-block: var(--mp-space-16);
}

.ad-day::before,
.ad-day::after {
  content: '';
  flex: 1;
  border-top: 1px solid var(--border-subtle);
}

.ad-welcome {
  max-width: var(--mp-component-dialog-width-sm);
  padding: var(--mp-component-card-padding);
}

.ad-suggestions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-8);
}

.ad-suggestions .v-btn {
  height: auto;
  padding: var(--mp-space-10) var(--mp-space-12);
}

.ad-suggestions :deep(.v-btn__content) {
  white-space: normal;
  text-wrap: balance;
}

.ad-suggestions .v-btn:nth-child(n+3) {
  grid-column: 1 / -1;
}

.ad-frame--dock .ad-welcome {
  padding: var(--mp-space-40) var(--mp-space-28) var(--mp-space-24);
}

.ad-greeting,
.ad-frame--dock .ad-welcome h2 {
  font-size: var(--mp-fontSize-32);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.18;
}

.ad-frame--dock .ad-welcome h2 {
  background: var(--dv-hero-grad);
  background-clip: text;
  color: transparent;
}

.ad-frame--dock .ad-welcome h2::after {
  content: '';
  display: block;
  margin: var(--mp-space-20) auto var(--mp-space-28);
  width: 50%;
  height: var(--mp-space-4);
  border-radius: var(--mp-radius-full);
  background: var(--dv-hero-grad);
}

.ad-frame--dock .ad-suggestions {
  gap: var(--mp-space-10);
}

.ad-prompt {
  padding: var(--mp-space-10) var(--mp-space-14);
  border: 1px solid var(--dv-border);
  border-radius: var(--mp-radius-full);
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface);
}

.ad-prompt:hover {
  background: var(--dv-accent-soft);
  color: var(--on-surface);
  border-color: var(--dv-accent);
}

.ad-prompt:focus-visible,
.ad-send:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

@media (max-width: $mp-layout-tableColumnsSm) {
  .ad-identity .text-truncate { display: none; }
  .ad-frame--dock .ad-welcome { padding: var(--mp-space-16); }
  .ad-greeting,
  .ad-frame--dock .ad-welcome h2 { font-size: var(--mp-fontSize-24); }
  .ad-frame--dock .ad-welcome h2::after { margin-block: var(--mp-space-16); }
  .ad-prompt { padding-inline: var(--mp-space-8); }
}
</style>
