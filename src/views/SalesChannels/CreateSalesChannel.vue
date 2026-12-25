<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpFormField from '@/components/MpFormField.vue'
import { useWizardSteps } from '@/composables/useWizardSteps'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import {
  CHANNEL_TYPE_LABELS,
  CONNECTED_CLOUD_LABELS,
  useSalesChannelsStore,
  type SalesChannelType,
} from '@/stores/useSalesChannels'
import { usePlgStore } from '@/stores/usePlg'
import { useDemoStores } from '@/stores/useDemoStores'
import { useRetailStore } from '@/stores/useRetail'
import { localDateKey } from '@/maropay/model'
import { DEMO_STORES, demoStoreFor, type BlueprintId } from '@/storefront/demoStores'
import { snapshotFor, type InstallChannel } from '@/storefront/demoStores/install'
import { currencyName, startSummary, themeFacts } from '@/storefront/demoStores/summary'
import { FIRST_CREATED_SLOT, domainProblem, givenDomain } from '@/storefront/createdStores'
import { CONNECTOR, MARKETPLACES, marketplaceFor, type MarketplaceId } from '@/marketplace/catalog'
import { beginConnection } from '@/marketplace/pending'

const route = useRoute()
const router = useRouter()
const demoStores = useDemoStores()
const retailStore = useRetailStore()
const salesChannels = useSalesChannelsStore()

/** "Connect more marketplaces" on the Sales Channels list opens this page on the marketplace step. */
const startsOnMarketplace = route.query.type === 'marketplace'
const selectedType = ref<SalesChannelType | null>(startsOnMarketplace ? 'marketplace' : null)
const name = ref('')
const description = ref('')
const domain = ref('')
const storeBuilderEnabled = ref(true)
const merchandiseConnected = ref(false)
const selectedLocationIds = ref<string[]>([])
/** The demo store a Store Builder web store starts as a copy of; null starts it blank. */
const selectedTheme = ref<BlueprintId | null>(null)
/** The marketplace to connect; the rest of its setup happens in Cresco. */
const selectedMarketplace = ref<MarketplaceId | null>(null)
const submitted = ref(false)

/** A web store with Store Builder on can start from a theme, so it gets a Theme step before Review. */
const hasThemeStep = computed(() => selectedType.value === 'web_store' && storeBuilderEnabled.value)
const isMarketplace = computed(() => selectedType.value === 'marketplace')
const steps = computed(() => {
  // A marketplace is reviewed in Cresco, so its last step here is picking it.
  if (isMarketplace.value) return ['Choose type', 'Marketplace']
  return hasThemeStep.value ? ['Choose type', 'Configure', 'Theme', 'Review'] : ['Choose type', 'Configure', 'Review']
})

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})
const channelsRoute = computed(() => ({ name: 'SalesChannels', params: { accountId: accountId.value } }))

const locationOptions = computed(() =>
  retailStore.locationList.map((location) => ({
    title: location.name,
    value: location.id,
    subtitle: location.address,
  })),
)

/** The plan's web stores are all used. Only an account someone signed up for is held to its plan. */
const plg = usePlgStore()
const storeLimit = computed(() => plg.entitlements.storeLimit)
const storesFull = computed(() => demoStores.storesFull(accountId.value))
/** Da Vinci can still make one: another, or the empty one the account came with. */
const daVinciCan = computed(() => !storesFull.value || !!demoStores.ownStoreOf(accountId.value))
const overStoreLimit = computed(() => selectedType.value === 'web_store' && storesFull.value)
const canContinueFromType = computed(() => !!selectedType.value && !overStoreLimit.value)
/** Only a web store has a domain: one typed before another type was chosen is not used. */
const domainError = computed(() => (selectedType.value === 'web_store' ? domainProblem(domain.value) : null))
/** The channel is made: its own name is no longer one to avoid. */
const created = ref(false)
const nameError = computed(() => {
  if (!name.value.trim()) return submitted.value ? 'Name is required' : null
  return !created.value && salesChannels.nameTaken(accountId.value, name.value) ? `You already have a sales channel called ${name.value.trim()}.` : null
})
const canCreate = computed(() => !!selectedType.value && name.value.trim().length > 0 && !nameError.value && !domainError.value)
const canConnect = computed(() => canCreate.value && !!selectedMarketplace.value)

