<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DvPromptCard from '@/components/copilot/DvPromptCard.vue'
import EmailThumb from '@/components/marketing/EmailThumb.vue'
import ModuleLandingPage, { type ChildPage } from '@/components/ModuleLandingPage.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { formatAgo } from '@/composables/useRelativeTime'
import { useAccountsStore } from '@/stores/useAccounts'
import { useContentStore } from '@/stores/useContent'
import { useImagesStore } from '@/stores/useImages'
import { useMarketingAssetsStore } from '@/stores/useMarketingAssets'
import { useProductExtrasStore } from '@/stores/useProductExtras'

const route = useRoute()
const accountId = computed(() => route.params.accountId as string)
const base = computed(() => `/accounts/${accountId.value}`)

const accounts = useAccountsStore()
const content = useContentStore()
const images = useImagesStore()
const assets = useMarketingAssetsStore()
const products = useProductExtrasStore()

const plural = (count: number, one: string) => `${count.toLocaleString('en-US')} ${one}${count === 1 ? '' : 's'}`

const latestEmails = computed(() => [...content.activeItems].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5))
const latestImages = computed(() => [...images.items].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8))

/** Codes left, the bank closest to running out first. */
const banks = computed(() => assets.coupons.map((bank) => {
  const all = bank.unused + bank.redeemed + bank.assigned
  return { ...bank, all, left: all ? bank.unused / all : 0, low: bank.alertThreshold !== null && bank.unused <= bank.alertThreshold }
}).sort((a, b) => a.unused - b.unused).slice(0, 5))

const prompts = computed(() => accounts.signedUp
  ? ['Write five subject lines for a welcome email', 'Draft a thank you email for a first order', 'Write a product description for my newest product']
  : ['Write five subject lines for a winter gear sale', 'Draft a back in stock email for helmets', 'Write a product description for the Boltline Glide 350'])

/** A page's fact, or that there is nothing in it yet. */
const factOf = (count: number, one: string) => (count ? plural(count, one) : 'None yet')

const pages = computed<ChildPage[]>(() => [
  { icon: 'file-text', title: 'Email content', fact: factOf(content.activeItems.length, 'email'), to: `${base.value}/contents` },
  { icon: 'image', title: 'Image library', fact: factOf(images.items.length, 'image'), to: `${base.value}/images` },
  { icon: 'layers', title: 'Dynamic content', fact: factOf(assets.dynamicContents.reduce((sum, item) => sum + item.rules.length, 0), 'rule'), to: `${base.value}/dynamic_contents` },
  { icon: 'panel-bottom', title: 'Footers', fact: assets.footers.length ? `Default: ${assets.footers.find((f) => f.isDefault)?.name ?? 'none'}` : 'None yet', to: `${base.value}/footers` },
  { icon: 'timer', title: 'Optimise on Open', fact: factOf(assets.imageGroups.length, 'image group'), to: `${base.value}/image_groups` },
  { icon: 'rss', title: 'Content feeds', fact: factOf(assets.feeds.length, 'feed'), to: `${base.value}/content_feeds` },
  { icon: 'shopping-bag', title: 'Product recommendations', fact: factOf(products.productFeeds.length, 'product feed'), to: `/commerce/${accountId.value}/product_recommendations` },
  { icon: 'ticket-percent', title: 'Coupon banks', fact: assets.coupons.length ? `${assets.coupons.reduce((sum, bank) => sum + bank.unused, 0).toLocaleString('en-US')} codes left` : 'None yet', to: `${base.value}/coupon_banks` },
  { icon: 'sliders-horizontal', title: 'Preference pages', fact: factOf(assets.preferencePages.length, 'page'), to: `${base.value}/preference_pages` },
])
</script>

