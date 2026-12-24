<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MerchAddButton from '@/components/merchandising/MerchAddButton.vue'
import MerchLimitNote from '@/components/merchandising/MerchLimitNote.vue'
import { limitSentence } from '@/plg/merchandising'
import { useToast } from '@/composables/useToast'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { useMerchandisingStore, type MerchPromoScope, type PromoCard } from '@/stores/useMerchandising'
import { blankPromoItem, promoCardItems, promoFormError, type PromoCardItem } from '@/merchandising/promoCards'
import MerchNotUsedNote from './MerchNotUsedNote.vue'

const route = useRoute()
const store = useMerchandisingStore()
const toast = useToast()

// A tab of Default merchandising (Search's or Smart Collections'): everything scope-derived is computed.
// The host leaves the page's own header out and its "Add new rule" calls create().
const props = defineProps<{ embedded?: boolean; scope?: MerchPromoScope }>()
const scope = computed<MerchPromoScope>(() =>
  props.scope ?? (route.meta.merchScope === 'collections' ? 'collections' : 'search'),
)
const limit = computed(() => (scope.value === 'search' ? 'search_promos' as const : 'collection_promos' as const))
const scopeLabel = computed(() => (scope.value === 'collections' ? 'Smart collections' : 'Search results'))
const termsLabel = computed(() => (scope.value === 'collections' ? 'Collections' : 'Search terms'))
const termsHint = computed(() =>
  scope.value === 'collections'
    ? 'The collections whose pages show the cards.'
    : 'Searches that show the cards. Press Enter after each term.',
)

const cards = computed(() => store.promoCardList.filter((c) => c.scope === scope.value))

/* — Create / edit drawer — */
// A campaign is its title, where it shows (search terms or collections) and its cards, as in
// Findify's create promo campaign. The collections are picked from the store's own.
const drawer = ref(false)
const editingId = ref<string | null>(null)
const form = ref<{ title: string; terms: string[]; cards: PromoCardItem[] }>({ title: '', terms: [], cards: [] })
const formError = computed(() => promoFormError(form.value))
const { dirty: drawerDirty, confirmDiscard, requestClose, discard } = useDrawerGuard(drawer, () => form.value)

let itemSeq = 0
const newItem = (position: number) => blankPromoItem(`item${Date.now()}-${++itemSeq}`, position)

function openCreate() {
  editingId.value = null
  form.value = { title: '', terms: [], cards: [newItem(1)] }
  drawer.value = true
}

function openEdit(card: PromoCard) {
  editingId.value = card.id
  form.value = { title: card.title, terms: [...card.terms], cards: promoCardItems(card).map((c) => ({ ...c })) }
  drawer.value = true
}

const canAddItem = computed(() => store.promoRoom(scope.value, form.value.cards.length + 1, editingId.value ?? undefined))
function addItem() {
  const last = form.value.cards[form.value.cards.length - 1]
  form.value.cards.push(newItem((last?.position ?? 0) + 1))
}

function removeItem(id: string) {
  form.value.cards = form.value.cards.filter((c) => c.id !== id)
}

function save() {
  if (formError.value) return
  const payload = {
    title: form.value.title.trim(),
    terms: form.value.terms,
    cards: form.value.cards.map((c) => ({ ...c, label: c.label.trim(), imageUrl: c.imageUrl.trim(), linkUrl: c.linkUrl.trim() })),
  }
  if (editingId.value) {
    if (!store.savePromoCard(editingId.value, payload)) {
      toast.error(limitSentence(limit.value))
      return
    }
    toast.info('Promo card saved')
  } else {
    if (!store.createPromoCard({ scope: scope.value, ...payload })) {
      toast.error(limitSentence(limit.value))
      return
    }
    toast.info('Promo card created')
  }
  drawer.value = false
}

/* — Delete — */
const confirmDelete = ref(false)
const pendingDelete = ref<PromoCard | null>(null)

function askDelete(card: PromoCard) {
  pendingDelete.value = card
  confirmDelete.value = true
}

function doDelete() {
  if (!pendingDelete.value) return
  store.deletePromoCard(pendingDelete.value.id)
  pendingDelete.value = null
  toast.info('Promo card deleted')
}

defineExpose({ create: openCreate })
</script>

