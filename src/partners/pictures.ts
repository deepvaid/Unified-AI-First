// The sample partners' pictures: apps at work, the stores agencies built, themes, and a shop beside its review. Made by
// scripts/partner-pictures/render.mjs into public/partners/. They stand in for the drawings the sample records have
// (appArt.ts), never for a picture or a logo a partner uploaded. Pure, see model.ts.

import type { AppDrawing } from './appArt.ts'
import { pictureSrc } from './appArt.ts'
import type { PartnerApp } from './apps.ts'
import type { PartnerLook } from './model.ts'
import { slugOf } from './model.ts'
import type { AgencyWork } from './profile.ts'
import type { PartnerTheme } from './themes.ts'

/** What stands in for each drawing of a sample app: a line under the picture, and in full for somebody who cannot see it.
 *  First the app at work, then what the merchant sees of it. */
const APP_PICTURES: Record<string, Partial<Record<AppDrawing, [line: string, alt: string]>>> = {
  1011: { card: ['In the cart, at Northfold', 'A shopper has 420 points: 80 more and they get $20 off.'], settings: ['You choose what earns points', 'One point for every dollar spent, 50 for a birthday and 20 for a review with a photo. Each can be switched off.'] },
  1012: { stars: ['On the product page, at Lumos Home', 'A lamp with 4.8 stars from 64 reviews, and the photos shoppers took of it.'], list: ['New reviews, with the photos shoppers sent', 'This week’s reviews of a lamp, a sofa and a rug, each with a photo and its stars.'] },
  1018: { route: ['The tracking page, at Torqline Auto Parts', 'Two boxes of brake rotors arrive today by 6 pm. They are packed, sent and in your city.'], list: ['The few parcels that need you, in one list', 'Three of 212 parcels: one is two days late, one found nobody home, one has no street number.'] },
  1021: { list: ['Last night’s sales, at Vitaheal', 'Monday is in your books: sales, refunds and card fees, and what goes to your bank.'], chart: ['It points at the one order that does not match', 'Order 2291 was refunded twice. The 47 others are in your books.'] },
  1026: { chart: ['When a coat runs out, at Northfold', 'The camel car coat is sold out in five weeks: order 60 this week.'], list: ['What to order, every Monday', 'This week’s list: 60 car coats, 40 crewnecks and 85 scarves, and why.'] },
  1030: { chat: ['On the store, at Aurora Outdoor', 'A shopper asks if their jacket has shipped. The chat says it left on Tuesday and comes on Friday.'], list: ['Your team sees the order beside the chat', 'A chat with a shopper, and beside it their last order: the jacket, paid and sent on Tuesday.'] },
  1035: { bundle: ['On the page, at Vitaheal', 'Three products as one starter kit, for $89.99 instead of $105.97.'], settings: ['Every sale takes the parts out of stock', 'A kit’s three parts and how many of each are left. With 64 of one, 64 more kits can be sold.'] },
  1037: { mail: ['The letter, from Daybloom', 'A short letter to a customer who has not ordered for ten weeks, with $5 off.'], chart: ['Who came back, and what they bought', 'Eleven of 83 came back. Three of them, with what they ordered and paid.'] },
  1040: { settings: ['One offer, in the cart', 'A set of vases that goes with the console in the cart, for $89 instead of $109.'], list: ['Offers nobody wants are stopped', 'Two offers that are taken, and one that was stopped because nobody wanted it.'] },
  1041: { sizes: ['On the product page', 'A sweater in rust, with a round swatch for each of its three colours.'], settings: ['Colours found in your photos, with your names', 'Rust, oat and navy, each beside the photo it was found in.'] },
  1042: { calendar: ['At checkout, at Lumos Home', 'When are you home? Saturday the 9th, from 12 to 4, is chosen.'], list: ['How full each part of the day is', 'Saturday the 9th: 11 of 12 deliveries booked in the morning, 9 at midday and 3 in the evening.'] },
  1043: { note: ['In the cart, at Daybloom', 'Make it a gift: a note that says Feel better soon, and brown paper with string for $4.'], settings: ['Your notes to print, with their orders', 'Three notes to print today, each with the order it goes with.'] },
  1044: { label: ['A day’s labels, in one go', '38 orders are ready to send. One button prints all their labels.'], list: ['Sorted by shelf, the way you pack', 'Labels for three shelves: one is printed, one is printing, one is next.'] },
  1045: { list: ['On your returns page', 'Why is it coming back? It is too small is chosen, and the next step is a label.'], chart: ['Why things come back', 'This month: 18 were too small, 10 changed their mind, 3 arrived damaged.'] },
  1046: { sizes: ['On the product page', 'How should it fit? Relaxed is chosen, and the size to take is L.'], list: ['What runs small, learned from returns', 'One in five overshirts came back as too small, so its page says so.'] },
  1048: { chat: ['After checkout', 'Where did you hear of us? A friend is chosen.'], chart: ['The answers, beside your orders', '214 answers: 103 from a friend, 62 from a search, 49 from Instagram.'] },
}

