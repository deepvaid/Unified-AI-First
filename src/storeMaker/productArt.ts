// What a product looks like before it has a photo: a flat drawing of the thing itself, in the
// brand's own colours, so a store with no photos still looks like one shop. Never a photo of
// something that is not the merchant's. Deterministic SVG, returned as a data URI an <img> can
// show. Pure. (src/storefront/packShot.ts draws the demo stores' packs, with their names on.)

import { contrastRatio } from '../utils/brandContrast.ts'
import type { Palette, ShopKind } from './looks.ts'

export const ART_SHAPES = [
  'mug', 'bowl', 'plate', 'vase', 'bottle', 'can', 'jar', 'bag', 'box', 'candle', 'tee', 'tote', 'ring', 'necklace', 'plant', 'flowers',
  'book', 'print', 'bone', 'blocks', 'soap', 'tube', 'lamp', 'chair', 'bike', 'game', 'bar', 'cookie', 'loaf', 'trousers', 'shoe', 'hat', 'scarf', 'tag', 'set',
] as const
export type ArtShape = (typeof ART_SHAPES)[number]

/** The words that say which drawing a product is, the more telling first: a "candle jar" is a candle. */
const SHAPE_WORDS: readonly [ArtShape, RegExp][] = [
  ['candle', /\b(candles?|wax melts?|tealights?)\b/i],
  ['mug', /\b(mugs?|cups?|tumblers?|espresso cups?)\b/i],
  ['bowl', /\b(bowls?|dish(?:es)?|ramekins?|bannetons?|baskets?)\b/i],
  ['plate', /\b(plates?|platters?|saucers?|trays?)\b/i],
  ['vase', /\b(vases?|jugs?|pitchers?|teapots?|carafes?|urns?)\b/i],
  ['tote', /\b(totes?|handbags?|backpacks?|purses?|tote bags?)\b/i],
  ['trousers', /\b(trousers|pants|jeans|shorts|leggings|joggers|chinos)\b/i],
  ['shoe', /\b(shoes?|sneakers?|boots?|trainers|sandals?|slippers?|loafers?)\b/i],
  ['hat', /\b(hats?|beanies?|caps?|bonnets?)\b/i],
  ['scarf', /\b(scar(?:f|ves|fs)|shawls?|blankets?|throws?|wraps?|towels?)\b/i],
  ['tee', /\b(t-?shirts?|tees?|shirts?|hoodies?|sweaters?|jumpers?|sweatshirts?|jackets?|dress(?:es)?|tops?|knitwear|cardigans?|coats?|clothing|clothes)\b/i],
  ['necklace', /\b(necklaces?|pendants?|chains?|bracelets?)\b/i],
  ['ring', /\b(rings?|earrings?|studs?|hoops?|jewel(?:le)?ry)\b/i],
  ['bone', /\b(dog|puppy|cat|kitten|pet|chews?|treats?)\b/i],
  ['flowers', /\b(flowers?|bouquets?|roses?|tulips?|wreaths?)\b/i],
  ['plant', /\b(plants?|succulents?|ferns?|cact(?:us|i)|monsteras?|bonsai|seeds?|herbs?|planters?)\b/i],
  ['cookie', /\b(cookies?|biscuits?|brownies?|donuts?|macarons?|crackers?|cupcakes?)\b/i],
  ['bar', /\b(chocolates?|chocolate bars?|fudge|nougat|granola bars?|energy bars?)\b/i],
  ['loaf', /\b(bread|loaf|loaves|sourdough|cakes?|baking)\b/i],
  ['bag', /\b(coffees?|beans|teas?|granola|sweets|cand(?:y|ies)|snacks?|chips|nuts|spices?|pasta|flour|rice|gummies)\b/i],
  ['bottle', /\b(bottles?|sauces?|oils?|wines?|gins?|beers?|syrups?|vinegars?|shampoos?|perfumes?|fragrances?|serums?|lotions?|kombucha|juices?)\b/i],
  ['can', /\b(cans?|sodas?|drinks?|tablets?|seltzers?|lemonades?|energy)\b/i],
  ['jar', /\b(jars?|jams?|honey|pickles?|creams?|balms?|butters?|masks?|scrubs?|supplements?|vitamins?|protein|collagen)\b/i],
  ['soap', /\b(soaps?|shampoo bars?|bath bombs?)\b/i],
  ['tube', /\b(tubes?|moisturi[sz]ers?|cleansers?|sunscreens?|hand creams?|skincare|toothpaste|lipsticks?)\b/i],
  ['book', /\b(books?|notebooks?|journals?|planners?|diar(?:y|ies)|calendars?|cards?|stationery)\b/i],
  ['print', /\b(prints?|posters?|paintings?|art|illustrations?|frames?|canvas(?:es)?|photographs?)\b/i],
  ['lamp', /\b(lamps?|lights?|lanterns?|lighting)\b/i],
  ['chair', /\b(chairs?|sofas?|stools?|armchairs?|benches|bench|furniture)\b/i],
  ['bike', /\b(bikes?|bicycles?|scooters?)\b/i],
  ['game', /\b(consoles?|games?|controllers?|gaming)\b/i],
  ['blocks', /\b(toys?|blocks?|puzzles?|rattles?)\b/i],
  ['box', /\b(box(?:es)?|kits?|gift sets?|hampers?)\b/i],
]

