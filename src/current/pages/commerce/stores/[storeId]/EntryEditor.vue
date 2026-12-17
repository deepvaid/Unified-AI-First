<script setup lang="ts">
// The editor of a store's page, blog or policy: title and content, live's SEO Settings, and at the
// side its status, template, image and (a blog) author. A policy has only a status. Save keeps the
// entry for the visit and returns to the list, as live does.
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { useToast } from '@/composables/useToast'
import CurPage from '../../../../kit/CurPage.vue'
import { blankEntry, stamp, type StoreEntry } from '../../../../kit/storeContent'

const props = defineProps<{
  /** "Page", "Blog" or "Policy", as live's headings write it. */
  noun: string
  section: string
  listPath: string
  entries: StoreEntry[]
  /** The entry the address names; absent when making a new one. */
  id?: string
}>()
const router = useRouter()
const { success } = useToast()

const found = computed(() => props.entries.find((e) => e.id === props.id))
const form = reactive<StoreEntry>({ ...(found.value ?? blankEntry(props.noun.toLowerCase())) })
const policy = computed(() => props.noun === 'Policy')
const ready = computed(() => !!form.title.trim() && (policy.value || !!form.handle.trim()))
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// A new entry's address follows its title until it is typed.
function setTitle(title: string) {
  if (!props.id && form.handle === slug(form.title)) form.handle = slug(title)
  form.title = title
}
function save() {
  form.updatedAt = stamp()
  if (form.status === 'Active' && !form.publishedAt) form.publishedAt = form.updatedAt
  if (found.value) Object.assign(found.value, form)
  // The route's list is the store's own (kit/storeContent.ts), so the new entry shows there.
  else (props.entries as StoreEntry[]).unshift({ ...form })
  success(`${props.noun} saved.`)
  router.push(props.listPath)
}
</script>

<template>
  <CurPage v-if="!id || found" :title="id ? `Edit ${noun} Content` : `Create ${noun}`" :eyebrow="`${section} · ${id ? `${noun} Details` : 'New'}`" :back-to="listPath">
    <template #actions>
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!ready" @click="save">Save</v-btn>
    </template>
    <div class="entry-editor">
      <div class="entry-editor__main">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpFormGrid>
            <v-text-field :model-value="form.title" label="Title *" @update:model-value="setTitle" />
            <MpRichTextArea v-model="form.body" label="Content" :rows="14" />
          </MpFormGrid>
        </v-card>
        <v-card v-if="!policy" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="SEO Settings" />
          <MpFormGrid>
            <v-text-field v-model="form.seoTitle" label="Title" />
            <v-text-field v-model="form.seoDescription" label="Meta Description" />
            <v-text-field v-model="form.handle" label="URL handle *" prefix="/" />
            <v-text-field label="OG Title" />
            <v-text-field label="OG Description" />
          </MpFormGrid>
        </v-card>
      </div>
      <div class="entry-editor__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader :title="`${noun} Status`" />
          <v-select v-model="form.status" :items="['Active', 'Inactive']" :aria-label="`${noun} Status`" />
        </v-card>
        <template v-if="!policy">
          <v-card flat border rounded="lg" class="mp-card-inset">
            <MpSectionHeader :title="`${noun} Template`" />
            <v-select v-model="form.template" :items="['Default']" :disabled="noun === 'Blog'" :aria-label="`${noun} Template`" />
          </v-card>
          <v-card flat border rounded="lg" class="mp-card-inset">
            <MpSectionHeader title="Image Settings" />
            <MpFormGrid>
              <div class="entry-editor__image"><v-icon icon="image" size="40" aria-label="No image" /></div>
              <v-btn variant="outlined" block>Upload Image</v-btn>
              <v-textarea v-model="form.imageAlt" label="Alt text" rows="3" />
            </MpFormGrid>
          </v-card>
          <v-card v-if="noun === 'Blog'" flat border rounded="lg" class="mp-card-inset">
            <MpSectionHeader title="Organization" />
            <v-text-field v-model="form.author" label="Author" />
          </v-card>
        </template>
      </div>
    </div>
  </CurPage>
  <v-card v-else flat border rounded="lg">
    <MpEmptyState icon="file-x" :title="`${noun} not found`" :action-label="section" :heading-level="1" @action="router.push(listPath)" />
  </v-card>
</template>

<style scoped lang="scss">
.entry-editor {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--mp-space-16);
}

.entry-editor__main,
.entry-editor__side {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  min-width: 0;
}

.entry-editor__main {
  flex: 3 1 var(--mp-layout-drawerWidth);
}

.entry-editor__side {
  flex: 1 1 var(--mp-component-toolbar-searchMinWidth);
}

.entry-editor__image {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--mp-radius-12);
  background: var(--surface-sunken);
  color: var(--on-surface-muted);
  aspect-ratio: 4 / 3;
}

@media (max-width: $mp-layout-breakpointCompact) {
  .entry-editor__main,
  .entry-editor__side {
    flex-basis: 100%;
  }
}
</style>
