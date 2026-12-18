<script setup lang="ts">
// The Journey Templates wizard's second step, "Setup for <Template> Journey" (September record,
// docs/rebuild/new-journey/AUDIT.md §2): Pre-Requisites, From Name and From Email Address, the
// template's trigger, Set Up Filter (Lapsed Buyer), Set Up Content with one content per email, and
// Set Up Do Not Mail List (Email Re-Engagement); Back and Finish. Finish waits for every required
// field, then hands the configured template to the visit's editor.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { cur } from '../../../../../paths'
import { defaultValues, TILE, type JourneyGraph } from '../../[journeyId]/builder/data'
import { FLOWS, typeOf } from '../flows'
import {
  BRANDS, CATEGORIES, CONTENTS, CONTENT_MESSAGE, DNM_BRANDS, FROM_EMAIL_HINT, FROM_NAME_HINT, LISTS, ORDER_STATUS_TIP,
  PREREQUISITES, PRODUCTS, RULES, SEGMENTS, SOURCES, STORES, TEMPLATE_SETUP, contentIntro,
} from './data'

const props = defineProps<{
  /** The template's key in TEMPLATE_SETUP. */
  slug: string
}>()

const emit = defineEmits<{ back: []; finish: [graph: JourneyGraph] }>()

const route = useRoute()
const accountId = String(route.params.accountId)
const sendingDomainsPath = cur(`/accounts/${accountId}/settings/sending-domains`)
const feedsPath = cur(`/accounts/${accountId}/product_recommendations/product_feeds`)

const setup = computed(() => TEMPLATE_SETUP[props.slug]!)

const valid = ref<boolean | null>(null)
const form = reactive({
  fromName: '',
  fromEmail: '',
  lists: [] as string[],
  store: null as string | null,
  segment: null as string | null,
  filterSegment: null as string | null,
  productMode: 'product',
  products: [] as string[],
  allProducts: false,
  orderStatusOn: false,
  orderStatus: '',
  source: null as string | null,
  brands: [] as string[],
  categories: [] as string[],
  contents: [] as (string | null)[],
  dnm: 'general',
  dnmBrand: 'All Brands' as string | null,
})

// Reuse the preview topology, including repeated Email 5 nodes and labelled split branches.
function finish() {
  if (!valid.value) return
  const flow = FLOWS[props.slug]!
  const ids = new Map(flow.steps.map((s, i) => [s.id, i + 1]))
  const steps = flow.steps.map(({ id, name, col, row }) => {
    const type = typeOf(name)
    const values = defaultValues(type)
    switch (type) {
      case 'Send Email':
        values.name = name
        values.fromName = form.fromName
        values.fromEmail = form.fromEmail
        values.content = form.contents[Number(name.split(' ')[1]) - 1] ?? ''
        break
      case 'New Subscription': values.list = form.lists[0] ?? ''; break
      case 'Abandoned Cart': values.store = form.store ?? ''; break
      case 'Segment Event': values.segments = form.segment ?? ''; break
      case 'Product Purchased':
        Object.assign(values, {
          productMode: form.productMode, products: [...form.products], allProducts: form.allProducts,
          orderStatus: form.orderStatusOn ? form.orderStatus : '', source: form.source ?? '',
          categories: [...form.categories], brands: [...form.brands],
        })
        break
      case 'Delay':
        values.days = name.includes('day') ? parseInt(name) : 0
        values.minutes = name.includes('min') ? parseInt(name) : 0
        break
      case 'Yes/No': values.segment = form.filterSegment ?? ''; break
      case '% Split': values.split = parseInt(flow.links.find(l => l.from === id)!.label!); break
      case 'Add to Do Not Mail':
        values.generalDnm = form.dnm === 'general'
        values.brand = form.dnmBrand ?? ''
        break
    }
    return { id: ids.get(id)!, name, type, values, x: TILE * (1 + col * 2.5), y: TILE * (1 + row * 1.5) }
  })
  const connections = flow.links.map(({ from, to, label }) => ({ from: ids.get(from)!, to: ids.get(to)!, label }))
  emit('finish', { steps, connections })
}
</script>

