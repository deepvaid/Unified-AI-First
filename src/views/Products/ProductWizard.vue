<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  PRODUCT_CHANNELS,
  useCommerceStore,
  type Product,
  type ProductOption,
  type ProductVariant,
  type ProductDetail,
  type ProductDraftInput,
  type PublishStatus,
} from '@/stores/useCommerce'
import { useProductExtrasStore, INVENTORY_LOCATIONS } from '@/stores/useProductExtras'
import { useRetailStore } from '@/stores/useRetail'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import DvCatalogCta from '@/components/copilot/DvCatalogCta.vue'
import ProductMediaField from '@/components/products/ProductMediaField.vue'
import ProductShopPreview from '@/components/products/ProductShopPreview.vue'
import SwatchHexField from '@/components/products/SwatchHexField.vue'
import { isPlaceholderImage } from '@/components/products/productMedia'
import { guessSwatch } from '@/components/products/swatchGuess'
import { amountProblem, lowestPrice, sellNotes, totalStock, unitsProblem, variantProblem, withPrimaryCollection } from '@/storefront/catalog'
import { savedCounts } from '@/commerce/webOrderStock'
import { totalUnits } from '@/commerce/stocktake'
import { useStockApproval } from '@/composables/useStockApproval'
import { handleTakenBy, ownHandle, productHandle } from '@/storefront/handles'
import { buildVariants, newVariantMemory, numberVariants, optionKind, type OptionDisplay } from '@/storefront/variants'
import { useStoreThemesStore } from '@/stores/useStoreThemes'
import { usePlgStore } from '@/stores/usePlg'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useProductStores } from '@/composables/useProductStores'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useWizardSteps } from '@/composables/useWizardSteps'
import { useCatalogCopilotStore, type CatalogApplyPayload } from '@/stores/useCatalogCopilot'
import type { CatalogField } from '@/composables/catalogCopilotConfig'
import type { CatalogDraft, CatalogFieldKey, ProductSnapshot } from '@/composables/useCatalogGenerator'
import { fieldsToFill } from '@/davinci/draftFields'

const route = useRoute()
const router = useRouter()
const store = useCommerceStore()
const extras = useProductExtrasStore()
const catalog = useCatalogCopilotStore()

// ── Option sources (mock / store-backed) ───────────────────────────────
const MATERIALS = ['Cotton', 'Polyester', 'Leather', 'Wool', 'Metal', 'Plastic', 'Wood', 'Glass', 'Ceramic']
const TAGS = ['Featured', 'New', 'Sale', 'Seasonal', 'Clearance']
const COUNTRIES = ['United Kingdom', 'United States', 'China', 'India', 'Germany', 'Italy', 'France', 'Vietnam']
const taxCategoryOptions = computed(() => extras.taxCategories.map(c => c.name))

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})
const { own, products: accountProducts, brands, categories: accountCategories } = useAccountRecords(accountId)
// The same names the rest of the admin keeps stock under, so an edit never loses a count.
const LOCATIONS: readonly string[] = own.value ? useRetailStore().locationList.map(l => l.name) : INVENTORY_LOCATIONS

// Stores that sell their own products join the sales channels. Picking one puts
// the product in that store, in its currency and among its collections.
const productStores = useProductStores(accountId)
const salesChannelOptions = computed(() => [...(own.value ? [] : PRODUCT_CHANNELS), ...productStores.stores.value.map(s => s.name)])
const pickedStoreNames = computed(() => productStores.stores.value.filter(s => salesChannels.value.includes(s.name)).map(s => s.name))
const priceAffix = computed(() => productStores.affixFor(salesChannels.value))
const collectionOptions = computed(() => {
  const storeIds = productStores.channelIds(salesChannels.value)
  const offered = storeIds.length
    ? extras.collections.filter(c => c.salesChannels.some(id => storeIds.includes(id)))
    : extras.collections
  // What the product is already in stays selectable, whatever the list offers.
  return [...new Set([...offered.map(c => c.title), ...collections.value])]
})

const productsRoute = computed(() => ({ name: 'Products', params: { accountId: accountId.value } }))

const editingId = computed(() => {
  const raw = route.params.productId
  const value = Array.isArray(raw) ? raw[0] : raw
  return value ? Number(value) : null
})
const isEdit = computed(() => editingId.value !== null)
// An unknown product id used to open a blank 'Edit Product' wizard.
const notFound = computed(() => isEdit.value && !accountProducts.value.some(p => p.id === editingId.value))

const steps = ['Details', 'Organise', 'Variants']
const { step, maxStep, goTo: goStep, next, prev: prevStep, unlockAll } = useWizardSteps(steps.length, {
  canAdvance: (from) => from !== 1 || titleValid.value,
})
const confirmCancel = ref(false)

// ── Step 1 — Details ────────────────────────────────────────────────────
const title = ref('')
const sku = ref('')
const subtitle = ref('')
const description = ref('')
const hasVariants = ref(false)
/** The product's pictures, the first one leading. */
const images = ref<string[]>([])

// ── Step 1 — Search engine listing ──────────────────────────────────────
const seoTitle = ref('')
const seoMetaDescription = ref('')
const seoUrlHandle = ref('')
/** The product's address in its store as it will be saved: the handle typed, or the name and id without one. */
const address = computed(() => {
  const product = { id: editingId.value ?? store.nextProductId(), name: title.value.trim() }
  return { ...product, handle: ownHandle(seoUrlHandle.value, product) }
})
/** Empty until there is a name or a handle to make it from. */
const url = computed(() => (title.value.trim() || address.value.handle ? `/products/${productHandle(address.value)}` : ''))
const handleProblem = computed(() => {
  const other = handleTakenBy(store.products, address.value)
  return other ? `“${other.name}” already has this handle. Choose another.` : null
})
/** The snippet says it all until someone wants to change it, so its fields open on request, or when one needs attention. */
const seoOpen = ref(false)
watch(handleProblem, (problem) => { if (problem) seoOpen.value = true })
// Without a handle of its own, its address follows its name.
watch(title, (name, before) => {
  const id = editingId.value
  if (id !== null && seoUrlHandle.value === productHandle({ id, name: before.trim() })) seoUrlHandle.value = productHandle({ id, name: name.trim() })
})
// Social fields are edited on the product editor; kept here so this wizard never drops them.
const seoSocial = ref({ ogTitle: '', ogDescription: '' })
// Search engines truncate past these lengths; the counter turns red only through these rules.
const seoTitleRule = (v: string | null) => (v ?? '').length <= 60 || 'Search results show about 60 characters'
const seoMetaRule = (v: string | null) => (v ?? '').length <= 155 || 'Search results show about 155 characters'

