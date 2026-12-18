<script setup lang="ts">
// "Custom Fields", as live (docs/current-app/specs/product-editor.md): the account has none, so the
// dialog is its empty state with Create Custom Field and Cancel under it. Where Create Custom Field
// leads was not captured, so it does nothing. Escape does not close it (live).
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'

const open = defineModel<boolean>({ required: true })
</script>

<template>
  <MpDialog v-model="open" title="Custom Fields" size="md" persistent>
    <div class="d-flex flex-column align-center">
      <MpEmptyState
        icon="info"
        title="No custom fields available"
        description="You haven't created any custom fields yet. Click below to add your first custom field and start collecting additional information."
        action-label="Create Custom Field"
        :heading-level="3"
      />
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
    </div>
  </MpDialog>
</template>
