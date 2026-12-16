<script setup lang="ts">
// A collection's own page — live /commerce/:accountId/products/collections/:collectionId
// (docs/current-app/specs/collection-detail.md): the automated form filled in from the Collections list's
// sample row whose id is in the address (the first when it is unknown), its rule on Category.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import CollectionForm from '../new/CollectionForm.vue'
import { collectionRows } from '../data'

const route = useRoute()
const row = computed(() => collectionRows.find((r) => String(r.id) === String(route.params.collectionId)) ?? collectionRows[0]!)
</script>

<template>
  <CollectionForm
    :key="row.id"
    kind="dynamic"
    :title="row.title"
    eyebrow="Products · Collections · Collection Details"
    :existing="{ title: row.title, handle: row.handle, field: 'Category', operator: 'Is equal to', values: [row.title] }"
  />
</template>
