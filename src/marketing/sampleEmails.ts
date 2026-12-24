// What the sample emails say: a real headline, a picture and products, where every one of them used to
// read "Hi, here is what is new this month" under its own file name.
// Pure, so node:test runs it (tests/marketing/).

import { startingBlocks, type EmailBlock } from './emailBlocks.ts'

type Words = Parameters<typeof startingBlocks>[0]

const STORE = '/storefront'

/** The seven demo stores' campaign announcements, by content id (useContent). */
const ANNOUNCEMENTS: Record<number, Words> = {
  9001: { image: `${STORE}/vitaheal/hero.jpg`, imageAlt: 'A calm morning at home', headline: 'A calmer evening starts here', text: 'Hi {{ first_name }}, this week our sleep and stress favorites come with free delivery.', button: 'Shop the campaign', products: ['2001', '2002', '2003'] },
  9002: { image: `${STORE}/northfold/hero.jpg`, imageAlt: 'A wool coat in tall grass', headline: 'Layers for the cold months', text: 'Hi {{ first_name }}, merino, wool and washed cotton, made to be worn for years.', button: 'Shop knitwear', products: ['3007', '3008', '3003'] },
  9003: { image: `${STORE}/torqline/hero.jpg`, imageAlt: 'A car on a workshop lift', headline: 'Brakes before the holidays', text: 'Hi {{ first_name }}, pads and rotors matched to your vehicle, on your doorstep in two days.', button: 'Find parts that fit', products: ['4001', '4003', '4008'] },
  9004: { image: `${STORE}/lumos/hero-living.jpg`, imageAlt: 'A living room with a linen sofa', headline: 'A living room to stay in', text: 'Hi {{ first_name }}, new sofas, warm light and rugs that take the cold off the floor.', button: 'Shop the room', products: ['5001', '5005', '5006'] },
  9005: { image: `${STORE}/aurora/hero-trail.jpg`, imageAlt: 'A trail above the treeline', headline: 'Ready when the weather isn’t', text: 'Hi {{ first_name }}, down, shells and fleece for the short days ahead.', button: 'Shop outerwear', products: ['6001', '6007', '6016'] },
  9006: { image: `${STORE}/daybloom/hero.jpg`, imageAlt: 'Supplements on a sunny table', headline: 'Build a routine that lasts', text: 'Hi {{ first_name }}, subscribe and save on the basics, and skip a delivery whenever you like.', button: 'Start a subscription', products: ['7001', '7002', '7008'] },
  // Prices are shown to approved trade buyers only, so its email shows none.
  9007: { image: `${STORE}/hallonvik/hero.svg`, imageAlt: 'Pick and mix candy', headline: 'The spring range is open for orders', text: 'Hi {{ first_name }}, sixteen new tubs for your pick and mix wall. Sign in to see your trade prices.', button: 'See the range' },
}

/** The scooter shop's emails, by how their names begin. */
const BY_NAME: Record<string, Words> = {
  'Newsletter': { headline: 'This month at Scooter Village', text: 'Hi {{ first_name }}, new arrivals, a winter riding guide and three things our mechanics wish you knew.', button: 'Read the guide', products: ['1003', '1010', '1015'] },
  'Welcome email': { headline: 'Welcome aboard', text: 'Hi {{ first_name }}, good to have you. Here is 10% off your first order, and where most riders start.', button: 'Use my 10%', products: ['1004', '1010', '1015'] },
  'Thank you email': { headline: 'Thanks for riding with us', text: 'Hi {{ first_name }}, your order is confirmed. Tell us how the first ride goes.', button: 'Leave a review', products: ['1015', '1012', '1010'] },
  'Holiday promo': { headline: 'Give someone a better commute', text: 'Hi {{ first_name }}, order by December 18 and it arrives in time.', button: 'Shop gifts', products: ['1006', '1012', '1005'] },
  'Order confirmation': { headline: 'Thanks, we’ve got your order', text: 'Hi {{ first_name }}, we’re packing it now. You’ll get a tracking link as soon as it ships.', button: 'See your order' },
  'Abandoned cart': { headline: 'Still thinking it over?', text: 'Hi {{ first_name }}, we saved your cart. Delivery is free if you order today.', button: 'Return to your cart', products: ['1004'] },
  'Gift guide': { headline: 'Gifts for people who ride', text: 'Hi {{ first_name }}, from stocking fillers to the big one under the tree.', button: 'Open the gift guide', products: ['1012', '1015', '1006'] },
  'Flash sale': { headline: '24 hours, 25% off', text: 'Hi {{ first_name }}, it ends at midnight. No code needed.', button: 'Shop the sale', products: ['1003', '1005', '1010'] },
  'Product launch': { headline: 'Meet the Commuter Max', text: 'Hi {{ first_name }}, 40 miles on one charge, and it folds under your desk.', button: 'See it first', products: ['1004'] },
  'Win-back': { headline: 'It’s been a while', text: 'Hi {{ first_name }}, here is $20 toward your next order, and what’s new since your last ride.', button: 'Come back for $20', products: ['1003', '1007', '1012'] },
  'Survey invite': { headline: 'How did we do?', text: 'Hi {{ first_name }}, two questions, one minute. It helps us fix what isn’t right.', button: 'Answer two questions' },
  'Restock alert': { headline: 'Back in stock', text: 'Hi {{ first_name }}, you asked us to tell you. It sold out in nine days last time.', button: 'Get it now', products: ['1010'] },
  'Shipping update': { headline: 'Your order is on its way', text: 'Hi {{ first_name }}, it left our warehouse today and should be with you in two to four days.', button: 'Track your parcel' },
}

