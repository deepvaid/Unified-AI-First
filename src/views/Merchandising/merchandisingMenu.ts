import type { MpSectionRailGroup } from '@/components/MpSectionRail.vue'
import type { RouteLocationRaw } from 'vue-router'

// Rail menu for the channel-scoped merchandising workspace. Groups follow the new
// Merchandising UI (product owner's review, 17 Dec 2026): Overview (which holds the
// reports), Search, Smart Collections, Recommendations, Channel Setup. Every item
// routes to a real page with a UNIQUE match set — no shared placeholders, no collisions.

function route(name: string, accountId: string, channelId: string): RouteLocationRaw {
  return { name, params: { accountId, channelId } }
}

/**
 * Pages a store shown to prospects does not list: each has a button that says
 * "coming soon" or "prototype only" and nothing behind it. They stay in every
 * other store's rail, and at their addresses.
 */
const NOT_FOR_DEMO = ['integrations', 'fields']

export function merchandisingMenu(accountId: string, channelId: string, demo = false): MpSectionRailGroup[] {
  const groups = allGroups(accountId, channelId)
  return demo ? groups.map((group) => ({ ...group, items: group.items.filter((item) => !NOT_FOR_DEMO.includes(item.slug)) })) : groups
}

function allGroups(accountId: string, channelId: string): MpSectionRailGroup[] {
  return [
    {
      title: 'Overview',
      items: [{ slug: 'overview', label: 'Overview', icon: 'layout-dashboard', to: route('MerchandisingChannelOverview', accountId, channelId), match: ['MerchandisingChannelOverview'] }],
    },
    {
      title: 'Search',
      items: [
        // Pinning, rules and promo cards are one page with three tabs, as Smart Collections has them.
        { slug: 'search-merchandising', label: 'Default merchandising', icon: 'pin', to: route('MerchandisingChannelSearchDefaults', accountId, channelId), match: ['MerchandisingChannelSearchDefaults', 'MerchandisingChannelSearchPinEdit'] },
        // Promo cards are that page's third tab and keep a menu item of their own (the same list either way).
        { slug: 'search-promos', label: 'Promo cards', icon: 'tags', to: route('MerchandisingChannelSearchPromos', accountId, channelId), match: ['MerchandisingChannelSearchPromos'] },
        { slug: 'search-preview', label: 'Search preview', icon: 'scan-search', to: route('MerchandisingChannelSearchPreview', accountId, channelId), match: ['MerchandisingChannelSearchPreview'] },
        { slug: 'search-synonyms', label: 'Synonyms', icon: 'repeat', to: route('MerchandisingChannelSynonyms', accountId, channelId), match: ['MerchandisingChannelSynonyms'] },
        // Below: not in the new Merchandising UI's first wave. They stay here, on the target.
        // (Banners are gone from both groups: the feature is being retired.)
        { slug: 'search-blacklisting', label: 'Blacklisting', icon: 'ban', to: route('MerchandisingChannelBlacklisting', accountId, channelId), match: ['MerchandisingChannelBlacklisting'] },
        { slug: 'search-redirects', label: 'Redirects', icon: 'corner-up-right', to: route('MerchandisingChannelRedirects', accountId, channelId), match: ['MerchandisingChannelRedirects'] },
        { slug: 'search-content', label: 'Content', icon: 'file-text', to: route('MerchandisingChannelContent', accountId, channelId), match: ['MerchandisingChannelContent'] },
      ],
    },
    {
      title: 'Smart Collections',
      items: [
        { slug: 'collections', label: 'Collections', icon: 'layers', to: route('MerchandisingChannelCollections', accountId, channelId), match: ['MerchandisingChannelCollections', 'MerchandisingChannelCollectionEdit'] },
        { slug: 'collection-merchandising', label: 'Default merchandising', icon: 'pin', to: route('MerchandisingChannelDefaults', accountId, channelId), match: ['MerchandisingChannelDefaults', 'MerchandisingChannelPinning', 'MerchandisingChannelRuleEdit'] },
        { slug: 'collection-promos', label: 'Promo cards', icon: 'tags', to: route('MerchandisingChannelCollectionPromos', accountId, channelId), match: ['MerchandisingChannelCollectionPromos'] },
        { slug: 'collection-campaigns', label: 'Collection campaigns', icon: 'calendar-range', to: route('MerchandisingChannelCampaigns', accountId, channelId), match: ['MerchandisingChannelCampaigns', 'MerchandisingChannelCampaignEdit'] },
      ],
    },
    {
      title: 'Recommendations',
      items: [{ slug: 'recommendations', label: 'Recommendation engines', icon: 'sparkles', to: route('MerchandisingChannelRecommendations', accountId, channelId), match: ['MerchandisingChannelRecommendations', 'MerchandisingChannelEngineEdit'] }],
    },
    {
      title: 'Channel Setup',
      items: [
        { slug: 'data-preview', label: 'Data preview', icon: 'table-properties', to: route('MerchandisingChannelDataPreview', accountId, channelId), match: ['MerchandisingChannelDataPreview'] },
        { slug: 'setup', label: 'Connection & sync', icon: 'settings', to: route('MerchandisingChannelSetup', accountId, channelId), match: ['MerchandisingChannelSetup'] },
        { slug: 'product-sync', label: 'Product sync', icon: 'package', to: route('MerchandisingChannelProductSync', accountId, channelId), match: ['MerchandisingChannelProductSync'] },
        { slug: 'filters', label: 'Filters', icon: 'list-filter', to: route('MerchandisingChannelFilters', accountId, channelId), match: ['MerchandisingChannelFilters'] },
        { slug: 'color-mapping', label: 'Colour mapping', icon: 'palette', to: route('MerchandisingChannelColorMapping', accountId, channelId), match: ['MerchandisingChannelColorMapping'] },
        { slug: 'integrations', label: 'Integrations', icon: 'puzzle', to: route('MerchandisingChannelIntegrations', accountId, channelId), match: ['MerchandisingChannelIntegrations'] },
        { slug: 'fields', label: 'Field transformations', icon: 'wand-sparkles', to: route('MerchandisingChannelFields', accountId, channelId), match: ['MerchandisingChannelFields'] },
      ],
    },
  ]
}