// ── Step 2 — Organise ───────────────────────────────────────────────────
const taxCategory = ref('')
const material = ref('')
const brand = ref('')
const tag = ref('')
/** Every collection the product is in; the first one leads (breadcrumbs, Da Vinci). */
const collections = ref<string[]>([])
const categories = ref<string[]>([])
// A category Da Vinci filed the product under that the list doesn't have yet stays selectable.
const categoryOptions = computed(() => [...accountCategories.value, ...categories.value.filter(c => !accountCategories.value.includes(c))])
const width = ref('')
const length = ref('')
const height = ref('')
const weight = ref('')
const midCode = ref('')
const hsCode = ref('')
const countryOfOrigin = ref('')
const discountable = ref(true)
const salesChannels = ref<string[]>(['Online Store'])

// ── Step 3 — Variants ───────────────────────────────────────────────────
// A variant keeps its id for good, so carts and orders that name it still find it.
// A new one has a draft id below 0 until Save numbers it from the product's id
// (numberVariants in src/storefront/variants.ts).
let draftSeq = 0
function emptyStock(): Record<string, number> {
  return Object.fromEntries(LOCATIONS.map(l => [l, 0]))
}
function makeVariant(vtitle: string, seed?: Partial<ProductVariant>): ProductVariant {
  return {
    // Fields not edited here (compare-at price, weight, option values) come with the seed, so an edit never loses them.
    ...seed,
    id: seed?.id ?? --draftSeq,
    title: vtitle,
    sku: seed?.sku ?? '',
    manageInventory: seed?.manageInventory ?? true,
    allowBackorder: seed?.allowBackorder ?? false,
    costPrice: seed?.costPrice ?? '',
    price: seed?.price ?? '',
    stock: seed?.stock ? { ...emptyStock(), ...seed.stock } : emptyStock(),
  }
}

const options = ref<ProductOption[]>([{ name: '', values: [] }])
const generatedVariants = ref<ProductVariant[]>([])
const defaultVariant = ref<ProductVariant>(makeVariant('Default variant'))

function addOption() {
  options.value.push({ name: '', values: [] })
}

function removeOption(index: number) {
  options.value.splice(index, 1)
  regenerateVariants()
}

// How the product page offers an option's values: buttons with the value's name,
// or round colour swatches. An option shows as swatches once it has a colour per
// value, and a new option named Color or Colour starts out that way.
const DISPLAY_ITEMS = [{ value: 'buttons', label: 'Buttons' }, { value: 'swatches', label: 'Swatches' }]

function displayOf(option: ProductOption): OptionDisplay {
  return option.display ?? (Object.keys(option.swatches ?? {}).length ? 'swatches' : 'buttons')
}

/** Every value of a swatch option gets a colour, guessed from its name until the merchant picks one. */
function fillSwatches(option: ProductOption) {
  if (displayOf(option) !== 'swatches') return
  const missing = option.values.filter(value => !option.swatches?.[value])
  if (missing.length) option.swatches = { ...option.swatches, ...Object.fromEntries(missing.map(value => [value, guessSwatch(value)])) }
}

function setDisplay(option: ProductOption, display: string | null) {
  if (display !== 'buttons' && display !== 'swatches') return
  option.display = display
  fillSwatches(option)
}

function setOptionName(option: ProductOption, name: string | null) {
  option.name = name ?? ''
  // Only a new option, not one the merchant already chose a look for.
  if (!option.display && !Object.keys(option.swatches ?? {}).length && optionKind({ name: option.name }) === 'color') setDisplay(option, 'swatches')
}

function setOptionValues(option: ProductOption, values: unknown) {
  option.values = Array.isArray(values) ? values.map(String) : []
  fillSwatches(option)
}

function setSwatch(option: ProductOption, value: string, hex: string) {
  option.swatches = { ...option.swatches, [value]: hex }
}

/** Swatch fields whose text is not a colour ("<option index>|<value>"): saving refuses while any is. */
const badSwatches = ref<string[]>([])
function setSwatchInvalid(index: number, value: string, invalid: boolean) {
  const key = `${index}|${value}`
  const rest = badSwatches.value.filter((k) => k !== key)
  badSwatches.value = invalid ? [...rest, key] : rest
}
/** "Fix the colour for Black" after a save was refused over a swatch that is not a colour. */
const swatchProblem = computed(() => {
  if (!submitted.value || !badSwatches.value.length) return null
  const values = badSwatches.value.map((key) => key.slice(key.indexOf('|') + 1))
  return `Fix the colour for ${values.join(' and ')}: use a hex colour, like #C8B89A.`
})

// The swatch preview sits on the page colour of the store the product is in.
const themes = useStoreThemesStore()
const swatchBackground = computed(() => {
  const storeId = productStores.channelIds(salesChannels.value)[0]
  return storeId ? themes.publishedThemeFor(storeId)?.styles.background : undefined
})

/** One variant per combination of option values; a combination that was there before, even a while ago, keeps its variant. */
const variantMemory = newVariantMemory<ProductVariant>()
function regenerateVariants() {
  generatedVariants.value = buildVariants(options.value, generatedVariants.value, title => makeVariant(title), variantMemory)
}

watch(options, regenerateVariants, { deep: true })

const activeVariants = computed<ProductVariant[]>(() =>
  hasVariants.value ? generatedVariants.value : [defaultVariant.value],
)

// ── Validation / navigation ─────────────────────────────────────────────
const titleValid = computed(() => title.value.trim().length > 0)
const submitted = ref(false)

const stepHint = computed(() => (!titleValid.value ? 'Add a product title to continue' : undefined))

function nextStep() {
  submitted.value = true
  if (step.value === 1 && !titleValid.value) return
  submitted.value = false
  next()
}

// ── Persistence ─────────────────────────────────────────────────────────
/** The edited product's detail as loaded: what this form does not edit (its size chart, the vehicles it fits) is saved as it was. */
let loadedDetail: Partial<ProductDetail> = {}
/** The variant ids the edited product had when the form opened: a variant added now never takes the id of one removed now. */
let loadedVariantIds: number[] = []

/** An option as saved: its name, values, and how the storefront offers them (display, swatches). */
function copyOption(o: ProductOption): ProductOption {
  return { ...o, values: [...o.values], ...(o.swatches ? { swatches: { ...o.swatches } } : {}) }
}

/** The option as saved, without the colours of values it no longer has. */
function savedOption(o: ProductOption): ProductOption {
  const option = { ...copyOption(o), name: o.name.trim() }
  if (option.swatches && Object.keys(option.swatches).some(value => !option.values.includes(value))) {
    option.swatches = Object.fromEntries(Object.entries(option.swatches).filter(([value]) => option.values.includes(value)))
  }
  return option
}

