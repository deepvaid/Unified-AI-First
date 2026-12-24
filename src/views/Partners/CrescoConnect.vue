<script setup lang="ts">
// Cresco's own pages (Marketplace Maximizer, powered by CrescoData), simulated so the demo is whole.
// The PRD keeps all marketplace setup in Cresco: the merchant signs in there with their Maropost
// account, connects the marketplace's seller account, maps the catalogue and sends the products,
// then returns to Maropost, where the marketplace is a sales channel. Maropost never sees the
// marketplace password, so this page never draws the marketplace's own sign-in either.
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '@/composables/useToast'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { isMarketplaceChannel, useMarketplacesStore, type MarketplaceChannel } from '@/stores/useMarketplaces'
import { BUSINESS } from '@/business/profile'
import { CATALOGUE, CATEGORIES } from '@/business/catalogue'
import {
  CONNECTOR, LISTABLE_INDEXES, categoryChoices, marketplaceFor, percentProblem, sellerIdFor, suggestedCategory, type PriceRule,
} from '@/marketplace/catalog'
import {
  clearPendingConnection, readPendingConnection, savePendingConnection, type ConnectionSetup, type PendingConnection,
} from '@/marketplace/pending'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const salesChannels = useSalesChannelsStore()
const marketplaces = useMarketplacesStore()

const accountId = computed(() => String(route.params.accountId ?? '2000290'))

/** What the merchant chose in Maropost, unless the address names another marketplace; without it, the marketplace in the address. */
const pending = computed<PendingConnection | null>(() => {
  const kept = readPendingConnection()
  const marketplace = marketplaceFor(String(route.query.marketplace ?? ''))
  if (kept && kept.accountId === accountId.value && (!marketplace || marketplace.id === kept.marketplaceId)) return kept
  return marketplace ? { accountId: accountId.value, marketplaceId: marketplace.id, name: marketplace.label, description: '' } : null
})
const marketplace = computed(() => (pending.value ? marketplaceFor(pending.value.marketplaceId) : undefined))

/** The sales channel this marketplace already is when the page opens: its choices are changed here instead of made. */
const existing = shallowRef<MarketplaceChannel>()
/** The seeded Amazon and eBay own the shop's orders, so what they list stays as it is. */
const locked = computed(() => !!existing.value && !salesChannels.isConnectedHere(existing.value.id))

// ── What the merchant chooses here ────────────────────────────────────────────
// Kept for the tab with every change, so a refresh, or Back and Forward, never puts the defaults in their place.
const setup = ref<ConnectionSetup>(startingSetup())
watch(() => pending.value?.marketplaceId, () => { setup.value = startingSetup() })
watch(setup, () => {
  if (pending.value) savePendingConnection({ ...pending.value, setup: setup.value })
}, { deep: true })

function startingSetup(): ConnectionSetup {
  const channel = salesChannels.marketplaceChannels(accountId.value).find((entry) => entry.marketplace?.marketplaceId === marketplace.value?.id)
  existing.value = isMarketplaceChannel(channel) ? channel : undefined
  if (pending.value?.setup) return pending.value.setup
  const connection = existing.value?.marketplace
  const listed = connection?.productIndexes ?? LISTABLE_INDEXES
  const rule = connection?.priceRule
  return {
    businessName: BUSINESS.name,
    authorized: !!connection,
    listMode: listed.length < LISTABLE_INDEXES.length ? 'choose' : 'all',
    chosen: [...listed],
    priceMode: rule?.kind ?? 'same',
    pricePercent: rule?.kind === 'adjust' ? rule.percent : 5,
    categoryMap: {
      ...(marketplace.value ? Object.fromEntries(CATEGORIES.map((category) => [category, suggestedCategory(marketplace.value!.brand, category)])) : {}),
      ...connection?.categoryMap,
    },
  }
}
const productIndexes = computed(() => (setup.value.listMode === 'all' ? [...LISTABLE_INDEXES] : LISTABLE_INDEXES.filter((index) => setup.value.chosen.includes(index))))
const priceProblem = computed(() => (setup.value.priceMode === 'adjust' ? percentProblem(setup.value.pricePercent) : null))
const priceRule = computed<PriceRule>(() => (setup.value.priceMode === 'adjust' ? { kind: 'adjust', percent: Number(setup.value.pricePercent) } : { kind: 'same' }))
const canSend = computed(() => productIndexes.value.length > 0 && !priceProblem.value)