const { step, maxStep, goTo, next: nextStep, prev: prevStep } = useWizardSteps(() => steps.value.length, {
  initial: startsOnMarketplace ? 2 : 1,
  canAdvance: (from) => (from === 1 ? canContinueFromType.value : canCreate.value),
})
const isThemeStep = computed(() => hasThemeStep.value && step.value === 3)

const stepHint = computed(() => {
  if (step.value === 1 && overStoreLimit.value) return 'Choose another type, or a plan with more stores'
  if (step.value === 1 && !canContinueFromType.value) return 'Choose a channel type to continue'
  if (step.value === 2 && isMarketplace.value && !selectedMarketplace.value) return 'Choose a marketplace to continue'
  if (step.value === 2 && !name.value.trim()) return 'Name the channel to continue'
  if (step.value === 2 && nameError.value) return 'Give the channel another name to continue'
  if (step.value === 2 && domainError.value) return 'Check the storefront domain to continue'
  return undefined
})

const typeOptions: Array<{
  value: SalesChannelType
  title: string
  icon: string
  description: string
  clouds: string[]
}> = [
  {
    value: 'web_store',
    title: 'Web Store',
    icon: 'globe',
    description: 'Sell online through a storefront, with optional Store Builder and Merchandise Cloud.',
    clouds: ['Commerce Cloud', 'Store Builder', 'Merchandise Cloud'],
  },
  {
    value: 'offline_store',
    title: 'Offline Store',
    icon: 'store',
    description: 'Sell in person through Retail Cloud POS and physical locations.',
    clouds: ['Retail Cloud'],
  },
  {
    value: 'marketplace',
    title: 'Marketplace',
    icon: 'shopping-bag',
    description: 'Sell on Amazon, Walmart, eBay and more. Listings, stock and orders sync through Marketplace Maximizer.',
    clouds: ['Commerce Cloud', CONNECTOR.name],
  },
]

/** The name this page filled in: replaced when the type or marketplace changes, unlike one the merchant typed. */
let filledName = ''
/** Fills the name in unless the merchant typed one: `base`, numbered when a channel has it already. */
function fillName(base: string) {
  if (name.value.trim() && name.value !== filledName) return
  filledName = base
  for (let n = 2; base && salesChannels.nameTaken(accountId.value, filledName); n++) filledName = `${base} ${n}`
  name.value = filledName
}

function selectType(type: SalesChannelType) {
  selectedType.value = type
  fillName(type === 'marketplace' ? '' : type === 'web_store' ? 'New Web Store' : 'New Offline Store')
}

// ── Marketplace ───────────────────────────────────────────────────────────────
/** The marketplaces this account sells on already: one channel each. */
const connectedMarketplaces = computed(() =>
  new Set(salesChannels.marketplaceChannels(accountId.value).map((channel) => channel.marketplace?.marketplaceId)))
const marketplaceOptions = computed(() => MARKETPLACES.filter((marketplace) => !connectedMarketplaces.value.has(marketplace.id)))
const alreadyConnected = computed(() => salesChannels.marketplaceChannels(accountId.value)
  .map((channel) => ({ name: channel.name, marketplace: marketplaceFor(channel.marketplace?.marketplaceId)?.label }))
  .filter((entry) => entry.marketplace))
/** Cresco is enabled once a marketplace is connected through it; until then the merchant signs up there first. */
const crescoEnabled = computed(() => connectedMarketplaces.value.size > 0)

function selectMarketplace(id: MarketplaceId) {
  selectedMarketplace.value = id
  fillName(marketplaceFor(id)!.label)
}

/** Hands over to Cresco, where the merchant signs in to the marketplace and maps the catalogue. */
function continueToCresco() {
  submitted.value = true
  if (!canConnect.value || !selectedMarketplace.value) return
  beginConnection({
    accountId: accountId.value,
    marketplaceId: selectedMarketplace.value,
    name: name.value.trim(),
    description: description.value.trim(),
  })
  allowNextLeave()
  router.push({ name: 'CrescoConnect', params: { accountId: accountId.value }, query: { marketplace: selectedMarketplace.value } })
}