<template>
  <div class="d-flex flex-column gap-5" :class="embedded ? 'flex-grow-1' : 'h-100'">
    <MpPageHeader
      v-if="!embedded"
      title="Promo Cards"
      :subtitle="`Promotional cards injected into ${scopeLabel.toLowerCase()} for ${store.activeStore.domain}`"
    >
      <template #actions>
        <MerchAddButton :limit="limit" label="Create promo card" @click="openCreate" />
      </template>
    </MpPageHeader>

    <MerchNotUsedNote what="promo cards" />
    <MerchLimitNote :limit="limit" />

    <v-card v-if="cards.length === 0" flat border rounded="lg" class="flex-shrink-0 pa-6">
      <MpEmptyState
        emphasis="prominent"
        illustration="empty-content"
        title="No promo cards yet"
        :description="`Create a promo card to highlight promotions inside ${scopeLabel.toLowerCase()}.`"
        action-label="Create promo card"
        action-icon="plus"
        @action="openCreate"
      />
    </v-card>

    <div v-else class="promo-grid">
      <v-card v-for="card in cards" :key="card.id" flat border rounded="lg" class="promo-card">
        <v-img
          v-if="promoCardItems(card)[0]!.imageUrl"
          :src="promoCardItems(card)[0]!.imageUrl"
          :alt="promoCardItems(card)[0]!.label"
          :aspect-ratio="4 / 3"
          cover
        />
        <div v-else class="promo-card__art">
          <v-icon size="22" color="primary">tags</v-icon>
          <span class="text-caption font-weight-medium text-primary text-center px-3">{{ promoCardItems(card)[0]!.label }}</span>
        </div>
        <div class="pa-4">
          <div class="text-body-2 font-weight-bold text-truncate" :title="card.title">{{ card.title }}</div>
          <div class="text-caption text-medium-emphasis mt-1">
            {{ promoCardItems(card).length }} {{ promoCardItems(card).length === 1 ? 'card' : 'cards' }} · Updated {{ card.updatedAt }}
          </div>
          <!-- Card-row switch: `hide-details` is deliberate so the row stays one line tall. -->
          <div class="d-flex align-center mt-3">
            <v-switch
              :model-value="card.status === 'active'"
              color="success"
              density="compact"
              hide-details
              :aria-label="`Toggle ${card.title}`"
              @update:model-value="store.togglePromoCard(card.id)"
            />
            <span
              class="text-caption font-weight-medium ml-2"
              :class="card.status === 'active' ? 'text-success' : 'text-medium-emphasis'"
            >
              {{ card.status === 'active' ? 'Active' : 'Inactive' }}
            </span>
            <v-spacer />
            <v-btn
              icon="pencil"
              variant="text"
              size="x-small"
              class="text-medium-emphasis"
              :aria-label="`Edit ${card.title}`"
              @click="openEdit(card)"
            />
            <v-btn
              icon="trash-2"
              variant="text"
              size="x-small"
              class="text-medium-emphasis"
              :aria-label="`Delete ${card.title}`"
              @click="askDelete(card)"
            />
          </div>
        </div>
      </v-card>
    </div>

    <MpDrawerWrapper
      v-model="drawer"
      :title="editingId ? 'Edit promo card' : 'Create promo card'"
      :subtitle="`Shown in ${scopeLabel.toLowerCase()}`"
      size="lg"
      :guarded="drawerDirty"
      @close="requestClose"
    >
      <MpFormSection title="Campaign" />
      <MpFormGrid>
        <v-text-field
          v-model="form.title"
          label="Title *"
          placeholder="e.g. Sale: up to 40% off"
        />
      </MpFormGrid>

      <MpFormSection title="Where it shows" :description="termsHint" />
      <MpFormGrid>
        <v-autocomplete
          v-if="scope === 'collections'"
          v-model="form.terms"
          :label="termsLabel"
          :items="store.collectionNames"
          placeholder="Choose collections"
          no-data-text="This store has no collections yet"
          multiple
          chips
          closable-chips
        />
        <v-combobox
          v-else
          v-model="form.terms"
          :label="termsLabel"
          placeholder="e.g. sale"
          multiple
          chips
          closable-chips
        />
      </MpFormGrid>

      <MpFormSection title="Cards" description="Each card is an image with a link, placed among the results at its position." />
      <v-card
        v-for="(item, i) in form.cards"
        :key="item.id"
        flat
        border
        rounded="lg"
        class="mp-card-inset mp-card-inset--compact"
      >
        <div class="d-flex align-center justify-space-between mb-3">
          <h4 class="text-body-2 font-weight-bold mb-0">Card {{ i + 1 }}</h4>
          <v-btn
            icon="trash-2"
            variant="text"
            size="small"
            :disabled="form.cards.length === 1"
            :aria-label="`Remove card ${i + 1}`"
            @click="removeItem(item.id)"
          />
        </div>
        <MpFormGrid :cols="2">
          <v-text-field
            v-model="item.label"
            class="mp-form-grid__full"
            label="Image label *"
            placeholder="What the picture shows"
            hint="What the artwork shows, for screen readers"
            persistent-hint
          />
          <v-text-field v-model="item.imageUrl" label="Image URL" placeholder="https://…/promo.jpg" />
          <v-text-field v-model="item.linkUrl" label="Link" placeholder="/collections/sale" />
          <v-text-field
            v-model.number="item.position"
            label="Position *"
            type="number"
            min="1"
            hint="1 is the first place in the results"
            persistent-hint
          />
        </MpFormGrid>
      </v-card>
      <div>
        <v-btn variant="tonal" class="text-none" prepend-icon="plus" :disabled="!canAddItem" @click="addItem">Add promo card</v-btn>
        <p v-if="!canAddItem" class="text-caption text-medium-emphasis mt-2">{{ limitSentence(limit) }}</p>
      </div>

      <template #footerStart>
        <span v-if="formError" class="text-caption text-medium-emphasis">{{ formError }}</span>
      </template>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="requestClose">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!!formError" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDiscard"
      danger
      title="Discard this promo card?"
      message="You have unsaved changes. Closing now will discard them."
      confirm-label="Discard changes"
      @confirm="discard"
    />

    <MpConfirmDialog
      v-model="confirmDelete"
      title="Delete promo card?"
      :message="`“${pendingDelete?.title ?? ''}” will be removed from ${scopeLabel.toLowerCase()}. This can't be undone.`"
      confirm-label="Delete"
      danger
      @confirm="doDelete"
    />

  </div>
</template>

<style scoped>
.promo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}

.promo-card__art {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  aspect-ratio: 4 / 3;
  background: rgba(var(--v-theme-primary), 0.06);
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
</style>
