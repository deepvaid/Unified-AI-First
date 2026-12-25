<script setup lang="ts">
// Da Vinci makes a store: one question, a conversation with "Your brief" beside it, and then the
// store itself, live, with the conversation docked at its side until it opens. A full page of its own, like the Da Vinci page it is reached from. What is said and decided lives in
// useStoreMakerStore, so a reload, or leaving and coming back, goes on where it was.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpAlert from '@/components/MpAlert.vue'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import DvBrandBook from '@/components/copilot/DvBrandBook.vue'
import DvBrandCard from '@/components/copilot/DvBrandCard.vue'
import DvStoreBrief from '@/components/copilot/DvStoreBrief.vue'
import DvStoreCatalog from '@/components/copilot/DvStoreCatalog.vue'
import DvStoreComposer from '@/components/copilot/DvStoreComposer.vue'
import DvStoreFrame from '@/components/copilot/DvStoreFrame.vue'
import DvStoreLaunch from '@/components/copilot/DvStoreLaunch.vue'
import DvStoreOpened from '@/components/copilot/DvStoreOpened.vue'
import DvStoreProductDrawer from '@/components/copilot/DvStoreProductDrawer.vue'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import { brandVars } from '@/components/copilot/brandVars'
import { useDaVinciVoice } from '@/composables/useDaVinciVoice'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import { money } from '@/maropay/money'
import { storefrontOffer } from '@/maropay/storefront'
import { useDemoStores } from '@/stores/useDemoStores'
import { useMaropayStore } from '@/stores/useMaropay'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { usePlgStore } from '@/stores/usePlg'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useStoreChangesStore } from '@/stores/useStoreChanges'
import { useStoreMakerStore } from '@/stores/useStoreMaker'
import type { Brand } from '@/storeMaker/brand'
import type { CatalogItem } from '@/storeMaker/catalog'
import { briefTitle, hasDraft, stageState, type BriefPhoto, type StoreBrief } from '@/storeMaker/brief'
import { EXAMPLES, WORKING, answers, buildingSteps, type Answer } from '@/storeMaker/conversation'
import { MAX_BRIEF_PHOTOS } from '@/storeMaker/storage'

const route = useRoute()
const router = useRouter()
const maker = useStoreMakerStore()
const voice = useDaVinciVoice()
const { mdAndUp } = useDisplay()

const param = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? ''
const accountId = computed(() => param(route.params.accountId))
const briefId = computed(() => param(route.params.briefId))
const brief = computed(() => (briefId.value ? maker.find(accountId.value, briefId.value) : undefined))
const working = computed(() => (brief.value ? maker.working[brief.value.id] : undefined))
const unfinished = computed(() => maker.briefs(accountId.value).slice(0, 3))

// ── The account it is for ────────────────────────────────────────────────────
// Someone who signed up here lands on this page, on an account with one empty store: Da Vinci fills that one.
const demoStores = useDemoStores()
const plg = usePlgStore()
const ownStore = computed(() => demoStores.ownStoreOf(accountId.value))
const canMake = computed(() => maker.canMake(accountId.value))
const planName = computed(() => (plg.isTrial ? 'Your free trial' : 'Your plan'))
const storeLimit = computed(() => plg.entitlements.storeLimit)
const stores = computed(() => useSalesChannelsStore().webStoreChannels(accountId.value))
/** An account still being set up goes on to its list of steps; the others to their dashboard. */
const settingUp = computed(() => useOnboardingStore().showGuideSurfaces)
const leaveTo = computed(() => ({ name: settingUp.value ? 'GetStarted' : 'Dashboard', params: { accountId: accountId.value } }))

const idea = ref('')
const message = ref('')
const composer = ref<InstanceType<typeof DvStoreComposer> | null>(null)
const thread = ref<HTMLElement | null>(null)

const open = (id?: string) => ({ name: 'DaVinciStore', params: { accountId: accountId.value, briefId: id ?? '' } })