// ── Unsaved-changes guard ─────────────────────────────────────────────────────
const isDirty = computed(() =>
  (selectedType.value !== null && !startsOnMarketplace) || name.value.trim() !== '' || description.value.trim() !== ''
  || domain.value.trim() !== '' || selectedLocationIds.value.length > 0 || selectedMarketplace.value !== null,
)
const {
  confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Leave without creating this channel?',
  message: 'The channel has not been created. Leaving now will discard your choices.',
})

// ── Start from a theme ────────────────────────────────────────────────────────
const themeOptions = DEMO_STORES.map((blueprint) => ({
  id: blueprint.id,
  card: blueprint.card,
  currency: currencyName(blueprint.homeChannel.webStore?.currency ?? 'USD'),
}))

/** Thumbnails that did not load (not captured yet): their frame shows a placeholder instead of a broken image. */
const missingThumbnails = ref(new Set<BlueprintId>())

/** What the new store starts with, for the Review step. Only counts are read, so a stand-in store is enough. */
const startsWith = computed(() => {
  const id = selectedTheme.value
  if (!id) return startSummary(null)
  const standIn: InstallChannel = {
    id: 'new-store',
    name: 'New store',
    webStore: {
      domain: 'new-store.maropost.store',
      storeBuilderEnabled: true,
      published: false,
      merchandiseConnected: false,
      blueprint: { original: id, slot: FIRST_CREATED_SLOT },
    },
  }
  return startSummary(themeFacts(demoStoreFor(id).card.name, snapshotFor(standIn, id, localDateKey(Date.now()))))
})

function createChannel() {
  submitted.value = true
  if (!canCreate.value || !selectedType.value || selectedType.value === 'marketplace') return

  created.value = true
  const channel = demoStores.create(accountId.value, {
    name: name.value,
    type: selectedType.value,
    description: description.value,
    domain: domain.value,
    storeBuilderEnabled: storeBuilderEnabled.value,
    merchandiseConnected: merchandiseConnected.value,
    locationIds: selectedLocationIds.value,
    theme: hasThemeStep.value ? selectedTheme.value : null,
  })

  // A Store Builder store opens on its setup steps (the store's page), which say when it is ready.

  allowNextLeave()
  router.push({
    name: 'SalesChannelDetail',
    params: { accountId: accountId.value, channelId: channel.id },
  })
}

const reviewRows = computed(() => {
  const type = selectedType.value
  return [
    { label: 'Channel type', value: type ? CHANNEL_TYPE_LABELS[type] : 'Not selected' },
    { label: 'Name', value: name.value || 'Not provided' },
    ...(type === 'web_store' ? [{ label: 'Domain', value: domain.value.trim() || givenDomain(salesChannels.newChannelId(name.value)) }] : []),
    {
      label: 'Connected clouds',
      value: type === 'web_store'
        ? ['commerce', storeBuilderEnabled.value && 'store_builder', merchandiseConnected.value && 'merchandise']
            .filter(Boolean)
            .map((cloud) => CONNECTED_CLOUD_LABELS[cloud as keyof typeof CONNECTED_CLOUD_LABELS])
            .join(', ')
        : CONNECTED_CLOUD_LABELS.retail,
    },
    {
      label: 'Locations',
      value: type === 'offline_store'
        ? selectedLocationIds.value.length
          ? `${selectedLocationIds.value.length} selected`
          : 'None selected yet'
        : 'Not required',
    },
    ...(hasThemeStep.value ? [{ label: 'Starts with', value: startsWith.value }] : []),
  ]
})
</script>