function buildSeo(): ProductDetail['seo'] {
  const seo = {
    title: seoTitle.value.trim(),
    metaDescription: seoMetaDescription.value.trim(),
    urlHandle: seoUrlHandle.value.trim(),
    ...seoSocial.value,
  }
  return Object.values(seo).some(Boolean) ? seo : undefined
}

function buildDetail(): ProductDetail {
  return {
    ...loadedDetail,
    subtitle: subtitle.value.trim(),
    url: url.value,
    description: description.value.trim(),
    hasVariants: hasVariants.value,
    options: hasVariants.value ? options.value.filter(o => o.name.trim() && o.values.length).map(savedOption) : [],
    // A count left empty is 0.
    variantsList: activeVariants.value.map(v => ({ ...v, stock: Object.fromEntries(Object.entries(v.stock).map(([at, units]) => [at, Number(units) || 0])) })),
    taxCategory: taxCategory.value,
    material: material.value,
    brand: brand.value,
    tag: tag.value,
    collection: collections.value[0] ?? '',
    categories: [...categories.value],
    width: width.value,
    length: length.value,
    height: height.value,
    weight: weight.value,
    midCode: midCode.value,
    hsCode: hsCode.value,
    countryOfOrigin: countryOfOrigin.value,
    discountable: discountable.value,
    salesChannels: [...salesChannels.value],
    seo: buildSeo(),
  }
}

/** What each variant had in stock when the form opened, by its id. */
const openedStock = shallowRef(new Map<number, Record<string, number>>())

// Someone who cannot approve stock changes takes nothing off here either: the variants a product has
// keep their stock, their SKU and their tracking. A variant they add starts with what they type.
const { actor, mayApprove, whoApproves } = useStockApproval()
const stockLocked = (variant: ProductVariant) => !mayApprove.value && openedStock.value.has(variant.id)
const inStock = (stock: Record<string, number>) => Object.entries(stock).filter(([, units]) => units > 0).map(([at, units]) => `${units} at ${at}`).join(', ') || 'None'
/** A variant with units in it that this person's changes would drop, once they have tried to save. */
const droppedVariant = computed(() => {
  if (mayApprove.value || !submitted.value) return null
  const left = new Set(activeVariants.value.map(v => v.id))
  const gone = [...openedStock.value].find(([id, stock]) => !left.has(id) && Object.values(stock).some(units => units > 0))
  return gone ? `This would remove ${totalUnits(gone[1])} units of stock. Ask ${whoApproves.value} to change the options, or put them back.` : null
})

/** The variants with their counts as they are saved: one left alone keeps what orders placed meanwhile left of it (savedCounts). */
function withLiveStock(variants: ProductVariant[]): ProductVariant[] {
  const product = store.products.find(p => p.id === editingId.value)
  if (!product) return variants
  return variants.map((v) => {
    // A variant added here starts with exactly what was typed.
    const opened = openedStock.value.get(v.id)
    if (!opened) return v
    // The product editor keeps a product with no variants of its own, whose stock is the product's.
    const live = product.detail?.variantsList.length ? product.detail.variantsList.find(now => now.id === v.id)?.stock : store.productStock(product)
    // Over the stock there now, so units booked in somewhere else meanwhile stay. A count that is no longer kept cannot be seen, so it is not changed.
    return { ...v, stock: v.manageInventory ? { ...live, ...savedCounts(v.stock, opened, live) } : { ...opened, ...live } }
  })
}

/** The lowest variant price: what lists and storefront cards show for the product. */
function representativePrice(): string {
  return Number(lowestPrice({ publishStatus: 'Draft', price: '0', detail: { variantsList: activeVariants.value } })).toFixed(2)
}

/** A store product's crossed-out "was" price: that of the variant at the lowest price, as the stores seed it; none when it has none. */
function storeCompareAtPrice(): string {
  const price = representativePrice()
  return activeVariants.value.find(v => Number(v.price).toFixed(2) === price)?.compareAtPrice ?? ''
}

/** What a shopper would trip over if this were published now. Shown on the last step. */
const sellWarnings = computed(() => sellNotes(activeVariants.value))

// ── Beside the form: what shoppers will see, and what is still missing ──
const previewPrice = computed(() => {
  const prices = activeVariants.value.map((v) => Number.parseFloat(v.price)).filter((price) => price > 0)
  if (!prices.length) return ''
  const { prefix = '', suffix } = priceAffix.value
  const lowest = Math.min(...prices)
  return `${lowest < Math.max(...prices) ? 'From ' : ''}${prefix}${lowest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${suffix ? ` ${suffix}` : ''}`
})
/** Without a picture a demo store draws one, which is then what shoppers see. */
const previewImage = computed(() => images.value[0] ?? productStores.placeholdersFor(salesChannels.value, title.value)[0])
const previewOptions = computed(() => (hasVariants.value
  ? options.value.map((option) => ({ name: option.name, values: option.values, swatches: displayOf(option) === 'swatches' ? option.swatches : undefined }))
  : []))
const readiness = computed(() => [
  { label: 'Title', part: 'title', done: titleValid.value, step: 1 },
  { label: 'Picture', part: 'media', done: images.value.length > 0, step: 1 },
  { label: 'Description', part: 'description', done: !!description.value.trim(), step: 1 },
  { label: 'Search description', part: 'seo', done: !!seoMetaDescription.value.trim(), step: 1 },
  { label: 'Collection', part: 'collection', done: collections.value.length > 0, step: 2 },
  { label: 'Price', part: 'price', done: !!previewPrice.value, step: 3 },
])
const readyCount = computed(() => readiness.value.filter((item) => item.done).length)

/** To the field that fills a missing part, on whichever step it is. */
async function goToPart(item: { part: string; step: number }) {
  if (item.part === 'seo') seoOpen.value = true
  goStep(item.step)
  await nextTick()
  document.querySelector<HTMLElement>(`.pw-part--${item.part} :is(input:not([type=file]), textarea, button)`)?.focus()
}

function formSnapshot() {
  return JSON.stringify({
    title: title.value,
    sku: sku.value,
    detail: buildDetail(),
    collections: collections.value,
    images: images.value,
  })
}
const savedSnapshot = ref('')
const isDirty = computed(() => !!savedSnapshot.value && formSnapshot() !== savedSnapshot.value)
const {
  confirmLeave,
  allowNextLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Leave product wizard?',
  message: 'You have unsaved changes. Leaving now will discard them.',
})

/**
 * The input with every variant's id as saved: kept where it has one, numbered from
 * the product's id where new, past every id the product had when the form opened.
 */
function withVariantIds(input: ProductDraftInput, productId: number): ProductDraftInput {
  if (!input.detail) return input
  return { ...input, detail: { ...input.detail, variantsList: numberVariants(input.detail.variantsList, productId, loadedVariantIds) } }
}