function begin(text: string, photos: BriefPhoto[]) {
  voice.unlockAudio()
  const id = maker.start(accountId.value, text || 'Here are photos of what I sell', photos)
  void router.push(open(id))
}

function say(text: string, photos: BriefPhoto[] = []) {
  if (!brief.value) return
  voice.unlockAudio()
  voice.cancelSpeech()
  void maker.say(accountId.value, brief.value.id, text, photos)
  // The button that was pressed is about to go: the keyboard goes on in the message box.
  if (mdAndUp.value) composer.value?.focus()
}

/** An example only fills the box: it is the merchant who sends it, as it is or changed. */
function tryExample({ text, photos = [] }: (typeof EXAMPLES)[number]) {
  idea.value = text
  composer.value?.setPhotos(photos)
  composer.value?.focus()
}

// ── The answers under the last question ──────────────────────────────────────
const choices = computed<Answer[]>(() => (brief.value?.asking && !working.value ? answers(brief.value.asking, brief.value) : []))
function choose(answer: Answer) {
  if (answer.photos) composer.value?.pickPhotos()
  else if (answer.act === 'launch') launchOpen.value = true
  else if (answer.act === 'undo') undo()
  else if (answer.act === 'publish') publish()
  else say(answer.text)
}

const photosOf = (current: StoreBrief, ids: readonly string[] = []) => current.photos.filter((photo) => ids.includes(photo.id))

// ── The brand, on the page ───────────────────────────────────────────────────
const bookOpen = ref(false)
const book = ref<Brand | null>(null)
function openBook(brand: Brand) {
  book.value = brand
  bookOpen.value = true
}
const brand = computed(() => brief.value?.brand ?? null)

// ── The catalog, by hand ─────────────────────────────────────────────────────
const toast = useToast()
const productOpen = ref(false)
const product = ref<CatalogItem | null>(null)
/** The newest catalog card is the catalog itself: it follows every change, and its products can be pressed. The ones before it shrink to a strip. */
const liveCatalogTurn = computed(() => [...(brief.value?.turns ?? [])].reverse().find((turn) => turn.catalog)?.id)
function editProduct(id: string | null) {
  product.value = brief.value?.catalog.find((item) => item.id === id) ?? null
  productOpen.value = true
}
function saveProduct(item: CatalogItem, photos: BriefPhoto[]) {
  if (brief.value) maker.saveProduct(accountId.value, brief.value.id, item, photos)
}
function removeProduct(item: CatalogItem) {
  const back = brief.value && maker.removeProduct(accountId.value, brief.value.id, item.id)
  if (back) toast.success(`${item.name} is out of the catalog.`, { action: { label: 'Undo', onClick: back } })
}

// ── The store, live beside the conversation ──────────────────────────────────
const channel = computed(() => (brief.value ? maker.channelOf(brief.value) : undefined))
const opened = computed(() => !!channel.value && !channel.value.webStore?.unopened)
/** From the moment it is being built, the store has the page and the conversation stands at its side. */
const storeStage = computed(() => !!brief.value?.brand && (!!channel.value || working.value === 'store'))
const storefront = (name: string, params: Record<string, string> = {}) =>
  router.resolve({ name, params: { accountId: accountId.value, channelId: channel.value?.id ?? '', ...params } }).href
