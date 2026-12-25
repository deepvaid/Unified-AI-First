<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpChecklist, { type ChecklistGroup } from '@/components/MpChecklist.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import WelcomeDialog from '@/components/onboarding/WelcomeDialog.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { usePlgLinks } from '@/composables/usePlgLinks'
import { useToast } from '@/composables/useToast'
import { useDemoStores } from '@/stores/useDemoStores'
import { useOnboardingStore, type SetupGoal } from '@/stores/useOnboarding'
import { useCommerceStore } from '@/stores/useCommerce'
import { canSearch } from '@/storefront/storeSearch'
import { usePlgStore } from '@/stores/usePlg'

const route = useRoute()
const store = useOnboardingStore()
const plg = usePlgStore()
const accounts = useAccountsStore()
// A freshly self-created trial account gets the welcome dialog here — name and
// workspace label, acting on the real account. Seed accounts have no owner.
const welcomeAccount = computed(() => (accounts.activeAccount.owner ? accounts.activeAccount : null))
const accountId = computed(() => String(route.params.accountId ?? '1'))

// The guide shows the personalized plan (subscribed clouds ∩ chosen goal).
// The goal only drives the plan on trials — paid plans follow the purchase.
const GOAL_LABELS: Partial<Record<SetupGoal, string>> = {
  marketing: 'email marketing',
  store: 'your online store',
  both: 'marketing and your store',
  service: 'customer support',
}
const subtitle = computed(() => {
  const label = plg.isTrial && store.goal ? GOAL_LABELS[store.goal] : null
  return label
    ? `Your guided path for ${label} — chosen with Da Vinci. Pick up where you left off anytime.`
    : 'A guided path from empty account to first sale — pick up where you left off anytime.'
})

// Exactly one step is expanded at a time. Follows the store's next task, but the
// user can peek at any step by clicking its row.
const expandedId = ref<string | null>(store.nextTaskId)
watch(
  () => store.nextTaskId,
  (id) => {
    expandedId.value = id
  }
)

// Acting on a task closes it, so focus goes back to the task's row instead of dropping to <body>.
const checklist = ref<InstanceType<typeof MpChecklist> | null>(null)
function refocusRow(id: string) {
  checklist.value?.focusTask(id)
}

function markDone(id: string) {
  // Manual mark = user-confirmed (kept distinct from product-verified completion).
  store.confirm(id)
  refocusRow(id)
}
function markNotDone(id: string) {
  store.uncomplete(id)
  refocusRow(id)
}
function skipTask(id: string) {
  store.skip(id)
  refocusRow(id)
}
function unskipTask(id: string) {
  store.unskip(id)
  refocusRow(id)
}

// An empty store can be filled in one go, to see search and the shop work before the merchant's own products are in.
const demoStores = useDemoStores()
const toast = useToast()
const emptyStore = computed(() => (usePlgStore().signedUp(accountId.value) ? demoStores.emptyStoreOf(accountId.value) : undefined))
/** The sample products come with a theme, so pages and campaigns made first are asked about. */
const confirmSample = ref(false)
function askSampleProducts() {
  if (emptyStore.value && demoStores.hasOwnPages(emptyStore.value.id)) confirmSample.value = true
  else addSampleProducts()
}
function addSampleProducts() {
  const channel = emptyStore.value
  if (!channel) return
  if (!demoStores.useSampleProducts(channel.id)) {
    toast.error('Your browser has no room to keep the sample products.')
    return
  }
  const searchOn = canSearch(channel, useCommerceStore().products) ? ' Search is on.' : ''
  toast.success(`20 clothing products and a matching theme are in ${channel.name}.${searchOn}`)
  refocusRow('first-product')
}

function taskState(id: string): 'done' | 'skipped' | 'todo' {
  if (store.completed[id]) return 'done'
  if (store.skipped[id]) return 'skipped'
  return 'todo'
}

const links = usePlgLinks()
const taskLink = (id: string) => links.task(accountId.value, taskById.value[id]!, store.taskTo(taskById.value[id]!))

const tasks = computed(() => store.visiblePhases.flatMap((phase) => phase.tasks))
const taskById = computed(() => Object.fromEntries(tasks.value.map((task) => [task.id, task])))
const groups = computed<ChecklistGroup[]>(() => store.visiblePhases.map((phase) => ({
  id: phase.id,
  title: phase.title,
  description: phase.blurb,
  tasks: phase.tasks.map((task) => ({
    id: task.id,
    title: task.title,
    state: taskState(task.id),
    meta: `≈ ${task.minutes} min`,
    icon: task.icon,
    description: task.description,
    note: task.why,
  })),
})))