<template>
  <ModuleLandingPage title="Content" description="The emails, images and codes your campaigns are made of." pages-title="Everything in Content" :child-pages="pages">
    <template #actions>
      <v-btn variant="outlined" :to="`${base}/content_templates/select_editor`">New Email Template</v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="`${base}/contents/template`">New Email Content</v-btn>
    </template>

    <MpWidgetCard title="Pick up where you left off">
      <template #actions><v-btn variant="text" color="primary" size="small" :to="`${base}/contents`">All emails</v-btn></template>
      <div v-if="latestEmails.length" class="content-shelf">
      <ul class="content-emails">
        <li v-for="email in latestEmails" :key="email.id">
          <RouterLink :to="`${base}/contents/editor/${email.id}`" class="content-emails__card">
            <EmailThumb :blocks="email.blocks" />
            <span class="content-emails__name">{{ email.name }}</span>
            <span class="content-emails__note">Edited {{ formatAgo(email.updatedAt) }}</span>
          </RouterLink>
        </li>
      </ul>
      </div>
      <MpEmptyState v-else icon="file-text" title="No emails yet" description="The emails you write show here, newest first." />
    </MpWidgetCard>

    <MpWidgetCard title="Newest images">
      <template #actions><v-btn variant="text" color="primary" size="small" :to="`${base}/images`">Image library</v-btn></template>
      <div v-if="latestImages.length" class="content-shelf">
      <ul class="content-images">
        <li v-for="image in latestImages" :key="image.id">
          <img :src="image.url" alt="" loading="lazy">
          <span>{{ image.name }}</span>
        </li>
      </ul>
      </div>
      <MpEmptyState v-else icon="image" title="No images yet" description="Images you upload show here." />
    </MpWidgetCard>

    <div class="mp-landing-row">
      <MpWidgetCard title="Coupon codes left">
        <template #actions><v-btn variant="text" color="primary" size="small" :to="`${base}/coupon_banks`">Coupon banks</v-btn></template>
        <table v-if="banks.length" class="mp-figure-table">
          <thead>
            <tr>
              <th scope="col">Bank</th>
              <th scope="col" class="mp-figure-table__bar-cell"><span class="d-sr-only">Codes left, drawn</span></th>
              <th scope="col" class="mp-figure-table__num">Left</th>
              <th scope="col" class="mp-figure-table__num">Redeemed</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="bank in banks" :key="bank.id">
              <th scope="row">
                <span class="mp-figure-table__name">{{ bank.name }}</span>
                <span class="mp-figure-table__note">{{ bank.low ? 'Running low' : bank.alertThreshold === null ? 'No low-stock alert set' : `Alert at ${bank.alertThreshold.toLocaleString('en-US')} left` }}</span>
              </th>
              <td class="mp-figure-table__bar-cell" aria-hidden="true"><span class="content-bank"><span class="mp-figure-table__bar" :style="{ width: `${bank.left * 100}%` }" /></span></td>
              <td class="mp-figure-table__num" :class="{ 'text-warning': bank.low }"><strong>{{ bank.unused.toLocaleString('en-US') }}</strong></td>
              <td class="mp-figure-table__num">{{ bank.redeemed.toLocaleString('en-US') }}</td>
            </tr>
          </tbody>
        </table>
        <MpEmptyState v-else icon="ticket-percent" title="No coupon banks yet" description="Upload codes and see how many are left here." />
      </MpWidgetCard>

      <DvPromptCard v-if="accounts.hasSubscription('davinci')" :prompts="prompts" />
    </div>
  </ModuleLandingPage>
</template>

<style scoped>
.content-emails,
.content-images {
  display: grid;
  gap: var(--mp-space-20);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* One line of each: what does not fit the card's width is left out, for a keyboard and a screen reader too. */
.content-shelf {
  container-type: inline-size;
}

.content-emails {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.content-images {
  grid-template-columns: repeat(8, minmax(0, 1fr));
}

@container (max-width: 1080px) {
  .content-emails { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .content-emails li:nth-child(n + 5) { display: none; }
  .content-images { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .content-images li:nth-child(n + 7) { display: none; }
}

@container (max-width: 800px) {
  .content-emails { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .content-emails li:nth-child(n + 4) { display: none; }
  .content-images { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .content-images li:nth-child(n + 5) { display: none; }
}

@container (max-width: 520px) {
  .content-emails { grid-template-columns: minmax(0, 1fr); }
  .content-emails li:nth-child(n + 3) { display: none; }
  .content-images { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.content-emails__card {
  display: block;
  color: inherit;
  text-decoration: none;
}

.content-emails__name {
  display: block;
  margin-top: var(--mp-space-8);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.content-emails__card:hover .content-emails__name {
  text-decoration: underline;
}

.content-emails__card:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
  border-radius: var(--mp-radius-8);
}

.content-emails__note {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.content-images img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-chip-radius);
}

.content-images span {
  display: block;
  margin-top: var(--mp-space-6);
  overflow: hidden;
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-bank {
  display: block;
  border-radius: var(--mp-radius-4);
  background: var(--surface-secondary);
}
</style>
