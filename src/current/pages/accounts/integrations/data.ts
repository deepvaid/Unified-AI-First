// The ten integration cards, in the live order. Copy is live's, odd spellings included.
export interface AppCard {
  name: string
  description: string
}

export const appCards: AppCard[] = [
  { name: 'Neto', description: 'Integrate your customer/order details from your Neto account' },
  { name: 'Retail Express', description: 'Integrate your customer/order details from your Retail Express account' },
  { name: 'Shopify', description: 'Integrate your customer/order details from your Shopify account' },
  { name: 'Keap', description: 'Integrate your customer/order details from your Keap account' },
  { name: 'Zapier', description: 'Integrate your customer/order details from your Zapier account' },
  { name: '1ShoppingCart', description: 'Integrate your customer/order details from your 1ShoppingCart account' },
  { name: 'UltraCart', description: 'Integrate your customer/order details from your Ultra Cart account' },
  { name: 'ClickBank', description: 'Integrate your customer/order details from your Click Bank account' },
  { name: 'Meta', description: 'Integrate your leads and segmented contacts with your Meta account.' },
  { name: 'Abandoned Cart REST API', description: 'Integrate your Abandoned Cart details from your store.' },
]
