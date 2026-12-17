<script setup lang="ts">
// Merchandising › Search › Edit Pinning Rule — live …/search/default-merchandising/pinning/:ruleId/edit.
import { useRoute } from 'vue-router'
import PinningEditor from '../../../../../smart-collections/default-merchandising/PinningEditor.vue'

const route = useRoute()
</script>

<template>
  <PinningEditor :key="String(route.params.ruleId)" scope="search" :rule-id="String(route.params.ruleId)" />
</template>
