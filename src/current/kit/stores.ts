// The account's web stores beyond its own Online Store: the target app's demo stores, so Sales
// Channels and the Commerce dashboard's store picker list the same stores (the product owner's ask,
// 16 Dec 2026). Each opens its storefront in a new tab (paths.ts storefrontUrl). Fictional stores;
// pure, no Vue.
export interface WebStore {
  /** The dashboard's key for the store. */
  key: 'vitaheal' | 'northfold' | 'torqline' | 'lumos' | 'aurora' | 'daybloom' | 'hallonvik'
  /** The store's number, as Sales Channels' Store column prints it. */
  number: number
  title: string
  /** Its sales channel in the target app, whose storefront Open store opens. */
  channelId: string
  description: string
  /** When it was added, in days before today. */
  addedDaysAgo: number
}

export const WEB_STORES: WebStore[] = [
  { key: 'vitaheal', number: 3, title: 'Vitaheal', channelId: 'vitaheal-demo', description: 'Supplements for sleep, focus and recovery, made in Sweden; sold once or on a plan', addedDaysAgo: 118 },
  { key: 'northfold', number: 4, title: 'Northfold', channelId: 'northfold-demo', description: "Women's and men's clothing with a size guide on every piece", addedDaysAgo: 96 },
  { key: 'torqline', number: 5, title: 'Torqline Auto Parts', channelId: 'torqline-demo', description: 'Maintenance parts for ten popular US vehicles, with fitment and trade accounts', addedDaysAgo: 81 },
  { key: 'lumos', number: 6, title: 'Lumos Home', channelId: 'lumos-demo', description: 'Furniture, lighting and decor for every room, from six makers', addedDaysAgo: 64 },
  { key: 'aurora', number: 7, title: 'Aurora Outdoor', channelId: 'aurora-demo', description: 'Outdoor clothing, boots and packs for women and men', addedDaysAgo: 47 },
  { key: 'daybloom', number: 8, title: 'Daybloom', channelId: 'daybloom-demo', description: 'Daily supplements, once or on subscribe and save every 1, 2 or 3 months', addedDaysAgo: 29 },
  { key: 'hallonvik', number: 9, title: 'Hallonvik Candy', channelId: 'hallonvik-demo', description: 'Pick and mix and bagged candy for approved trade buyers', addedDaysAgo: 12 },
]

/** The web store with this number, as an address names it (`/stores/3/themes`). */
export const webStore = (number: unknown): WebStore | undefined => WEB_STORES.find((store) => String(store.number) === String(number))

/** The store's own address, as live writes one: its account and number. */
export const storeDomain = (store: WebStore) => `https://2002172-${store.number}.maropost.store`