function save(publishStatus: PublishStatus) {
  submitted.value = true
  if (!titleValid.value) {
    step.value = 1
    return
  }
  if (handleProblem.value) {
    step.value = 1
    void nextTick(() => document.querySelector<HTMLInputElement>('.pw-handle input')?.focus())
    return
  }
  // A price, cost or count below 0 is never saved.
  if (activeVariants.value.some(variantProblem)) {
    step.value = 3
    void nextTick(() => document.querySelector<HTMLInputElement>('.pw-amounts .v-input--error input')?.focus())
    return
  }
  if (droppedVariant.value) {
    step.value = 3
    void nextTick(() => document.querySelector('.pw-dropped')?.scrollIntoView({ block: 'center' }))
    return
  }
  // A swatch typed as something that is not a colour is never saved over in silence.
  if (badSwatches.value.length) {
    step.value = 3
    void nextTick(() => document.querySelector<HTMLInputElement>('.shf[data-invalid] input')?.focus())
    return
  }
  const built = buildDetail()
  const detail = { ...built, variantsList: withLiveStock(built.variantsList) }
  const channelIds = productStores.channelIds(salesChannels.value)
  const edited = store.products.find(p => p.id === editingId.value)
  const input: ProductDraftInput = {
    name: title.value.trim(),
    sku: sku.value.trim(),
    category: categories.value[0] ?? 'Uncategorised',
    vendor: brand.value || '—',
    price: representativePrice(),
    inventory: totalStock(detail.variantsList),
    variants: activeVariants.value.length,
    // A kit with stock of its own keeps its parts, which are not edited here.
    type: edited?.type ?? 'product',
    components: edited?.components,
    publishStatus,
    detail,
    collections: [...collections.value],
    channelIds,
    handle: address.value.handle,
    // A store product never goes out without a picture: it gets a drawn pack until one is added.
    imageUrls: images.value.length ? [...images.value] : productStores.placeholdersFor(salesChannels.value, title.value.trim()),
    // A store shows this price crossed out, so it is never made up for a store product.
    ...(channelIds.length ? { compareAtPrice: storeCompareAtPrice() } : {}),
  }
  allowNextLeave()
  if (isEdit.value && editingId.value !== null) {
    const saved = withVariantIds(input, editingId.value)
    store.saveProductForm(editingId.value, saved, actor.value)
    trackSave(publishStatus, editingId.value)
    router.push({ ...productsRoute.value, query: { flash: 'product-updated', product: String(editingId.value) } })
  } else {
    const created = store.createProduct(input)
    // New variants are numbered from the product's id, which exists only now.
    store.updateProductDraft(created.id, withVariantIds(input, created.id))
    trackSave(publishStatus, created.id)
    catalog.finishDraft()
    router.push({ ...productsRoute.value, query: { flash: publishStatus === 'Draft' ? 'product-draft' : 'product-published', product: String(created.id) } })
  }
}

// ── Da Vinci Catalog Co-Pilot ───────────────────────────────────────────
// Apply hydrates this form's in-memory state only. Nothing is saved until the
// merchant clicks Save as Draft or Publish, and Da Vinci never picks the status.

/** Set once a Da Vinci draft has been applied to this form. */
const daVinciApplied = ref<{ at: number; mode: CatalogApplyPayload['mode']; field?: CatalogApplyPayload['field'] } | null>(null)
const daVinciNotice = ref(false)
/** The status this product had when the wizard opened (edit mode). */
const loadedStatus = ref<PublishStatus | null>(null)

const daVinciNoticeTitle = computed(() => {
  const applied = daVinciApplied.value
  if (applied?.mode === 'create') return 'Da Vinci filled in this form'
  if (applied?.field === 'categories') return 'Da Vinci filled in the categories'
  return applied?.field === 'seo' ? 'Da Vinci drafted the search listing' : 'Da Vinci drafted the description'
})

function buildSnapshot(): ProductSnapshot {
  return {
    name: title.value.trim(),
    subtitle: subtitle.value ?? '',
    sku: sku.value ?? '',
    description: description.value ?? '',
    brand: brand.value ?? '',
    tag: tag.value ?? '',
    categories: [...categories.value],
    collection: collections.value[0] ?? '',
    options: hasVariants.value
      ? options.value.filter(o => o.name.trim() && o.values.length).map(o => ({ name: o.name, values: [...o.values] }))
      : [],
    seo: { title: seoTitle.value, metaDescription: seoMetaDescription.value, urlHandle: seoUrlHandle.value },
  }
}

function generateField(field: CatalogField) {
  const productId = editingId.value ?? undefined
  catalog.ctaClicked('field', field, productId)
  catalog.openField({ field, read: buildSnapshot, productId, productName: title.value.trim() || undefined })
}

/** What Da Vinci last put in this form, for a product drafted whole. */
let wrote: CatalogDraft | null = null
/** And the product it was for. */
let wroteFor: string | undefined

/** The drafted fields as the form holds them now. */
function drafted(): CatalogDraft {
  const { name, ...held } = buildSnapshot()
  const prices = new Set(hasVariants.value ? generatedVariants.value.map((v) => v.price) : [defaultVariant.value.price])
  return {
    title: name,
    subtitle: held.subtitle,
    sku: held.sku,
    handle: seoUrlHandle.value,
    description: held.description,
    brand: held.brand,
    tag: held.tag,
    categories: held.categories,
    collection: held.collection || undefined,
    options: held.options.length ? held.options : undefined,
    price: prices.size === 1 ? [...prices][0] : 'several',
    seoTitle: seoTitle.value,
    seoMetaDescription: seoMetaDescription.value,
  }
}

/** Another product's draft leaves these blank: they were the last one's. */
function clearDrafted(keys: CatalogFieldKey[]) {
  for (const key of keys) {
    if (key === 'brand') brand.value = ''
    if (key === 'tag') tag.value = ''
    if (key === 'categories') categories.value = []
    if (key === 'collection') collections.value = collections.value.filter((c) => c !== wrote?.collection)
    if (key === 'price') {
      defaultVariant.value.price = ''
      generatedVariants.value.forEach((v) => { v.price = '' })
    }
    if (key === 'options') {
      hasVariants.value = false
      options.value = []
      regenerateVariants()
    }
  }
}

