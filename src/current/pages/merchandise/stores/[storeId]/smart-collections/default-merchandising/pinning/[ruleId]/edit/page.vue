<script setup lang="ts">
// Merchandising › Edit Pinning Rule — live …/default-merchandising/pinning/:ruleId/edit.
import { useRoute } from 'vue-router'
import PinningEditor from '../../../PinningEditor.vue'

const route = useRoute()
</script>

<template>
  <PinningEditor :key="String(route.params.ruleId)" :rule-id="String(route.params.ruleId)" />
</template>
