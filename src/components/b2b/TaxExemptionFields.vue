<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { DOCUMENT_ACCEPT, documentProblem, documentTypeLabel, fileSizeLabel } from '@/b2b/applications'
import type { ApplicationDocument } from '@/b2b/applications'
import { EXEMPTION_REASONS } from '@/b2b/tax'
import type { ExemptionReason } from '@/b2b/tax'
import { placedOn } from '@/storefront/shopperOrders'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpListRow from '@/components/MpListRow.vue'

/** What staff say about a certificate. */
export interface TaxExemptionForm {
  certificate: ApplicationDocument | undefined
  reason: ExemptionReason
  number: string
  /** They opened it and compared it. */
  checked: boolean
}

/**
 * The certificate that lets a company buy without tax, and what has to be on it. Used where a company
 * is approved and on its own page. Choosing a file makes no decision: the page that shows this saves it.
 */
const props = defineProps<{
  /** The newest certificate the company sent, if it sent one. */
  sent?: ApplicationDocument
  /** What the certificate has to say, so nobody looks it up: legal name, tax ID, address. */
  facts: { label: string; value: string }[]
  /** Where a document opens from; undefined once only its name is kept. */
  urlOf: (document: ApplicationDocument) => string | undefined
  /** Makes the document of a file staff choose. */
  makeDocument: (file: File) => ApplicationDocument
  errors?: { certificate?: string; checked?: string }
  /** Of "What it has to say": one below the heading it is under. */
  headingLevel?: 3 | 4
}>()
const form = defineModel<TaxExemptionForm>({ required: true })
const set = (part: Partial<TaxExemptionForm>) => { form.value = { ...form.value, ...part } }

const id = useId()
const picker = ref<HTMLInputElement | null>(null)
const problem = ref('')
const url = computed(() => form.value.certificate && props.urlOf(form.value.certificate))
const about = computed(() => {
  const one = form.value.certificate
  return one ? [documentTypeLabel(one.type), fileSizeLabel(one.size), `${one.id === props.sent?.id ? 'Sent' : 'Added'} ${placedOn(one.addedAt)}`].join(' · ') : ''
})

/** Takes them to the first thing that is missing: it can be below the fold of a drawer. */
const grid = ref<{ $el: HTMLElement }>()
async function focusProblem() {
  await nextTick()
  const first = form.value.certificate ? grid.value?.$el.querySelector<HTMLElement>('input[type="checkbox"]') : grid.value?.$el.querySelector<HTMLElement>('button')
  first?.focus()
  first?.scrollIntoView({ block: 'center' })
}
defineExpose({ focusProblem })

function picked(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  problem.value = documentProblem(file) ?? ''
  // Another file has not been looked at yet.
  if (!problem.value) set({ certificate: props.makeDocument(file), checked: false })
}
</script>

<template>
  <MpFormGrid ref="grid" :cols="2">
    <MpFormField class="mp-form-grid__full" label="Certificate" required :error="problem || errors?.certificate" :hint="form.certificate ? undefined : 'A PDF, JPG or PNG of 10 MB or less.'">
      <template #default="{ descriptionId }">
        <MpListRow v-if="form.certificate" variant="boxed" :title="form.certificate.name" :subtitle="url ? about : `${about}. Only its name and size are kept in this demo.`">
          <template #lead><v-icon size="20" class="text-medium-emphasis">file-check-2</v-icon></template>
          <template v-if="url" #trailing>
            <v-btn :href="url" target="_blank" rel="noopener" variant="tonal" size="small" append-icon="external-link" :aria-label="`Open ${form.certificate.name} in a new tab`">Open</v-btn>
          </template>
        </MpListRow>
        <div class="d-flex flex-wrap ga-2" :class="{ 'mt-2': form.certificate }">
          <v-btn :variant="form.certificate ? 'text' : 'outlined'" size="small" prepend-icon="upload" :aria-describedby="descriptionId" @click="picker?.click()">{{ form.certificate ? 'Use another file' : 'Choose a file' }}</v-btn>
          <v-btn v-if="sent && form.certificate?.id !== sent.id" variant="text" size="small" @click="set({ certificate: sent, checked: false })">Use the one they sent</v-btn>
        </div>
        <input ref="picker" type="file" class="d-none" :accept="DOCUMENT_ACCEPT" aria-label="Certificate file" @change="picked">
      </template>
    </MpFormField>

    <section class="mp-form-grid__full tef__facts" :aria-labelledby="id">
      <component :is="`h${headingLevel ?? 3}`" :id="id" class="tef__title">What it has to say</component>
      <dl class="mp-label-value mp-label-value--inline">
        <div v-for="fact in facts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
      </dl>
    </section>

    <v-select :model-value="form.reason" label="Why they pay no tax" :items="EXEMPTION_REASONS" item-title="label" item-value="value" @update:model-value="(reason: ExemptionReason) => set({ reason })" />
    <v-text-field :model-value="form.number" label="Certificate number" placeholder="25-118406" hint="If it has one. It is printed on their orders." persistent-hint @update:model-value="(number: string) => set({ number })" />
    <v-checkbox class="mp-form-grid__full" :model-value="form.checked" label="I opened the certificate, and it is theirs *" :error-messages="errors?.checked" @update:model-value="(checked: boolean | null) => set({ checked: !!checked })" />
  </MpFormGrid>
</template>

<style scoped>
.tef__facts {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.tef__title {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}
</style>