function hydrateFromDraft(payload: CatalogApplyPayload) {
  const whole = payload.mode === 'create'
  const sameProduct = !!wrote && (payload.product ? payload.product === wroteFor : payload.fields.title === wrote.title)
  const held = drafted()
  const fill = whole ? fieldsToFill(payload.fields, wrote, held, sameProduct) : { set: payload.fields, clear: [] }
  const otherProduct = whole && !!wrote && !sameProduct
  clearDrafted(fill.clear)
  const f = fill.set
  if (f.title !== undefined) title.value = f.title
  if (f.subtitle !== undefined) subtitle.value = f.subtitle
  if (f.sku !== undefined) {
    sku.value = f.sku
    defaultVariant.value.sku = f.sku
  }
  if (f.handle !== undefined) {
    seoUrlHandle.value = f.handle
    // Another product has it (the same draft applied twice): this one goes by its name and id.
    if (handleProblem.value) seoUrlHandle.value = ''
  }
  if (f.description !== undefined) description.value = f.description
  if (f.brand !== undefined) brand.value = f.brand
  if (f.tag !== undefined) tag.value = f.tag
  // Da Vinci only ever adds to what is filed: one chosen since the draft was made stays. Another product starts clean.
  if (f.categories !== undefined) categories.value = whole && !sameProduct ? [...f.categories] : [...new Set([...categories.value, ...f.categories])]
  if (f.collection !== undefined) collections.value = withPrimaryCollection(collections.value, f.collection)
  if (f.seoTitle !== undefined) seoTitle.value = f.seoTitle
  if (f.seoMetaDescription !== undefined) seoMetaDescription.value = f.seoMetaDescription
  if (f.seoTitle !== undefined || f.seoMetaDescription !== undefined) seoOpen.value = true
  if (f.options?.length) {
    // Options first, regenerate now, then price the rows. The deep options watcher
    // runs after this and keeps every row whose title still matches its values.
    hasVariants.value = true
    options.value = f.options.map(o => ({ name: o.name, values: [...o.values] }))
    regenerateVariants()
    for (const variant of generatedVariants.value) {
      if (f.price !== undefined) variant.price = f.price
      // A size added after the price was changed by hand: at that price, not without one.
      else if (!variant.price && held.price && held.price !== 'several') variant.price = held.price
      if (f.sku !== undefined && (!variant.sku || otherProduct)) variant.sku = `${f.sku}-${variant.title.replace(/[^A-Za-z0-9]+/g, '-').toUpperCase()}`
    }
  } else if (f.price !== undefined) {
    if (hasVariants.value) generatedVariants.value.forEach(v => { v.price = f.price! })
    else defaultVariant.value.price = f.price
  }
  if (payload.mode === 'create') {
    unlockAll()
    goStep(1)
  }
  if (whole) {
    wrote = { ...payload.fields }
    wroteFor = payload.product
  }
  daVinciApplied.value = { at: payload.appliedAt, mode: payload.mode, field: payload.field }
  daVinciNotice.value = true
  catalog.confirmApplied(payload)
}

/** Takes a draft applied for this page — on arrival, or while the page is open. */
function takeDaVinciApply() {
  const payload = catalog.takePendingApply()
  if (payload) hydrateFromDraft(payload)
}

// Post flush: after any reload of the form. Both routes share this component, so
// a route change without a remount must be able to take the payload too.
watch([() => catalog.pendingApply, () => route.fullPath], takeDaVinciApply, { flush: 'post' })

function trackSave(publishStatus: PublishStatus, productId: number) {
  const applied = daVinciApplied.value
  if (!isEdit.value) {
    catalog.track('Product Created', {
      product_id: productId,
      created_via: applied?.mode === 'create' ? 'davinci' : 'manual',
      davinci_applied: !!applied,
    })
  }
  if (publishStatus === 'Published' && loadedStatus.value !== 'Published') {
    catalog.track('Product Published', {
      product_id: productId,
      published_via: applied ? 'davinci_assisted' : 'manual',
      time_since_apply_ms: applied ? Date.now() - applied.at : null,
    })
  }
}

function discardProduct() {
  allowNextLeave()
  router.push(productsRoute.value)
}

// ── Load for edit ───────────────────────────────────────────────────────
/** The one variant of a product that has none of its own: its SKU, price and stock are the product's. */
function productVariant(product: Product) {
  return makeVariant('Default variant', { sku: product.sku, price: product.price, stock: store.productStock(product) })
}

/**
 * Da Vinci changes a price while this page is open beside the chat: a row whose price was not edited here takes it over,
 * so Save never brings the old one back.
 */
const storedPrices = () => {
  const product = store.products.find(p => p.id === editingId.value)
  return product ? { own: product.price, variants: Object.fromEntries((product.detail?.variantsList ?? []).map(v => [String(v.id), v.price])) } : null
}
watch(() => JSON.stringify(storedPrices()), (now, before) => {
  const [next, last] = [now, before].map(text => JSON.parse(text) as ReturnType<typeof storedPrices>)
  if (!next || !last) return
  const isSaved = savedSnapshot.value === formSnapshot()
  for (const row of [...generatedVariants.value, defaultVariant.value]) {
    const price = (of: typeof next) => of.variants[String(row.id)] ?? (row === defaultVariant.value ? of.own : undefined)
    if (price(next) !== undefined && row.price === price(last)) row.price = price(next)!
  }
  if (isSaved) savedSnapshot.value = formSnapshot()
})

onMounted(() => {
  if (isEdit.value) {
    const product = store.products.find(p => p.id === editingId.value)
    if (product) {
      loadedStatus.value = product.publishStatus
      title.value = product.name
      sku.value = product.sku
      collections.value = [...product.collections]
      images.value = (product.imageUrls ?? []).filter(url => !isPlaceholderImage(url))
      seoUrlHandle.value = productHandle(product)
      const d = product.detail
      if (d) {
        loadedDetail = d
        loadedVariantIds = d.variantsList.map(v => v.id)
        subtitle.value = d.subtitle
        description.value = d.description
        hasVariants.value = d.hasVariants
        options.value = d.options.length ? d.options.map(copyOption) : [{ name: '', values: [] }]
        taxCategory.value = d.taxCategory
        material.value = d.material
        brand.value = d.brand
        tag.value = d.tag
        categories.value = [...d.categories]
        width.value = d.width
        length.value = d.length
        height.value = d.height
        weight.value = d.weight
        midCode.value = d.midCode
        hsCode.value = d.hsCode
        countryOfOrigin.value = d.countryOfOrigin
        discountable.value = d.discountable
        salesChannels.value = [...d.salesChannels]
        if (d.seo) {
          seoTitle.value = d.seo.title
          seoMetaDescription.value = d.seo.metaDescription
          seoSocial.value = { ogTitle: d.seo.ogTitle, ogDescription: d.seo.ogDescription }
        }
        if (d.hasVariants) {
          // Built here rather than by the options watcher, so the form starts out unchanged.
          // An id kept twice stays with the first variant that has it; the other is numbered again on Save.
          const ids = d.variantsList.map(v => v.id)
          generatedVariants.value = d.variantsList.map((v, i) => makeVariant(v.title, ids.indexOf(v.id) === i ? v : { ...v, id: undefined }))
          regenerateVariants()
        } else {
          defaultVariant.value = d.variantsList[0] ? makeVariant(d.variantsList[0].title, d.variantsList[0]) : productVariant(product)
        }
      } else {
        // Legacy seed product without a stored wizard detail — derive sensible defaults.
        brand.value = brands.value.includes(product.vendor) ? product.vendor : ''
        categories.value = accountCategories.value.includes(product.category) ? [product.category] : []
        defaultVariant.value = productVariant(product)
      }
      // Variants switched on with none added yet: the stock is still the product's own.
      const opened = activeVariants.value.length ? activeVariants.value : [productVariant(product)]
      openedStock.value = new Map(opened.map(v => [v.id, { ...v.stock }]))
      unlockAll()
    }
  } else {
    // Opened from a store ("Add product"): the product starts in that store.
    // An account someone signed up for sells in its own store, so a product starts there.
    const preset = productStores.stores.value.find(s => s.id === route.query.store) ?? (usePlgStore().signedUp(accountId.value) ? productStores.stores.value[0] : undefined)
    if (preset) salesChannels.value = [preset.name]
  }
  savedSnapshot.value = formSnapshot()
  // After the snapshot, so an applied draft counts as unsaved (Cancel and leave prompt).
  takeDaVinciApply()
  if (catalog.ctaVisible) catalog.ctaViewed('field')
})
</script>

