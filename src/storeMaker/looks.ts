// What a brand looks like before anyone has said much about it: the looks Da Vinci starts
// from, by the feel the merchant asks for and what they sell. The AI may answer with a look
// of its own; these are what it is measured against, and what a store gets when the AI does
// not answer. Pure: `npm run test:store-maker` runs it in Node.

export const SHOP_KINDS = [
  'ceramics', 'candles', 'drinks', 'coffee', 'food', 'sweets', 'beauty', 'wellness', 'clothing', 'jewellery',
  'pets', 'plants', 'kids', 'home', 'stationery', 'sport', 'tech', 'art', 'general',
] as const
export type ShopKind = (typeof SHOP_KINDS)[number]

export const FEELS = ['bold', 'warm', 'calm', 'clean', 'premium'] as const
export type Feel = (typeof FEELS)[number]

export type Corner = 'sharp' | 'soft' | 'round'

/** The five colours a brand has, each named by its job. */
export interface Palette {
  /** The brand's own colour: headers, buttons. */
  main: string
  /** The one that stands out against it: badges, small accents. */
  pop: string
  /** A quiet band of colour behind things. */
  soft: string
  /** The page. */
  paper: string
  /** The words. */
  ink: string
}

export interface Look {
  id: string
  feel: Feel
  /** The kinds of shop it suits best. It can still be offered to any other. */
  kinds: readonly ShopKind[]
  palette: Palette
  headingFont: string
  bodyFont: string
  corner: Corner
}

export const LOOKS: readonly Look[] = [
  // Bold and playful
  { id: 'cobalt', feel: 'bold', kinds: ['drinks', 'art', 'sport', 'ceramics'], palette: { main: '#2438c9', pop: '#ff7a59', soft: '#dce2ff', paper: '#fbfaf6', ink: '#12152e' }, headingFont: 'Bricolage Grotesque', bodyFont: 'DM Sans', corner: 'round' },
  { id: 'tomato', feel: 'bold', kinds: ['food', 'coffee'], palette: { main: '#cf2f1b', pop: '#ffc93c', soft: '#ffe7d6', paper: '#fffbf4', ink: '#2a0f0a' }, headingFont: 'Bricolage Grotesque', bodyFont: 'Figtree', corner: 'soft' },
  { id: 'grass', feel: 'bold', kinds: ['pets', 'plants', 'kids'], palette: { main: '#0b6b3a', pop: '#ff9ec7', soft: '#dcf2de', paper: '#fcfcf7', ink: '#0c2417' }, headingFont: 'Fredoka', bodyFont: 'Figtree', corner: 'round' },
  { id: 'plum', feel: 'bold', kinds: ['sweets', 'kids', 'beauty'], palette: { main: '#6d28a8', pop: '#f7d046', soft: '#eedffb', paper: '#fdfbff', ink: '#230d38' }, headingFont: 'Fredoka', bodyFont: 'DM Sans', corner: 'round' },
  // Warm and homemade
  { id: 'terracotta', feel: 'warm', kinds: ['ceramics', 'home', 'art'], palette: { main: '#b5472b', pop: '#2e4bc6', soft: '#f8e4d5', paper: '#fffaf3', ink: '#2b1710' }, headingFont: 'Fraunces', bodyFont: 'DM Sans', corner: 'soft' },
  { id: 'mustard', feel: 'warm', kinds: ['food', 'pets', 'kids'], palette: { main: '#e3a21a', pop: '#7a2e1f', soft: '#fbefcf', paper: '#fffcf5', ink: '#2c1d08' }, headingFont: 'Bricolage Grotesque', bodyFont: 'Figtree', corner: 'round' },
  { id: 'espresso', feel: 'warm', kinds: ['coffee', 'sweets', 'candles'], palette: { main: '#5b3a29', pop: '#e2873b', soft: '#f0e2d3', paper: '#fdf9f4', ink: '#24150d' }, headingFont: 'Source Serif 4', bodyFont: 'Figtree', corner: 'soft' },
  // Calm and natural
  { id: 'sage', feel: 'calm', kinds: ['plants', 'wellness', 'beauty'], palette: { main: '#4b6853', pop: '#d9a05b', soft: '#e3ebe1', paper: '#fbfbf8', ink: '#1e2a22' }, headingFont: 'Fraunces', bodyFont: 'Figtree', corner: 'soft' },
  { id: 'sea', feel: 'calm', kinds: ['beauty', 'home', 'clothing'], palette: { main: '#2f6573', pop: '#e8b7a0', soft: '#dcebee', paper: '#fafcfc', ink: '#132a30' }, headingFont: 'Source Serif 4', bodyFont: 'DM Sans', corner: 'soft' },
  { id: 'clay', feel: 'calm', kinds: ['candles', 'ceramics', 'home'], palette: { main: '#95563a', pop: '#7c9a92', soft: '#f1e4da', paper: '#fcfaf7', ink: '#2e1c13' }, headingFont: 'Fraunces', bodyFont: 'Figtree', corner: 'round' },
  // Clean and modern
  { id: 'graphite', feel: 'clean', kinds: ['tech', 'stationery', 'clothing', 'general'], palette: { main: '#1f2937', pop: '#2f6bff', soft: '#e9edf5', paper: '#ffffff', ink: '#111827' }, headingFont: 'Space Grotesk', bodyFont: 'Inter', corner: 'sharp' },
  { id: 'signal', feel: 'clean', kinds: ['tech', 'drinks', 'wellness'], palette: { main: '#1b4dff', pop: '#ffb800', soft: '#e3eaff', paper: '#ffffff', ink: '#0b1533' }, headingFont: 'Inter', bodyFont: 'Inter', corner: 'soft' },
  { id: 'pine', feel: 'clean', kinds: ['sport', 'plants', 'pets'], palette: { main: '#14532d', pop: '#ff7a1a', soft: '#e1eee5', paper: '#fdfefc', ink: '#0c1f13' }, headingFont: 'Barlow Condensed', bodyFont: 'Barlow', corner: 'sharp' },
  // Quiet and premium
  { id: 'brass', feel: 'premium', kinds: ['jewellery', 'candles', 'general'], palette: { main: '#1c1b1a', pop: '#b08d57', soft: '#efebe4', paper: '#fbfaf8', ink: '#1c1b1a' }, headingFont: 'Instrument Serif', bodyFont: 'Inter', corner: 'sharp' },
  { id: 'claret', feel: 'premium', kinds: ['sweets', 'jewellery', 'drinks'], palette: { main: '#5e1428', pop: '#c9a27a', soft: '#f3e7e4', paper: '#fdfaf8', ink: '#2a0a13' }, headingFont: 'Instrument Serif', bodyFont: 'DM Sans', corner: 'sharp' },
  { id: 'midnight', feel: 'premium', kinds: ['clothing', 'beauty', 'home'], palette: { main: '#172a45', pop: '#c7a664', soft: '#e5eaf1', paper: '#fbfcfd', ink: '#0f1b2d' }, headingFont: 'Source Serif 4', bodyFont: 'Inter', corner: 'sharp' },
]

