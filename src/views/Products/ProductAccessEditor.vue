<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WhoForChooser from '@/components/b2b/WhoForChooser.vue'
import { accessProblems, inRule, visibleTo } from '@/b2b/productAccess'
import type { AccessMode, AccessRule } from '@/b2b/productAccess'
import { blankWhoFor, keptAudience, waitingOnPlan, whoForOf, whoForPhrase } from '@/b2b/whoFor'
import type { WhoFor } from '@/b2b/whoFor'
import { useCommercePlan } from '@/composables/useCommercePlan'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { catalogFor } from '@/storefront/catalog'
import { useCommerceStore } from '@/stores/useCommerce'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'

// One access rule: which products, for whom, and which way round. The side says what it does in one sentence, and
// counts what each of the two then sees in the store.

const route = useRoute()
const router = useRouter()
const toast = useToast()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()
const commerce = useCommerceStore()
const accountId = computed(() => String(route.params.accountId))
const listRoute = computed(() => ({ name: 'ProductAccess', params: { accountId: accountId.value } }))

const stores = computed(() => salesChannels.channelsForAccount(accountId.value).filter(({ id }) => trade.settingsFor(id).enabled))
const saved = computed(() => trade.accessFor(String(route.params.channelId ?? '')).find(({ id }) => String(id) === route.params.ruleId))
const notFound = computed(() => !!route.params.ruleId && !saved.value)

const title = ref('')
const storeId = ref<string | null>(null)
const mode = ref<AccessMode>('private')
const productIds = ref<number[]>([])
const collections = ref<string[]>([])
const who = ref<WhoFor>(blankWhoFor())
const snapshot = ref('')
const asText = () => JSON.stringify([title.value, storeId.value, mode.value, productIds.value, collections.value, who.value])
function load() {
  const rule = saved.value
  title.value = rule?.title ?? ''
  storeId.value = rule ? String(route.params.channelId) : stores.value.length === 1 ? stores.value[0]!.id : null
  mode.value = rule?.mode ?? 'private'
  productIds.value = [...(rule?.productIds ?? [])]
  collections.value = [...(rule?.collections ?? [])]
  who.value = rule ? whoForOf(rule) : { ...blankWhoFor(), attribute: 'Customer Group' }
  snapshot.value = asText()
}
load()
watch(() => route.fullPath, load)

const store = computed(() => stores.value.find(({ id }) => id === storeId.value))
const products = computed(() => (store.value ? catalogFor(commerce.products, store.value.id, true) : []))
const names = computed(() => [...new Set(products.value.flatMap((product) => product.collections))].sort())
function changeStore(id: string | null) {
  storeId.value = id
  productIds.value = []
  collections.value = []
}

const audience = computed(() => keptAudience(who.value))
const { planName, customersByName } = useCommercePlan(accountId)
const waiting = computed(() => waitingOnPlan(audience.value, customersByName.value))
const chosen = computed(() => products.value.filter((product) => inRule({ productIds: productIds.value, collections: collections.value }, product)))
const nobody = computed(() => (who.value.everyone || (!audience.value.audienceValue && !audience.value.companies.length && !audience.value.customers.length) ? 'Choose who it is for. For everyone, no rule is needed.' : ''))
const tried = ref(false)
const problems = computed(() => (tried.value ? { ...accessProblems({ title: title.value, mode: mode.value, productIds: productIds.value, collections: collections.value }, nobody.value), ...(store.value ? {} : { store: 'Choose a store.' }) } : {}) as Partial<Record<'title' | 'products' | 'who' | 'store', string>>)

/* ── What it does ── */

const count = (n: number) => `${n} ${n === 1 ? 'product' : 'products'}`
const people = computed(() => whoForPhrase(audience.value))
const first = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const says = computed(() => (nobody.value ? [{ text: 'Nobody is chosen yet' }] : mode.value === 'private'
  ? [{ text: 'Only' }, { text: people.value, ink: true }, { text: 'will see' }, { text: count(chosen.value.length), ink: true }]
  : [{ text: first(people.value), ink: true }, { text: 'will see only' }, { text: count(chosen.value.length), ink: true }]))
/** The store's rules with this one switched on: what is left for a shopper nobody named. */
const others = computed(() => {
  const draft: AccessRule = { id: saved.value?.id ?? 0, title: title.value, mode: mode.value, productIds: productIds.value, collections: collections.value, status: 'Active', ...audience.value }
  return visibleTo(products.value, [...trade.accessFor(storeId.value ?? '').filter(({ id }) => id !== draft.id), draft], {}).length
})

/* ── Saving ── */

const page = ref<HTMLElement>()
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(computed(() => asText() !== snapshot.value), { title: 'Discard this rule?', message: 'Your changes haven’t been saved. Leaving now discards them.' })
async function save(status: AccessRule['status']) {
  tried.value = true
  if (Object.keys(problems.value).length || !store.value) {
    await nextTick()
    const field = page.value?.querySelector<HTMLElement>('.v-input--error input')
    if (field) field.focus()
    else page.value?.querySelector('#access-who')?.scrollIntoView({ block: 'center' })
    return
  }
  trade.saveAccess(store.value.id, { ...(saved.value && { id: saved.value.id }), title: title.value.trim(), mode: mode.value, productIds: productIds.value, collections: collections.value, status, ...audience.value })
  toast.success(status === 'Active' ? `${title.value.trim()} is on` : 'Saved as a draft. The store has not changed.')
  allowNextLeave()
  void router.push(listRoute.value)
}
</script>