/** The page in the frame. The store follows every change by itself; this only moves when a page is asked for. */
const frameSrc = ref<string>()
watch(() => channel.value?.id, (id) => { frameSrc.value = id ? storefront('StorefrontHome') : undefined }, { immediate: true })
function readPage(handle: string) {
  frameSrc.value = storefront(handle === 'about' ? 'StorefrontPage' : 'StorefrontPolicy', { handle })
  view.value = 'store'
}
const launchOpen = ref(false)
const draft = computed(() => !!brief.value && hasDraft(brief.value))
// Undo and Publish answer in the conversation, as they do when they are typed.
function undo() {
  if (brief.value) maker.undo(accountId.value, brief.value.id)
  void keepKeyboard()
}
function publish() {
  if (brief.value) maker.publish(accountId.value, brief.value.id)
  void keepKeyboard()
}
/** The button that was pressed may be gone (nothing left to publish or undo): the keyboard goes on in the message box. */
async function keepKeyboard() {
  await nextTick()
  if (mdAndUp.value && document.activeElement === document.body) composer.value?.focus()
}
/** Where the last change was made, for the store to bring into view. */
const look = ref<{ section: string; at: number } | null>(null)
watch(() => brief.value?.turns[brief.value.turns.length - 1], (turn, before) => {
  if (!turn?.at || !brief.value || turn.id === before?.id) return
  look.value = { section: useStoreChangesStore().placeOf(brief.value, turn.at), at: (look.value?.at ?? 0) + 1 }
})
const payments = computed(() => (channel.value ? storefrontOffer(useMaropayStore().state, channel.value.id, money(10000, brief.value?.currency ?? 'USD')).methods.map((method) => method.label) : []))
function launch() {
  if (brief.value) maker.launch(accountId.value, brief.value.id)
  view.value = 'chat'
}
/** On a phone the store and the conversation take turns. */
const view = ref<string | null>('chat')
const VIEWS = [{ value: 'chat', label: 'Chat' }, { value: 'store', label: 'Store' }]
watch(working, (now, before) => {
  if (now === 'store' && before !== 'store' && !channel.value) view.value = 'store'
})
// What was said while the store had the screen is at the end of the conversation.
watch(view, (now) => { if (now === 'chat') void showNewest('auto') })

// ── The conversation: the newest message in view, and spoken ─────────────────
const turnCount = computed(() => brief.value?.turns.length ?? 0)
async function showNewest(behavior: ScrollBehavior) {
  await nextTick()
  const box = thread.value
  if (!box) return
  // A reply taller than the view starts at its words, not at the foot of its card.
  const reply = working.value ? undefined : [...box.querySelectorAll('.dvs__reply')].pop()
  const start = reply ? box.scrollTop + reply.getBoundingClientRect().top - box.getBoundingClientRect().top - 16 : Infinity
  box.scrollTo({ top: Math.min(box.scrollHeight - box.clientHeight, start), behavior })
}
watch([turnCount, working], ([count], [before]) => {
  void showNewest('smooth')
  const turn = brief.value?.turns[count - 1]
  if (count > before && turn?.by === 'davinci' && !voice.muted.value) void voice.speak(turn.text)
})
watch(briefId, (id, before) => {
  voice.cancelSpeech()
  if (id && id !== before) void maker.catchUp(accountId.value, id)
  void showNewest('auto')
})

// ── Leaving, and starting over ───────────────────────────────────────────────
const deleting = ref<StoreBrief | null>(null)
/** What goes with a brief: its store too, unless that is open. */
const deletes = computed(() => {
  const store = deleting.value && maker.channelOf(deleting.value)
  if (store?.webStore?.unopened && deleting.value?.store?.own) return 'The brief goes from this browser, and your store is empty again. This can’t be undone.'
  if (!store) return 'The brief, its brand and its photos go from this browser. This can’t be undone.'
  return store.webStore?.unopened
    ? 'The brief and the store made from it go from this browser. This can’t be undone.'
    : 'The brief goes from this browser. The store is open, so it stays in Sales channels. This can’t be undone.'
})
function confirmDelete() {
  if (!deleting.value) return
  const { id } = deleting.value
  deleting.value = null
  maker.remove(accountId.value, id)
}

// The router names the page after its route; it is the shop's once there is one.
watch(() => (brief.value ? briefTitle(brief.value) : 'New store'), (title) => void nextTick(() => setPageTitle(title)), { immediate: true })

onMounted(() => {
  const asked = briefId.value ? '' : maker.takeSuggestion()
  if (briefId.value) void maker.catchUp(accountId.value, briefId.value)
  else if (asked && canMake.value) begin(asked, [])
  // One question, one box: ready to type in. Not on a phone, where the keyboard would cover the examples.
  else if (mdAndUp.value) composer.value?.focus()
  void showNewest('auto')
})
onBeforeUnmount(() => voice.cancelSpeech())

