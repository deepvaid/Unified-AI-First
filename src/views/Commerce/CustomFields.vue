<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { FIELD_PLACES, FIELD_TYPES, ownFieldProblems } from '@/b2b/ownFields'
import type { FieldPlace, OwnField } from '@/b2b/ownFields'
import { useToast } from '@/composables/useToast'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'

// Commerce › B2B › Custom Fields: what a store wants to know about its companies, their orders and their quotes beside
// what every store asks. The rules are src/b2b/ownFields.ts; each store has its own.
const route = useRoute()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const channels = useSalesChannelsStore()
const accountId = computed(() => String(route.params.accountId))
const stores = computed(() => channels.channelsForAccount(accountId.value).filter(({ id }) => trade.settingsFor(id).enabled))
const chosen = ref<string | null>(null)
const storeId = computed(() => stores.value.find(({ id }) => id === chosen.value)?.id ?? stores.value.find(({ id }) => desk.allFields(id).length)?.id ?? stores.value[0]?.id ?? '')
const about = (field: OwnField) => [
  field.type === 'choice' ? field.options.join(', ') : FIELD_TYPES.find(({ value }) => value === field.type)!.title,
  field.buyer ? 'The buyer fills it in' : 'Only your team sees it', field.required ? 'Required' : '',
].filter(Boolean).join(' · ')

const open = ref(false)
const tried = ref(false)
const form = ref<Omit<OwnField, 'id' | 'options'> & { id?: string; options: string }>({ label: '', on: 'company', type: 'text', options: '', buyer: false, required: false })
const WHO = [{ value: 'team', label: 'Your team' }, { value: 'buyer', label: 'The buyer' }]
const WHERE = { company: 'They see it in the application form.', order: 'They see it at checkout and on their order.', quote: 'They see it when they ask for a quote.' }
function start(on: FieldPlace, field?: OwnField) {
  form.value = field ? { ...field, options: field.options.join('\n') } : { label: '', on, type: 'text', options: '', buyer: false, required: false }
  tried.value = false
  open.value = true
}
const options = computed(() => (form.value.type === 'choice' ? [...new Set(form.value.options.split('\n').map((one) => one.trim()).filter(Boolean))] : []))
const problems = computed(() => (tried.value ? ownFieldProblems({ ...form.value, id: form.value.id ?? '', options: options.value }, desk.allFields(storeId.value)) : {}))
function save() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  desk.saveField(storeId.value, { ...form.value, options: options.value })
  toast.success(`${form.value.label.trim()} is ${form.value.id ? 'saved' : 'added'}`)
  open.value = false
}
const deleting = ref<OwnField>()
function remove() {
  if (!deleting.value) return
  desk.removeField(storeId.value, deleting.value.id)
  toast.success(`${deleting.value.label} is deleted`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader title="Custom fields" subtitle="What you want to know about a company, its orders and its quotes, beside what every store asks.">
      <template v-if="stores.length > 1" #actions><v-select :model-value="storeId" :items="stores" item-title="name" item-value="id" aria-label="Store" hide-details class="cf-store" @update:model-value="chosen = $event" /></template>
    </MpPageHeader>
    <MpEmptyState v-if="!stores.length" emphasis="prominent" illustration="empty-content" title="No store takes business accounts" description="Switch business accounts on for a store first. Its own fields are kept here." />
    <v-card v-for="place in storeId ? FIELD_PLACES : []" :key="place.value" flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader :title="place.title" :description="place.hint">
        <template #actions><v-btn variant="tonal" prepend-icon="plus" :aria-label="`Add a field to ${place.title.toLowerCase()}`" @click="start(place.value)">Add field</v-btn></template>
      </MpSectionHeader>
      <MpListRow v-for="field in desk.fieldsFor(storeId, place.value)" :key="field.id" variant="divided" :title="field.label" :subtitle="about(field)">
        <template #trailing>
          <MpRowActionsMenu :ariaLabel="`Actions for ${field.label}`">
            <MpMenuItem title="Edit" icon="pencil" @click="start(field.on, field)" /><v-divider class="my-1" /><MpMenuItem title="Delete" icon="trash-2" danger @click="deleting = field" />
          </MpRowActionsMenu>
        </template>
      </MpListRow>
      <p v-if="!desk.fieldsFor(storeId, place.value).length" class="text-body-2 text-medium-emphasis mb-0 mt-3">No fields of your own here.</p>
    </v-card>

    <MpDrawerWrapper v-model="open" size="sm" :title="form.id ? `Edit ${form.label}` : 'Add a field'" :subtitle="`On ${FIELD_PLACES.find(({ value }) => value === form.on)?.title.toLowerCase()}`">
      <MpFormGrid>
        <v-text-field v-model="form.label" label="Name *" maxlength="40" placeholder="Job number" :error-messages="problems.label" />
        <v-select v-model="form.type" :items="FIELD_TYPES" label="What goes in it" :disabled="!!form.id" :hint="form.id ? 'It stays as it is: orders have it filled in already.' : ''" persistent-hint />
        <v-textarea v-if="form.type === 'choice'" v-model="form.options" label="To choose from *" rows="4" placeholder="North&#10;South" hint="One to a line." persistent-hint :error-messages="problems.options" />
        <MpFormField label="Who fills it in" :hint="form.buyer ? WHERE[form.on] : 'Buyers never see it.'">
          <MpSegmentedControl :model-value="form.buyer ? 'buyer' : 'team'" :items="WHO" :ariaLabel="'Who fills it in'" @update:model-value="form.buyer = $event === 'buyer'" />
        </MpFormField>
        <v-checkbox v-model="form.required" label="It has to be filled in" hide-details />
      </MpFormGrid>
      <template #footer><v-btn variant="text" @click="open = false">Cancel</v-btn><v-btn color="primary" variant="flat" @click="save">{{ form.id ? 'Save' : 'Add field' }}</v-btn></template>
    </MpDrawerWrapper>
    <MpConfirmDialog :model-value="!!deleting" danger :title="`Delete ${deleting?.label ?? ''}?`" message="Nobody is asked for it any more. Orders that have it keep it." confirm-label="Delete" @update:model-value="(now: boolean) => { if (!now) deleting = undefined }" @confirm="remove" />
  </div>
</template>

<style scoped>
.cf-store {
  min-width: 220px;
}
</style>
