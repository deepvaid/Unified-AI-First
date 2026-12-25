<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDemoStores } from '@/stores/useDemoStores'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { usePlgStore } from '@/stores/usePlg'
import { useProductStores } from '@/composables/useProductStores'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { DEFAULT_SELF_SERVICE, copySelfService, selfServiceErrors } from '@/subscriptions/settings'
import type { SelfServiceSettings } from '@/subscriptions/settings'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpAlert from '@/components/MpAlert.vue'

/**
 * Commerce › Subscriptions › Settings: what a store's subscribers can change
 * themselves, on their account page and in the store's chat. Cancelling is always
 * on; a plan's minimum orders can only delay it. Each store keeps its own settings.
 * The rules are in src/subscriptions/settings.ts.
 */
const route = useRoute()
const router = useRouter()
const subscriptions = useSubscriptionsStore()
const demoStores = useDemoStores()
const toast = useToast()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})

// The stores whose theme sells on subscription, as the plans page offers them.
const productStores = useProductStores(accountId)
const stores = computed(() => productStores.stores.value.filter((s) => demoStores.blueprintOf(s.id)?.capabilities.subscriptions))
/** Without one, the way to it in an account someone signed up for: a theme that sells on subscription, on the store it has. */
const themesRoute = computed(() => {
  const store = usePlgStore().signedUp(accountId.value) ? productStores.stores.value.find((s) => s.webStore) : undefined
  return store && { name: 'StoreThemes', params: { accountId: accountId.value, channelId: store.id } }
})
const storeId = ref('')
const storeName = computed(() => stores.value.find((s) => s.id === storeId.value)?.name ?? 'the store')

// The form works on a copy; Save writes it to the store's settings.
const form = ref<SelfServiceSettings>(copySelfService(DEFAULT_SELF_SERVICE))
const openedWith = ref('')
const tried = ref(false)
function load(id: string): void {
  form.value = copySelfService(subscriptions.selfServiceFor(id))
  openedWith.value = JSON.stringify(form.value)
  tried.value = false
}
watch(stores, (list) => {
  if (!list.some((s) => s.id === storeId.value)) storeId.value = list[0]?.id ?? ''
}, { immediate: true })
watch(storeId, load, { immediate: true })

// Leaving the page and choosing another store both ask before they drop changes.
const dirty = computed(() => JSON.stringify(form.value) !== openedWith.value)
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  useDirtyLeaveGuard(dirty, { beforeUnload: true })
const pendingStore = ref('')
const confirmStore = ref(false)
function chooseStore(id: string): void {
  if (!dirty.value) {
    storeId.value = id
    return
  }
  pendingStore.value = id
  confirmStore.value = true
}

const errors = computed(() => (tried.value ? selfServiceErrors(form.value) : {}))

/** What the store's own words may still offer: "skipping and pausing". */
const switchedOff = computed(() => [form.value.skip ? '' : 'skipping', form.value.pause ? '' : 'pausing'].filter(Boolean).join(' and '))

/** The longest pause, typed: empty is until the subscriber resumes it. */
const maxPause = computed({
  get: () => form.value.maxPauseDeliveries ?? '',
  set: (value: number | string) => {
    form.value.maxPauseDeliveries = value === '' || value === null ? null : Number(value)
  },
})

function addReason(): void {
  form.value.cancelReasons = [...form.value.cancelReasons, '']
}

function removeReason(index: number): void {
  form.value.cancelReasons = form.value.cancelReasons.filter((_, i) => i !== index)
}

function save(): void {
  tried.value = true
  if (Object.keys(selfServiceErrors(form.value)).length) return
  subscriptions.saveSelfService(storeId.value, {
    ...form.value,
    cutoffDays: Number(form.value.cutoffDays),
    cancelReasons: form.value.cancelReasons.map((reason) => reason.trim()),
  })
  load(storeId.value)
  toast.success(`Subscription settings for ${storeName.value} are saved.`)
}
</script>