// ── On a narrow screen the brief is one row that opens ───────────────────────
const briefOpen = ref(false)
const briefPanelId = useId()
const progress = computed(() => {
  if (!brief.value) return ''
  if (channel.value) return draft.value ? 'Changes to publish' : opened.value ? 'Store open' : 'Store ready to open'
  if (stageState(brief.value, 'catalog') === 'done') return 'Catalog saved'
  if (stageState(brief.value, 'brand') === 'done') return 'Catalog in progress'
  return brief.value.brand ? 'Brand to approve' : 'Brand in progress'
})
</script>

<template>
  <div class="dvs" :class="{ 'dvs--asking': !brief }">
    <!-- Da Vinci's own light, on every step: the shop's colors are on its cards and in its store. -->
    <div class="dv-aura" aria-hidden="true">
      <div class="dv-aura__blob dv-aura__blob--violet" />
      <div class="dv-aura__blob dv-aura__blob--blue" />
      <div class="dv-aura__blob dv-aura__blob--cyan" />
    </div>

    <header class="dvs__bar">
      <div class="dvs__who">
        <DvOrbitOrb :size="30" :speed="working ? 1.8 : 1" />
        <span>Da Vinci</span>
      </div>
      <div class="dvs__actions">
        <v-btn v-if="brief && canMake" variant="outlined" size="small" prepend-icon="plus" :to="open()" class="dvs__ghost dvs__new">New store</v-btn>
        <v-btn icon size="small" variant="text" :aria-label="voice.muted.value ? 'Turn voice on' : 'Turn voice off'" :aria-pressed="!voice.muted.value" @click="voice.setMuted(!voice.muted.value)">
          <v-icon size="18">{{ voice.muted.value ? 'volume-x' : 'volume-2' }}</v-icon>
          <v-tooltip activator="parent" location="bottom">{{ voice.muted.value ? 'Voice is off' : 'Voice is on' }}</v-tooltip>
        </v-btn>
        <v-btn variant="outlined" size="small" class="dvs__ghost" :to="leaveTo">{{ brief ? 'Save and close' : 'Not now' }}</v-btn>
      </div>
    </header>

    <!-- The one question -->
    <div v-if="!brief" class="dvs__ask">
      <MpAlert v-if="briefId" tone="info" title="That store is no longer here" class="dvs__gone">It was deleted, or it was started in another browser. You can start a new one below.</MpAlert>
      <template v-if="canMake">
        <h1 class="dvs__question"><span>Tell Da Vinci</span> what you sell</h1>
        <p v-if="ownStore" class="dvs__intro">{{ planName }} comes with a web store, and one sentence is enough to start it. You shape the brand together, then the catalog, then the store.</p>
        <p v-else class="dvs__intro">One sentence is enough. You shape the brand together, then the catalog, then the store.</p>
        <DvStoreComposer ref="composer" v-model="idea" size="lg" label="What you sell" placeholder="Soy candles in three scents, for quiet evenings" :photo-room="MAX_BRIEF_PHOTOS" class="dvs__first" @send="begin" />
        <div class="dvs__examples" role="group" aria-label="Examples">
          <button v-for="example in EXAMPLES" :key="example.text" type="button" class="dvs__pill" @click="tryExample(example)"><v-icon size="16" aria-hidden="true">{{ example.icon }}</v-icon>{{ example.label ?? example.text }}</button>
        </div>
        <p v-if="settingUp" class="dvs__else">Not selling online, or not yet? <router-link :to="leaveTo" class="mp-link">Go to Get started</router-link></p>
        <MpAlert v-if="ownStore && demoStores.hasOwnWork(ownStore)" tone="info" live="off" class="mt-8">Da Vinci fills {{ ownStore.name }}, the store you have. The pages, campaigns and search rules you made there are replaced once your catalog is done.</MpAlert>
      </template>
      <template v-else>
        <h1 class="dvs__question"><span>Da Vinci</span> can’t make another store yet</h1>
        <p class="dvs__intro">{{ planName }} includes {{ storeLimit }} web {{ storeLimit === 1 ? 'store' : 'stores' }}, and you have {{ storeLimit === 1 ? 'it' : 'them' }}. Choose a plan with more stores to make another.</p>
        <div class="d-flex flex-wrap justify-center ga-2 mt-5">
          <v-btn color="primary" variant="flat" :to="{ name: 'Plans', params: { accountId }, query: { tab: 'commerce' } }">See plans</v-btn>
          <v-btn variant="outlined" class="dvs__ghost" :to="stores.length === 1 ? { name: 'SalesChannelDetail', params: { accountId, channelId: stores[0]!.id } } : { name: 'SalesChannels', params: { accountId } }">{{ stores.length === 1 ? `Open ${stores[0]!.name}` : 'Open your stores' }}</v-btn>
        </div>
      </template>
      <section v-if="unfinished.length" class="dvs__earlier" aria-label="Stores you started">
        <h2>Pick up where you left off</h2>
        <div v-for="earlier in unfinished" :key="earlier.id" class="dvs__row">
          <MpListRow variant="boxed" :to="open(earlier.id)" :title="briefTitle(earlier)" :subtitle="earlier.brand ? earlier.brand.tagline : earlier.idea" class="dvs__row-link">
            <template #lead>
              <span class="dvs__dot" :style="earlier.brand ? brandVars(earlier.brand) : undefined" aria-hidden="true" />
            </template>
          </MpListRow>
          <v-btn icon size="small" variant="text" :aria-label="`Delete ${briefTitle(earlier)}`" @click="deleting = earlier"><v-icon size="16">trash-2</v-icon></v-btn>
        </div>
      </section>
    </div>

    <!-- The conversation, and what it has come to -->
    <div v-else class="dvs__shape" :class="{ 'dvs__shape--store': storeStage }">
      <h1 class="d-sr-only">{{ briefTitle(brief) }}: making your store with Da Vinci</h1>

      <MpSegmentedControl v-if="storeStage && !mdAndUp" v-model="view" :items="VIEWS" ariaLabel="Show the chat or the store" class="dvs__views" />

      <div v-show="mdAndUp || !storeStage || view === 'chat'" class="dvs__dock">
        <div v-if="!mdAndUp || storeStage" class="dvs__fold">
          <button type="button" class="dvs__fold-row" :aria-expanded="briefOpen" :aria-controls="briefPanelId" @click="briefOpen = !briefOpen">
            <span class="dvs__dot" :style="brand ? brandVars(brand) : undefined" aria-hidden="true" />
            <span class="dvs__fold-title">Your brief</span>
            <span class="dvs__fold-state">{{ progress }}</span>
            <v-icon size="18">{{ briefOpen ? 'chevron-up' : 'chevron-down' }}</v-icon>
          </button>
          <div v-show="briefOpen" :id="briefPanelId" class="dvs__fold-panel"><DvStoreBrief :brief="brief" hide-title :editable="!working" @open-book="brand && openBook(brand)" @edit-product="editProduct" /></div>
        </div>

        <section class="dvs__talk" aria-label="Conversation with Da Vinci">
          <div ref="thread" class="dvs__thread" role="log" tabindex="0" aria-label="Messages">
            <template v-for="turn in brief.turns" :key="turn.id">
              <MpChatBubble v-if="turn.by === 'merchant'" side="end" tone="solid">
                <template v-if="photosOf(brief, turn.photoIds).length">
                  <span class="dvs__sent"><img v-for="photo in photosOf(brief, turn.photoIds)" :key="photo.id" :src="photo.url" :alt="photo.name"></span>
                </template>
                <template v-if="turn.text">{{ turn.text }}</template>
              </MpChatBubble>
              <div v-else class="dvs__reply">
                <DvOrbitOrb :size="28" class="dvs__orb" aria-hidden="true" />
                <!-- Its words, then the card, as in every Da Vinci reply. Beside the store the cards are small: the store shows the rest. -->
                <div class="dvs__said">
                  <p>{{ turn.text }}</p>
                  <DvBrandCard v-if="turn.brand" :brand="turn.brand" :size="storeStage || !mdAndUp ? 'sm' : 'md'" @open="openBook(turn.brand)" />
                  <DvStoreCatalog
                    v-if="turn.catalog && brand"
                    :items="turn.id === liveCatalogTurn ? brief.catalog : turn.catalog"
                    :size="turn.id === liveCatalogTurn && !storeStage ? 'md' : 'sm'"
                    :class="{ 'dvs__was': turn.id !== liveCatalogTurn || storeStage }"
                    :photos="brief.photos"
                    :brand="brand"
                    :currency="brief.currency"
                    :editable="turn.id === liveCatalogTurn && !working"
                    @edit="editProduct"
                    @add="editProduct(null)"
                  />
                  <DvStoreOpened v-if="turn.opened && brand && channel" :brand="brand" :domain="channel.webStore!.domain" :store-href="storefront('StorefrontHome')" :manage-to="{ name: 'SalesChannelDetail', params: { accountId, channelId: channel.id } }" />
                </div>
              </div>
            </template>

            <p v-if="working" class="dvs__working" role="status"><DvOrbitOrb :size="28" :speed="2.2" />{{ WORKING[working] }}…</p>
            <div v-else-if="choices.length" class="dvs__choices" role="group" aria-label="Answers to choose from">
              <button v-for="answer in choices" :key="answer.label" type="button" class="dvs__pill" @click="choose(answer)"><v-icon v-if="answer.icon" size="16" aria-hidden="true">{{ answer.icon }}</v-icon>{{ answer.label }}</button>
            </div>
          </div>

          <div class="dvs__write">
            <MpAlert v-if="!maker.kept" tone="warning" class="mb-2">This browser has no room left, so this store will be gone after a reload. Remove a photo, or delete a store you started earlier.</MpAlert>
            <DvStoreComposer ref="composer" v-model="message" label="Message Da Vinci" placeholder="Reply to Da Vinci" :busy="!!working" :photo-room="MAX_BRIEF_PHOTOS - brief.photos.length" @send="say" />
            <p class="dvs__note">Da Vinci can make mistakes. Check important info.</p>
          </div>
        </section>
      </div>

      <DvStoreFrame
        v-if="storeStage && brand"
        v-show="mdAndUp || view === 'store'"
        :brand="brand"
        :domain="channel?.webStore?.domain"
        :src="frameSrc"
        :steps="buildingSteps(brief)"
        :opened="opened"
        :busy="!!working"
        :changes="brief.changes.length"
        :draft="draft"
        :look="look"
        class="dvs__store"
        @launch="launchOpen = true"
        @undo="undo"
        @publish="publish"
      >
        <template #open>
          <v-btn color="primary" variant="flat" size="small" append-icon="arrow-up-right" :href="storefront('StorefrontHome')" target="_blank" rel="noopener">Visit the store</v-btn>
        </template>
      </DvStoreFrame>

      <aside v-if="mdAndUp && !storeStage" class="dvs__brief"><DvStoreBrief :brief="brief" :editable="!working" @open-book="brand && openBook(brand)" @edit-product="editProduct" /></aside>
    </div>

    <DvBrandBook v-if="book" v-model="bookOpen" :brand="book" />
    <DvStoreProductDrawer v-if="brief" v-model="productOpen" :brief="brief" :item="product" @save="saveProduct" @remove="removeProduct" />
    <DvStoreLaunch v-if="brief && channel" v-model="launchOpen" :brief="brief" :domain="channel.webStore!.domain" :payments="payments" @launch="launch" @read="readPage" />
    <MpConfirmDialog
      :model-value="!!deleting"
      :title="`Delete ${deleting ? briefTitle(deleting) : ''}?`"
      :message="deletes"
      confirm-label="Delete"
      danger
      @update:model-value="deleting = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.dvs {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--dv-experience-bg);
  color: var(--on-surface);
}