/** The library's templates, by name: the gallery draws them from this, and picking one copies it. */
const LIBRARY: Record<string, Words> = {
  'Spring arrivals': { image: `${STORE}/northfold/tile-new-in.jpg`, headline: 'Spring is in', text: 'Lighter layers and new colors, just unpacked.', button: 'Shop new in' },
  'Black Friday countdown': { image: `${STORE}/northfold/tile-sale.jpg`, headline: 'Black Friday starts in 3 days', text: 'Subscribers get in an hour early. Keep an eye on your inbox.', button: 'Set a reminder' },
  'Welcome aboard': { headline: 'Welcome aboard', text: 'Here are three things to do first, and who to ask when you get stuck.', button: 'Get started' },
  'Cart left behind': { image: `${STORE}/northfold/tile-knitwear.jpg`, headline: 'You left something behind', text: 'We saved your cart. It’s one click away.', button: 'Return to cart' },
  'Easter home decor sale': { image: `${STORE}/lumos/room-dining.jpg`, headline: 'Set the table for Easter', text: 'Linen, candles and tableware at 20% off through Sunday.', button: 'Shop the table' },
  'Monthly digest': { headline: 'What happened this month', text: 'The three stories our readers opened most, in two minutes.', button: 'Read the digest' },
  'Order on its way': { headline: 'It’s on its way', text: 'Your order left us today. Here is where to follow it.', button: 'Track your order' },
  'We miss you': { image: `${STORE}/northfold/story-knit.jpg`, headline: 'We miss you', text: 'A lot has changed since your last visit. Here’s 15% off to come and see.', button: 'See what’s new' },
  'Christmas gift guide': { image: `${STORE}/lumos/room-living.jpg`, headline: 'The gift guide is here', text: 'Sorted by who it’s for, and by what you want to spend.', button: 'Find a gift' },
  'Table for two': { image: `${STORE}/lumos/room-dining.jpg`, headline: 'A table for two', text: 'This month’s menu, and the evenings we still have room.', button: 'Book a table' },
  'Weekend escapes': { image: `${STORE}/aurora/hero-trail.jpg`, headline: 'Somewhere else by Friday', text: 'Five short trips that need no planning.', button: 'Pick a weekend' },
  'Wellness check-in': { image: `${STORE}/vitaheal/story-unwind.jpg`, headline: 'How are you, really?', text: 'Three small habits for a calmer January.', button: 'Start with one' },
  'New year, new range': { image: `${STORE}/northfold/tile-outerwear.jpg`, headline: 'New year, new range', text: 'The first pieces of the season are here.', button: 'See the range' },
  'Tell us how we did': { headline: 'Tell us how we did', text: 'Two questions about your last order. It takes a minute.', button: 'Answer now' },
  'Menu refresh': { image: `${STORE}/daybloom/tile-gut.jpg`, headline: 'The menu has changed', text: 'Four new dishes, and two old favorites back by request.', button: 'See the menu' },
  'Feature release notes': { headline: 'What’s new this month', text: 'Faster search, saved filters and dark mode.', button: 'Read the notes' },
  'Summer clearance': { image: `${STORE}/aurora/tile-layers.jpg`, headline: 'Summer clearance', text: 'Up to 40% off while sizes last.', button: 'Shop clearance' },
  'Loyalty rewards': { image: `${STORE}/daybloom/story-subscribe.jpg`, headline: 'You’ve earned a reward', text: 'Your points are ready to spend on your next order.', button: 'Use my points' },
}

/** A library template's blocks. */
export const libraryEmailBlocks = (name: string): EmailBlock[] => startingBlocks(LIBRARY[name] ?? { headline: name })

/** A sample email a journey step names ("Welcome Email"), or none. */
export function sampleEmailNamed(name: string): EmailBlock[] | undefined {
  const words = Object.entries(BY_NAME).find(([start]) => start.toLowerCase() === name.toLowerCase())?.[1]
  return words && startingBlocks(words)
}

/** The blocks of a sample email. One with no words of its own starts as a new email does, under its name. */
export function sampleEmailBlocks(email: { id: number; name: string }): EmailBlock[] {
  return startingBlocks(ANNOUNCEMENTS[email.id] ?? BY_NAME[email.name.split(' — ')[0]!] ?? { headline: email.name })
}