const KIND_SHAPES: Readonly<Record<ShopKind, ArtShape>> = {
  ceramics: 'vase', candles: 'candle', drinks: 'can', coffee: 'bag', food: 'jar', sweets: 'bag', beauty: 'tube', wellness: 'jar', clothing: 'tee', jewellery: 'ring',
  pets: 'bone', plants: 'plant', kids: 'blocks', home: 'lamp', stationery: 'book', sport: 'bike', tech: 'box', art: 'print', general: 'tag',
}

/** The drawing a product's own name asks for; null when it says nothing about its shape. */
export const shapeNamed = (name: string): ArtShape | null => SHAPE_WORDS.find(([, words]) => words.test(name))?.[0] ?? null

/** The drawing for a product: what its name says, or else what the shop sells. A pendant hangs from a neck, and in a shop for the home from the ceiling. */
export const shapeFor = (name: string, kind: ShopKind): ArtShape => (kind === 'home' && /\bpendants?\b/i.test(name) ? 'lamp' : shapeNamed(name) ?? KIND_SHAPES[kind])

interface Inks {
  /** The thing itself. */
  body: string
  /** Its glaze, label or lid. */
  detail: string
  /** A lighter part: a rim, a page. */
  light: string
}

/** Each thing drawn inside a 400×400 box, standing on y = 320. */
const DRAW: Readonly<Record<Exclude<ArtShape, 'set'>, (ink: Inks) => string>> = {
  mug: ({ body, detail, light }) => `<path d="M262 178h22a42 42 0 0 1 0 84h-22" fill="none" stroke="${body}" stroke-width="22"/><path d="M112 142h152v132a46 46 0 0 1-46 46h-60a46 46 0 0 1-46-46z" fill="${body}"/><path d="M112 232c26-16 50 10 76-4s50-10 76 6v40a46 46 0 0 1-46 46h-60a46 46 0 0 1-46-46z" fill="${detail}"/><ellipse cx="188" cy="142" rx="76" ry="14" fill="${light}"/>`,
  bowl: ({ body, detail, light }) => `<path d="M78 184h244c0 82-46 124-88 130v6h-68v-6c-42-6-88-48-88-130z" fill="${body}"/><path d="M96 246c36-18 70 12 104-2s70-14 104 4c-18 42-46 62-70 66v6h-68v-6c-24-4-54-26-70-68z" fill="${detail}"/><ellipse cx="200" cy="184" rx="122" ry="22" fill="${light}"/>`,
  plate: ({ body, detail, light }) => `<circle cx="200" cy="204" r="122" fill="${body}"/><circle cx="200" cy="204" r="84" fill="${light}"/><path d="M142 226a60 60 0 0 0 104 14" fill="none" stroke="${detail}" stroke-width="12" stroke-linecap="round"/>`,
  vase: ({ body, detail, light }) => `<path d="M200 92C196 60 178 42 158 38M200 92c2-34 18-56 44-62" fill="none" stroke="${detail}" stroke-width="7" stroke-linecap="round"/><ellipse cx="152" cy="36" rx="20" ry="12" fill="${detail}" transform="rotate(18 152 36)"/><ellipse cx="250" cy="28" rx="20" ry="12" fill="${detail}" transform="rotate(-20 250 28)"/><path d="M168 92h64v30c0 32 58 50 58 112 0 56-38 86-90 86s-90-30-90-86c0-62 58-80 58-112z" fill="${body}"/><path d="M113 214c30-16 58 12 88-2s58-12 86 2c2 6 3 13 3 20 0 56-38 86-90 86s-90-30-90-86c0-7 1-14 3-20z" fill="${detail}"/><ellipse cx="200" cy="92" rx="32" ry="7" fill="${light}"/>`,
  bottle: ({ body, detail, light }) => `<rect x="176" y="50" width="48" height="34" rx="6" fill="${detail}"/><path d="M180 84h40v42c0 20 38 28 38 64v110a20 20 0 0 1-20 20h-76a20 20 0 0 1-20-20V190c0-36 38-44 38-64z" fill="${body}"/><rect x="142" y="204" width="116" height="78" fill="${light}"/><circle cx="200" cy="243" r="22" fill="${detail}"/>`,
  can: ({ body, detail, light }) => `<path d="M146 78h108l14 22v200l-14 20H146l-14-20V100z" fill="${body}"/><ellipse cx="200" cy="80" rx="54" ry="8" fill="${light}"/><path d="M132 188l136-44v72l-136 44z" fill="${detail}"/><circle cx="170" cy="286" r="7" fill="${light}"/><circle cx="196" cy="274" r="5" fill="${light}"/><circle cx="222" cy="290" r="8" fill="${light}"/>`,
  jar: ({ body, detail, light }) => `<rect x="132" y="98" width="136" height="42" rx="10" fill="${detail}"/><path d="M126 148h148a18 18 0 0 1 18 18v124a30 30 0 0 1-30 30H138a30 30 0 0 1-30-30V166a18 18 0 0 1 18-18z" fill="${body}"/><rect x="108" y="194" width="184" height="76" fill="${light}"/><path d="M160 232h80" stroke="${detail}" stroke-width="12" stroke-linecap="round"/>`,
  bag: ({ body, detail, light }) => `<path d="M124 78h152l14 30v196a16 16 0 0 1-16 16H126a16 16 0 0 1-16-16V108z" fill="${body}"/><path d="M124 78h152l14 30H110z" fill="${detail}"/><rect x="146" y="164" width="108" height="108" rx="54" fill="${light}"/><path d="M200 190c22 16 22 40 0 56-22-16-22-40 0-56z" fill="${detail}"/>`,
  box: ({ body, detail, light }) => `<path d="M96 156h208v148a16 16 0 0 1-16 16H112a16 16 0 0 1-16-16z" fill="${body}"/><rect x="82" y="118" width="236" height="50" rx="8" fill="${detail}"/><rect x="182" y="118" width="36" height="202" fill="${light}"/><path d="M200 118c-20-40-66-40-62-14 2 14 34 16 62 14zm0 0c20-40 66-40 62-14-2 14-34 16-62 14z" fill="none" stroke="${light}" stroke-width="12"/>`,
  candle: ({ body, detail, light }) => `<path d="M200 62c22 28 22 50 0 62-22-12-22-34 0-62z" fill="${detail}"/><path d="M200 122v34" stroke="${detail}" stroke-width="6" stroke-linecap="round"/><path d="M118 156h164v136a28 28 0 0 1-28 28H146a28 28 0 0 1-28-28z" fill="${body}"/><ellipse cx="200" cy="156" rx="82" ry="14" fill="${light}"/><rect x="152" y="208" width="96" height="66" rx="6" fill="${light}"/><path d="M172 241h56" stroke="${detail}" stroke-width="8" stroke-linecap="round"/>`,
  tee: ({ body, detail, light }) => `<path d="M160 86l-54 20-48 58 38 40 32-22v124a14 14 0 0 0 14 14h116a14 14 0 0 0 14-14V182l32 22 38-40-48-58-54-20c-14 28-66 28-80 0z" fill="${body}"/><path d="M160 86c14 28 66 28 80 0" fill="none" stroke="${light}" stroke-width="9"/><circle cx="200" cy="214" r="36" fill="${detail}"/><path d="M164 214a36 36 0 0 0 72 0z" fill="${light}"/>`,
  tote: ({ body, detail, light }) => `<path d="M148 160c0-108 104-108 104 0" fill="none" stroke="${detail}" stroke-width="13"/><path d="M96 152h208l14 152a16 16 0 0 1-16 16H98a16 16 0 0 1-16-16z" fill="${body}"/><circle cx="200" cy="238" r="38" fill="${light}"/><path d="M200 200a38 38 0 0 1 0 76z" fill="${detail}"/>`,
  ring: ({ body, detail, light }) => `<circle cx="200" cy="232" r="76" fill="none" stroke="${body}" stroke-width="24"/><path d="M200 156l-40-46 20-26h40l20 26z" fill="${detail}"/><path d="M160 110h80M180 84l20 72 20-72" fill="none" stroke="${light}" stroke-width="5" stroke-linejoin="round"/>`,
  necklace: ({ body, detail, light }) => `<path d="M96 74c4 118 60 168 104 168s100-50 104-168" fill="none" stroke="${body}" stroke-width="10" stroke-linecap="round"/><circle cx="200" cy="246" r="13" fill="none" stroke="${body}" stroke-width="8"/><circle cx="200" cy="288" r="32" fill="${detail}"/><path d="M182 280a22 22 0 0 1 20-14" fill="none" stroke="${light}" stroke-width="7" stroke-linecap="round"/>`,
  plant: ({ body, detail, light }) => `<path d="M200 226V104M200 190c-52 4-80-24-82-62 44-2 76 18 82 62zM200 156c44 0 70-22 74-60-42 0-70 18-74 60z" fill="${detail}" stroke="${detail}" stroke-width="6" stroke-linejoin="round"/><path d="M134 222h132l-14 86a14 14 0 0 1-14 12h-76a14 14 0 0 1-14-12z" fill="${body}"/><rect x="124" y="212" width="152" height="28" rx="7" fill="${light}"/>`,
  flowers: ({ body, detail, light }) => `<path d="M200 300L140 130M200 300V104M200 300l62-166" stroke="${body}" stroke-width="7" stroke-linecap="round"/>${[[140, 124], [200, 92], [262, 128]].map(([x, y]) => `<g fill="${detail}"><circle cx="${x}" cy="${y! - 20}" r="17"/><circle cx="${x! + 19}" cy="${y! - 5}" r="17"/><circle cx="${x! + 12}" cy="${y! + 17}" r="17"/><circle cx="${x! - 12}" cy="${y! + 17}" r="17"/><circle cx="${x! - 19}" cy="${y! - 5}" r="17"/></g><circle cx="${x}" cy="${y}" r="12" fill="${light}"/>`).join('')}<path d="M134 210l66 24 66-24-34 110h-64z" fill="${body}"/><path d="M170 262h60" stroke="${light}" stroke-width="10" stroke-linecap="round"/>`,
  book: ({ body, detail, light }) => `<rect x="118" y="80" width="178" height="240" rx="12" fill="${light}"/><rect x="108" y="74" width="178" height="240" rx="12" fill="${body}"/><rect x="108" y="74" width="26" height="240" rx="10" fill="${detail}"/><rect x="162" y="122" width="92" height="56" rx="6" fill="${light}"/><rect x="258" y="74" width="10" height="240" fill="${detail}"/>`,
  print: ({ body, detail, light }) => `<rect x="96" y="66" width="208" height="254" rx="4" fill="${body}"/><rect x="114" y="84" width="172" height="218" fill="${light}"/><circle cx="228" cy="150" r="32" fill="${detail}"/><path d="M114 302v-66c40-50 70-10 94-30s44-26 78 12v84z" fill="${body}"/>`,
  bone: ({ body, detail, light }) => `<g transform="rotate(-24 200 205)"><path d="M122 178a30 30 0 1 1 28-42 30 30 0 0 1 2 42h96a30 30 0 1 1 30-42 30 30 0 1 1 0 60 30 30 0 1 1-30 42h-96a30 30 0 1 1-30-42 30 30 0 0 1 0-18z" fill="${body}"/><circle cx="176" cy="208" r="7" fill="${light}"/><circle cx="204" cy="200" r="7" fill="${detail}"/><circle cx="232" cy="210" r="7" fill="${light}"/></g>`,
  blocks: ({ body, detail, light }) => `<rect x="92" y="216" width="104" height="104" rx="12" fill="${body}"/><rect x="206" y="216" width="104" height="104" rx="12" fill="${detail}"/><rect x="148" y="106" width="104" height="104" rx="12" fill="${light}"/><circle cx="144" cy="268" r="24" fill="${light}"/><path d="M258 240l28 50h-56z" fill="${light}"/><rect x="176" y="134" width="48" height="48" rx="4" fill="${body}"/>`,
  soap: ({ body, detail, light }) => `<rect x="82" y="196" width="236" height="124" rx="46" fill="${body}"/><rect x="108" y="180" width="184" height="96" rx="38" fill="${detail}"/><path d="M158 228h84" stroke="${light}" stroke-width="12" stroke-linecap="round"/><circle cx="258" cy="128" r="22" fill="${light}"/><circle cx="214" cy="102" r="13" fill="${light}"/><circle cx="290" cy="86" r="10" fill="${light}"/>`,
  tube: ({ body, detail, light }) => `<path d="M136 72h128l-14 196H150z" fill="${body}"/><rect x="136" y="62" width="128" height="22" rx="4" fill="${detail}"/><rect x="156" y="268" width="88" height="52" rx="8" fill="${detail}"/><path d="M174 130h52M182 158h36" stroke="${light}" stroke-width="12" stroke-linecap="round"/>`,
  lamp: ({ body, detail, light }) => `<path d="M146 78h108l44 104H102z" fill="${body}"/><path d="M118 146h164l16 36H102z" fill="${detail}"/><path d="M200 182v112" stroke="${body}" stroke-width="14"/><ellipse cx="200" cy="306" rx="62" ry="14" fill="${body}"/><ellipse cx="200" cy="184" rx="60" ry="9" fill="${light}"/>`,
  chair: ({ body, detail, light }) => `<path d="M132 74h136a18 18 0 0 1 18 18v120H114V92a18 18 0 0 1 18-18z" fill="${body}"/><rect x="96" y="200" width="208" height="46" rx="16" fill="${detail}"/><path d="M120 246l-12 74M280 246l12 74" stroke="${body}" stroke-width="13" stroke-linecap="round"/><path d="M150 112h100" stroke="${light}" stroke-width="10" stroke-linecap="round"/>`,
  bike: ({ body, detail, light }) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="118" cy="252" r="62" stroke="${detail}" stroke-width="14"/><circle cx="288" cy="252" r="62" stroke="${detail}" stroke-width="14"/><path d="M118 252l52-98h84l34 98M170 154l36 98h-88M206 252l48-98M254 154l-8-34h34M156 128h34" stroke="${body}" stroke-width="12"/></g><circle cx="118" cy="252" r="9" fill="${light}"/><circle cx="288" cy="252" r="9" fill="${light}"/>`,
  game: ({ body, detail, light }) => `<path d="M126 138h148c44 0 66 66 66 118 0 48-48 52-68 16l-14-24H142l-14 24c-20 36-68 32-68-16 0-52 22-118 66-118z" fill="${body}"/><path d="M142 172v44M120 194h44" stroke="${light}" stroke-width="16" stroke-linecap="round"/><circle cx="246" cy="206" r="13" fill="${detail}"/><circle cx="276" cy="180" r="13" fill="${detail}"/>`,
  bar: ({ body, detail, light }) => `<g transform="rotate(-10 200 200)"><rect x="126" y="60" width="148" height="150" rx="6" fill="${detail}"/><path d="M175 60v110M225 60v110M126 112h148" stroke="${light}" stroke-width="7"/><path d="M116 164l21-16 21 16 21-16 21 16 21-16 21 16 21-16 21 16v156H116z" fill="${body}"/><rect x="146" y="222" width="108" height="56" rx="6" fill="${light}"/></g>`,
  cookie: ({ body, detail, light }) => `<circle cx="200" cy="204" r="114" fill="${body}"/>${[[158, 158], [226, 150], [262, 214], [196, 214], [140, 232], [222, 274], [170, 286]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 11 : 15}" fill="${i % 3 ? detail : light}"/>`).join('')}`,
  loaf: ({ body, detail, light }) => `<path d="M72 244c0-72 58-108 128-108s128 36 128 108c0 54-36 76-128 76S72 298 72 244z" fill="${body}"/><path d="M134 176c18 24 22 52 14 78M196 160c18 28 22 60 14 90M256 172c16 26 20 52 12 76" fill="none" stroke="${detail}" stroke-width="13" stroke-linecap="round"/><path d="M104 288h192" stroke="${light}" stroke-width="8" stroke-linecap="round"/>`,
  trousers: ({ body, detail, light }) => `<path d="M130 76h140l24 244h-66l-28-148-28 148h-66z" fill="${body}"/><rect x="130" y="76" width="140" height="28" fill="${detail}"/><path d="M200 104v46M152 126c0 20-8 30-22 34M248 126c0 20 8 30 22 34" fill="none" stroke="${light}" stroke-width="7" stroke-linecap="round"/>`,
  shoe: ({ body, detail, light }) => `<path d="M80 172c26 14 54 8 70-18l46 10c18 42 62 60 112 70 16 4 22 18 22 40v16H80z" fill="${body}"/><path d="M80 220c36 0 60 24 66 70H80z" fill="${detail}"/><rect x="72" y="284" width="264" height="36" rx="18" fill="${light}"/><path d="M176 196l28-18M196 220l28-20M220 240l26-22" stroke="${light}" stroke-width="9" stroke-linecap="round"/>`,
  hat: ({ body, detail, light }) => `<circle cx="200" cy="92" r="28" fill="${light}"/><path d="M106 246c0-86 40-136 94-136s94 50 94 136z" fill="${body}"/><rect x="90" y="236" width="220" height="74" rx="22" fill="${detail}"/><path d="M134 252v42M178 252v42M222 252v42M266 252v42" stroke="${light}" stroke-width="7" stroke-linecap="round"/>`,
  scarf: ({ body, detail, light }) => `<path d="M206 130h72v166h-72z" fill="${detail}"/><path d="M108 84c56 26 128 26 184 0v66c-56 28-128 28-184 0z" fill="${body}"/><path d="M206 214h72M206 244h72" stroke="${light}" stroke-width="10"/><path d="M214 296v24M230 296v24M246 296v24M262 296v24M274 296v24" stroke="${detail}" stroke-width="7" stroke-linecap="round"/>`,
  tag: ({ body, detail, light }) => `<path d="M200 118c-6-44 34-62 58-36" fill="none" stroke="${detail}" stroke-width="7" stroke-linecap="round"/><path d="M200 76l84 74v152a18 18 0 0 1-18 18H134a18 18 0 0 1-18-18V150z" fill="${body}"/><circle cx="200" cy="138" r="14" fill="${light}"/><path d="M156 218h88M156 252h56" stroke="${light}" stroke-width="13" stroke-linecap="round"/>`,
}

/** One colour laid over another: `share` of the first. */
export const mix = (hex: string, other: string, share: number): string => {
  const [a, b] = [hex, other].map((color) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16)))
  return `#${a!.map((value, index) => Math.round(value * share + b![index]! * (1 - share)).toString(16).padStart(2, '0')).join('')}`
}

