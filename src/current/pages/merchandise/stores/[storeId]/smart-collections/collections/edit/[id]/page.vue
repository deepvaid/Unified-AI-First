<script setup lang="ts">
// Merchandising › Edit Collection — live …/smart-collections/collections/edit/:id.
import { useRoute } from 'vue-router'
import CollectionEditor from '../../CollectionEditor.vue'

const route = useRoute()
</script>

<template>
  <CollectionEditor :key="String(route.params.id)" :collection-id="String(route.params.id)" />
</template>