<template>
  <MpErrorState v-if="notFound" emphasis="prominent" illustration="not-found" title="Access rule not found" description="It may have been deleted, or the link is incorrect." action-label="Back to Product access" action-icon="arrow-left" :heading-level="1" @action="router.push(listRoute)" />
  <div v-else ref="page" class="d-flex flex-column ga-5">
    <MpPageHeader eyebrow="Commerce · Product access" :title="saved?.title ?? 'New access rule'" :back-to="listRoute">
      <template v-if="saved" #title-append><MpStatusChip :status="saved.status" /></template>
      <template #actions>
        <v-btn variant="text" :to="listRoute">Cancel</v-btn>
        <v-btn variant="outlined" @click="save('Draft')">Save as draft</v-btn>
        <v-btn color="primary" variant="flat" @click="save('Active')">Save and switch on</v-btn>
      </template>
    </MpPageHeader>

    <div class="pa">
      <div class="pa__form">
        <v-card flat border rounded="lg" class="pa__card">
          <MpFormSection :heading-level="2" title="General" required />
          <MpFormGrid :cols="2">
            <v-text-field v-model="title" label="Name *" placeholder="Dealer range" hint="Only your team sees it." persistent-hint :error-messages="problems.title" />
            <v-select :model-value="storeId" :items="stores" item-title="name" item-value="id" label="Store *" :disabled="!!saved" :error-messages="problems.store" @update:model-value="changeStore" />
          </MpFormGrid>
        </v-card>

        <v-card id="access-who" flat border rounded="lg" class="pa__card">
          <MpFormSection :heading-level="2" title="Who it is for" required />
          <WhoForChooser v-model="who" :account-id="accountId" what="this" :store="storeId ?? ''" :everyone="false" :error="problems.who" />
        </v-card>

        <v-card flat border rounded="lg" class="pa__card">
          <MpFormSection :heading-level="2" title="What they see" required />
          <div class="pa__modes" role="group" aria-label="What they see">
            <MpOptionCard :selected="mode === 'private'" title="These, and nobody else does" description="Products for dealers only. They see the rest of the store too." icon="lock" @click="mode = 'private'" />
            <MpOptionCard :selected="mode === 'only'" title="These, and nothing else" description="A company that buys an agreed range. Other shoppers see no change." icon="list-checks" @click="mode = 'only'" />
          </div>
          <MpFormGrid>
            <v-autocomplete v-model="productIds" :items="products" item-title="name" item-value="id" label="Products" placeholder="Search by name" multiple chips closable-chips :disabled="!store" :hint="store ? undefined : 'Choose a store first.'" :persistent-hint="!store" :error-messages="problems.products" />
            <v-autocomplete v-model="collections" :items="names" label="Collections" placeholder="Every product in them, also new ones" multiple chips closable-chips :disabled="!store" />
          </MpFormGrid>
        </v-card>
      </div>

      <aside class="pa__side" aria-label="What it does">
        <v-card flat border rounded="lg" class="pa__card">
          <h2 class="pa__says"><template v-for="(part, index) in says" :key="index">{{ index ? ' ' : '' }}<span :class="{ 'is-ink': 'ink' in part && part.ink }">{{ part.text }}</span></template></h2>
          <p v-if="audience.audienceValue && audience.audienceAttribute !== 'Customer Group'" class="pa__note">The demo stores know a shopper’s customer group and name, not their contact lists or tags yet.</p>
          <p v-if="waiting !== 'no'" class="pa__note">{{ waiting === 'all' ? 'Nobody sees them' : 'The customers by name don’t see them' }} on {{ planName }}.</p>
          <template v-if="store">
            <dl class="mp-label-value mp-label-value--inline">
              <div><dt>They see</dt><dd>{{ mode === 'private' ? products.length : chosen.length }} of {{ products.length }}</dd></div>
              <div><dt>Other shoppers see</dt><dd>{{ others }} of {{ products.length }}</dd></div>
            </dl>
            <ul v-if="chosen.length" class="pa__products">
              <li v-for="product in chosen.slice(0, 5)" :key="product.id">
                <v-avatar rounded="lg" size="40" color="surface-variant"><v-img v-if="product.imageUrls?.[0]" :src="product.imageUrls[0]" alt="" cover /><v-icon v-else size="18">package</v-icon></v-avatar>
                <span>{{ product.name }}</span>
              </li>
            </ul>
            <p v-if="chosen.length > 5" class="pa__note">and {{ chosen.length - 5 }} more</p>
            <p class="pa__note">Somebody who may not see a product does not find it in lists or search. A link to it says “not found”.</p>
          </template>
          <p v-else class="pa__note">Choose a store to see its products.</p>
        </v-card>
      </aside>
    </div>
    <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
  </div>
</template>

<style scoped>
.pa {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-16);
}

.pa__form,
.pa__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
}

.pa__card {
  padding: var(--mp-component-card-padding);
}

.pa__side {
  position: sticky;
  top: var(--mp-space-16);
}

.pa__modes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-searchMinWidth)), 1fr));
  gap: var(--mp-space-12);
}

.pa__says {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  text-wrap: balance;
}


.pa__says .is-ink {
  color: var(--on-surface);
}

.pa__note {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.pa__products {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pa__products li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

@media (max-width: 960px) {
  .pa {
    grid-template-columns: minmax(0, 1fr);
  }

  .pa__side {
    position: static;
    order: -1;
  }
}
</style>
