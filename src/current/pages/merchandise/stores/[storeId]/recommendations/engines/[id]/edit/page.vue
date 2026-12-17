<script setup lang="ts">
// Merchandising › Edit Recommendation Engine — live …/recommendations/engines/:id/edit.
import { useRoute } from 'vue-router'
import EngineEditor from '../../EngineEditor.vue'

const route = useRoute()
</script>

<template>
  <EngineEditor :key="String(route.params.id)" :engine-id="String(route.params.id)" />
</template>
