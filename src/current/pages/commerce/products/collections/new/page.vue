<script setup lang="ts">
// New Collection — live /commerce/:accountId/products/collections/new?type=static|dynamic
// (docs/current-app/specs/collection-new.md). The form is CollectionForm; `type` picks manual or automated.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import CollectionForm from './CollectionForm.vue'

const route = useRoute()
const kind = computed(() => (route.query.type === 'dynamic' ? 'dynamic' : 'static'))
</script>

<template>
  <CollectionForm
    :key="kind"
    :kind="kind"
    :title="kind === 'dynamic' ? 'New Automated Collection' : 'New Manual Collection'"
    eyebrow="Products · Collections · New Collection"
  />
</template>
