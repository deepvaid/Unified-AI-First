// What the sample emails say: a real headline, a picture and products, where every one of them used to
// read "Hi, here is what is new this month" under its own file name.
// Pure, so node:test runs it (tests/marketing/).

import { CATALOGUE } from '../business/catalogue.ts'
import { productArt } from '../business/productArt.ts'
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

/** The drawn picture of one of the shop's products, by its id. */
const pictureOf = (id: number): string => productArt(CATALOGUE[id - 1000]!)

/** What the scooter shop's sample campaigns send, by campaign id (useCampaigns). One with no words here is a draft whose email nobody has written yet. */
const CAMPAIGNS: Record<number, Words> = {
  1: { image: pictureOf(1008), imageAlt: 'Northlane Ridge e-bike', headline: 'You’re in a day early', text: 'Hi {{ first_name }}, Black Friday opens to VIPs now and to everyone else tomorrow.', button: 'Shop before everyone', products: ['1004', '1010', '1017'] },
  2: { image: pictureOf(1003), imageAlt: 'Boltline Glide 350', headline: 'Welcome to Scooter Village', text: 'Hi {{ first_name }}, good to have you. Here is where most new riders start.', button: 'Find your first ride', products: ['1003', '1010', '1029'] },
  3: { image: pictureOf(1017), imageAlt: 'Front and rear light set', headline: '24 hours, then it’s gone', text: 'Hi {{ first_name }}, our Cyber Monday prices end at midnight. No code needed.', button: 'Shop Cyber Monday', products: ['1005', '1012', '1031'] },
  4: { image: pictureOf(1004), imageAlt: 'Boltline Commuter Max', headline: 'Meet the Commuter Max', text: 'Hi {{ first_name }}, a longer ride on one charge, and it folds under your desk.', button: 'See it first', products: ['1004'] },
  5: { image: pictureOf(1012), imageAlt: 'Halocap light-up commuter helmet', headline: 'Gifts for people who ride', text: 'Hi {{ first_name }}, from stocking fillers to the big one under the tree.', button: 'Open the gift guide', products: ['1012', '1021', '1038'] },
  6: { image: pictureOf(1007), imageAlt: 'Northlane Metro e-bike', headline: 'Thank you for this year', text: 'Hi {{ first_name }}, new shops, new riders and a lot of miles. Here is the year in five pictures.', button: 'Look back with us' },
  7: { image: pictureOf(1003), imageAlt: 'Boltline Glide 350', headline: 'New year, better commute', text: 'Hi {{ first_name }}, the January sale is on across scooters, helmets and lights.', button: 'Shop the sale', products: ['1003', '1011', '1017'] },
  8: { image: pictureOf(1021), imageAlt: 'Brass handlebar bell', headline: 'A gift with a nice ring to it', text: 'Hi {{ first_name }}, small things for the person you ride with.', button: 'Find a gift', products: ['1021', '1038', '1011'] },
  9: { image: pictureOf(1027), imageAlt: 'Tune-up and safety check', headline: 'It’s been a while', text: 'Hi {{ first_name }}, bring your ride in and we’ll check it over. Then see what’s new.', button: 'Come back and see', products: ['1027', '1030'] },
  10: { image: pictureOf(1007), imageAlt: 'Northlane Metro e-bike', headline: 'Spring, before it’s in store', text: 'Hi {{ first_name }}, a first look at what we’re unpacking for the new season.', button: 'Take a first look', products: ['1007', '1005', '1018'] },
  11: { image: pictureOf(1009), imageAlt: 'Northlane Fold 20 e-bike', headline: 'This one isn’t on the site', text: 'Hi {{ first_name }}, a sale for our VIPs only. Please don’t forward it.', button: 'Open the secret sale', products: ['1009', '1004', '1010'] },
  12: { image: pictureOf(1001), imageAlt: 'Boltline Trail 500', headline: 'The Trail 500 is here', text: 'Hi {{ first_name }}, big tires and a longer deck, for the roads that aren’t roads.', button: 'See the Trail 500', products: ['1001', '1014'] },
  13: { image: pictureOf(1005), imageAlt: 'Boltline City Lite folding scooter', headline: 'Still thinking it over?', text: 'Hi {{ first_name }}, we saved your cart. It’s one click away.', button: 'Return to your cart' },
  15: { image: pictureOf(1010), imageAlt: 'Halocap urban helmet', headline: '40% off for 4 hours', text: 'Hi {{ first_name }}, everything in the shop. The clock has started.', button: 'Shop the flash sale', products: ['1010', '1003', '1031'] },
  16: { image: pictureOf(1012), imageAlt: 'Halocap light-up commuter helmet', headline: 'Be seen from both sides', text: 'Hi {{ first_name }}, the new Halocap has a light built into the back and the front.', button: 'Meet the helmet', products: ['1012'] },
  17: { image: pictureOf(1039), imageAlt: 'Scooter Village gift card', headline: 'Your points expire soon', text: 'Hi {{ first_name }}, spend them before April on anything in the shop.', button: 'Use my points' },
  18: { image: pictureOf(1033), imageAlt: 'Scooter carry strap', headline: 'Making room for spring', text: 'Hi {{ first_name }}, last season’s stock at prices that will move it.', button: 'Shop the clear-out', products: ['1033', '1034', '1032'] },
  19: { image: pictureOf(1039), imageAlt: 'Scooter Village gift card', headline: 'Happy birthday, {{ first_name }}', text: 'Here’s a coupon from all of us. It works on anything for 30 days.', button: 'Use my coupon' },
  22: { image: pictureOf(1026), imageAlt: 'Spare battery', headline: 'Your ride misses you', text: 'Hi {{ first_name }}, a new battery or fresh tires can make it feel new again.', button: 'Get it going', products: ['1026', '1022', '1027'] },
  23: { image: pictureOf(1031), imageAlt: 'Phone mount', headline: 'How is it going so far?', text: 'Hi {{ first_name }}, tell other riders what you think of your order. It takes a minute.', button: 'Write a review' },
  26: { image: pictureOf(1003), imageAlt: 'Boltline Glide 350', headline: 'Ride season starts now', text: 'Hi {{ first_name }}, 25% off every scooter to get you out of the house.', button: 'Shop scooters', products: ['1003', '1004', '1005'] },
  27: { image: pictureOf(1006), imageAlt: 'Boltline Junior 150 kids scooter', headline: 'Two days, and no chocolate', text: 'Hi {{ first_name }}, our Easter sale is on through Sunday night.', button: 'Shop Easter prices', products: ['1006', '1013', '1021'] },
  28: { image: pictureOf(1019), imageAlt: 'Knee and elbow pads', headline: 'New gear has landed', text: 'Hi {{ first_name }}, helmets and pads for the new season, in every size.', button: 'See the new gear', products: ['1019', '1011', '1014'] },
  29: { image: pictureOf(1007), imageAlt: 'Northlane Metro e-bike', headline: 'For the mom who’d rather ride', text: 'Hi {{ first_name }}, easy to step through, easy to love.', button: 'See the picks', products: ['1007', '1032', '1021'] },
  30: { image: pictureOf(1008), imageAlt: 'Northlane Ridge e-bike', headline: 'Up to 40% off this weekend', text: 'Hi {{ first_name }}, our biggest sale before summer runs through Monday.', button: 'Shop Memorial Day', products: ['1008', '1004', '1029'] },
  31: { image: pictureOf(1036), imageAlt: 'Mini floor pump', headline: 'Ride smarter this summer', text: 'Hi {{ first_name }}, five things our mechanics do before a hot-weather commute.', button: 'Read the guide', products: ['1036', '1031', '1032'] },
  32: { image: pictureOf(1015), imageAlt: 'Brightbeam 800 front light', headline: 'Blink and you’ll miss it', text: 'Hi {{ first_name }}, 40% off for four hours, for the Fourth.', button: 'Shop before it ends', products: ['1015', '1003', '1010'] },
  33: { image: pictureOf(1005), imageAlt: 'Boltline City Lite folding scooter', headline: 'Beat the campus shuttle', text: 'Hi {{ first_name }}, student prices on the scooters that fit under a desk.', button: 'See student deals', products: ['1005', '1029', '1032'] },
  34: { image: pictureOf(1035), imageAlt: 'Waterproof pannier', headline: 'Last chance for summer prices', text: 'Hi {{ first_name }}, when it’s gone, it’s gone until next year.', button: 'Shop clearance', products: ['1035', '1033', '1018'] },
  35: { image: pictureOf(1004), imageAlt: 'Boltline Commuter Max', headline: 'Take the long way home', text: 'Hi {{ first_name }}, our Labor Day sale lasts as long as the weekend does.', button: 'Shop the weekend', products: ['1004', '1007', '1010'] },
  36: { image: pictureOf(1017), imageAlt: 'Front and rear light set', headline: 'Is your ride ready for fall?', text: 'Hi {{ first_name }}, lights, a good lock and a tune-up. That’s the whole list.', button: 'Get it ready', products: ['1017', '1029', '1027'] },
  101: { image: pictureOf(1018), imageAlt: 'Reflective commuter vest', headline: 'Be the brightest thing out there', text: 'Hi {{ first_name }}, lights and reflectives for the darkest ride of the year.', button: 'Light up my ride', products: ['1018', '1016', '1015'] },
  102: { image: pictureOf(1038), imageAlt: 'Riding gloves', headline: 'Warm hands, good grip', text: 'Hi {{ first_name }}, the cold-weather gear is in, and it won’t slow you down.', button: 'Shop cold-weather gear', products: ['1038', '1034', '1015'] },
  103: { image: pictureOf(1007), imageAlt: 'Northlane Metro e-bike', headline: 'Three days of good prices', text: 'Hi {{ first_name }}, the Veterans Day sale runs all weekend.', button: 'Shop the weekend', products: ['1007', '1003', '1011'] },
  104: { image: pictureOf(1021), imageAlt: 'Brass handlebar bell', headline: 'What our riders are wishing for', text: 'Hi {{ first_name }}, the things you saved most this year, in one list.', button: 'See the list', products: ['1021', '1012', '1031'] },
  105: { image: pictureOf(1008), imageAlt: 'Northlane Ridge e-bike', headline: 'Thank you. Here’s what’s next', text: 'Hi {{ first_name }}, you see next year’s range before anyone else does.', button: 'Look ahead', products: ['1008', '1009'] },
  106: { image: pictureOf(1034), imageAlt: 'Rain cover', headline: 'Order by Friday for the holidays', text: 'Hi {{ first_name }}, these are the last dates we can promise. After that, try a gift card.', button: 'Order in time', products: ['1012', '1038', '1039'] },
}

/** The number a sample campaign's email has in Email content: clear of the other samples' (useContent). */
const CAMPAIGN_EMAIL = 8000

/** The email content a sample campaign sends, or none: a draft nobody has written yet. */
export const sampleCampaignContentId = (campaignId: number): number | undefined =>
  CAMPAIGNS[campaignId] && CAMPAIGN_EMAIL + campaignId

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
  return startingBlocks(ANNOUNCEMENTS[email.id] ?? CAMPAIGNS[email.id - CAMPAIGN_EMAIL] ?? BY_NAME[email.name.split(' — ')[0]!] ?? { headline: email.name })
}