.dvs--asking {
  overflow-y: auto;
}

.dvs__bar {
  position: relative;
  z-index: 1;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  min-height: calc(var(--mp-component-toolbar-minHeight) + var(--mp-space-8));
  padding: 0 clamp(var(--mp-space-16), 4vw, var(--mp-space-48));
}

.dvs__who {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-heavy);
}

.dvs__actions {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

/* The quiet pills of the Da Vinci experience's own top bar. */
.dvs__ghost {
  border-color: var(--dv-border);
  background: var(--surface-primary);
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

/* ── The one question ── */
.dvs__ask {
  position: relative;
  z-index: 1;
  width: min(var(--mp-layout-storeMakerThreadWidth), 100% - 2 * var(--mp-space-16));
  margin: auto;
  padding: var(--mp-space-24) 0 var(--mp-space-64);
}

.dvs__gone {
  margin-bottom: var(--mp-space-32);
}

.dvs__question {
  margin: 0;
  font-size: clamp(var(--mp-display-sm-fontSize), 7vw, var(--mp-display-md-fontSize));
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-display-md-lineHeight);
  letter-spacing: var(--mp-display-md-letterSpacing);
  text-align: center;
  text-wrap: balance;
}

.dvs__question span {
  color: var(--dv-text-secondary);
}

.dvs__intro {
  max-width: var(--mp-component-state-measureWide);
  margin: var(--mp-space-12) auto var(--mp-space-32);
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-16);
  line-height: var(--mp-lineHeight-normal);
  text-align: center;
  text-wrap: balance;
}

