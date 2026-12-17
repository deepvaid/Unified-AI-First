<script setup lang="ts">
// Themes — live /commerce/:accountId/stores/:storeId/themes (docs/current-app/specs/store-admin.md):
// the current theme with Show Store, the installed themes with live's row menu and its "n/20 Themes
// Installed", and Themes In Focus (Aurora and Lumos, free, by Maropost). The pencil opens the theme
// builder. Publish, Rename, Duplicate, Delete and Add Theme change this list for the visit.
import { ref } from 'vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { useToast } from '@/composables/useToast'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { IN_FOCUS, THEME_LIMIT, newThemeRow, useStoreThemes, type ThemeRow } from '../../../../../kit/storeThemes'
import { useStorePage } from '../../../../../kit/useStorePage'
import { storefrontUrl } from '../../../../../paths'

const { store, at } = useStorePage()
const { success } = useToast()
const themes = useStoreThemes(store)
const headers = [
  { title: 'Theme', key: 'picture', sortable: false },
  { title: 'Theme Name', key: 'name', sortable: false },
  { title: 'Created By', key: 'by', sortable: false },
  { title: 'Last Update', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const builder = (row: ThemeRow) => at(`themes/${row.id}/builder`)
const shop = storefrontUrl(store.channelId)

function add(theme: (typeof IN_FOCUS)[number]) {
  themes.installed.unshift(newThemeRow(theme))
  success(`${theme.name} is installed.`)
}
function duplicate(row: ThemeRow) {
  themes.installed.unshift(newThemeRow({ ...row, name: `${row.name} copy` }))
  success(`${row.name} is duplicated.`)
}
const publishing = ref<ThemeRow | null>(null)
function publish() {
  const next = publishing.value
  if (!next) return
  themes.installed = [themes.current, ...themes.installed.filter((t) => t.id !== next.id)]
  themes.current = next
  publishing.value = null
  success(`${next.name} is now the current theme.`)
}
const deleting = ref<ThemeRow | null>(null)
function remove() {
  themes.installed = themes.installed.filter((t) => t.id !== deleting.value?.id)
  deleting.value = null
}
const renaming = ref<ThemeRow | null>(null)
const newName = ref('')
function startRename(row: ThemeRow) {
  renaming.value = row
  newName.value = row.name
}
function rename() {
  if (renaming.value && newName.value.trim()) renaming.value.name = newName.value.trim()
  renaming.value = null
}
async function share() {
  await navigator.clipboard?.writeText(new URL(shop, window.location.origin).href).catch(() => undefined)
  success('Preview link copied.')
}
</script>

<template>
  <CurPage title="Themes">
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Current Theme">
        <template #actions>
          <MpRowActionsMenu ariaLabel="Current theme actions" :itemLabel="themes.current.name">
            <MpMenuItem title="Share Preview Link" icon="share-2" @click="share" />
            <MpMenuItem title="Rename" icon="type" @click="startRename(themes.current)" />
            <MpMenuItem title="Edit Code" icon="code" :to="at(`themes/${themes.current.id}/code`)" />
            <MpMenuItem title="Duplicate" icon="copy" @click="duplicate(themes.current)" />
          </MpRowActionsMenu>
        </template>
      </MpSectionHeader>
      <p class="text-body-2 text-medium-emphasis mb-4">
        Displays the theme that is currently active on your storefront. You can preview, customize, or publish updates directly from this section.
      </p>
      <div class="theme-current">
        <img :src="themes.current.picture" :alt="`The ${themes.current.name} theme's home page`" class="theme-current__picture" />
        <div class="theme-current__facts">
          <h3 class="mp-section-title">{{ themes.current.name }}</h3>
          <p class="text-body-2 text-medium-emphasis">Last update: {{ themes.current.updatedAt }}</p>
          <div class="d-flex flex-wrap ga-2 mt-4">
            <v-btn color="primary" variant="flat" prepend-icon="pencil" :to="builder(themes.current)">Customize</v-btn>
            <v-btn variant="outlined" append-icon="arrow-up-right" :href="shop" target="_blank" rel="noopener">Show Store</v-btn>
          </div>
        </div>
      </div>
    </v-card>

    <CurTable :headers="headers" :items="themes.installed" title="Installed Themes" :meta="`${themes.installed.length + 1}/${THEME_LIMIT} Themes Installed`" empty-text="No other themes installed">
      <template #actions><v-btn variant="outlined" prepend-icon="upload">Upload Theme</v-btn></template>
      <template #filters>
        <p class="text-body-2 text-medium-emphasis">Shows all themes that are installed in your store but not currently active. You can easily switch between them, edit, or remove any theme from this list.</p>
      </template>
      <template #item.picture="{ item }"><img :src="item.picture" alt="" class="theme-thumb" /></template>
      <template #item.name="{ item }">
        <div class="font-weight-medium">{{ item.name }}</div>
        <div class="text-caption text-medium-emphasis">Theme version {{ item.version }}</div>
      </template>
      <template #item.by>Maropost</template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ item.updatedAt }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <v-btn icon="pencil" variant="text" :to="builder(item)" :aria-label="`Customize ${item.name}`" />
          <MpRowActionsMenu ariaLabel="Theme actions" :itemLabel="item.name">
            <MpMenuItem title="Publish" icon="square-arrow-up-right" @click="publishing = item" />
            <MpMenuItem title="Preview" icon="image" :to="builder(item)" />
            <MpMenuItem title="Share Preview Link" icon="share-2" @click="share" />
            <MpMenuItem title="Rename" icon="type" @click="startRename(item)" />
            <MpMenuItem title="Download" icon="download" />
            <MpMenuItem title="Edit Code" icon="code" :to="at(`themes/${item.id}/code`)" />
            <MpMenuItem title="Duplicate" icon="copy" @click="duplicate(item)" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="deleting = item" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <section>
      <MpSectionHeader title="Themes In Focus" />
      <v-row>
        <v-col v-for="theme in IN_FOCUS" :key="theme.name" cols="12" sm="6" xl="4">
          <v-card flat border rounded="lg" class="theme-focus h-100">
            <img :src="theme.picture" :alt="`The ${theme.name} theme's home page`" class="theme-focus__picture" />
            <div class="mp-card-inset d-flex flex-column ga-1">
              <div class="d-flex align-center justify-space-between">
                <h3 class="mp-section-title">{{ theme.name }}</h3>
                <v-chip size="small" variant="tonal" color="success">Free</v-chip>
              </div>
              <div class="text-body-2">By: Maropost</div>
              <div class="text-caption text-medium-emphasis">Version: {{ theme.version }}</div>
              <div class="mt-3"><v-btn variant="outlined" @click="add(theme)">Add Theme</v-btn></div>
            </div>
          </v-card>
        </v-col>
      </v-row>
    </section>

    <MpDialog :model-value="!!renaming" title="Rename" size="sm" @update:model-value="(open: boolean) => { if (!open) renaming = null }">
      <v-text-field v-model="newName" label="Theme Name" autofocus @keydown.enter="rename" />
      <template #footer>
        <v-btn variant="outlined" @click="renaming = null">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!newName.trim()" @click="rename">Confirm</v-btn>
      </template>
    </MpDialog>
    <MpConfirmDialog :model-value="!!publishing" :title="`Publish ${publishing?.name}?`" :message="`It replaces ${themes.current.name} as the theme shoppers see on ${store.title}.`" confirm-label="Publish" @update:model-value="(open: boolean) => { if (!open) publishing = null }" @confirm="publish" />
    <MpConfirmDialog :model-value="!!deleting" danger :title="`Delete ${deleting?.name}?`" message="The theme and its changes are removed from this store." confirm-label="Delete" @update:model-value="(open: boolean) => { if (!open) deleting = null }" @confirm="remove" />
  </CurPage>
</template>

<style scoped>
.theme-current {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-24);
}

.theme-current__picture {
  flex: 1 1 var(--mp-layout-previewPanelWidth);
  min-width: 0;
  max-width: calc(var(--mp-space-80) * 6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  aspect-ratio: 16 / 10;
  object-fit: cover;
  object-position: top;
}

.theme-current__facts {
  flex: 1 1 var(--mp-component-toolbar-searchMinWidth);
}

.theme-thumb {
  display: block;
  width: var(--mp-space-80);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-8);
  aspect-ratio: 16 / 10;
  object-fit: cover;
  object-position: top;
}

.theme-focus {
  overflow: hidden;
}

.theme-focus__picture {
  display: block;
  width: 100%;
  border-bottom: 1px solid var(--border-subtle);
  aspect-ratio: 16 / 9;
  object-fit: cover;
  object-position: top;
}
</style>
