<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useDaVinciVoice, VoiceError } from '@/composables/useDaVinciVoice'
import { PRODUCT_IMAGE_TYPES } from '@/components/products/productMedia'
import type { BriefPhoto } from '@/storeMaker/brief'
import { readBriefPhotos, unreadPhotos } from './briefPhotos'

/**
 * DvStoreComposer — where a merchant talks to Da Vinci while a store is made: a message that grows
 * as it is typed, photos to go with it, and the microphone, which writes what it hears into the
 * message so it can be read before it is sent. `size="lg"` is the page's opening question.
 */
const props = withDefaults(defineProps<{
  /** What the field is for, for a screen reader. */
  label: string
  placeholder?: string
  size?: 'md' | 'lg'
  /** Da Vinci is answering: a message can be written, not sent. */
  busy?: boolean
  /** Photos the brief can still take. */
  photoRoom?: number
}>(), { placeholder: '', size: 'md', busy: false, photoRoom: 12 })

const emit = defineEmits<{ send: [text: string, photos: BriefPhoto[]] }>()

const text = defineModel<string>({ default: '' })
const photos = ref<BriefPhoto[]>([])
const reading = ref(false)
const problem = ref('')
const problemId = useId()
const field = ref<{ focus: () => void } | null>(null)
const picker = ref<HTMLInputElement | null>(null)

const ready = computed(() => !props.busy && !reading.value && (!!text.value.trim() || photos.value.length > 0))
const roomLeft = computed(() => Math.max(0, props.photoRoom - photos.value.length))

function send() {
  if (!ready.value) return
  stopListening()
  emit('send', text.value.trim(), photos.value)
  text.value = ''
  photos.value = []
  problem.value = ''
}

function onEnter(event: KeyboardEvent) {
  // Enter also picks a word in an input method: that one is not ours.
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  send()
}

// ── Photos ───────────────────────────────────────────────────────────────────
async function addPhotos(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  if (!files.length) return
  problem.value = ''
  reading.value = true
  const taken = files.slice(0, roomLeft.value)
  const { read, unread } = await readBriefPhotos(taken)
  photos.value.push(...read)
  reading.value = false
  if (unread) problem.value = unreadPhotos(unread)
  else if (files.length > taken.length) problem.value = `This store has room for ${props.photoRoom} more ${props.photoRoom === 1 ? 'photo' : 'photos'}.`
  field.value?.focus()
}

// ── Speech ───────────────────────────────────────────────────────────────────
const OWNER = 'store-maker'
const voice = useDaVinciVoice()
const listening = ref(false)
let before = ''

watch(voice.interimTranscript, (heard) => {
  if (listening.value && heard) text.value = [before, heard].filter(Boolean).join(' ')
})

async function toggleMic() {
  if (listening.value) return stopListening()
  problem.value = ''
  before = text.value.trim()
  listening.value = true
  voice.cancelSpeech()
  try {
    const heard = await voice.startListening({ owner: OWNER })
    if (heard) text.value = [before, heard].filter(Boolean).join(' ')
  } catch (err) {
    const code = err instanceof VoiceError ? err.code : 'unknown'
    // Silence is not a fault: the button simply goes back to rest.
    if (code === 'permission') problem.value = 'The microphone is blocked. Allow it for this page in your browser, or type instead.'
    else if (code !== 'no-speech') problem.value = 'I couldn’t hear that. Try again, or type instead.'
  } finally {
    listening.value = false
    field.value?.focus()
  }
}

function stopListening() {
  if (listening.value) voice.stopListening()
}

onBeforeUnmount(() => {
  if (listening.value) voice.abortListening()
})

defineExpose({
  focus: () => field.value?.focus(),
  /** Puts photos beside the message, as an example that comes with some does. */
  setPhotos: (some: readonly BriefPhoto[]) => { photos.value = some.slice(0, props.photoRoom) },
  /** Opens the photo picker, for an "Add photos" button outside. */
  pickPhotos: () => picker.value?.click(),
})
</script>