/** The colours a product is drawn in: they turn with its place in the catalog, so a row of products is not one drawing three times. */
function scheme(palette: Palette, index: number): { ground: string; ink: Inks } {
  const { main, pop, soft, paper, ink } = palette
  const popTint = mix(pop, paper, 0.3)
  // A second colour close to the ground would vanish into it.
  const seen = (color: string, ground: string, other: string) => ((contrastRatio(color, ground) ?? 21) >= 1.35 ? color : other)
  switch (index % 3) {
    case 0: return { ground: soft, ink: { body: main, detail: seen(pop, soft, ink), light: paper } }
    case 1: return { ground: popTint, ink: { body: seen(pop, popTint, main), detail: main, light: paper } }
    default: return { ground: main, ink: { body: paper, detail: seen(pop, main, soft), light: soft } }
  }
}

export interface ArtInput {
  shape: ArtShape
  palette: Palette
  /** The product's place in the catalog: it turns the colours. */
  index?: number
  /** A set: the drawings in it, at most three are shown. */
  parts?: readonly ArtShape[]
}

export function productArtSvg({ shape, palette, index = 0, parts = [] }: ArtInput): string {
  const { ground, ink } = scheme(palette, index)
  const shapes = shape === 'set' ? parts.filter((part): part is Exclude<ArtShape, 'set'> => part !== 'set').slice(0, 3) : []
  const single = shape === 'set' ? 'box' : shape
  const spread = shapes.length === 3 ? [[-34, 0.56], [90, 0.62], [214, 0.56]] : [[12, 0.62], [142, 0.62]]
  const drawing = shapes.length > 1
    ? shapes.map((part, at) => {
      const [x, scale] = spread[at]!
      // Each stands on the same floor, and the second wears the other colour.
      return `<g transform="translate(${x} ${Math.round(316 - 320 * scale!)}) scale(${scale})">${DRAW[part](at % 2 ? { ...ink, body: ink.detail, detail: ink.body } : ink)}</g>`
    }).join('')
    : DRAW[single](ink)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800"><rect width="400" height="400" fill="${ground}"/><ellipse cx="200" cy="322" rx="${shapes.length > 1 ? 156 : 104}" ry="9" fill="${palette.ink}" opacity=".12"/>${drawing}</svg>`
}