// ── Steps ─────────────────────────────────────────────────────────────────────
type Step = 'authenticating' | 'business' | 'connect' | 'map' | 'send'
const SETUP_STEPS: { key: Exclude<Step, 'authenticating'>; label: string }[] = [
  { key: 'business', label: 'Your business' },
  { key: 'connect', label: 'Connect account' },
  { key: 'map', label: 'Map catalogue' },
  { key: 'send', label: 'Send products' },
]
function stepFromRoute(): Step {
  const value = String(route.query.step ?? '')
  // A link can name a step the merchant has not got to: there is nothing to map without a seller account, or to send without a choice.
  if ((value === 'map' || value === 'send') && !setup.value.authorized) return 'connect'
  if (value === 'send' && !canSend.value) return 'map'
  return SETUP_STEPS.some((entry) => entry.key === value) ? (value as Step) : 'authenticating'
}
const step = ref<Step>(stepFromRoute())
const stepIndex = computed(() => SETUP_STEPS.findIndex((entry) => entry.key === step.value))
// The step is in the address, so a reload of a Cresco screen stays on it.
watch(step, (value) => {
  if (value !== 'authenticating' && value !== route.query.step) router.replace({ query: { ...route.query, step: value } })
}, { immediate: true })

const timers: ReturnType<typeof setTimeout | typeof setInterval>[] = []
onBeforeUnmount(() => timers.forEach((timer) => clearTimeout(timer)))

onMounted(() => {
  if (step.value === 'authenticating' && pending.value) timers.push(setTimeout(() => { step.value = 'business' }, 1500))
})

// ── Your business ─────────────────────────────────────────────────────────────
const country = computed(() => (marketplace.value?.region === 'AU' ? 'Australia' : 'United States'))
const currency = computed(() => (marketplace.value?.currency === 'AUD' ? 'Australian dollar (AUD)' : 'US dollar (USD)'))
const timeZone = computed(() => (marketplace.value?.region === 'AU' ? 'Australia/Sydney' : 'America/Los_Angeles'))

// ── Connect the seller account ────────────────────────────────────────────────
const SELLER_NAMES = { amazon: 'Scooter Village LLC', walmart: 'Scooter Village LLC', ebay: 'scootervillage', tiktok: 'Scooter Village Official', temu: 'Scooter Village' } as const
const authorizing = ref(false)
const sellerAccount = computed(() => (marketplace.value ? SELLER_NAMES[marketplace.value.brand] : ''))
const sellerId = computed(() => (marketplace.value ? sellerIdFor(marketplace.value.brand, `marketplace-${marketplace.value.id}`) : ''))

function authorize() {
  authorizing.value = true
  timers.push(setTimeout(() => {
    authorizing.value = false
    setup.value.authorized = true
  }, 1400))
}

// ── Map the catalogue ─────────────────────────────────────────────────────────
const usedCategories = computed(() => CATEGORIES.filter((category) => LISTABLE_INDEXES.some((index) => CATALOGUE[index]!.category === category)))
const choices = computed(() => (marketplace.value ? categoryChoices(marketplace.value.brand) : []))

const productsByCategory = computed(() => usedCategories.value.map((category) => ({
  category,
  products: LISTABLE_INDEXES.filter((index) => CATALOGUE[index]!.category === category).map((index) => ({ index, name: CATALOGUE[index]!.name })),
})))

// ── Send products ─────────────────────────────────────────────────────────────
const sent = ref(0)
const sending = computed(() => step.value === 'send' && sent.value < productIndexes.value.length)
// Each of these takes away the button that was pressed.
watch([step, () => setup.value.authorized, sending], () => void keepFocusOnPage())
const sendProgress = computed(() => (productIndexes.value.length ? Math.round((sent.value / productIndexes.value.length) * 100) : 0))

