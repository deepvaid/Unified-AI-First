<script setup lang="ts">
// Da Vinci · Design System — a self-contained docs Q&A surface for the
// design-system documentation page. Deliberately NOT MpDaVinciBot: it keeps
// its own local thread (the copilot store is a global singleton) and skips the
// e-commerce intent classifier, calling /api/gemini directly in
// 'design-system' mode with retrieved doc excerpts as grounding. With no
// GEMINI_API_KEY it degrades to the best-matching written FAQ answer.
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import MpChatBubble from '@/components/MpChatBubble.vue'
import { askGemini, type GeminiTurn } from '@/services/geminiClient'
import { useDesignSystemKnowledge } from '@/composables/useDesignSystemKnowledge'

interface DocsMessage {
  id: number
  role: 'user' | 'assistant'
  text: string
  fromFaq?: boolean
}

const { retrieve, bestFaqMatch, starterChips } = useDesignSystemKnowledge()

const messages = ref<DocsMessage[]>([])
const draft = ref('')
const loading = ref(false)
const transcriptEl = ref<HTMLElement | null>(null)
let nextId = 1
let abort: AbortController | null = null

const NO_MATCH_REPLY =
  'That one isn’t covered in my docs yet — the FAQ and operating model tabs on the left are the full source, and the feedback page is the right place to raise it so it gets a written answer.'

async function scrollToEnd() {
  await nextTick()
  transcriptEl.value?.scrollTo({ top: transcriptEl.value.scrollHeight, behavior: 'smooth' })
}

watch(() => messages.value.length, scrollToEnd)

async function send(text: string) {
  const clean = text.trim()
  if (!clean || loading.value) return
  draft.value = ''
  messages.value.push({ id: nextId++, role: 'user', text: clean })
  loading.value = true
  abort = new AbortController()

  const history: GeminiTurn[] = messages.value
    .slice(0, -1)
    .slice(-6)
    .map((m) => ({ role: m.role, text: m.text }))

  try {
    const reply = await askGemini(clean, history, {
      context: retrieve(clean),
      mode: 'design-system',
      signal: abort.signal,
    })
    if (reply) {
      messages.value.push({ id: nextId++, role: 'assistant', text: reply.reply })
    } else {
      const faq = bestFaqMatch(clean)
      messages.value.push(
        faq
          ? { id: nextId++, role: 'assistant', text: faq.answer, fromFaq: true }
          : { id: nextId++, role: 'assistant', text: NO_MATCH_REPLY },
      )
    }
  } catch {
    // Aborted (unmount) — leave the thread as-is.
  } finally {
    loading.value = false
    abort = null
  }
}

onBeforeUnmount(() => abort?.abort())
</script>

<template>
  <v-card flat border rounded="lg" class="dv-docs d-flex flex-column">
    <div ref="transcriptEl" class="dv-docs__transcript flex-grow-1 pa-4">
      <div v-if="!messages.length" class="dv-docs__empty d-flex flex-column ga-4">
        <p class="text-body-2 text-medium-emphasis">
          I read the FAQ, the operating model, the audit, the inventory and the handover docs.
        </p>
        <div class="d-flex flex-wrap ga-2">
          <button
            v-for="chip in starterChips"
            :key="chip"
            type="button"
            class="dv-docs__chip"
            @click="send(chip)"
          >
            {{ chip }}
          </button>
        </div>
      </div>

      <MpChatBubble
        v-for="message in messages"
        :key="message.id"
        :side="message.role === 'user' ? 'end' : 'start'"
        :tone="message.role === 'user' ? 'accent' : 'neutral'"
        class="dv-docs__msg"
        :class="{ 'dv-docs__msg--skin': message.role === 'user' }"
      ><div v-if="message.fromFaq" class="dv-docs__faq-tag">From the FAQ</div>{{ message.text }}</MpChatBubble>

      <MpChatBubble v-if="loading" side="start" tone="neutral" loading class="dv-docs__msg">Reading the docs…</MpChatBubble>
    </div>

    <v-divider />
    <form class="pa-3" @submit.prevent="send(draft)">
      <!-- Chat composer, not a form field: a floating label has nowhere to go in a
           single-line composer, so the placeholder is the affordance and the name
           is on aria-label. Detail-free so the transcript can't jump as you type. -->
      <v-text-field
        v-model="draft"
        hide-details
        placeholder="Ask about the design system…"
        aria-label="Ask about the design system"
        :disabled="loading"
        autocomplete="off"
      >
        <template #append-inner>
          <v-btn
            icon="arrow-up"
            size="x-small"
            color="primary"
            variant="flat"
            type="submit"
            @click.stop
            :disabled="!draft.trim() || loading"
            aria-label="Send question"
          />
        </template>
      </v-text-field>
    </form>
  </v-card>
</template>

<style scoped>
.dv-docs {
  min-height: 0;
}

.dv-docs__transcript {
  overflow-y: auto;
  min-height: 220px;
}

.dv-docs__chip {
  border: 1px solid var(--dv-border);
  border-radius: var(--mp-radius-full);
  padding: var(--mp-space-6) var(--mp-space-12);
  font-size: var(--mp-fontSize-13);
  color: rgb(var(--v-theme-on-surface));
  background: transparent;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.dv-docs__chip:hover,
.dv-docs__chip:focus-visible {
  border-color: var(--dv-accent);
  background: var(--dv-accent-soft);
}

.dv-docs__msg {
  margin-bottom: var(--mp-space-10);
}

/* Da Vinci keeps its own accent: re-skin through MpChatBubble's documented
   custom-prop seam (never :deep). */
.dv-docs__msg--skin {
  --mp-bubble-bg: var(--dv-accent-soft);
  --mp-bubble-border: var(--dv-border);
}

.dv-docs__faq-tag {
  margin-bottom: var(--mp-space-4);
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}
</style>
