<script setup lang="ts">
// Papers the partner shares with Maropost: tax forms, registrations, insurance. Only a file's name and size are kept.
import { ref } from 'vue'
import { fileSizeLabel } from '@/b2b/applications'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import { useToast } from '@/composables/useToast'
import type { PartnerDocument } from '@/partners/office'
import { documentProblem } from '@/partners/office'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { calendarDay } from '@/utils/displayDate'

const toast = useToast()
const office = usePartnerOffice()

const input = ref<HTMLInputElement | null>(null)
const problem = ref('')
function picked(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  problem.value = documentProblem(file)
  if (problem.value) return
  office.addDocument(file)
  toast.success(`${file.name} was added.`)
}

const leaving = ref<PartnerDocument | null>(null)
const asking = ref(false)
function ask(document: PartnerDocument) {
  leaving.value = document
  asking.value = true
}
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset">
    <div class="d-flex flex-wrap align-center justify-space-between gap-3 mb-2">
      <div>
        <h2 class="mp-section-title">Documents</h2>
        <p class="text-body-2 text-medium-emphasis mb-0">Tax forms, registrations and insurance. Maropost’s partner team can read them.</p>
      </div>
      <v-btn variant="outlined" prepend-icon="upload" class="text-none" @click="input?.click()">Add a document</v-btn>
      <input ref="input" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" class="documents-input" tabindex="-1" aria-hidden="true" @change="picked">
    </div>
    <p v-if="problem" role="alert" class="documents-problem">{{ problem }}</p>
    <div v-if="office.documents.length">
      <MpListRow v-for="document in office.documents" :key="document.id" variant="divided" :title="document.name" :subtitle="`${fileSizeLabel(document.size)} · Added ${calendarDay(document.added)}${document.by ? ` by ${document.by}` : ''}`">
        <template #lead><v-icon size="20" class="text-medium-emphasis">file-text</v-icon></template>
        <template #trailing><v-btn icon="trash-2" variant="text" size="small" :aria-label="`Delete ${document.name}`" @click="ask(document)" /></template>
      </MpListRow>
    </div>
    <MpEmptyState v-else icon="file-text" title="No documents yet" description="A PDF, a Word file or a picture, up to 10 MB each." />

    <MpConfirmDialog v-model="asking" :title="`Delete ${leaving?.name}?`" message="Maropost’s partner team can no longer read it." confirm-label="Delete" danger @confirm="leaving && office.removeDocument(leaving.id)" />
  </v-card>
</template>

<style scoped>
.documents-input {
  display: none;
}

.documents-problem {
  margin: 0 0 var(--mp-space-8);
  color: var(--neg-ink);
  font-size: var(--mp-fontSize-13);
}
</style>
