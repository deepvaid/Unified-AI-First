<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useContentStore } from '@/stores/useContent'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpBuilderPreviewDialog from '@/components/MpBuilderPreviewDialog.vue'
import CampaignEmailPreview from '@/components/marketing/CampaignEmailPreview.vue'
import EmailContentBlock from '@/components/marketing/EmailContentBlock.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import LibraryImagePicker from '@/components/marketing/LibraryImagePicker.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { productPicture } from '@/utils/productPicture'
import { senderOf } from '@/marketing/sender'
import { MAX_EMAIL_PRODUCTS, newBlock, type EmailBlock, type EmailBlockType } from '@/marketing/emailBlocks'

const { name: storeName } = senderOf(useAccountsStore().activeAccount)
const route = useRoute()
const router = useRouter()
const content = useContentStore()

const accountId = computed(() => route.params.accountId as string)
const contentId = computed(() => Number(route.params.id))
const item = computed(() => content.items.find(i => i.id === contentId.value))
const backTo = computed(() => ({ name: 'EmailContent', params: { accountId: accountId.value } }))

const PALETTE: { type: EmailBlockType; label: string; icon: string }[] = [
  { type: 'title', label: 'Title', icon: 'heading' },
  { type: 'paragraph', label: 'Paragraph', icon: 'text' },
  { type: 'image', label: 'Image', icon: 'image' },
  { type: 'products', label: 'Products', icon: 'shopping-bag' },
  { type: 'button', label: 'Button', icon: 'square-mouse-pointer' },
  { type: 'list', label: 'List', icon: 'list' },
  { type: 'social', label: 'Social', icon: 'share-2' },
  { type: 'divider', label: 'Divider', icon: 'minus' },
  { type: 'spacer', label: 'Spacer', icon: 'move-vertical' },
  { type: 'html', label: 'HTML', icon: 'code' },
]

const DEVICES = [
  { value: 'desktop', icon: 'monitor', label: 'Desktop' },
  { value: 'mobile', icon: 'smartphone', label: 'Phone' },
]
const device = ref('desktop')

/** What a products block can show: everything the account has on sale, with its picture to pick it by. */
const commerce = useCommerceStore()
const { products: accountProducts } = useAccountRecords(accountId)
const productItems = computed(() => {
  const chosen = selected.value?.type === 'products' ? selected.value.items : []
  const listed = accountProducts.value
    .filter((p) => (p.publishStatus === 'Published' && !p.hiddenFromStorefront) || chosen.includes(String(p.id)))
    .map((p) => ({ value: String(p.id), title: p.name, picture: productPicture(p), price: `$${p.price}` }))
  // One deleted since keeps a name here, so it can be told apart and taken out. The email leaves it out by itself.
  return [...listed, ...chosen.filter((id) => !listed.some((p) => p.value === id)).map((id) => ({ value: id, title: 'Deleted product', picture: undefined, price: '' }))]
})

/** Once the row is full, only the products already in it can be pressed. */
function productRow(product: string | { value: string }) {
  // Vuetify hands over the bare id for a chip.
  const id = typeof product === 'string' ? product : product.value
  const chosen = selected.value?.items ?? []
  const there = chosen.filter((one) => commerce.products.some((p) => String(p.id) === one))
  return { disabled: there.length >= MAX_EMAIL_PRODUCTS && !chosen.includes(id) }
}

const ALIGN_ITEMS = [
  { value: 'left', icon: 'align-left', label: 'Align left' },
  { value: 'center', icon: 'align-center', label: 'Align center' },
  { value: 'right', icon: 'align-right', label: 'Align right' },
]

// A copy: what is typed is the content's own only once it is saved.
const copyOf = (saved: EmailBlock[] | undefined): EmailBlock[] => (saved ?? []).map(b => ({ ...b, items: [...b.items] }))
const blocks = ref<EmailBlock[]>(copyOf(item.value?.blocks))
const selectedId = ref<string | null>(blocks.value[0]?.id ?? null)
const selected = computed(() => blocks.value.find(b => b.id === selectedId.value) ?? null)