/** What each feel says about itself: the words on its button, on the brand card, and how the brand talks. */
export const FEEL_TEXT: Readonly<Record<Feel, { button: string; words: string; voice: string; says: string; avoids: string }>> = {
  bold: { button: 'Bold and playful', words: 'Bold, bright and playful', voice: 'Short, cheerful and a little cheeky, like a friend with good news.', says: 'Pick one. Pick two. We won’t tell.', avoids: 'We are pleased to announce our new range.' },
  warm: { button: 'Warm and homemade', words: 'Warm, homemade and easy to like', voice: 'Friendly and down to earth, the way the maker would say it.', says: 'Made to be used, not saved for best.', avoids: 'Premium quality solutions for your home.' },
  calm: { button: 'Calm and natural', words: 'Calm, natural and unhurried', voice: 'Plain and unhurried. One thought at a time.', says: 'Take your time. It will be here.', avoids: 'HURRY! Last chance to buy!' },
  clean: { button: 'Clean and modern', words: 'Clean, modern and to the point', voice: 'Clear and direct. Facts first, no filler.', says: 'What it is, what it costs, when it arrives.', avoids: 'A revolutionary, game-changing experience.' },
  premium: { button: 'Quiet and premium', words: 'Quiet, considered and premium', voice: 'Few words, well chosen. It never shouts.', says: 'Made well. Kept for years.', avoids: 'Best deals of the season, up to 70% off!!!' },
}