.dvs__examples {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-20);
}

.dvs__else {
  margin: var(--mp-space-32) 0 0;
  color: var(--dv-text-secondary);
  font-size: var(--mp-fontSize-14);
  text-align: center;
}

/* Da Vinci's own suggestion pill (MpDaVinciBot). A choice is a sentence at times: it wraps, and grows with its words. */
.dvs__pill {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  max-width: 100%;
  min-height: var(--mp-component-control-height);
  padding: var(--mp-space-8) var(--mp-space-14);
  border: 1px solid var(--dv-border);
  border-radius: var(--mp-radius-20);
  background: var(--surface-primary);
  color: var(--on-surface);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  text-align: start;
  cursor: pointer;
  transition: background var(--dur-fast) var(--ease), border-color var(--dur-fast) var(--ease);
}

.dvs__pill:hover {
  border-color: var(--dv-accent);
  background: var(--dv-accent-soft);
}

.dvs__pill:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.dvs__pill .v-icon {
  flex-shrink: 0;
  color: var(--dv-accent);
}

.dvs__earlier {
  display: grid;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-48);
}

.dvs__earlier h2 {
  margin: 0 0 var(--mp-space-4);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.dvs__row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.dvs__row-link {
  flex: 1;
  min-width: 0;
  background: var(--surface-primary);
}

.dvs__dot {
  display: block;
  flex-shrink: 0;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border-radius: var(--mp-radius-8);
  background: linear-gradient(135deg, var(--bk-main, var(--surface-sunken)) 62%, var(--bk-pop, var(--border-default)) 62%);
}

/* ── The conversation and the brief ── */
.dvs__shape {
  position: relative;
  z-index: 1;
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, var(--mp-layout-storeMakerThreadWidth)) var(--mp-layout-storeMakerBriefWidth);
  gap: var(--mp-space-24);
  justify-content: center;
  min-height: 0;
  padding: var(--mp-space-8) var(--mp-space-24) var(--mp-space-24);
}

