// The frame that shows a merchant their store beside the conversation (DvStoreFrame): the same
// storefront shoppers get, with the draft in it. Known by its name, which stays through every
// link and reload inside it.

export const STORE_FRAME = 'mp-davinci-store'

/** What the storefront tells the page around it, once it is drawn. */
export const STORE_SHOWN = 'mp-store-shown'
/** What the page asks of it: to bring a part of the home page into view, or to open a page of the store ("/book"). */
export interface LookAt { type: 'mp-store-look'; section: string }
export const isLookAt = (value: unknown): value is LookAt => (value as LookAt | null)?.type === 'mp-store-look' && typeof (value as LookAt).section === 'string'

export const inStoreFrame = (): boolean => typeof window !== 'undefined' && window.self !== window.top && window.name === STORE_FRAME
