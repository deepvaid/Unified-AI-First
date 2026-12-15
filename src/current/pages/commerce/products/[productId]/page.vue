<script setup lang="ts">
// Product editor — live /commerce/:accountId/products/:productId (docs/current-app/specs/product-editor.md).
// The newer layout, one scrolling page with no tabs: the eyebrow, the product's name, Cancel and Save
// (both back to the Products list; nothing is stored), then two columns. Main: General Information,
// Media, Variants, Inventory with its stock table, SEO Settings, Custom Fields. Side: Product Status,
// Sales channels & templates, Attributes, Pricing, Organise. The pencils open the live dialogs; what
// Attributes and Organise save shows on their rows for this visit.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpTagChip from '@/components/MpTagChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import CustomFieldsDialog from './CustomFieldsDialog.vue'
import EditAttributesDialog from './EditAttributesDialog.vue'
import EditOrganisationDialog from './EditOrganisationDialog.vue'
import EditSalesChannelsDialog from './EditSalesChannelsDialog.vue'
import ImagesDialog from './ImagesDialog.vue'
import { NO_ATTRIBUTES, SALES_CHANNELS, STORE_NAME, productFor, type AttributeValues, type OrganisationValues } from './data'

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/products`)
const product = productFor(String(route.params.productId))

const form = reactive({
  title: product.title,
  sku: product.sku,
  subtitle: '',
  description: '',
  discountable: false,
  variants: false,
  ean: '',
  upc: '',
  barcode: '',
  manageInventory: true,
  allowBackorders: false,
  seoTitle: '',
  metaDescription: '',
  handle: product.handle,
  ogTitle: '',
  ogDescription: '',
  status: product.status,
  costPrice: product.costPrice,
  price: product.price,
})
const images = ref(product.images)
const attributes = ref<AttributeValues>({ ...NO_ATTRIBUTES })
const organisation = ref<OrganisationValues>({
  taxCategory: null,
  material: '',
  brand: null,
  tags: '',
  collection: null,
  category: null,
})

const open = reactive({ salesChannels: false, attributes: false, organisation: false, customFields: false, images: false })

/** The Attributes card's rows, in the card's order (the dialog's differs, as live). */
const attributeRows = computed(() => [
  { label: 'Height', value: attributes.value.height },
  { label: 'Width', value: attributes.value.width },
  { label: 'Length', value: attributes.value.length },
  { label: 'Weight', value: attributes.value.weight || 'Missing weight may affect checkout rates.' },
  { label: 'MID Code', value: attributes.value.midCode },
  { label: 'HS Code', value: attributes.value.hsCode },
  { label: 'Country of Origin', value: attributes.value.country ?? '' },
])
const organiseRows = computed(() => [
  { label: 'Tax Category', value: organisation.value.taxCategory ?? '' },
  { label: 'Material', value: organisation.value.material },
  { label: 'Brand', value: organisation.value.brand ?? '' },
  { label: 'Tags', value: organisation.value.tags },
  { label: 'Collections', value: organisation.value.collection ?? '' },
  { label: 'Categories', value: organisation.value.category ?? '' },
])

const STATUS_ITEMS = ['Published', 'Draft']
const stockHeaders = [
  { title: 'Location', key: 'location', sortable: false },
  { title: 'Quantity', key: 'quantity', sortable: false },
]
</script>

<template>
  <CurPage :title="product.title" eyebrow="Products · Product Details">
    <template #actions>
      <v-btn variant="text" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <div class="cur-product">
      <div class="cur-product__column">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="General Information" description="To start selling, all you need is a name and a price." />
          <MpFormGrid :cols="2">
            <v-text-field v-model="form.title" label="Title *" />
            <v-text-field v-model="form.sku" label="SKU" />
            <v-text-field v-model="form.subtitle" label="Subtitle" class="mp-form-grid__full" />
            <MpRichTextArea v-model="form.description" label="Description" class="mp-form-grid__full" />
            <v-switch
              v-model="form.discountable"
              label="Discountable"
              hint="When unchecked, promotions will not apply to this product. Staff can still apply manual discounts with no limit."
              persistent-hint
              class="mp-form-grid__full"
            />
          </MpFormGrid>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <!-- flex-nowrap: the long note wraps under the title and Edit stays at the top right, as live. -->
          <MpSectionHeader
            title="Media"
            description="Please note the suggested file size is upto 20MB and the expected extensions are: PNG, JPG, GIF, JPEG, WEBP."
            class="flex-nowrap"
          >
            <template #actions>
              <v-btn variant="outlined" prepend-icon="pencil" @click="open.images = true">Edit</v-btn>
            </template>
          </MpSectionHeader>
        </v-card>

        <section>
          <MpSectionHeader title="Variants" />
          <v-card flat border rounded="lg" class="mp-card-inset">
            <v-switch
              v-model="form.variants"
              label="Yes, this is a product with variants"
              hint="When unchecked, we will create a default variant for you"
              persistent-hint
            />
          </v-card>
        </section>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Inventory" />
          <MpFormGrid :cols="2">
            <v-text-field v-model="form.ean" label="EAN (Barcode)" />
            <v-text-field v-model="form.upc" label="UPC (Barcode)" />
            <v-text-field v-model="form.barcode" label="Barcode" />
            <v-switch
              v-model="form.manageInventory"
              label="Manage inventory"
              hint="When checked Maropost Commerce Cloud will regulate inventory when orders, returns and manual reservations are made."
              persistent-hint
              class="mp-form-grid__full"
            />
            <v-switch
              v-model="form.allowBackorders"
              label="Allow backorders"
              hint="When checked the product will be available for purchase despite the product being sold out"
              persistent-hint
              class="mp-form-grid__full"
            />
            <div class="mp-form-grid__full">
              <MpSectionHeader title="Stock" :heading-level="3">
                <template #actions>
                  <!-- Live's menu was not opened: the button keeps its look and opens nothing. -->
                  <v-btn icon="ellipsis-vertical" variant="text" aria-label="Stock actions" />
                </template>
              </MpSectionHeader>
              <CurTable :headers="stockHeaders" :items="product.stock" hide-default-footer />
            </div>
          </MpFormGrid>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="SEO Settings" />
          <MpFormGrid>
            <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
              <div class="text-body-2">{{ STORE_NAME }}</div>
              <div class="text-caption text-medium-emphasis">Storefront-Product-URL/{{ form.handle }}</div>
              <div class="text-body-1 font-weight-medium text-primary">{{ form.seoTitle || form.title }}</div>
            </v-card>
            <v-text-field v-model="form.seoTitle" label="Title" />
            <v-text-field v-model="form.metaDescription" label="Meta Description" />
            <v-text-field v-model="form.handle" label="URL handle" prefix="/" />
            <v-text-field v-model="form.ogTitle" label="OG Title" />
            <v-text-field v-model="form.ogDescription" label="OG Description" />
          </MpFormGrid>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Custom Fields" description="Edit to add more custom fields to this product" class="flex-nowrap">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit custom fields" @click="open.customFields = true" />
            </template>
          </MpSectionHeader>
        </v-card>
      </div>

      <div class="cur-product__column">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Product Status" />
          <!-- Live's select has no label of its own and no message line. -->
          <v-select v-model="form.status" :items="STATUS_ITEMS" aria-label="Product Status" hide-details />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Sales channels & templates">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit sales channels" @click="open.salesChannels = true" />
            </template>
          </MpSectionHeader>
          <MpListRow v-for="channel in SALES_CHANNELS" :key="channel.id">
            <template #lead>
              <!-- What the chevron and the eye show was not captured: both keep their look and do nothing. -->
              <v-btn icon="chevron-right" variant="text" size="small" :aria-label="`Show ${channel.name} details`" />
              <v-icon icon="store" color="primary" size="small" />
            </template>
            <template #title>
              <span class="d-inline-flex align-center ga-2">{{ channel.name }}<MpTagChip :name="channel.code" color="sky" size="sm" /></span>
            </template>
            <template #trailing>
              <v-btn icon="eye" variant="text" size="small" :aria-label="`Preview ${channel.name}`" />
            </template>
          </MpListRow>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Attributes" icon="info">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit attributes" @click="open.attributes = true" />
            </template>
          </MpSectionHeader>
          <MpListRow v-for="row in attributeRows" :key="row.label" :title="row.label" :meta="row.value" variant="divided" />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Pricing" />
          <MpFormGrid>
            <v-text-field v-model="form.costPrice" label="Cost Price" append-inner-icon="info" />
            <v-text-field v-model="form.price" label="Price AUD" />
          </MpFormGrid>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Organise">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit organisation" @click="open.organisation = true" />
            </template>
          </MpSectionHeader>
          <MpListRow v-for="row in organiseRows" :key="row.label" :title="row.label" :meta="row.value" variant="divided" />
        </v-card>
      </div>
    </div>

    <EditSalesChannelsDialog v-model="open.salesChannels" />
    <EditAttributesDialog v-model="open.attributes" v-model:values="attributes" />
    <EditOrganisationDialog v-model="open.organisation" v-model:values="organisation" />
    <CustomFieldsDialog v-model="open.customFields" />
    <ImagesDialog v-model="open.images" v-model:images="images" />
  </CurPage>
</template>

<style scoped lang="scss">
.cur-product {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-24);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .cur-product {
    grid-template-columns: minmax(0, 1fr);
  }
}

.cur-product__column {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}
</style>