interface KindFacts {
  /** The feel a shop of this kind gets when the merchant leaves it to Da Vinci. */
  feel: Feel
  /** What it sells, when the merchant's own words do not say it plainly. */
  goods: string
  /** Three guesses at who buys it. The first is what "Decide for me" takes. */
  buyers: readonly [string, string, string]
  /** Names to offer when the shop has none. */
  names: readonly [string, string, string]
  /** Words that give the kind away. */
  words: RegExp
}

export const KINDS: Readonly<Record<ShopKind, KindFacts>> = {
  ceramics: { feel: 'warm', goods: 'handmade ceramics', buyers: ['People who like a home with handmade things in it', 'Coffee drinkers with a favorite mug', 'Anyone looking for a gift that lasts'], names: ['Softkiln', 'Third Glaze', 'Slow Clay'], words: /\b(ceramics?|potter(?:y|s)?|stoneware|porcelain|clay|glaze[ds]?|kiln|mugs?|vases?)\b/ },
  candles: { feel: 'calm', goods: 'candles', buyers: ['People who wind down at home in the evening', 'Friends looking for an easy gift', 'Hosts who like a well-set table'], names: ['Low Wick', 'Evenlight', 'Ember Room'], words: /\b(candles?|wax melts?|soy wax|incense|diffusers?|home fragrances?)\b/ },
  drinks: { feel: 'bold', goods: 'drinks', buyers: ['People in their 20s and 30s who want something fun at 3pm', 'Friends stocking up for the weekend', 'Hosts who like a full fridge'], names: ['Fizzwell', 'Loud Water', 'Third Sip'], words: /\b(drinks?|soda|sodas|kombucha|juices?|lemonade|energy tablets?|fizzy|sparkling|tea|teas|wine|beer|gin|spirits?)\b/ },
  coffee: { feel: 'warm', goods: 'coffee', buyers: ['People who make their own coffee every morning', 'Offices that care about what is in the pot', 'Coffee lovers looking for something new'], names: ['Slow Kettle', 'Morning Roast', 'Second Cup'], words: /\b(coffees?|espresso|roast(?:s|ers?|ery|ed)?|beans?|cold brew)\b/ },
  food: { feel: 'bold', goods: 'small-batch food', buyers: ['Home cooks who like to try things', 'Food lovers buying a gift', 'Busy people who still want to eat well'], names: ['Good Larder', 'Hot Spoon', 'Pantry Loud'], words: /\b(food|sauces?|hot sauce|snacks?|granola|jam|honey|pasta|spices?|olive oil|bread|sourdough|baking|cheese|pickles?|nuts|noodles?)\b/ },
  sweets: { feel: 'bold', goods: 'sweets', buyers: ['Anyone with a sweet tooth', 'People buying a small treat for a friend', 'Families planning a party'], names: ['Sugar Parade', 'Sweet Riot', 'Little Crumb'], words: /\b(sweets?|cand(?:y|ies)|chocolates?|cakes?|cookies?|biscuits?|brownies?|fudge|gummies|liquorice|licorice|desserts?|donuts?)\b/ },
  beauty: { feel: 'calm', goods: 'skincare', buyers: ['People who keep their routine short', 'People with sensitive skin', 'Anyone who likes a calm start to the day'], names: ['Bare Hour', 'Softly', 'Plain Skin'], words: /\b(beauty|skin ?care|make-?up|cosmetics?|soaps?|lotions?|serums?|lipsticks?|perfumes?|fragrances?|shampoo|hair ?care|nail polish)\b/ },
  wellness: { feel: 'calm', goods: 'wellness products', buyers: ['People building one good habit at a time', 'Busy adults who want something simple', 'People who already look after themselves'], names: ['Dayroot', 'Even Keel', 'Well Kept'], words: /\b(wellness|supplements?|vitamins?|yoga|meditation|essential oils?|bath salts?|protein|collagen)\b/ },
  clothing: { feel: 'clean', goods: 'clothing', buyers: ['People who buy fewer, better clothes', 'People who dress for the weather, not the season', 'Anyone tired of fast fashion'], names: ['Plainweave', 'Common Thread', 'Hem & Hour'], words: /\b(cloth(?:es|ing)|t-?shirts?|shirts?|trousers|pants|shorts|skirts?|coats?|tees?|dress(?:es)?|hoodies?|knitwear|jumpers?|sweaters?|jackets?|jeans|socks?|shoes?|sneakers?|bags?|fashion|swimwear|scarves|hats?|streetwear)\b/ },
  jewellery: { feel: 'premium', goods: 'jewelry', buyers: ['People marking a moment that matters', 'People who wear the same few pieces every day', 'Partners looking for the right gift'], names: ['Fine Hour', 'Low Tide Gold', 'Quiet Stone'], words: /\b(jewel(?:le)?ry|rings?|necklaces?|earrings?|bracelets?|gold|silver|gemstones?|watches)\b/ },
  pets: { feel: 'bold', goods: 'things for pets', buyers: ['Owners who treat the dog like family', 'First-time puppy and kitten owners', 'People with a picky eater at home'], names: ['Good Paw', 'Tailwag Supply', 'Muddy Walks'], words: /\b(pets?|dogs?|cats?|pupp(?:y|ies)|kittens?|leash(?:es)?|collars?|dog treats?|aquariums?)\b/ },
  plants: { feel: 'calm', goods: 'plants', buyers: ['City people with one good windowsill', 'New plant owners who want an easy start', 'Gardeners planning the next season'], names: ['Windowsill', 'Slow Fern', 'Green Hour'], words: /\b(plants?|flowers?|bouquets?|seeds?|gardens?|gardening|succulents?|houseplants?|bonsai|terrariums?)\b/ },
  kids: { feel: 'bold', goods: 'things for kids', buyers: ['Parents of children under six', 'Grandparents looking for a gift', 'Families who like to play together'], names: ['Little Riot', 'Big Puddle', 'Paper Rocket'], words: /\b(kids?|child(?:ren)?|bab(?:y|ies)|toddlers?|toys?|nursery|puzzles?|board games?|card games?)\b/ },
  home: { feel: 'warm', goods: 'things for the home', buyers: ['People making a first home their own', 'People who would rather buy it once', 'Renters who want warmth without the building work'], names: ['Warm Corner', 'House & Hour', 'Good Rooms'], words: /\b(home|furniture|(?:arm)?chairs?|sofas?|stools?|tables?|nightstands?|shelves|lamps?|lighting|cushions?|blankets?|rugs?|kitchen|tableware|towels?|bedding|linens|interiors?|decor|homeware)\b/ },
  stationery: { feel: 'clean', goods: 'stationery', buyers: ['People who still write things down', 'Students and teachers', 'People who like a tidy desk'], names: ['Margin Notes', 'Blank Page', 'Desk Weather'], words: /\b(stationery|notebooks?|journals?|planners?|pens?|pencils?|greeting cards?|paper goods|stickers?|calendars?)\b/ },
  sport: { feel: 'clean', goods: 'sports gear', buyers: ['People who train before work', 'Weekend cyclists, runners and hikers', 'Beginners buying their first kit'], names: ['Early Miles', 'Second Wind', 'Long Way Up'], words: /\b(sports?|fitness|gym|cycling|bikes?|bicycles?|running|hiking|climbing|surf(?:ing|boards?)?|skate(?:boards?)?|camping|outdoor|golf|tennis|padel)\b/ },
  tech: { feel: 'clean', goods: 'tech accessories', buyers: ['People who work from more than one place', 'People who want their desk to look good too', 'Early adopters'], names: ['Plug & Quiet', 'Desk Signal', 'Small Current'], words: /\b(tech|phones?|laptops?|keyboards?|headphones?|chargers?|gadgets?|smart ?home|electronics?|cables?|speakers?|cameras?|gaming|retro games?|consoles?)\b/ },
  art: { feel: 'bold', goods: 'art prints', buyers: ['People with a bare wall and an opinion', 'First-time art buyers', 'People looking for a gift with a story'], names: ['Loud Wall', 'Good Prints', 'Paper Weather'], words: /\b(art|prints|posters?|paintings?|illustrations?|photography|sculptures?|frames?)\b/ },
  general: { feel: 'clean', goods: 'things worth keeping', buyers: ['People who care where things come from', 'People buying a gift', 'Regulars who come back every month'], names: ['Good Counter', 'Small Hours', 'Corner Supply'], words: /$^/ },
}

/** The looks for a shop, best first: the feel asked for, then what it sells, then everything else. Never empty, never the same look twice. */
export function looksFor(kind: ShopKind, feel: Feel = KINDS[kind].feel): Look[] {
  const rank = (look: Look) => (look.feel === feel ? 0 : 2) + (look.kinds.includes(kind) ? 0 : 1)
  return [...LOOKS].sort((a, b) => rank(a) - rank(b))
}