/* The conversation, with the brief as a row above it where there is no room beside. */
.dvs__dock {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  min-width: 0;
  min-height: 0;
}

/* As tall as what has been said, up to the window: a new conversation is not an empty page. */
.dvs__talk {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dvs__thread {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mp-space-20);
  min-height: 0;
  padding: var(--mp-space-24);
  overflow-y: auto;
}

.dvs__thread:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

.dvs__sent {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6);
  margin-bottom: var(--mp-space-8);
}

.dvs__sent img {
  display: block;
  width: var(--mp-space-80);
  height: var(--mp-space-80);
  border-radius: var(--mp-radius-8);
  object-fit: cover;
}

.dvs__reply {
  display: flex;
  gap: var(--mp-space-10);
}

.dvs__orb {
  flex-shrink: 0;
}

.dvs__said {
  display: grid;
  flex: 1;
  gap: var(--mp-space-12);
  min-width: 0;
}

/* An earlier catalog is a strip of pictures: the newest card is the one to read. */
.dvs__was {
  max-width: var(--mp-layout-storeMakerBriefWidth);
}

.dvs__said > p {
  max-width: 60ch;
  margin: 0;
  padding-block: var(--mp-space-4);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-normal);
  text-wrap: pretty;
}

.dvs__working {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-14);
}

