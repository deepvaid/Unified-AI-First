// Stable records from the demo catalogue. A record belongs to its store, so
// use the store and entity IDs together even when the route shares a parameter.
const atlas = 'retest-sales-notification'
export const detailSamples = {
  CreateCustomReportWizard: { params: { type: 'campaign' }, expected: 'New campaign report' },
  EditDraftOrder: { params: { draftId: '1' }, expected: 'Edit Draft Order D-500' },
  RetailReceiptDesigner: { params: { templateId: 'rt-1' }, expected: 'Standard — Bondi promo' },
  ProductFeedTemplateEdit: { params: { templateId: '1' }, expected: 'Three across — best sellers' },
  CollectionEdit: { params: { collectionId: '1' }, expected: 'Electric Scooters' },
  SubscriptionPlanEdit: { params: { planId: 'plan-daybloom-subscribe-and-save' }, expected: 'Subscribe and save' },
  MaropayPaymentDetail: { params: { paymentId: 'pay_910000' }, expected: 'pay_910000' },
  MaropayPayoutDetail: { params: { payoutId: 'po_1002' }, expected: 'po_1002' },
  MaropayDisputeDetail: { params: { disputeId: 'dp_1001' }, expected: 'Product not received' },
  SettingsRoleDetail: { params: { roleId: 'role-analyst' }, expected: 'Read-Only Analyst' },
  EditSegment: { params: { segmentId: '1' }, expected: 'High Value Customers' },
  MerchandisingChannelPinning: { params: { channelId: atlas, ruleId: 'pin1' }, expected: 'collections/best-sellers' },
  MerchandisingChannelRuleEdit: { params: { channelId: atlas, ruleId: 'mr1' }, expected: '1 condition · 1 collection' },
  MerchandisingChannelSearchPinEdit: { params: { channelId: atlas, pinId: 'sp1' }, expected: 'Pins for “helmet”' },
  MerchandisingChannelCollectionEdit: { params: { channelId: atlas, collectionId: 'c2' }, expected: 'collections/pinning-showcase' },
  MerchandisingChannelCampaignEdit: { params: { channelId: atlas, campaignId: 'camp1' }, expected: 'Holiday gifting' },
  MerchandisingChannelEngineEdit: { params: { channelId: atlas, engineId: 'product-mc-rec-94' }, expected: 'New and trending' },
  StoreNavigationMenuEdit: { params: { channelId: atlas, menuId: 'menu-atlas-main' }, expected: 'Main menu' },
  StorePageEdit: { params: { channelId: atlas, entryId: 'page-about' }, expected: 'About Atlas Outfitters' },
  StoreBlogEdit: { params: { channelId: atlas, entryId: 'blog-trail-guide' }, expected: 'Summit Pass' },
  EditPromotion: { params: { promoId: '1' }, expected: 'WELCOME20' },
  PriceListEdit: { params: { priceListId: '2' }, expected: 'Trade pricing — wholesale list' },
}
