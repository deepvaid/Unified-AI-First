<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { FORM_TEMPLATES, type FormTemplate } from '@/marketing/formTemplates'

/**
 * Form Selection. Rebuilt from UAT `/acquisition/forms/select` — a full route,
 * not a dialog. See docs/rebuild/acquisition-forms/.
 *
 * The source renders every card as a blank ~370px box for several seconds while
 * its preview loads, puts "Create from scratch" title at the top while every
 * other card puts it at the bottom, and orphans the seventh card on its own row.
 * Here the cards are a uniform grid with a drawn preview that needs no network.
 */
const route = useRoute()
const router = useRouter()
const accountId = computed(() => String(route.params.accountId))
const listPath = computed(() => `/accounts/${accountId.value}/acquisition/forms`)

function choose(template?: FormTemplate) {
  router.push({
    name: 'FormBuilder',
    params: { accountId: accountId.value },
    query: {
      template: template?.id ?? 'scratch',
    },
  })
}
</script>

<template>
  <div class="d-flex flex-column ga-6 fs-page">
    <MpPageHeader
      title="Form selection"
      subtitle="Start from a template, or build a form from scratch"
      :back-to="listPath"
      emphasis="prominent"
    />

    <div class="fs-grid">
      <MpOptionCard title="Create from scratch" description="Start with an empty form and build it yourself." @click="choose()">
        <template #media>
          <div class="fs-preview"><v-icon size="32" class="fs-preview__icon">square-dashed-mouse-pointer</v-icon></div>
        </template>
      </MpOptionCard>
      <MpOptionCard v-for="template in FORM_TEMPLATES" :key="template.id" :title="template.name" :description="template.description" @click="choose(template)">
        <template #media>
          <div class="fs-preview" aria-hidden="true">
            <div class="fs-form" :style="{ background: template.background }">
              <strong>{{ template.headline }}</strong>
              <span>{{ template.text }}</span>
              <span class="fs-form__field">Email address</span>
              <span class="fs-form__button">{{ template.button }}</span>
            </div>
          </div>
        </template>
        <div class="mt-2"><MpStatusChip :status="template.type" type="general" size="sm" /></div>
      </MpOptionCard>
    </div>
  </div>
</template>

<style scoped>
.fs-page {
  max-width: var(--mp-layout-contentMaxWidth);
}

.fs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--mp-space-20);
}

/* A fixed ratio, so the gallery is a grid rather than a ragged column. */
.fs-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 4 / 3;
  border-radius: var(--mp-radius-12);
  background: rgb(var(--v-theme-surface-variant));
  overflow: hidden;
}

.fs-preview__icon {
  color: rgb(var(--v-theme-on-surface-variant));
}

/* The form as a shopper sees it: the merchant's own colours, the same in either theme. */
.fs-form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  width: 78%;
  padding: var(--mp-space-16);
  border-radius: var(--mp-radius-10);
  font-size: var(--mp-fontSize-12);
  text-align: center;
  color: var(--mp-color-neutral-0);
}

.fs-form strong {
  font-size: var(--mp-fontSize-15);
}

.fs-form__field,
.fs-form__button {
  padding: var(--mp-space-6) var(--mp-space-10);
  border-radius: var(--mp-radius-8);
}

.fs-form__field {
  text-align: start;
  background: color-mix(in srgb, var(--mp-color-neutral-0) 16%, transparent);
}

.fs-form__button {
  font-weight: var(--mp-fontWeight-semibold);
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}
</style>
