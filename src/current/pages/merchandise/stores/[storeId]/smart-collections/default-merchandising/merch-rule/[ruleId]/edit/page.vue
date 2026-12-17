<script setup lang="ts">
// Merchandising › Edit Merchandising Rule — live …/default-merchandising/merch-rule/:ruleId/edit.
import { useRoute } from 'vue-router'
import RuleEditor from '../../../RuleEditor.vue'

const route = useRoute()
</script>

<template>
  <RuleEditor :key="String(route.params.ruleId)" :rule-id="String(route.params.ruleId)" />
</template>