const name = ref(item.value?.name ?? '')
const typed = () => JSON.stringify([name.value.trim(), blocks.value])
const savedSnapshot = ref(typed())
// Deleted in another tab: there is nothing left to save it to.
const isDirty = computed(() => !!item.value && typed() !== savedSnapshot.value)
const {
  confirmLeave,
  allowNextLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, { beforeUnload: true })

// Saved in another tab: with nothing typed here, this one follows, so that its next save doesn't undo the other's.
watch([() => item.value?.blocks, () => item.value?.name], ([saved, savedName]) => {
  if (!saved || isDirty.value) return
  blocks.value = copyOf(saved)
  name.value = savedName ?? ''
  savedSnapshot.value = typed()
})

const toast = useToast()
const previewOpen = ref(false)

// ── Keyboard: a block is a Tab stop, Enter opens its settings, and its Move and Delete buttons follow it ──
const doc = ref<HTMLElement | null>(null)
const settings = ref<HTMLElement | null>(null)

async function openBlock(id: string) {
  selectedId.value = id
  await nextTick()
  // A divider has nothing to set: the focus stays on it.
  settings.value?.querySelector<HTMLElement>('textarea, input:not([tabindex="-1"]), [role="slider"], [aria-pressed]')?.focus()
}
/** When what had the focus has left the page: the block given, else the first way to add one. */
async function keepFocus(id: string | undefined) {
  await nextTick()
  if (document.activeElement && document.activeElement !== document.body) return
  doc.value?.querySelector<HTMLElement>(id ? `[data-block-id="${id}"]` : 'button')?.focus()
}

function addBlock(type: EmailBlockType) {
  const block = newBlock(type, blocks.value)
  const idx = selectedId.value ? blocks.value.findIndex(b => b.id === selectedId.value) : blocks.value.length - 1
  blocks.value.splice(idx + 1, 0, block)
  selectedId.value = block.id
  void keepFocus(block.id)
}
function removeBlock(id: string) {
  const idx = blocks.value.findIndex(b => b.id === id)
  if (idx === -1) return
  blocks.value.splice(idx, 1)
  const neighbour = blocks.value[Math.max(0, idx - 1)]?.id
  if (selectedId.value === id) selectedId.value = neighbour ?? null
  void keepFocus(neighbour)
}
async function move(id: string, dir: -1 | 1) {
  const idx = blocks.value.findIndex(b => b.id === id)
  const next = idx + dir
  if (idx === -1 || next < 0 || next >= blocks.value.length) return
  const [b] = blocks.value.splice(idx, 1)
  if (!b) return
  blocks.value.splice(next, 0, b)
  // The page moves the block's element, which takes the focus off the button that was pressed.
  const pressed = document.activeElement as HTMLElement | null
  await nextTick()
  // A block's buttons show only while it holds the focus, unless it is the selected one: the block first.
  pressed?.closest<HTMLElement>('.ece-block')?.focus()
  pressed?.focus()
}
const labelOf = (block: EmailBlock) => PALETTE.find(p => p.type === block.type)?.label
function listText(block: EmailBlock): string {
  return block.items.join('\n')
}
function setListText(block: EmailBlock, value: string) {
  block.items = value.split('\n')
}
function save() {
  content.rename(contentId.value, name.value)
  // Left empty, it keeps the name it had.
  name.value = item.value?.name ?? ''
  content.saveBlocks(contentId.value, blocks.value)
  savedSnapshot.value = typed()
  toast.success('Content saved')
}
function saveAndClose() {
  save()
  allowNextLeave()
  router.push(backTo.value)
}
</script>