function startSending() {
  step.value = 'send'
  sent.value = 0
  const interval = setInterval(() => {
    sent.value = Math.min(productIndexes.value.length, sent.value + 2)
    if (sent.value < productIndexes.value.length) return
    clearInterval(interval)
    // A marketplace that is a sales channel already takes the changes now; a new one becomes a channel on the way back.
    if (!existing.value) return
    marketplaces.changeListings(existing.value, { productIndexes: productIndexes.value, priceRule: priceRule.value, categoryMap: setup.value.categoryMap })
    clearPendingConnection()
  }, 90)
  timers.push(interval)
}
// A reload on the last screen sends again from the start.
onMounted(() => {
  if (step.value === 'send' && pending.value && !locked.value) startSending()
})

// ── Back to Maropost ──────────────────────────────────────────────────────────
function returnToMaropost() {
  if (!pending.value || !marketplace.value) return
  const channel = existing.value ?? salesChannels.connectMarketplace(accountId.value, {
    name: pending.value.name || marketplace.value.label,
    description: pending.value.description,
    marketplaceId: marketplace.value.id,
    sellerAccount: sellerAccount.value,
    sellerId: sellerId.value,
    productIndexes: productIndexes.value,
    priceRule: priceRule.value,
    categoryMap: setup.value.categoryMap,
  })
  clearPendingConnection()
  if (!existing.value) {
    toast.success(`Listings are syncing. Orders will show on the channel and in Orders as ${marketplace.value.brandLabel} sends them.`, {
      title: `${marketplace.value.label} is connected`,
    })
  }
  router.replace({ name: 'SalesChannelDetail', params: { accountId: accountId.value, channelId: channel.id } }).then(keepFocusOnPage)
}

function cancel() {
  clearPendingConnection()
  toast.info(existing.value ? `Nothing was changed on ${existing.value.name}.` : 'Nothing was connected.', { title: `Back from ${CONNECTOR.name}` })
  router.push({ name: 'SalesChannels', params: { accountId: accountId.value } })
}
</script>

