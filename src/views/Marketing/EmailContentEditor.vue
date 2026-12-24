<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useContentStore } from '@/stores/useContent'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpBuilderPreviewDialog from '@/components/MpBuilderPreviewDialog.vue'
import EmailContentBlock from '@/components/marketing/EmailContentBlock.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { newBlock, type EmailBlock, type EmailBlockType } from '@/marketing/emailBlocks'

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
  { type: 'list', label: 'List', icon: 'list' },
  { type: 'image', label: 'Image', icon: 'image' },
  { type: 'button', label: 'Button', icon: 'square-mouse-pointer' },
  { type: 'divider', label: 'Divider', icon: 'minus' },
  { type: 'spacer', label: 'Spacer', icon: 'move-vertical' },
  { type: 'social', label: 'Social', icon: 'share-2' },
  { type: 'html', label: 'HTML', icon: 'code' },
]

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

        <template #actions>
          <v-btn variant="text" class="text-none" prepend-icon="eye" @click="previewOpen = true">Preview</v-btn>
          <v-btn variant="outlined" class="text-none" prepend-icon="save" @click="save">Save</v-btn>
          <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" @click="saveAndClose">Save &amp; close</v-btn>
        </template>

        <template #left>
          <div class="pa-3">
            <div class="mp-meta-label text-medium-emphasis mb-2 px-1">Blocks</div>
            <button
              v-for="p in PALETTE"
              :key="p.type"
              type="button"
              class="ece-palette__item d-flex align-center ga-2"
              @click="addBlock(p.type)"
            >
              <v-icon size="18">{{ p.icon }}</v-icon>
              <span class="text-body-2">{{ p.label }}</span>
              <v-icon size="16" class="ece-palette__add ml-auto">plus</v-icon>
            </button>
          </div>
        </template>

        <div class="ece-canvas pa-6">
          <div ref="doc" class="ece-doc mx-auto">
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

              <EmailContentBlock :block="block" />
            </div>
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
                  <v-text-field v-model="selected.alt" label="Alt text" />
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
        <div class="ece-doc">
          <EmailContentBlock
            v-for="block in blocks"
            :key="block.id"
            :block="block"
            :class="{ 'pa-2': block.type === 'button' || block.type === 'social' }"
          />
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
.ece-palette__item {
  width: 100%;
  padding: var(--mp-space-8) var(--mp-space-10);
  border-radius: var(--mp-component-nav-itemRadius);
  color: var(--on-surface);
  cursor: pointer;
  transition: background var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}
.ece-palette__item:hover {
  background: var(--surface-secondary);
}
.ece-palette__item:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}
.ece-palette__add {
  color: var(--on-surface-muted);
  opacity: 0;
  transition: opacity var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}
.ece-palette__item:hover .ece-palette__add,
.ece-palette__item:focus-visible .ece-palette__add {
  opacity: 1;
}
@media (hover: none) {
  .ece-palette__add { opacity: 1; }
}
.ece-doc {
  max-width: 600px; /* canonical email width */
  width: 100%;
  background: var(--surface-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  padding: var(--mp-space-16);
  min-height: 400px;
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
  background: var(--accent-soft);
}
.ece-block__controls {
  position: absolute;
  top: calc(-1 * var(--mp-space-14));
  right: var(--mp-space-8);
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
