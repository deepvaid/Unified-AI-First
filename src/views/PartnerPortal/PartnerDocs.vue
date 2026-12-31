<script setup lang="ts">
// Where a partner's developers read how to build for Maropost: each product's own documentation, and what a theme file
// has to hold.
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { sellsApps } from '@/partners/model'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const portal = usePartnerPortal()

const GUIDES = [
  { title: 'Marketing Cloud API', subtitle: 'Contacts, lists, campaigns and journeys', icon: 'megaphone', href: 'https://api.maropost.com/api' },
  { title: 'Commerce Cloud API', subtitle: 'Products, orders, customers and stock', icon: 'shopping-bag', href: 'https://commerce-api.maropost.com/redoc/' },
  { title: 'Merchandise Cloud API', subtitle: 'Search, collections and recommendations', icon: 'search', href: 'https://findify.readme.io/reference/getting-started' },
  { title: 'Merchandise Cloud guide', subtitle: 'How merchants use it', icon: 'book-open', href: 'https://galaxy.maropost.com/kb/merchandising-cloud' },
]
const THEME_FILE = [
  { label: 'Files it must have', text: 'theme.json, settings_schema.json, layouts/main.html and layouts/auth.html' },
  { label: 'Folders', text: 'templates, sections, blocks, snippets, assets, locales and config' },
  { label: 'Largest ZIP file', text: '100 MB' },
  { label: 'Before you send it', text: 'Works on a phone, and meets WCAG 2.1 level AA' },
]
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Developer docs" subtitle="How to build apps and themes for Maropost" />
    <div class="pp-split">
      <div class="pp-split__main">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">Guides and APIs</h2>
          <MpListRow v-for="guide in GUIDES" :key="guide.href" variant="divided" :title="guide.title" :subtitle="guide.subtitle" :href="guide.href" target="_blank" rel="noopener">
            <template #lead><v-icon size="20" class="text-medium-emphasis">{{ guide.icon }}</v-icon></template>
            <template #trailing><v-icon size="18" class="text-medium-emphasis">external-link</v-icon></template>
          </MpListRow>
        </v-card>
      </div>
      <div v-if="sellsApps(portal.company)" class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">What a theme file holds</h2>
          <dl class="mp-label-value mp-label-value--inline">
            <div v-for="part in THEME_FILE" :key="part.label"><dt>{{ part.label }}</dt><dd>{{ part.text }}</dd></div>
          </dl>
        </v-card>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use './portal';
</style>