<template>
  <v-theme-provider theme="maropostLight" with-background>
    <div class="cresco mp-force-light">
      <header class="cresco__bar">
        <div class="cresco__brand">
          <span class="cresco__mark" aria-hidden="true">
            <span class="cresco__mark-bar cresco__mark-bar--short" />
            <span class="cresco__mark-bar cresco__mark-bar--mid" />
            <span class="cresco__mark-bar cresco__mark-bar--tall" />
          </span>
          <span class="d-flex flex-column">
            <span class="cresco__name">{{ CONNECTOR.name }}</span>
            <span class="cresco__by">Powered by {{ CONNECTOR.by }}</span>
          </span>
        </div>
        <div class="d-flex align-center ga-4">
          <span v-if="step !== 'authenticating'" class="cresco__signed-in d-none d-sm-inline">Signed in as {{ setup.businessName }}</span>
          <v-btn v-if="step !== 'send' && !locked" variant="text" color="primary" class="text-none" prepend-icon="arrow-left" @click="cancel">
            Cancel and return to Maropost
          </v-btn>
        </div>
      </header>

      <main class="cresco__main">
        <!-- Nothing to connect: opened without a marketplace. -->
        <section v-if="!pending || !marketplace" class="cresco__card cresco__card--narrow text-center">
          <h1 class="cresco__title">Nothing to connect</h1>
          <p class="cresco__muted">Start from Sales Channels in Maropost: choose Create sales channel, then Marketplace.</p>
          <v-btn color="primary" variant="flat" class="text-none" @click="cancel">Return to Maropost</v-btn>
        </section>

        <!-- A marketplace whose choices cannot be changed here. -->
        <section v-else-if="existing && locked" class="cresco__card cresco__card--narrow text-center">
          <h1 class="cresco__title">{{ marketplace.label }} is already connected</h1>
          <p class="cresco__muted">It is your sales channel {{ existing.name }} in Maropost. What it lists can't be changed from here.</p>
          <v-btn color="primary" variant="flat" class="text-none" @click="returnToMaropost">Open {{ existing.name }}</v-btn>
        </section>

        <!-- 1. Authenticating (UAT): Maropost hands the merchant over. -->
        <section v-else-if="step === 'authenticating'" class="cresco__handoff" aria-live="polite">
          <div class="cresco__handoff-logos" aria-hidden="true">
            <span class="cresco__handoff-maropost">
              <v-icon size="28">shopping-cart</v-icon>
              <span>Maropost Commerce Cloud</span>
            </span>
            <v-icon size="28" class="cresco__muted">arrow-right</v-icon>
            <span class="cresco__handoff-maropost">
              <span class="cresco__mark cresco__mark--large">
                <span class="cresco__mark-bar cresco__mark-bar--short" />
                <span class="cresco__mark-bar cresco__mark-bar--mid" />
                <span class="cresco__mark-bar cresco__mark-bar--tall" />
              </span>
              <span>{{ CONNECTOR.name }}</span>
            </span>
          </div>
          <div class="cresco__card cresco__card--narrow text-center">
            <v-progress-circular indeterminate size="48" width="4" color="primary" />
            <p class="cresco__title mt-4 mb-1">Authenticating…</p>
            <p class="cresco__muted mb-0">Signing you in with your Maropost account.</p>
          </div>
        </section>

        <template v-else>
          <ol class="cresco__steps" aria-label="Connection steps">
            <li
              v-for="(entry, i) in SETUP_STEPS"
              :key="entry.key"
              class="cresco__step"
              :class="{ 'cresco__step--done': i < stepIndex, 'cresco__step--current': i === stepIndex }"
              :aria-current="i === stepIndex ? 'step' : undefined"
            >
              <span class="cresco__step-dot" aria-hidden="true">
                <v-icon v-if="i < stepIndex" size="14">check</v-icon>
                <template v-else>{{ i + 1 }}</template>
              </span>
              <span class="cresco__step-label">{{ entry.label }}</span>
            </li>
          </ol>

          <!-- 2. Your business -->
          <section v-if="step === 'business'" class="cresco__card">
            <h1 class="cresco__title">Welcome to {{ CONNECTOR.name }}</h1>
            <p class="cresco__muted">You're signed in with your Maropost account, so there's no new password. Check your business details before connecting {{ marketplace.label }}.</p>
            <div class="cresco__fields">
              <v-text-field v-model="setup.businessName" label="Business name" />
              <v-text-field :model-value="country" label="Selling from" readonly class="mp-field-readonly" />
              <v-text-field :model-value="currency" label="Currency" readonly class="mp-field-readonly" />
              <v-text-field :model-value="timeZone" label="Time zone" readonly class="mp-field-readonly" />
            </div>
            <div class="cresco__actions">
              <v-btn color="primary" variant="flat" class="text-none" append-icon="arrow-right" :disabled="!setup.businessName.trim()" @click="step = 'connect'">
                Continue
              </v-btn>
            </div>
          </section>

          <!-- 3. Connect the marketplace's seller account -->
          <section v-else-if="step === 'connect'" class="cresco__card">
            <h1 class="cresco__title">Connect your {{ marketplace.brandLabel }} seller account</h1>
            <p class="cresco__muted">
              You'll sign in on {{ marketplace.sellerPortal }} and allow {{ CONNECTOR.name }} to list products, update stock and read orders.
              Your {{ marketplace.brandLabel }} password stays with {{ marketplace.brandLabel }}; Maropost never sees it.
            </p>
            <div class="cresco__account" :class="{ 'cresco__account--done': setup.authorized }">
              <span class="cresco__account-icon" aria-hidden="true">
                <v-icon size="20">{{ setup.authorized ? 'circle-check' : 'store' }}</v-icon>
              </span>
              <div class="flex-grow-1 min-width-0">
                <p class="cresco__account-title">{{ marketplace.label }}</p>
                <p v-if="setup.authorized" class="cresco__muted mb-0">{{ sellerAccount }} · Seller ID {{ sellerId }}</p>
                <p v-else-if="authorizing" class="cresco__muted mb-0" aria-live="polite">Waiting for {{ marketplace.sellerPortal }}…</p>
                <p v-else class="cresco__muted mb-0">Not connected yet</p>
              </div>
              <v-btn
                v-if="!setup.authorized"
                color="primary"
                class="text-none"
                variant="flat"
                append-icon="external-link"
                :loading="authorizing"
                @click="authorize"
              >
                Connect {{ marketplace.brandLabel }} account
              </v-btn>
              <span v-else class="cresco__connected">Connected</span>
            </div>
            <div class="cresco__actions">
              <v-btn variant="text" color="primary" class="text-none" prepend-icon="arrow-left" @click="step = 'business'">Back</v-btn>
              <v-btn color="primary" variant="flat" class="text-none" append-icon="arrow-right" :disabled="!setup.authorized" @click="step = 'map'">
                Continue
              </v-btn>
            </div>
          </section>

          <!-- 4. Map the catalogue -->
          <section v-else-if="step === 'map'" class="cresco__card">
            <h1 class="cresco__title">Map your catalogue to {{ marketplace.label }}</h1>
            <p class="cresco__muted">Products, prices and stock come from Maropost. Choose where each of your categories goes on {{ marketplace.brandLabel }} and what to list.</p>

            <h2 class="cresco__subtitle">Categories</h2>
            <div class="cresco__mapping">
              <div v-for="category in usedCategories" :key="category" class="cresco__mapping-row">
                <span class="cresco__mapping-from">{{ category }}</span>
                <v-icon size="16" class="cresco__muted d-none d-sm-inline" aria-hidden="true">arrow-right</v-icon>
                <v-select
                  v-model="setup.categoryMap[category]"
                  :items="choices"
                  :aria-label="`${marketplace.brandLabel} category for ${category}`"
                  density="compact"
                  hide-details
                  class="cresco__mapping-to"
                />
              </div>
            </div>

            <h2 class="cresco__subtitle">Products to list</h2>
            <v-radio-group v-model="setup.listMode" hide-details>
              <v-radio value="all" :label="`All products that can be sold online (${LISTABLE_INDEXES.length})`" />
              <v-radio value="choose" label="Choose products" />
            </v-radio-group>
            <v-btn v-if="setup.listMode === 'choose'" variant="text" color="primary" class="text-none mt-2" @click="setup.chosen = setup.chosen.length ? [] : [...LISTABLE_INDEXES]">
              {{ setup.chosen.length ? 'Clear all' : 'Select all' }}
            </v-btn>
            <div v-if="setup.listMode === 'choose'" class="cresco__products">
              <div v-for="group in productsByCategory" :key="group.category">
                <p class="cresco__group">{{ group.category }}</p>
                <v-checkbox
                  v-for="product in group.products"
                  :key="product.index"
                  v-model="setup.chosen"
                  :value="product.index"
                  :label="product.name"
                  density="compact"
                  hide-details
                />
              </div>
            </div>
            <p class="cresco__muted text-body-2 mt-2 mb-0">Gift cards and in-store services stay off marketplaces.</p>

            <h2 class="cresco__subtitle">Price on {{ marketplace.label }}</h2>
            <v-radio-group v-model="setup.priceMode" hide-details>
              <v-radio value="same" label="Same price as in Maropost" />
              <v-radio value="adjust" label="Adjust every price by a percentage" />
            </v-radio-group>
            <v-text-field
              v-if="setup.priceMode === 'adjust'"
              v-model.number="setup.pricePercent"
              :error-messages="priceProblem ? [priceProblem] : []"
              type="number"
              label="Adjust by"
              suffix="%"
              class="cresco__percent"
            />
            <p v-if="marketplace.currency === 'AUD'" class="cresco__muted text-body-2 mt-2 mb-0">Prices are converted to Australian dollars.</p>
            <p class="cresco__note">
              <v-icon size="16" aria-hidden="true">info</v-icon>
              Stock comes from Maropost. When it changes there, {{ CONNECTOR.name }} updates {{ marketplace.brandLabel }} within minutes.
            </p>

            <div class="cresco__actions">
              <v-btn variant="text" color="primary" class="text-none" prepend-icon="arrow-left" @click="step = 'connect'">Back</v-btn>
              <v-btn color="primary" variant="flat" class="text-none" append-icon="send" :disabled="!canSend" @click="startSending">
                Send {{ productIndexes.length }} {{ productIndexes.length === 1 ? 'product' : 'products' }}
              </v-btn>
            </div>
          </section>

          <!-- 5. Send products -->
          <section v-else class="cresco__card">
            <template v-if="sending">
              <h1 class="cresco__title">Sending products to {{ marketplace.label }}…</h1>
              <p class="cresco__muted" aria-live="polite">{{ sent }} of {{ productIndexes.length }} sent</p>
              <v-progress-linear :model-value="sendProgress" height="8" rounded color="primary" :aria-label="`Products sent to ${marketplace.label}`" />
            </template>
            <template v-else>
              <div class="cresco__done" aria-hidden="true"><v-icon size="28">circle-check</v-icon></div>
              <h1 class="cresco__title">You're all set</h1>
              <p class="cresco__muted">
                {{ productIndexes.length }} {{ productIndexes.length === 1 ? 'product was' : 'products were' }} sent to {{ marketplace.label }}.
                <template v-if="existing">{{ existing.name }} in Maropost shows them now.</template>
                <template v-else>
                  {{ marketplace.brandLabel }} reviews new listings; most go live within minutes. When you return to Maropost, {{ pending.name || marketplace.label }}
                  becomes a sales channel there, and its orders, returns and cancellations come into Maropost.
                </template>
              </p>
              <dl class="cresco__summary">
                <div><dt>Marketplace</dt><dd>{{ marketplace.label }}</dd></div>
                <div><dt>Seller account</dt><dd>{{ sellerAccount }}</dd></div>
                <div><dt>Products</dt><dd>{{ productIndexes.length }}</dd></div>
                <div><dt>Prices</dt><dd>{{ priceRule.kind === 'same' ? 'Same as Maropost' : `${priceRule.percent > 0 ? '+' : ''}${priceRule.percent}% on Maropost` }}</dd></div>
              </dl>
              <div class="cresco__actions">
                <v-btn color="primary" variant="flat" class="text-none" append-icon="arrow-right" @click="returnToMaropost">
                  Return to Maropost
                </v-btn>
              </div>
            </template>
          </section>
        </template>
      </main>

      <footer class="cresco__footer">© {{ CONNECTOR.by }} · A sample of its screens</footer>
    </div>
  </v-theme-provider>