<template>
  <div v-if="notFound" class="pa-10">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="Product not found"
      description="This product may have been deleted, or the link is incorrect."
      action-label="Back to Products"
      action-icon="arrow-left"
      @action="router.push(productsRoute)"
    />
  </div>
  <MpWizardShell
    v-else
    :title="isEdit ? 'Edit Product' : 'New Product'"
    :steps="steps"
    :current="step"
    :max-step="maxStep"
    :back-to="productsRoute"
    measure="lg"
    :hint="stepHint"
    @select="goStep"
    @back="prevStep"
  >
    <template #actions>
      <v-btn variant="text" class="text-none text-medium-emphasis" @click="isDirty ? (confirmCancel = true) : discardProduct()">Cancel</v-btn>
    </template>

    <div class="pw">
    <div class="pw-layout">
    <div class="d-flex flex-column ga-5 min-width-0">
        <MpAlert
          v-if="daVinciNotice"
          tone="info"
          icon="sparkles"
          :title="daVinciNoticeTitle"
          dismissible
          @dismiss="daVinciNotice = false"
        >
          {{ daVinciApplied?.mode === 'create' ? 'Review each step, then' : 'Review it, then' }}
          Save as Draft or Publish. Nothing is saved until you do.
        </MpAlert>

        <!-- Step 1 — Details -->
        <template v-if="step === 1">
          <MpWizardStepCard title="General Information" description="Give this product a title and describe it for shoppers.">
            <MpFormGrid :cols="2">
              <v-text-field
                v-model="title"
                label="Product Title *"
                class="mp-form-grid__full pw-part--title"
                :error="submitted && !titleValid"
                :error-messages="submitted && !titleValid ? ['Title is required'] : []"
              />
              <v-text-field v-model="subtitle" label="Subtitle" />
              <v-text-field v-model="sku" label="SKU" placeholder="Auto-generated if blank" :class="{ 'mp-field-readonly': isEdit && !mayApprove }" :readonly="isEdit && !mayApprove" />
              <!-- The field action sits in the label row, not on a row of its own. -->
              <div class="mp-form-grid__full pw-field-action">
                <v-textarea v-model="description" class="pw-part--description" label="Description" rows="4" auto-grow />
                <DvCatalogCta
                  v-if="catalog.ctaVisible"
                  label="Generate with Da Vinci"
                  variant="link"
                  class="pw-field-action__cta"
                  :disabled="!catalog.canInvoke"
                  @click="generateField('description')"
                />
              </div>
            </MpFormGrid>
          </MpWizardStepCard>

          <MpWizardStepCard title="Media" description="Add images that show off this product." :heading-level="3">
            <ProductMediaField v-model="images" class="pw-part--media" />
          </MpWizardStepCard>

          <MpWizardStepCard title="Search engine listing" description="How this product appears in search results and shared links." :heading-level="3">
            <template #title-append>
              <DvCatalogCta
                v-if="catalog.ctaVisible"
                label="Generate with Da Vinci"
                variant="link"
                class="ml-auto"
                :disabled="!catalog.canInvoke"
                @click="generateField('seo')"
              />
            </template>
            <div class="d-flex flex-column ga-4">
              <div class="pw-seo">
                <div class="pw-seo__url">{{ url || '/products/product-handle' }}</div>
                <div class="pw-seo__title">{{ seoTitle || title || 'Product title' }}</div>
                <div class="pw-seo__desc">{{ seoMetaDescription || 'Add a meta description to control this snippet.' }}</div>
              </div>
              <v-btn variant="text" size="small" color="primary" class="text-none align-self-start px-0" :append-icon="seoOpen ? 'chevron-up' : 'chevron-down'" :aria-expanded="seoOpen" aria-controls="pw-seo-fields" @click="seoOpen = !seoOpen">{{ seoOpen ? 'Done' : 'Edit search listing' }}</v-btn>
              <MpFormGrid v-show="seoOpen" id="pw-seo-fields" :cols="2">
                <v-text-field v-model="seoTitle" label="SEO title" counter="60" :rules="[seoTitleRule]" class="mp-form-grid__full" />
                <v-textarea v-model="seoMetaDescription" label="Meta description" rows="3" counter="155" :rules="[seoMetaRule]" class="mp-form-grid__full pw-part--seo" />
                <v-text-field v-model="seoUrlHandle" label="URL handle" prefix="/products/" :error-messages="handleProblem ?? undefined" class="mp-form-grid__full pw-handle" />
              </MpFormGrid>
            </div>
          </MpWizardStepCard>

          <v-card variant="flat" border rounded="lg" class="pa-6">
            <v-switch
              v-model="hasVariants"
              label="Yes, this is a product with variants"
              hint="When unchecked we create a default variant for you."
              persistent-hint
            />
          </v-card>
        </template>

        <!-- Step 2 — Organise -->
        <template v-else-if="step === 2">
          <MpWizardStepCard title="Organise" description="Classify this product so it's easy to find and merchandise.">
            <MpFormGrid :cols="2">
              <v-select v-model="taxCategory" :items="taxCategoryOptions" label="Tax Category" :clearable="!!taxCategory" />
              <v-select v-model="material" :items="MATERIALS" label="Material" :clearable="!!material" />
              <v-combobox v-model="brand" :items="brands" label="Brand" :clearable="!!brand" />
              <v-combobox v-model="tag" :items="TAGS" label="Tag" :clearable="!!tag" />
              <v-select v-model="collections" class="pw-part--collection" :items="collectionOptions" label="Collections" multiple chips closable-chips />
              <div class="pw-field-action">
                <!-- An account someone signed up for has only the categories its products brought, so a new one can be typed. -->
                <v-combobox v-if="own" v-model="categories" :items="categoryOptions" label="Categories" multiple chips closable-chips />
                <v-select v-else v-model="categories" :items="categoryOptions" label="Categories" multiple chips closable-chips />
                <DvCatalogCta
                  v-if="catalog.ctaVisible"
                  label="Suggest with Da Vinci"
                  variant="link"
                  class="pw-field-action__cta"
                  :disabled="!catalog.canInvoke"
                  @click="generateField('categories')"
                />
              </div>
            </MpFormGrid>
          </MpWizardStepCard>

          <MpWizardStepCard title="Attributes" :heading-level="3">
            <MpFormGrid :cols="2">
              <v-text-field v-model="width" label="Width" suffix="cm" type="number" />
              <v-text-field v-model="length" label="Length" suffix="cm" type="number" />
              <v-text-field v-model="height" label="Height" suffix="cm" type="number" />
              <v-text-field v-model="weight" label="Weight" suffix="kg" type="number" />
              <v-text-field v-model="midCode" label="MID Code" />
              <v-text-field v-model="hsCode" label="HS Code" />
              <v-select v-model="countryOfOrigin" :items="COUNTRIES" label="Country of Origin" :clearable="!!countryOfOrigin" class="mp-form-grid__full" />
            </MpFormGrid>
          </MpWizardStepCard>

          <v-card variant="flat" border rounded="lg" class="pa-6">
            <MpFormGrid :cols="2">
              <v-switch
                v-model="discountable"
                label="Discountable"
                hint="Allow discounts and promotions on this product."
                persistent-hint
              />
              <v-select
                v-model="salesChannels"
                :items="salesChannelOptions"
                label="Sales Channels"
                multiple
                chips
                closable-chips
                :hint="pickedStoreNames.length ? `Shoppers will find this product in ${pickedStoreNames.join(' and ')}.` : undefined"
                persistent-hint
              />
            </MpFormGrid>
          </v-card>
        </template>

        <!-- Step 3 — Variants -->
        <template v-else>
          <MpAlert v-if="droppedVariant" tone="error" class="pw-dropped">{{ droppedVariant }}</MpAlert>
          <MpAlert v-if="isEdit && !mayApprove" tone="info" live="off">To change stock, save this product and use Adjust stock in Inventory. {{ whoApproves }} can change a SKU or stop tracking.</MpAlert>
          <MpAlert v-if="sellWarnings.length" tone="warning" title="Before you publish">
            {{ sellWarnings.join(' ') }}
          </MpAlert>

          <!-- With variants: options builder -->
          <template v-if="hasVariants">
            <MpWizardStepCard title="Options" description="Add an option name (e.g. Size) and its values. Variants are generated automatically.">
              <template #title-append>
                <v-btn variant="text" color="primary" size="small" class="text-none ml-auto" prepend-icon="plus" @click="addOption">Add option</v-btn>
              </template>
              <MpFormGrid>
                <MpAlert v-if="swatchProblem" tone="error">{{ swatchProblem }}</MpAlert>
                <MpFormGrid v-for="(opt, i) in options" :key="i" class="pw-option">
                  <div class="mp-form-grid__trailing">
                    <MpFormGrid :cols="2">
                      <v-text-field :model-value="opt.name" label="Option name" placeholder="Size" @update:model-value="setOptionName(opt, $event)" />
                      <v-combobox
                        :model-value="opt.values"
                        label="Values"
                        hint="Type a value and press Enter"
                        persistent-hint
                        multiple
                        chips
                        closable-chips
                        @update:model-value="setOptionValues(opt, $event)"
                      />
                    </MpFormGrid>
                    <v-tooltip text="Remove option" location="top">
                      <template #activator="{ props: tip }">
                        <v-btn v-bind="tip" icon="trash-2" variant="text" size="small" class="text-medium-emphasis" aria-label="Remove option" :disabled="options.length === 1" @click="removeOption(i)" />
                      </template>
                    </v-tooltip>
                  </div>
                  <MpFormField
                    label="Show as"
                    :hint="displayOf(opt) === 'swatches' ? 'Shoppers pick from round colour swatches on the product page.' : 'Shoppers pick from buttons with each value\'s name.'"
                  >
                    <MpSegmentedControl
                      :model-value="displayOf(opt)"
                      :items="DISPLAY_ITEMS"
                      size="sm"
                      :ariaLabel="`Show ${opt.name.trim() || 'this option'} as`"
                      class="align-self-start"
                      @update:model-value="setDisplay(opt, $event)"
                    />
                  </MpFormField>
                  <MpFormGrid v-if="displayOf(opt) === 'swatches' && opt.values.length" :cols="2">
                    <SwatchHexField
                      v-for="value in opt.values"
                      :key="value"
                      :label="value"
                      :model-value="opt.swatches?.[value] ?? ''"
                      :background="swatchBackground"
                      @update:model-value="setSwatch(opt, value, $event)"
                      @update:invalid="setSwatchInvalid(i, value, $event)"
                    />
                  </MpFormGrid>
                </MpFormGrid>
              </MpFormGrid>
            </MpWizardStepCard>

            <MpWizardStepCard title="Variants" :heading-level="3">
              <template #title-append>
                <span class="text-body-2 text-medium-emphasis">({{ generatedVariants.length }})</span>
              </template>
              <div v-if="!generatedVariants.length" class="text-body-2 text-medium-emphasis py-4">Add at least one option with values above to generate variants.</div>
              <MpFormGrid v-else>
                <div v-for="variant in generatedVariants" :key="variant.id" class="pw-variant pw-amounts">
                  <MpFormGrid :cols="2">
                    <MpFormSection :title="variant.title" />
                    <v-text-field v-model="variant.sku" label="SKU" placeholder="Auto-generated if blank" class="mp-form-grid__full" :class="{ 'mp-field-readonly': stockLocked(variant) }" :readonly="stockLocked(variant)" />
                    <v-text-field v-model="variant.costPrice" label="Cost Price" v-bind="priceAffix" type="number" min="0" :error-messages="amountProblem(variant.costPrice, 'cost') ?? undefined" />
                    <v-text-field v-model="variant.price" class="pw-part--price" label="Price" v-bind="priceAffix" type="number" min="0" :error-messages="amountProblem(variant.price, 'price') ?? undefined" />
                    <v-switch v-model="variant.manageInventory" label="Manage Inventory" :disabled="stockLocked(variant)" />
                    <v-switch v-model="variant.allowBackorder" label="Allow Backorder" />
                    <div v-if="stockLocked(variant)" class="mp-form-grid__full text-body-2">In stock: {{ inStock(variant.stock) }}</div>
                    <template v-else-if="variant.manageInventory">
                      <v-text-field
                        v-for="loc in Object.keys(variant.stock)"
                        :key="loc"
                        v-model.number="variant.stock[loc]"
                        :label="`In Stock — ${loc}`"
                        type="number"
                        min="0"
                        :error-messages="unitsProblem(variant.stock[loc]) ?? undefined"
                      />
                    </template>
                  </MpFormGrid>
                </div>
              </MpFormGrid>
            </MpWizardStepCard>
          </template>

          <!-- Without variants: default variant -->
          <MpWizardStepCard v-else title="Default Variant" description="This product has no variants, so pricing and stock are set on a single default variant. To sell it in sizes or colors, turn on variants at the end of Details.">
            <MpFormGrid :cols="2" class="pw-amounts">
              <v-text-field v-model="defaultVariant.sku" label="SKU" class="mp-form-grid__full" :class="{ 'mp-field-readonly': stockLocked(defaultVariant) }" :readonly="stockLocked(defaultVariant)" />
              <v-text-field v-model="defaultVariant.costPrice" label="Cost Price" v-bind="priceAffix" type="number" min="0" :error-messages="amountProblem(defaultVariant.costPrice, 'cost') ?? undefined" />
              <v-text-field v-model="defaultVariant.price" class="pw-part--price" label="Price" v-bind="priceAffix" type="number" min="0" :error-messages="amountProblem(defaultVariant.price, 'price') ?? undefined" />
              <v-switch v-model="defaultVariant.manageInventory" label="Manage Inventory" :disabled="stockLocked(defaultVariant)" />
              <v-switch v-model="defaultVariant.allowBackorder" label="Allow Backorder" />
              <div v-if="stockLocked(defaultVariant)" class="mp-form-grid__full text-body-2">In stock: {{ inStock(defaultVariant.stock) }}</div>
              <template v-else-if="defaultVariant.manageInventory">
                <v-text-field
                  v-for="loc in Object.keys(defaultVariant.stock)"
                  :key="loc"
                  v-model.number="defaultVariant.stock[loc]"
                  :label="`In Stock — ${loc}`"
                  type="number"
                  min="0"
                  :error-messages="unitsProblem(defaultVariant.stock[loc]) ?? undefined"
                />
              </template>
            </MpFormGrid>
          </MpWizardStepCard>
        </template>
    </div>

    <aside class="pw-aside" aria-label="Product preview">
      <ProductShopPreview
        :title="title.trim()"
        :subtitle="subtitle"
        :description="description"
        :image="previewImage"
        :price="previewPrice"
        :options="previewOptions"
        :store-name="pickedStoreNames[0]"
      />
      <div class="pw-ready">
        <v-progress-circular :model-value="(readyCount / readiness.length) * 100" color="success" size="40" width="4" :aria-label="`${readyCount} of ${readiness.length} parts ready`"><v-icon v-if="readyCount === readiness.length" size="16">check</v-icon><span v-else>{{ readyCount }}</span></v-progress-circular>
        <div class="min-width-0">
          <h2 class="mp-section-title">{{ readyCount === readiness.length ? 'Ready for shoppers' : 'Still to add' }}</h2>
          <div v-if="readyCount < readiness.length" class="pw-ready__missing">
            <v-chip v-for="item in readiness.filter((part) => !part.done)" :key="item.label" size="small" variant="tonal" role="button" :disabled="item.step !== step && !titleValid" :aria-label="`Add the ${item.label.toLowerCase()}, in ${steps[item.step - 1]}`" @click="goToPart(item)">{{ item.label }}</v-chip>
          </div>
        </div>
      </div>
    </aside>
    </div>
    </div>

    <template #footerStart>
      <div class="d-flex align-center gap-2">
        <v-btn variant="text" class="text-none" @click="isDirty ? (confirmCancel = true) : discardProduct()">Cancel</v-btn>
        <v-btn v-if="step > 1" variant="text" class="text-none" prepend-icon="arrow-left" @click="prevStep">Back</v-btn>
      </div>
    </template>
    <template #footer>
      <v-btn variant="outlined" class="text-none" :disabled="!titleValid" @click="save('Draft')">Save as Draft</v-btn>
      <v-btn v-if="step < 3" color="primary" variant="flat" class="text-none" append-icon="arrow-right" :disabled="step === 1 && !titleValid" @click="nextStep">Continue</v-btn>
      <v-btn v-else color="primary" variant="flat" class="text-none" prepend-icon="check" :disabled="!titleValid" @click="save('Published')">Publish</v-btn>
    </template>
  </MpWizardShell>

  <MpConfirmDialog
    v-model="confirmCancel"
    title="Discard this product?"
    message="Your changes won't be saved. This can't be undone."
    confirm-label="Discard"
    danger
    @confirm="discardProduct"
  />
  <MpConfirmDialog
    v-model="confirmLeave"
    danger
    :title="leaveTitle"
    :message="leaveMessage"
    :confirm-label="leaveConfirmLabel"
    @confirm="discardAndLeave"
  />
