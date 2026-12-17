<script setup lang="ts">
// Website Configuration — live …/settings/website-configuration (docs/current-app/specs/store-admin.md):
// logo and favicon, the cookie banner, the home page's SEO, and the sitemap and robots.txt addresses.
// The Upload and Edit buttons open nothing: live's dialogs were not opened.
import { ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { useToast } from '@/composables/useToast'
import CurPage from '../../../../../../kit/CurPage.vue'
import { storeDomain } from '../../../../../../kit/stores'
import { useStorePage } from '../../../../../../kit/useStorePage'

const { store, at } = useStorePage()
const { success } = useToast()
const cookies = ref(true)
const title = ref(store.title)
const description = ref(store.description)
const domain = storeDomain(store)
const PICTURES = [{ title: 'Upload Logo', none: 'No logo selected' }, { title: 'Upload Favicon', none: 'No favicon selected' }]
const FILES = [
  { title: 'Sitemap', text: 'Submit your sitemap URL to Google Search Console to help Google discover and index your store pages.', url: `${domain}/sitemap.xml`, edit: 'Edit Sitemap' },
  { title: 'Robots.txt', text: 'This robots.txt URL tells search engines which store pages they may crawl.', url: `${domain}/robots.txt`, edit: 'Edit Robots.txt' },
]
async function copy(url: string) {
  await navigator.clipboard?.writeText(url).catch(() => undefined)
  success('Address copied.')
}
</script>

<template>
  <CurPage title="Website Configuration" eyebrow="Store Settings · Website Configuration" :back-to="at('settings')">
    <template #actions>
      <v-btn variant="outlined" :to="at('settings')">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="success('Website configuration saved.')">Save</v-btn>
    </template>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Logo & Favicon Settings" />
      <p class="text-body-2 text-medium-emphasis mb-4">Upload and manage your site’s favicon here. The favicon is the small icon that appears in browser tabs, bookmarks, and search results, helping users quickly recognize your brand.</p>
      <v-row>
        <v-col v-for="picture in PICTURES" :key="picture.title" cols="12" md="6">
          <div class="site-picture">
            <div class="site-picture__well"><v-icon icon="image" size="28" aria-hidden="true" /></div>
            <div>
              <h3 class="text-subtitle-2">{{ picture.title }}</h3>
              <p class="text-caption text-medium-emphasis mb-2">For best results use a high resolution, square image (1:1), 100 x 100 px min.</p>
              <div class="d-flex align-center ga-3">
                <v-btn variant="outlined" size="small">Upload</v-btn>
                <span class="text-body-2 text-medium-emphasis">{{ picture.none }}</span>
              </div>
            </div>
          </div>
        </v-col>
      </v-row>
    </v-card>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Cookie Settings" />
      <v-switch v-model="cookies" label="Cookie Banner" class="flex-grow-0" />
      <MpAlert tone="info" live="off" class="mb-4">We use cookies and similar technologies to enhance your experience, analyze site usage, and deliver personalized content and ads.</MpAlert>
      <v-btn variant="outlined" prepend-icon="pencil">Edit Cookie Settings</v-btn>
    </v-card>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Homepage SEO Settings" />
      <MpFormGrid>
        <v-text-field v-model="title" label="Homepage Title" />
        <v-text-field v-model="description" label="Homepage Description" />
      </MpFormGrid>
    </v-card>
    <v-card v-for="file in FILES" :key="file.title" flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader :title="file.title" />
      <p class="text-body-2 text-medium-emphasis mb-3">{{ file.text }}</p>
      <div class="site-address mb-4">
        <v-icon icon="globe" size="18" aria-hidden="true" />
        <span class="text-truncate">{{ file.url }}</span>
        <v-btn icon="copy" variant="text" size="small" class="ms-auto" :aria-label="`Copy the ${file.title} address`" @click="copy(file.url)" />
      </div>
      <v-btn variant="outlined" prepend-icon="pencil">{{ file.edit }}</v-btn>
    </v-card>
  </CurPage>
</template>

<style scoped>
.site-picture {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-16);
}

.site-picture__well {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-80);
  height: var(--mp-space-80);
  border-radius: var(--mp-radius-12);
  background: var(--surface-sunken);
  color: var(--on-surface-muted);
}

.site-address {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
  padding-inline: var(--mp-space-12);
  border-radius: var(--mp-component-input-radius);
  background: var(--accent-container);
  color: var(--accent-on-container);
  font-size: var(--mp-fontSize-14);
}
</style>