</template>

<style scoped>
/* A partner's own site: its own light look on the color.light.partner.cresco tokens, whatever the app theme. */
/* Cresco's accent is "primary" in here: its buttons, radios, focus rings and progress, not Maropost's blue.
   Every Vuetify part restates its theme's variables on itself, so they are set on those too. */
.cresco,
.cresco :deep(.v-theme--maropostLight) {
  --v-theme-primary: var(--mp-rgb-color-light-partner-cresco-accent);
  --v-theme-on-primary: var(--mp-rgb-color-light-partner-cresco-onAccent);
}

.cresco {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--mp-color-light-partner-cresco-page);
  color: var(--mp-color-light-partner-cresco-ink);
}

.cresco__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--mp-space-12);
  padding: var(--mp-space-16) var(--mp-space-24);
  background: var(--mp-color-light-surface);
  border-bottom: 1px solid var(--mp-color-light-borderSubtle);
}

.cresco__brand {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

.cresco__name {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-tight);
}

.cresco__by,
.cresco__signed-in,
.cresco__muted {
  color: var(--mp-color-light-partner-cresco-muted);
}

.cresco__by {
  font-size: var(--mp-fontSize-12);
}

.cresco__signed-in {
  font-size: var(--mp-fontSize-13);
}

/* The Marketplace Maximizer mark: three rising bars, two in the accent and one in the mark green. */
.cresco__mark {
  display: inline-flex;
  align-items: flex-end;
  gap: var(--mp-space-2);
  height: var(--mp-space-24);
}