<template>
  <div class="ece-root">
    <template v-if="item">
      <MpBuilderShell
        :back-to="backTo"
        back-label="Back to Email Content"
        :title="item.name"
        :left-width="240"
        :dirty="isDirty"
        persistence-mode="explicit"
      >
        <template #title>
          <!-- The name is an editable field, so the page heading is screen-reader only (W-18). -->
          <h1 class="d-sr-only">{{ item.name }}</h1>
          <!-- Toolbar chrome, not a form: compact and hide-details are deliberate here. -->
          <v-text-field
            v-model="name"
            density="compact"
            hide-details
            class="ece-name"
            aria-label="Content name"
            :placeholder="item.name"
          />
          <!-- On a tablet held upright the name takes this room. -->
          <span class="d-none d-md-inline text-caption text-medium-emphasis text-truncate">Block editor · {{ blocks.length }} blocks</span>
        </template>

        <template #toolbar-center>
          <MpSegmentedControl :model-value="device" :items="DEVICES" size="sm" ariaLabel="Screen the email is shown on" @update:model-value="(v) => { if (v) device = v }" />
        </template>

        <template #actions>
          <v-btn variant="text" class="text-none" prepend-icon="eye" @click="previewOpen = true">Preview</v-btn>
          <v-btn variant="outlined" class="text-none" prepend-icon="save" @click="save">Save</v-btn>
          <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" @click="saveAndClose">Save &amp; close</v-btn>
        </template>

        <template #left>
          <div class="pa-3">
            <h2 class="mp-section-title mb-3">Add a block</h2>
            <div class="ece-palette">
              <button v-for="p in PALETTE" :key="p.type" type="button" class="ece-palette__item" @click="addBlock(p.type)">
                <v-icon size="20">{{ p.icon }}</v-icon>
                {{ p.label }}
              </button>
            </div>
            <p class="text-caption text-medium-emphasis mt-3 mb-0">A new block goes under the one you have selected.</p>
          </div>
        </template>

        <div class="ece-canvas pa-6">
          <!-- The email is light whatever the app is set to: that is how it is read. -->
          <div ref="doc" class="ece-doc mp-force-light v-theme--maropostLight mx-auto" :class="`ece-doc--${device}`">
            <p class="ece-doc__fixed"><v-icon size="16" aria-hidden="true">send</v-icon>{{ storeName.toUpperCase() }}</p>
            <div v-if="!blocks.length" class="text-center py-12 px-6">
              <v-icon size="34" color="primary" class="mb-3">mail</v-icon>
              <div class="mp-section-title mb-1">Start with a block</div>
              <div class="text-body-2 text-medium-emphasis mb-4">Add a title, paragraph, or button from the Blocks panel.</div>
              <div class="d-flex justify-center ga-2 flex-wrap">
                <v-btn variant="tonal" class="text-none" size="small" @click="addBlock('title')">Title</v-btn>
                <v-btn variant="tonal" class="text-none" size="small" @click="addBlock('paragraph')">Paragraph</v-btn>
                <v-btn variant="tonal" class="text-none" size="small" @click="addBlock('button')">Button</v-btn>
              </div>
            </div>
            <div
              v-for="(block, i) in blocks"
              :key="block.id"
              :data-block-id="block.id"
              class="ece-block"
              :class="{ 'ece-block--selected': block.id === selectedId }"
              role="group"
              tabindex="0"
              :aria-label="`${labelOf(block)}, block ${i + 1} of ${blocks.length}`"
              :aria-current="block.id === selectedId ? 'true' : undefined"
              aria-describedby="ece-block-hint"
              @click="selectedId = block.id"
              @keydown.enter.self.prevent="openBlock(block.id)"
              @keydown.space.self.prevent="openBlock(block.id)"
            >
              <div class="ece-block__controls">
                <v-tooltip text="Move up" location="top">
                  <template #activator="{ props: tooltip }">
                    <v-btn v-bind="tooltip" size="x-small" variant="text" icon="chevron-up" aria-label="Move up" :disabled="i === 0" @click.stop="move(block.id, -1)" />
                  </template>
                </v-tooltip>
                <v-tooltip text="Move down" location="top">
                  <template #activator="{ props: tooltip }">
                    <v-btn v-bind="tooltip" size="x-small" variant="text" icon="chevron-down" aria-label="Move down" :disabled="i === blocks.length - 1" @click.stop="move(block.id, 1)" />
                  </template>
                </v-tooltip>
                <v-tooltip text="Delete block" location="top">
                  <template #activator="{ props: tooltip }">
                    <v-btn v-bind="tooltip" size="x-small" variant="text" icon="trash-2" color="error" aria-label="Delete block" @click.stop="removeBlock(block.id)" />
                  </template>
                </v-tooltip>
              </div>

              <EmailContentBlock :block="block" editable />
            </div>
            <p class="ece-doc__fixed ece-doc__fixed--foot">Your address and an unsubscribe link are added to every email.</p>
          </div>
          <span id="ece-block-hint" class="d-sr-only">Press Enter to edit this block</span>
        </div>

        <template #right>
          <div ref="settings" class="pa-4">
            <template v-if="selected">
              <MpFormGrid>
                <MpFormSection :title="`${selected.type} settings`" />

                <template v-if="selected.type === 'title' || selected.type === 'paragraph'">
                  <v-textarea v-model="selected.text" label="Text" auto-grow rows="3" />
                </template>
                <template v-else-if="selected.type === 'list'">
                  <v-textarea :model-value="selected ? listText(selected) : ''" @update:model-value="v => selected && setListText(selected, v)" label="Items (one per line)" auto-grow rows="3" />
                </template>
                <template v-else-if="selected.type === 'image'">
                  <MpFormField label="Picture">
                    <LibraryImagePicker :key="selected.id" v-model="selected.src" />
                  </MpFormField>
                  <v-text-field v-model="selected.alt" label="Alt text" hint="Read aloud, and shown when pictures are off." persistent-hint />
                </template>
                <template v-else-if="selected.type === 'products'">
                  <v-autocomplete
                    v-model="selected.items"
                    :items="productItems"
                    label="Products"
                    multiple
                    chips
                    closable-chips
                    :hint="`Up to ${MAX_EMAIL_PRODUCTS}, side by side. Names and prices follow your catalog.`"
                    persistent-hint
                    :item-props="productRow"
                  >
                    <template #item="{ props: row, item: choice }">
                      <v-list-item v-bind="row" :subtitle="choice.raw.price">
                        <template #prepend><v-avatar size="32" rounded="lg" class="me-3"><v-img v-if="choice.raw.picture" :src="choice.raw.picture" alt="" cover /></v-avatar></template>
                      </v-list-item>
                    </template>
                  </v-autocomplete>
                </template>
                <template v-else-if="selected.type === 'button'">
                  <v-text-field v-model="selected.label" label="Button label" />
                  <v-text-field v-model="selected.url" label="Link URL" />
                </template>
                <template v-else-if="selected.type === 'spacer'">
                  <v-slider v-model="selected.height" label="Height" :min="8" :max="96" :step="4" thumb-label />
                </template>
                <template v-else-if="selected.type === 'html'">
                  <v-textarea v-model="selected.text" label="HTML" auto-grow rows="5" class="ece-mono" />
                </template>
                <template v-else>
                  <div class="text-body-2 text-medium-emphasis">No content options for this block.</div>
                </template>

                <MpFormField v-if="['title', 'paragraph', 'button', 'social'].includes(selected.type)" label="Alignment">
                  <div>
                    <MpSegmentedControl
                      :model-value="selected.align"
                      :items="ALIGN_ITEMS"
                      size="sm"
                      ariaLabel="Alignment"
                      @update:model-value="(v: string | null) => { if (selected && v) selected.align = v as EmailBlock['align'] }"
                    />
                  </div>
                </MpFormField>

                <div>
                  <v-btn variant="text" color="error" prepend-icon="trash-2" class="text-none" @click="removeBlock(selected.id)">Delete block</v-btn>
                </div>
              </MpFormGrid>
            </template>
            <div v-else class="text-body-2 text-medium-emphasis pt-4">Select a block to edit it, or add one from the left.</div>
          </div>
        </template>
      </MpBuilderShell>

      <MpBuilderPreviewDialog v-model="previewOpen" :title="`Preview — ${name.trim() || item.name}`">
        <div class="mp-force-light v-theme--maropostLight">
          <CampaignEmailPreview :blocks="blocks" />
        </div>
      </MpBuilderPreviewDialog>

      <MpConfirmDialog
        v-model="confirmLeave"
        danger
        :title="leaveTitle"
        :message="leaveMessage"
        :confirm-label="leaveConfirmLabel"
        @confirm="discardAndLeave"
      />
    </template>

    <MpEmptyState
      v-else
      emphasis="prominent"
      illustration="not-found"
      title="Content not found"
      description="This email content doesn’t exist."
      action-label="Back to Email Content"
      action-icon="arrow-left"
      class="my-auto"
      @action="$router.push(backTo)"
    />
  </div>