export const productArt = (input: ArtInput): string => `data:image/svg+xml,${encodeURIComponent(productArtSvg(input))}`

/** Where things stand in the banner's square. */
const FLOOR = 660

/**
 * The picture beside the headline on a store's home page: up to three of the products standing
 * together under an arch in the brand's own colour. A square with everything in the middle, so it
 * can be cut to a tall half on a desktop and to a wide band on a phone.
 */
export function heroArtSvg({ palette, shapes }: { palette: Palette; shapes: readonly ArtShape[] }): string {
  const { main, pop, soft, paper, ink } = palette
  const drawn = shapes.filter((shape): shape is Exclude<ArtShape, 'set'> => shape !== 'set').slice(0, 3)
  const group = drawn.length ? drawn : (['tag'] as const)
  // The middle one is tallest, so the group reads as one shape and not as a shelf.
  const places = group.length === 3 ? [[238, 1], [562, 1], [400, 1.34]] : group.length === 2 ? [[270, 1.22], [530, 1.22]] : [[400, 1.7]]
  // They stand on the arch: nothing of theirs may be drawn in its colour.
  const bright = (contrastRatio(pop, main) ?? 21) >= 1.6 ? pop : soft
  const inks: Inks[] = group.length === 3
    ? [{ body: bright, detail: paper, light: soft }, { body: soft, detail: bright, light: paper }, { body: paper, detail: bright, light: soft }]
    : [{ body: paper, detail: bright, light: soft }, { body: bright, detail: paper, light: soft }]
  const things = group.map((shape, index) => {
    const [centre, scale] = places[index]! as [number, number]
    // The one on the left faces out, so a mug keeps its handle in sight.
    const [from, across] = group.length > 1 && index === 0 ? [centre + 200 * scale, -scale] : [centre - 200 * scale, scale]
    return `<ellipse cx="${centre}" cy="${FLOOR + 4}" rx="${Math.round(108 * scale)}" ry="${Math.round(11 * scale)}" fill="${ink}" opacity=".16"/><g transform="translate(${from.toFixed(1)} ${(FLOOR - 320 * scale).toFixed(1)}) scale(${across} ${scale})">${DRAW[shape](inks[index]!)}</g>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" preserveAspectRatio="xMidYMid slice"><rect width="800" height="800" fill="${soft}"/><circle cx="668" cy="164" r="54" fill="${pop}"/><path d="M110 ${FLOOR}V410a290 290 0 0 1 580 0v250z" fill="${main}"/><rect y="${FLOOR}" width="800" height="140" fill="${mix(main, soft, 0.18)}"/>${things}</svg>`
}

export const heroArt = (input: { palette: Palette; shapes: readonly ArtShape[] }): string => `data:image/svg+xml,${encodeURIComponent(heroArtSvg(input))}`