<template>
  <div class="d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Commerce · Subscriptions"
      title="Subscription settings"
      subtitle="What subscribers can change themselves, on their account page and in the store’s chat."
    >
      <template #actions>
        <v-btn v-if="stores.length" color="primary" variant="flat" class="text-none" @click="save">Save changes</v-btn>
      </template>
    </MpPageHeader>

    <v-card v-if="!stores.length" flat border rounded="lg">
      <MpEmptyState
        emphasis="prominent"
        illustration="start-here"
        title="No store sells subscriptions"
        :description="themesRoute
          ? 'These settings belong to a store whose theme sells on subscription. Choose one that does, such as Vitaheal or Daybloom.'
          : 'Subscription settings belong to a store whose theme sells on subscription. This account has no such store yet.'"
        :action-label="themesRoute ? 'Choose a theme' : undefined"
        @action="themesRoute && router.push(themesRoute)"
      />
    </v-card>

    <v-card v-else flat border rounded="lg" class="mp-card-inset">
      <MpFormGrid :cols="2">
        <v-select
          v-if="stores.length > 1"
          :model-value="storeId"
          :items="stores"
          item-title="name"
          item-value="id"
          label="Store"
          hint="Each store keeps its own settings."
          persistent-hint
          class="mp-form-grid__full"
          @update:model-value="chooseStore"
        />

        <MpFormSection title="What subscribers can do" :heading-level="2" />
        <v-switch v-model="form.skip" label="Skip a delivery" class="mp-form-grid__full" />
        <v-switch v-model="form.pause" label="Pause" class="mp-form-grid__full" />
        <v-switch v-model="form.changeFrequency" label="Change how often it is delivered" hint="Moves them to another of the product’s plans." persistent-hint class="mp-form-grid__full" />
        <v-switch v-model="form.changeQuantity" label="Change the quantity" class="mp-form-grid__full" />
        <v-switch
          :model-value="true"
          disabled
          label="Cancel"
          hint="Always on. A plan that asks for a number of orders first only delays it."
          persistent-hint
          class="mp-form-grid__full"
        />
        <MpAlert v-if="switchedOff" tone="info" class="mp-form-grid__full">
          With {{ switchedOff }} off, the purchase options, the Subscription collection and the checkout do not offer it.
          Text written for the theme’s own sections, the store’s pages and the chatbot stays as it is, so check what it says.
        </MpAlert>

        <MpFormSection title="Timing" :heading-level="2" />
        <v-text-field
          v-model.number="form.cutoffDays"
          label="Changes close before a charge *"
          type="number"
          min="0"
          max="30"
          suffix="days"
          :hint="errors.cutoffDays ? undefined : 'Skipping, pausing or changing a delivery closes this many days before it is charged. 0: up to the day itself.'"
          persistent-hint
          :error-messages="errors.cutoffDays"
        />
        <v-text-field
          v-model="maxPause"
          label="Longest pause"
          type="number"
          min="1"
          max="12"
          suffix="deliveries"
          :disabled="!form.pause"
          :hint="errors.maxPauseDeliveries ? undefined : 'A pause ends by itself after this many deliveries. Empty: until the subscriber resumes it.'"
          persistent-hint
          :error-messages="errors.maxPauseDeliveries"
        />

        <MpFormSection title="Cancel reasons" :heading-level="2" description="What a subscriber picks from when they cancel. You pick from the same list." />
        <div v-for="(_, index) in form.cancelReasons" :key="index" class="mp-form-grid__trailing mp-form-grid__full">
          <v-text-field
            v-model="form.cancelReasons[index]"
            :aria-label="`Cancel reason ${index + 1}`"
            placeholder="Moving abroad"
          />
          <v-btn
            icon="trash-2"
            variant="text"
            size="small"
            density="comfortable"
            :disabled="form.cancelReasons.length === 1"
            :aria-label="`Remove ${form.cancelReasons[index]?.trim() || `reason ${index + 1}`}`"
            @click="removeReason(index)"
          />
        </div>
        <MpAlert v-if="errors.cancelReasons" tone="error" class="mp-form-grid__full">{{ errors.cancelReasons }}</MpAlert>
        <div class="mp-form-grid__full">
          <v-btn variant="outlined" prepend-icon="plus" class="text-none" @click="addReason">Add reason</v-btn>
        </div>
      </MpFormGrid>
    </v-card>

    <MpConfirmDialog
      v-model="confirmStore"
      danger
      :title="leaveTitle"
      :message="`Your changes for ${storeName} are not saved. Choosing another store discards them.`"
      :confirm-label="leaveConfirmLabel"
      @confirm="storeId = pendingStore"
    />
    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />
  </div>
</template>