<template>
  <div>
    <form class="dv-composer" :class="`dv-composer--${size}`" @submit.prevent="send">
      <ul v-if="photos.length" class="dv-composer__photos" aria-label="Photos to send">
        <li v-for="photo in photos" :key="photo.id">
          <img :src="photo.url" :alt="photo.name">
          <v-btn icon size="x-small" variant="flat" class="dv-composer__remove" :aria-label="`Remove ${photo.name}`" @click="photos = photos.filter((each) => each.id !== photo.id)">
            <v-icon size="12">x</v-icon>
          </v-btn>
        </li>
      </ul>

      <!-- Bare: the box around it is the field. Its name is spoken, not drawn. -->
      <v-textarea
        ref="field"
        v-model="text"
        variant="plain"
        hide-details
        auto-grow
        :rows="size === 'lg' ? 3 : 1"
        :max-rows="8"
        :placeholder="listening ? 'Listening…' : placeholder"
        :aria-label="label"
        :aria-describedby="problem ? problemId : undefined"
        class="dv-composer__field"
        @keydown.enter="onEnter"
      />

      <div class="dv-composer__tools">
        <input ref="picker" type="file" multiple :accept="PRODUCT_IMAGE_TYPES.join(',')" class="d-none" tabindex="-1" aria-hidden="true" @change="addPhotos">
        <v-btn v-if="size === 'lg'" variant="text" size="small" prepend-icon="image-plus" :loading="reading" :disabled="!roomLeft" @click="picker?.click()">Add photos</v-btn>
        <v-btn v-else icon size="small" variant="text" aria-label="Add photos" :loading="reading" :disabled="!roomLeft" @click="picker?.click()">
          <v-icon size="18">image-plus</v-icon>
          <v-tooltip activator="parent" location="top">Add photos</v-tooltip>
        </v-btn>
        <v-btn
          v-if="voice.sttSupported"
          icon
          size="small"
          variant="text"
          :color="listening ? 'error' : undefined"
          :aria-label="listening ? 'Stop listening' : 'Speak instead of typing'"
          :aria-pressed="listening"
          @click="toggleMic"
        >
          <v-icon size="18">{{ listening ? 'square' : 'mic' }}</v-icon>
          <v-tooltip activator="parent" location="top">{{ listening ? 'Stop listening' : 'Speak' }}</v-tooltip>
        </v-btn>
        <v-spacer />
        <button type="submit" class="dv-composer__send" :disabled="!ready" aria-label="Send">
          <v-icon size="16" aria-hidden="true">arrow-up</v-icon>
          <v-tooltip activator="parent" location="top">Send</v-tooltip>
        </button>
      </div>
    </form>
    <p v-if="problem" :id="problemId" class="dv-composer__problem" role="alert">{{ problem }}</p>
  </div>
</template>

<style scoped>
/* The message box of Da Vinci's own chat (MpDaVinciBot), with a place for photos. */
.dv-composer {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
  padding: var(--mp-space-8) var(--mp-space-10);
  border: 1px solid var(--dv-border);
  border-radius: var(--mp-radius-20);
  background: var(--surface-primary);
  color: var(--on-surface);
  box-shadow: inset 0 0 0 1px var(--dv-border);
  transition: border-color var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
}

.dv-composer:focus-within {
  border-color: var(--dv-accent);
  box-shadow: inset 0 0 0 1px var(--dv-accent);
}

.dv-composer__field :deep(textarea) {
  padding: var(--mp-space-6) var(--mp-space-4) var(--mp-space-2);
  font-size: var(--mp-fontSize-14);
  line-height: var(--mp-lineHeight-normal);
}

/* Vuetify fades the first line of a growing textarea: here it is the only one. */
.dv-composer__field :deep(.v-field__input) {
  mask-image: none;
}

.dv-composer__field :deep(textarea)::placeholder {
  color: var(--dv-text-secondary);
  opacity: 1;
}

.dv-composer__send {
  display: grid;
  place-items: center;
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border: 0;
  border-radius: var(--mp-radius-full);
  background: var(--dv-grad);
  color: var(--dv-on-accent);
  cursor: pointer;
  transition: opacity var(--dur-fast) var(--ease);
}

.dv-composer__send:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.dv-composer__send:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.dv-composer--lg {
  padding: var(--mp-space-12) var(--mp-space-14);
}

.dv-composer--lg .dv-composer__field :deep(textarea) {
  font-size: var(--mp-fontSize-16);
}

.dv-composer__tools {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.dv-composer__photos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin: 0;
  padding: var(--mp-space-8) var(--mp-space-8) 0;
  list-style: none;
}

.dv-composer__photos li {
  position: relative;
}

.dv-composer__photos img {
  display: block;
  width: var(--mp-space-64);
  height: var(--mp-space-64);
  border-radius: var(--mp-radius-10);
  object-fit: cover;
}

.dv-composer__remove {
  position: absolute;
  top: calc(-1 * var(--mp-space-6));
  right: calc(-1 * var(--mp-space-6));
  border: 1px solid var(--border-default);
  background: var(--surface-overlay);
  color: var(--on-surface);
}

.dv-composer__problem {
  margin: var(--mp-space-8) var(--mp-space-8) 0;
  color: var(--neg);
  font-size: var(--mp-fontSize-13);
}
</style>