.cresco__mark--large {
  gap: var(--mp-space-4);
  height: var(--mp-space-40);
}

.cresco__mark-bar {
  width: var(--mp-space-6);
  border-radius: var(--mp-radius-full);
  background: var(--mp-color-light-partner-cresco-accent);
}

.cresco__mark--large .cresco__mark-bar {
  width: var(--mp-space-10);
}

.cresco__mark-bar--short { height: 55%; }
.cresco__mark-bar--mid { height: 75%; }
.cresco__mark-bar--tall {
  height: 100%;
  background: var(--mp-color-light-partner-cresco-mark);
}

.cresco__main {
  flex: 1;
  width: 100%;
  max-width: var(--mp-layout-formMaxWidth);
  margin: 0 auto;
  padding: var(--mp-space-40) var(--mp-space-16);
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

.cresco__card {
  background: var(--mp-color-light-surface);
  border: 1px solid var(--mp-color-light-borderSubtle);
  border-radius: var(--mp-component-card-radius);
  padding: var(--mp-space-32);
}

.cresco__card--narrow {
  max-width: calc(var(--mp-component-state-measure) + var(--mp-space-64));
  width: 100%;
  margin: 0 auto;
}

.cresco__title {
  margin: 0 0 var(--mp-space-8);
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
}

.cresco__subtitle {
  margin: var(--mp-space-24) 0 var(--mp-space-8);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.cresco__handoff {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-32);
  padding-top: var(--mp-space-48);
}

.cresco__handoff-logos {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--mp-space-24);
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-semibold);
}

