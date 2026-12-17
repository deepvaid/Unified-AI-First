<script setup lang="ts">
// Merchandising › Search › Edit Merchandising Rule — live …/search/default-merchandising/merch-rule/:ruleId/edit.
import { useRoute } from 'vue-router'
import RuleEditor from '../../../../../smart-collections/default-merchandising/RuleEditor.vue'

const route = useRoute()
</script>

<template>
  <RuleEditor :key="String(route.params.ruleId)" scope="search" :rule-id="String(route.params.ruleId)" />
</template>