<template>
  <v-form v-model="valid" class="cur-template-setup" @submit.prevent>
    <section>
      <MpSectionHeader title="Pre-Requisites" />
      <MpListRow v-for="need in setup.prerequisites" :key="need" density="compact">
        <template #lead><v-icon icon="circle-check" color="success" size="20" /></template>
        <template #title>
          {{ PREREQUISITES[need].text }}
          <v-tooltip v-if="PREREQUISITES[need].tip" :text="PREREQUISITES[need].tip" location="top">
            <template #activator="{ props: tip }">
              <v-btn v-bind="tip" icon="info" variant="text" size="small" :aria-label="PREREQUISITES[need].tip" />
            </template>
          </v-tooltip>
        </template>
      </MpListRow>
    </section>

    <MpFormGrid>
      <v-text-field v-model="form.fromName" label="From Name *" placeholder="Your Name" :rules="RULES.fromName" :hint="FROM_NAME_HINT" persistent-hint />
      <v-text-field
        v-model="form.fromEmail"
        label="From Email Address *"
        placeholder="name@example.com"
        :rules="RULES.fromEmail"
        :hint="FROM_EMAIL_HINT"
        persistent-hint
      >
        <template #message="{ message }">
          <template v-if="message === FROM_EMAIL_HINT">
            {{ message }} <router-link class="mp-link" :to="sendingDomainsPath">Click here</router-link> to view your account's Sending Domains.
          </template>
          <template v-else>{{ message }}</template>
        </template>
      </v-text-field>
    </MpFormGrid>

    <section>
      <MpSectionHeader :title="setup.trigger.title" :description="setup.trigger.description" />
      <MpFormGrid>
        <v-autocomplete
          v-if="setup.trigger.kind === 'list'"
          v-model="form.lists"
          :items="LISTS"
          :label="`Select List* (${form.lists.length})`"
          :rules="RULES.list"
          multiple
          chips
          closable-chips
        />
        <v-autocomplete v-else-if="setup.trigger.kind === 'store'" v-model="form.store" :items="STORES" label="Select Store *" :rules="RULES.pick" />
        <v-autocomplete v-else-if="setup.trigger.kind === 'segment'" v-model="form.segment" :items="SEGMENTS" label="Select Segment *" :rules="RULES.pick" />
        <template v-else>
          <v-radio-group v-model="form.productMode" inline aria-label="Trigger on">
            <v-radio label="Product" value="product" />
            <v-radio label="Product Categories" value="categories" />
          </v-radio-group>
          <template v-if="form.productMode === 'product'">
            <v-autocomplete
              v-model="form.products"
              :items="PRODUCTS"
              :label="`Select Product * (${form.products.length})`"
              placeholder="Search products by name"
              :rules="form.allProducts ? [] : RULES.products"
              :disabled="form.allProducts"
              multiple
              chips
              closable-chips
            />
            <v-checkbox v-model="form.allProducts" :label="`Trigger for all products (${PRODUCTS.length})`" />
          </template>
          <template v-else>
            <v-autocomplete v-model="form.source" :items="SOURCES" label="Select Source *" :rules="RULES.source" />
            <v-autocomplete v-model="form.brands" :items="BRANDS" label="Brands" multiple chips closable-chips />
            <v-autocomplete v-model="form.categories" :items="CATEGORIES" label="Product Categories" multiple chips closable-chips />
          </template>
          <div class="cur-template-setup__order-status">
            <v-checkbox v-model="form.orderStatusOn" label="Order Status" />
            <v-text-field
              v-model="form.orderStatus"
              label="Enter Order Status"
              :rules="form.orderStatusOn ? RULES.orderStatus : []"
              :disabled="!form.orderStatusOn"
            />
            <v-tooltip :text="ORDER_STATUS_TIP" location="top">
              <template #activator="{ props: tip }">
                <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Order Status" />
              </template>
            </v-tooltip>
          </div>
        </template>
      </MpFormGrid>
    </section>

    <section v-if="setup.filter">
      <MpSectionHeader title="Set Up Filter" :description="setup.filter" />
      <MpFormGrid>
        <v-autocomplete v-model="form.filterSegment" :items="SEGMENTS" label="Select Segment *" :rules="RULES.pick" />
      </MpFormGrid>
    </section>

    <section>
      <MpSectionHeader title="Set Up Content" :description="contentIntro(setup.emails.length)" />
      <MpFormGrid>
        <MpFormSection v-for="(email, i) in setup.emails" :key="email.title" :title="email.title" :description="email.description">
          <router-link v-if="email.feedLink" class="mp-link text-body-2" :to="feedsPath">Click here to create a product recommendations feed.</router-link>
          <v-autocomplete
            v-model="form.contents[i]"
            :items="CONTENTS"
            label="Select Content *"
            :rules="RULES.content"
            :hint="CONTENT_MESSAGE"
            persistent-hint
          />
        </MpFormSection>
      </MpFormGrid>
    </section>

    <section v-if="setup.doNotMail">
      <MpSectionHeader title="Set Up Do Not Mail List" :description="setup.doNotMail" />
      <MpFormGrid>
        <v-radio-group v-model="form.dnm" inline aria-label="Do Not Mail list">
          <v-radio label="General Do Not Mail List" value="general" />
          <v-radio label="Brand Do Not Mail List" value="brand" />
        </v-radio-group>
        <v-autocomplete v-if="form.dnm === 'brand'" v-model="form.dnmBrand" :items="DNM_BRANDS" label="Select Brand *" :rules="RULES.pick" />
      </MpFormGrid>
    </section>

    <div class="d-flex ga-2">
      <v-btn variant="outlined" @click="emit('back')">Back</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!valid" @click="finish">Finish</v-btn>
    </div>
  </v-form>
</template>

<style scoped>
.cur-template-setup {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-32);
}

/* Live's row: the checkbox, the status field and its ⓘ. */
.cur-template-setup__order-status {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: end;
  gap: var(--mp-space-16);
}
</style>