</template>

<style scoped lang="scss">
/* The form and what it makes, side by side once the page itself (not the window) has the room. */
.pw {
  container-type: inline-size;
}

.pw-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--mp-space-24);
  align-items: start;
}

.pw-aside {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-20);
  min-width: 0;
}

@container (min-width: #{$mp-layout-previewSplitWidth}) {
  .pw-layout {
    grid-template-columns: minmax(0, 1fr) var(--mp-layout-previewPanelWidth);
  }

  .pw-aside {
    position: sticky;
    top: 0;
  }
}

.pw-ready {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-12);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
}

.pw-ready__missing {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6);
  margin-top: var(--mp-space-8);
}

.pw-field-action {
  position: relative;
  /* The label-row CTA collapses to its mark by this field's width. */
  container-type: inline-size;
}

.pw-field-action__cta {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 1;
}

.pw-variant,
.pw-option {
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  padding: var(--mp-space-16);
}

.pw-seo {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
  padding: var(--mp-space-16);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-10);
}

.pw-seo__url {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-12);
  color: rgb(var(--v-theme-on-surface-variant));
  overflow-wrap: anywhere;
}

.pw-seo__title {
  font-size: var(--mp-fontSize-16);
  color: rgb(var(--v-theme-primary));
}

.pw-seo__desc {
  font-size: var(--mp-fontSize-13);
  color: rgb(var(--v-theme-on-surface-variant));
}
</style>