.cresco__handoff-maropost {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-10);
}

.cresco__done {
  color: var(--mp-color-light-partner-cresco-accent);
}

.cresco__steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8) var(--mp-space-20);
}

.cresco__step {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  font-size: var(--mp-fontSize-13);
  color: var(--mp-color-light-partner-cresco-muted);
}

.cresco__step-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border-radius: var(--mp-radius-full);
  border: 1px solid var(--mp-color-light-border);
  background: var(--mp-color-light-surface);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
}

.cresco__step--done .cresco__step-dot {
  border-color: transparent;
  background: var(--mp-color-light-partner-cresco-accentSoft);
  color: var(--mp-color-light-partner-cresco-accent);
}

.cresco__step--current {
  color: var(--mp-color-light-partner-cresco-ink);
  font-weight: var(--mp-fontWeight-semibold);
}

.cresco__step--current .cresco__step-dot {
  border-color: transparent;
  background: var(--mp-color-light-partner-cresco-accent);
  color: var(--mp-color-light-partner-cresco-onAccent);
}

.cresco__fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-searchMinWidth)), 1fr));
  gap: var(--mp-component-field-groupGap);
  margin-top: var(--mp-space-16);
}

.cresco__actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-24);
}

.cresco__account {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--mp-space-16);
  margin-top: var(--mp-space-16);
  padding: var(--mp-space-16);
  border: 1px solid var(--mp-color-light-borderSubtle);
  border-radius: var(--mp-radius-12);
}

.cresco__account--done {
  border-color: var(--mp-color-light-partner-cresco-accent);
}

.cresco__account-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-full);
  background: var(--mp-color-light-partner-cresco-accentSoft);
  color: var(--mp-color-light-partner-cresco-accent);
}

.cresco__account-title {
  margin: 0;
  font-weight: var(--mp-fontWeight-semibold);
}

.cresco__connected {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--mp-color-light-partner-cresco-accent);
}

.cresco__mapping {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.cresco__mapping-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 2fr);
  align-items: center;
  gap: var(--mp-space-12);
}

.cresco__mapping-from {
  font-size: var(--mp-fontSize-14);
}

@media (max-width: 600px) {
  .cresco__mapping-row {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mp-space-4);
  }
}

.cresco__products {
  max-height: calc(var(--mp-component-state-minHeightProminent) + var(--mp-space-80));
  overflow-y: auto;
  margin-top: var(--mp-space-8);
  padding: var(--mp-space-8) var(--mp-space-12);
  border: 1px solid var(--mp-color-light-borderSubtle);
  border-radius: var(--mp-radius-12);
}

.cresco__group {
  margin: var(--mp-space-12) 0 0;
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--mp-color-light-partner-cresco-muted);
}

.cresco__percent {
  max-width: var(--mp-component-toolbar-titleMinWidth);
  margin-top: var(--mp-space-8);
}

.cresco__note {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
  margin: var(--mp-space-24) 0 0;
  padding: var(--mp-space-12) var(--mp-space-16);
  border-radius: var(--mp-radius-12);
  background: var(--mp-color-light-partner-cresco-page);
  font-size: var(--mp-fontSize-13);
}

.cresco__done {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-48);
  height: var(--mp-space-48);
  margin-bottom: var(--mp-space-12);
  border-radius: var(--mp-radius-full);
  background: var(--mp-color-light-partner-cresco-accentSoft);
}

.cresco__summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-titleMinWidth)), 1fr));
  gap: var(--mp-space-16);
  margin: var(--mp-space-16) 0 0;
}

.cresco__summary dt {
  font-size: var(--mp-fontSize-12);
  color: var(--mp-color-light-partner-cresco-muted);
}

.cresco__summary dd {
  margin: 0;
  font-weight: var(--mp-fontWeight-semibold);
}

.cresco__footer {
  padding: var(--mp-space-16);
  text-align: center;
  font-size: var(--mp-fontSize-12);
  color: var(--mp-color-light-partner-cresco-muted);
}
</style>
