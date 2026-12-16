<script setup lang="ts">
// Taxes — live /commerce/:accountId/settings/taxes opens its first tab, Custom Taxes
// (/settings/taxes/custom-tax; docs/current-app/specs/settings-taxes.md). Settings' Taxes card links here.
import { useRoute, useRouter } from 'vue-router'
import { cur } from '../../../../paths'

const route = useRoute()
const router = useRouter()
router.replace(cur(`/commerce/${String(route.params.accountId)}/settings/taxes/custom-tax`))
</script>

<template>
  <div />
</template>