<template>
  <MpWizardShell
    title="Create sales channel"
    :steps="steps"
    :current="step"
    :max-step="maxStep"
    :back-to="channelsRoute"
    :hint="stepHint"
    @select="goTo"
    @back="prevStep"
  >
    <MpWizardStepCard
      v-if="step === 1"
      title="What type of sales channel are you creating?"
      description="Start with the selling context — where customers will buy. You can connect product-cloud capabilities after the channel exists."
    >
      <v-row>
        <v-col v-for="option in typeOptions" :key="option.value" cols="12" md="4">
          <MpOptionCard
            :selected="selectedType === option.value"
            :title="option.title"
            :description="option.description"
            :icon="option.icon"
            class="h-100"
            @click="selectType(option.value)"
          >
            <div class="d-flex flex-wrap ga-1 mt-2">
              <v-chip v-for="cloud in option.clouds" :key="cloud" size="x-small" variant="tonal" label>
                {{ cloud }}
              </v-chip>
            </div>
          </MpOptionCard>
        </v-col>
      </v-row>
      <MpListRow
        v-if="daVinciCan"
        variant="boxed"
        :title="storesFull ? 'Or fill your store with Da Vinci' : 'Or make a web store with Da Vinci'"
        subtitle="Say what you sell. Da Vinci draws the brand, sets out your products and builds the store with you."
        :to="{ name: 'DaVinciStore', params: { accountId, briefId: '' } }"
        class="mt-4"
      >
        <template #lead><v-icon size="20" aria-hidden="true">sparkles</v-icon></template>
        <template #trailing><v-icon size="18" aria-hidden="true">arrow-right</v-icon></template>
      </MpListRow>
      <MpAlert v-if="overStoreLimit" tone="warning" class="mt-4">
        {{ plg.isTrial ? 'Your free trial' : 'Your plan' }} includes {{ storeLimit }} web {{ storeLimit === 1 ? 'store' : 'stores' }}, and you have {{ storeLimit === 1 ? 'it' : 'them' }}. Choose a plan with more stores to add another.
        <template #actions>
          <v-btn variant="text" size="small" class="text-none" :to="{ name: 'Plans', params: { accountId }, query: { tab: 'commerce' } }">See plans</v-btn>
        </template>
      </MpAlert>
    </MpWizardStepCard>

    <MpWizardStepCard
      v-else-if="step === 2 && isMarketplace"
      title="Choose a marketplace"
      :description="`Name the channel and pick where to sell. You'll sign in to the marketplace and map your catalogue in ${CONNECTOR.name}, then come back here.`"
    >
      <MpFormGrid :cols="2">
        <v-text-field
          v-model="name"
          label="Name *"
          placeholder="Amazon"
          :error-messages="nameError ? [nameError] : []"
        />
        <v-text-field v-model="description" label="Description" placeholder="Scooters and gear on Walmart" />
        <MpFormField
          label="Marketplace"
          required
          :hint="crescoEnabled ? `${CONNECTOR.short} is already enabled. Choose a marketplace.` : `You'll sign up for ${CONNECTOR.name} in ${CONNECTOR.short} first. Choose a marketplace.`"
          :error="submitted && !selectedMarketplace ? 'Choose a marketplace' : undefined"
          class="mp-form-grid__full"
        >
          <v-row v-if="marketplaceOptions.length" dense>
            <v-col v-for="marketplace in marketplaceOptions" :key="marketplace.id" cols="12" sm="6" md="4">
              <MpOptionCard
                :selected="selectedMarketplace === marketplace.id"
                :title="marketplace.label"
                :description="`${marketplace.region === 'US' ? 'United States' : 'Australia'} · ${marketplace.currency === 'USD' ? 'US dollars' : 'Australian dollars'}`"
                class="h-100"
                @click="selectMarketplace(marketplace.id)"
              />
            </v-col>
          </v-row>
          <MpAlert v-else tone="info" live="off">Every marketplace we offer is connected already.</MpAlert>
        </MpFormField>
        <p v-if="alreadyConnected.length" class="mp-form-grid__full text-caption text-medium-emphasis mb-0">
          Already connected: {{ alreadyConnected.map((entry) => `${entry.marketplace} (${entry.name})`).join(', ') }}
        </p>
      </MpFormGrid>
    </MpWizardStepCard>

    <MpWizardStepCard
      v-else-if="step === 2"
      :title="`Configure ${selectedType ? CHANNEL_TYPE_LABELS[selectedType] : 'sales channel'}`"
      description="Keep setup lightweight. Deeper settings can be completed from the channel detail page."
    >
      <MpFormGrid :cols="2">
        <v-text-field
          v-model="name"
          label="Sales channel name"
          :error-messages="nameError ? [nameError] : []"
        />
        <v-text-field
          v-if="selectedType === 'web_store'"
          v-model="domain"
          label="Storefront domain"
          placeholder="new-store.maropost.store"
          :rules="[(v: string) => domainProblem(v ?? '') ?? true]"
          validate-on="invalid-input"
        />
        <v-textarea
          v-model="description"
          label="Description"
          rows="3"
          class="mp-form-grid__full"
        />

        <template v-if="selectedType === 'web_store'">
          <v-switch
            v-model="storeBuilderEnabled"
            label="Enable Store Builder"
            hint="Store Builder is managed from this Web Store channel."
            persistent-hint
          />
          <v-switch
            v-model="merchandiseConnected"
            label="Connect Merchandise Cloud"
            hint="Merchandise settings apply to this Web Store only."
            persistent-hint
          />
        </template>

        <template v-if="selectedType === 'offline_store'">
          <v-select
            v-model="selectedLocationIds"
            :items="locationOptions"
            label="Initial locations"
            multiple
            chips
            class="mp-form-grid__full"
          />
          <MpAlert tone="info" live="off" class="mp-form-grid__full">
            Locations are physical places owned by this Offline Store channel. Registers are managed from Location Detail.
          </MpAlert>
        </template>
      </MpFormGrid>
    </MpWizardStepCard>

    <MpWizardStepCard
      v-else-if="isThemeStep"
      title="Start from a theme"
      description="Start blank, or as a copy of a demo store: its look, products, pages and campaigns. You can apply another theme later from the store’s Themes page."
    >
      <v-row>
        <v-col cols="12" md="6">
          <MpOptionCard
            :selected="selectedTheme === null"
            title="Blank"
            description="An empty store to build yourself."
            class="h-100"
            @click="selectedTheme = null"
          >
            <template #media>
              <div class="start-theme__frame" aria-hidden="true">
                <v-icon size="32">layout-template</v-icon>
              </div>
            </template>
          </MpOptionCard>
        </v-col>
        <v-col v-for="option in themeOptions" :key="option.id" cols="12" md="6">
          <MpOptionCard
            :selected="selectedTheme === option.id"
            :title="option.card.name"
            class="h-100"
            @click="selectedTheme = option.id"
          >
            <p class="text-caption font-weight-medium mb-1">{{ option.card.kind }} · Prices in {{ option.currency }}</p>
            <p class="start-theme__description text-caption text-medium-emphasis mb-0">{{ option.card.description }}</p>
            <template #media>
              <!-- Decorative: the card already names the theme, and a button reads all of its text as its name. -->
              <div class="start-theme__frame" aria-hidden="true">
                <img
                  v-if="!missingThumbnails.has(option.id)"
                  :src="option.card.thumbnail"
                  alt=""
                  class="start-theme__image"
                  @error="missingThumbnails.add(option.id)"
                >
                <v-icon v-else size="32">image</v-icon>
              </div>
            </template>
          </MpOptionCard>
        </v-col>
      </v-row>
    </MpWizardStepCard>

    <MpWizardStepCard
      v-else
      title="Review sales channel"
      description="Check the details below, then create the channel."
    >
      <dl class="mp-label-value">
        <div v-for="row in reviewRows" :key="row.label">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </MpWizardStepCard>

    <template #footerStart>
      <v-btn
        v-if="step === 1 || startsOnMarketplace"
        variant="text"
        class="text-none"
        :to="channelsRoute"
      >
        Cancel
      </v-btn>
      <v-btn v-else variant="text" class="text-none" prepend-icon="arrow-left" @click="prevStep">
        Back
      </v-btn>
    </template>
    <template #footer>
      <v-btn
        v-if="isMarketplace && step === steps.length"
        color="primary"
        variant="flat"
        class="text-none"
        append-icon="external-link"
        :disabled="!canConnect"
        @click="continueToCresco"
      >
        Continue to {{ CONNECTOR.short }}
      </v-btn>
      <v-btn
        v-else-if="step < steps.length"
        color="primary"
        variant="flat"
        class="text-none"
        append-icon="arrow-right"
        :disabled="step === 1 ? !canContinueFromType : !canCreate"
        @click="nextStep"
      >
        Continue
      </v-btn>
      <v-btn
        v-else
        color="primary"
        variant="flat"
        class="text-none"
        prepend-icon="plus"
        @click="createChannel"
      >
        Create sales channel
      </v-btn>
    </template>
  </MpWizardShell>

  <MpConfirmDialog
    v-model="confirmLeave"
    danger
    :title="leaveTitle"
    :message="leaveMessage"
    :confirm-label="leaveConfirmLabel"
    @confirm="discardAndLeave"
  />
</template>

<style scoped>
/* One frame for every option, so the pictures line up whether a thumbnail has loaded, is loading or is missing. */
.start-theme__frame {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 10;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

.start-theme__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}

.start-theme__description {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}
</style>