// Reset wipes all progress — gate behind a confirm dialog per the destructive-action convention.
const confirmReset = ref(false)
function doReset() {
  store.reset()
  confirmReset.value = false
}
</script>

<template>
  <div class="gs-page">
    <WelcomeDialog v-if="welcomeAccount" :account="welcomeAccount" />
    <MpPageHeader
      title="Get started"
      :subtitle="subtitle"
    >
      <template #actions>
        <MpRowActionsMenu ariaLabel="Guide options">
          <MpMenuItem icon="rotate-ccw" title="Reset progress" @click="confirmReset = true" />
        </MpRowActionsMenu>
      </template>
    </MpPageHeader>

    <!-- ── Progress summary ─────────────────────────────────────── -->
    <MpProgressCard
      class="mb-6"
      :done="store.doneCount"
      :total="store.totalCount"
      :title="store.allResolved ? 'Setup complete — nicely done.' : undefined"
      :caption="store.allResolved
        ? 'Your store, email, audience, and support desk are ready for customers.'
        : 'Most merchants finish setup in under an hour.'"
      :hide-count="store.allResolved"
    />

    <!-- ── All resolved celebration (every task completed or skipped) ─── -->
    <v-card v-if="store.allResolved" variant="flat" border rounded="lg" class="pa-8 text-center">
      <div class="text-h5 mb-2"><span aria-hidden="true">🎉</span> You're ready for customers</div>
      <p class="text-body-2 text-medium-emphasis mb-5">
        {{ store.skippedCount === 0
          ? "Every setup task is done. From here it's all growth — campaigns, journeys, and orders."
          : `You've been through every step (${store.doneCount} done, ${store.skippedCount} skipped). Revisit a skipped step anytime.` }}
      </p>
      <div class="d-flex justify-center gap-2">
        <v-btn color="primary" variant="flat" class="text-none" :to="links.dashboard(accountId)">Go to dashboard</v-btn>
        <v-btn variant="text" class="text-none" @click="confirmReset = true">Start over</v-btn>
      </div>
    </v-card>

    <!-- ── Task groups ──────────────────────────────────────────── -->
    <MpChecklist v-else ref="checklist" v-model:expanded="expandedId" :groups="groups">
      <template #actions="{ task }">
        <v-btn
          v-if="taskLink(task.id)"
          color="primary"
          variant="flat"
          size="small"
          class="text-none"
          :to="taskLink(task.id)"
        >{{ taskById[task.id]!.cta }}</v-btn>
        <v-btn
          v-if="task.id === 'first-product' && task.state !== 'done' && emptyStore"
          variant="outlined"
          size="small"
          class="text-none"
          @click="askSampleProducts"
        >Use sample products</v-btn>
        <v-btn
          v-if="task.id === 'first-product' && task.state !== 'done' && emptyStore"
          variant="outlined"
          size="small"
          prepend-icon="sparkles"
          class="text-none"
          :to="{ name: 'DaVinciStore', params: { accountId, briefId: '' } }"
        >Set up with Da Vinci</v-btn>
        <v-btn
          v-if="task.state !== 'done'"
          variant="text"
          size="small"
          class="text-none text-medium-emphasis"
          @click="markDone(task.id)"
        >Mark as done</v-btn>
        <v-btn
          v-else
          variant="text"
          size="small"
          class="text-none text-medium-emphasis"
          @click="markNotDone(task.id)"
        >Mark as not done</v-btn>
        <v-btn
          v-if="task.state === 'todo'"
          variant="text"
          size="small"
          class="text-none text-medium-emphasis"
          @click="skipTask(task.id)"
        >Skip for now</v-btn>
        <v-btn
          v-else-if="task.state === 'skipped'"
          variant="text"
          size="small"
          class="text-none text-medium-emphasis"
          @click="unskipTask(task.id)"
        >Unskip</v-btn>
      </template>
    </MpChecklist>

    <MpConfirmDialog
      v-model="confirmSample"
      title="Use sample products?"
      :message="`They come with a theme, which replaces the pages and campaigns you made on ${emptyStore?.name ?? 'your store'}. Your search rules stay.`"
      confirm-label="Use sample products"
      @confirm="addSampleProducts"
    />

    <MpConfirmDialog
      v-model="confirmReset"
      title="Reset setup progress?"
      message="This clears every completed and skipped step and starts the guide over. This cannot be undone."
      confirm-label="Reset progress"
      danger
      @confirm="doReset"
    />
  </div>
</template>

<style scoped>
.gs-page {
  max-width: 880px;
  margin-inline: auto;
}
</style>
