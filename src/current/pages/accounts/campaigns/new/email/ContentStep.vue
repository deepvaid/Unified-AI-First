<script setup lang="ts">
// Step 3, Content (from the September record). Choosing a content renders the sample email; its
// pencil opens the content in the replica's email editor, in a new tab (live opens it full screen).
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { cur } from '../../../../../paths'
import EmailPreview from '../../../contents/[contentId]/EmailPreview.vue'
import { contentRows } from '../../../contents/data'
import { CONTENT_NAMES, TIPS, type WizardForm } from './data'

const props = defineProps<{ form: WizardForm }>()
const accountId = String(useRoute().params.accountId)
const editor = computed(() => {
  const row = contentRows.find((content) => content.name === props.form.content)
  return row ? cur(`/accounts/${accountId}/contents/drag_and_drop_beta/${row.id}`) : undefined
})
</script>

<template>
  <MpFormGrid>
    <v-autocomplete v-model="form.content" :items="CONTENT_NAMES" label="Content Name *" />
    <v-switch v-model="form.previewLink" label="Show email preview link" :hint="TIPS.previewLink" persistent-hint />
    <v-switch v-model="form.dynamicPreview" label="Dynamic content preview" :hint="TIPS.dynamicPreview" persistent-hint />
    <div class="content-preview">
      <template v-if="form.content">
        <div class="content-preview__bar">
          <span class="text-body-2 font-weight-medium text-truncate">{{ form.content }}</span>
          <v-btn variant="outlined" size="small" prepend-icon="pencil" :href="editor" target="_blank" rel="noopener">Edit Content</v-btn>
        </div>
        <div class="content-preview__page"><EmailPreview /></div>
      </template>
      <MpEmptyState v-else icon="mail" title="No content chosen" description="Choose a content above to see the email here." :heading-level="3" />
    </div>
  </MpFormGrid>
</template>

<style scoped>
.content-preview {
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
}

.content-preview__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  padding: var(--mp-space-12) var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
}

.content-preview__page {
  padding: var(--mp-space-24);
}
</style>