export interface AppPicture {
  src: string
  /** What it shows; absent for a picture its maker uploaded. */
  line?: string
  alt?: string
}

const drawn = (picture?: string): boolean => !!picture?.startsWith('art:')

/** A sample app's look with its logo; one somebody added keeps its colour and icon. */
export const withLogo = (id: string, look: PartnerLook): PartnerLook => (APP_PICTURES[id] ? { ...look, logo: `/partners/apps/${id}.svg` } : look)

/** The sample themes, by id: each is the home page of a made-up store in that theme, and a close-up of what that store sells is its mark. */
const THEMES: Record<string, string> = { 498: 'lanternlight', 501: 'harrow', 502: 'quayside', 503: 'fernbank' }
/** A theme with its picture in place of the drawing; one somebody sent in keeps what it has. */
export const withPicture = (theme: PartnerTheme): PartnerTheme =>
  (THEMES[theme.id] && drawn(theme.picture) ? { ...theme, picture: `/partners/themes/${THEMES[theme.id]}.jpg`, look: { ...theme.look, logo: `/partners/faces/${THEMES[theme.id]}.jpg` } } : theme)

/** One picture of an app. Nothing for a drawing of a sample app that has no picture in its place. */
export function pictureOf({ id, look }: Pick<PartnerApp, 'id' | 'look'>, picture: string): AppPicture | undefined {
  const made = APP_PICTURES[id]
  if (!made || !drawn(picture)) return { src: pictureSrc(picture, look.hue) }
  const at = Object.keys(made).indexOf(picture.slice(4))
  const [line, alt] = Object.values(made)[at] ?? []
  return at < 0 ? undefined : { src: `/partners/apps/${id}${at ? `-${at + 1}` : ''}.jpg`, line, alt }
}

export const appPictures = (app: Pick<PartnerApp, 'id' | 'pictures' | 'look'>): AppPicture[] => app.pictures.flatMap((picture) => pictureOf(app, picture) ?? [])

/** The app's main picture, or '' when it has none. */
export const storePicture = (app: Pick<PartnerApp, 'id' | 'pictures' | 'look'>): string => appPictures(app)[0]?.src ?? ''

const STORES = ['Ashgrove Interiors', 'Beacon Hill Stationers', 'Birkdal Ceramics', 'Biscuits Armelou', 'Bristlecone Bikes', 'Copper Kettle Kitchen', 'Fenwick & Moor', 'Hallonvik Candy', 'Harbour Lane Books', 'Kiln Lane Pottery', 'Lumos Home', 'Marigold Lane Sarees', 'Northfold', 'Pine & Paddle Outfitters', 'Savons Mirevoix', 'Vitaheal', 'Wattle & Wren']

/** A store an agency built. A record kept by a browser from before these pictures still names a drawing. */
export const workPicture = ({ store, picture, hue }: Pick<AgencyWork, 'store' | 'picture' | 'hue'>): string =>
  drawn(picture) && STORES.includes(store) ? `/partners/stores/${slugOf(store)}.jpg` : pictureSrc(picture, hue)

const SHOPS = [...STORES, 'Aurora Outdoor', 'Daybloom', 'Torqline Auto Parts', 'Granite Peak Supply', 'Juniper Row Florist', 'Little Orchard Cider', 'Marrow & Thyme Deli', 'Old Mill Hardware']
/** What a shop sells, as a small square beside its review or its name. */
export const shopPicture = (store: string): string | undefined => (SHOPS.includes(store) ? `/partners/faces/${slugOf(store)}.jpg` : undefined)