</template>

<style scoped>
.ece-name {
  max-width: 280px;
}
/* Editor chrome (palette, canvas frame, block selection, floating controls) is on
   tokens; the rendered email inside .ece-doc is EmailContentBlock. */
.ece-palette {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mp-space-8);
}
.ece-palette__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-6);
  padding: var(--mp-space-14) var(--mp-space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-input-radius);
  background: var(--surface-primary);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
  cursor: pointer;
}
.ece-palette__item:hover {
  border-color: var(--border-strong);
  background: var(--surface-secondary);
}
.ece-palette__item:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
.ece-doc {
  max-width: 600px; /* canonical email width */
  width: 100%;
  background: var(--surface-primary);
  color: var(--on-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  padding: var(--mp-space-16);
}
.ece-doc--mobile {
  max-width: 375px;
}
/* What every email carries whatever its blocks say: the store's name above them, the small print below. */
.ece-doc__fixed {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-6);
  margin: 0;
  padding: var(--mp-space-8) 0 var(--mp-space-20);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: var(--mp-letterSpacing-wide);
}
.ece-doc__fixed--foot {
  margin-top: var(--mp-space-20);
  padding: var(--mp-space-16) 0 var(--mp-space-4);
  border-top: 1px solid var(--border-subtle);
  font-weight: var(--mp-fontWeight-regular);
  letter-spacing: normal;
  color: var(--on-surface-muted);
}
.ece-block {
  position: relative;
  padding: var(--mp-space-10) var(--mp-space-12);
  border: var(--mp-space-2) solid transparent;
  border-radius: var(--mp-radius-8);
  transition: border-color var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}
.ece-block:hover {
  border-color: var(--border-strong);
}
.ece-block:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
.ece-block--selected {
  border-color: var(--accent-default);
}
.ece-block__controls {
  position: absolute;
  z-index: 1;
  bottom: calc(100% + var(--mp-space-2));
  right: 0;
  display: none;
  background: var(--surface-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-8);
  padding: var(--mp-space-2);
}
.ece-block--selected .ece-block__controls {
  display: flex;
}
/* Only where there is a pointer: a tap would bring them up under the finger and press one (Delete). */
@media (hover: hover) {
  .ece-block:hover .ece-block__controls,
  .ece-block:focus-within .ece-block__controls {
    display: flex;
  }
}
/* A finger needs bigger buttons, and there they would cover the block's first line: they take a row of their own. */
@media (hover: none) {
  .ece-block--selected .ece-block__controls {
    position: static;
    width: fit-content;
    margin: 0 0 var(--mp-space-8) auto;
  }
  .ece-block__controls :deep(.v-btn) {
    width: var(--mp-component-control-height);
    height: var(--mp-component-control-height);
  }
}
:deep(.ece-mono textarea) {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-13);
}
</style>