/* Under the reply's words, past the orb. */
.dvs__choices {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  padding-inline-start: calc(var(--mp-space-40) + var(--mp-space-10));
}

.dvs__write {
  padding: var(--mp-space-12) var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);
}

.dvs__note {
  margin: var(--mp-space-8) 0 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  text-align: center;
}

.dvs__brief {
  min-height: 0;
  overflow-y: auto;
}

/* ── The brief as one row: on a phone, and wherever the store has the page ── */
.dvs__fold {
  position: relative;
  flex-shrink: 0;
}

.dvs__fold-row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  width: 100%;
  min-height: var(--mp-space-48);
  padding: 0 var(--mp-space-12);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  background: var(--surface-primary);
  color: var(--on-surface);
  font: inherit;
  font-size: var(--mp-fontSize-14);
  cursor: pointer;
}

.dvs__fold-row:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.dvs__fold-title {
  font-weight: var(--mp-fontWeight-semibold);
}

.dvs__fold-state {
  margin-left: auto;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

/* Over the conversation, not pushing it: it is read and closed again. */
.dvs__fold-panel {
  position: absolute;
  top: calc(100% + var(--mp-space-4));
  right: 0;
  left: 0;
  z-index: 2;
  max-height: 70dvh;
  overflow-y: auto;
  border-radius: var(--mp-component-card-radius);
  box-shadow: var(--mp-shadow-lg);
}

/* ── The store: the conversation docks beside it ── */
.dvs__shape--store {
  grid-template-columns: var(--mp-layout-storeMakerDockWidth) minmax(0, 1fr);
  gap: var(--mp-space-16);
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}

.dvs__shape--store .dvs__talk {
  flex: 1;
}

.dvs__shape--store .dvs__thread {
  padding: var(--mp-space-16);
}

.dvs__shape--store .dvs__thread > :first-child {
  margin-top: auto;
}

@media (max-width: 959px) {
  .dvs__shape {
    display: flex;
    flex-direction: column;
    gap: var(--mp-space-8);
    padding: 0 var(--mp-space-12) var(--mp-space-12);
  }

  .dvs__dock,
  .dvs__talk,
  .dvs__store {
    flex: 1;
  }

  .dvs__views {
    flex-shrink: 0;
    align-self: center;
  }

  /* On a phone the message box stays at the foot; a short conversation sits right above it. */
  .dvs__thread > :first-child {
    margin-top: auto;
  }

  .dvs__thread {
    padding: var(--mp-space-16);
  }

  .dvs__write {
    padding: var(--mp-space-8);
  }

  .dvs__choices {
    padding-inline-start: 0;
  }

  /* A card takes the width of the screen, under the orb: two products fit side by side. */
  .dvs__said > :not(p) {
    margin-inline-start: calc(-1 * (var(--mp-space-40) + var(--mp-space-10)));
  }
}

@media (max-width: 599px) {
  .dvs__new {
    display: none;
  }
}
</style>
