// Server-only Gemini Flash chat (Google Generative Language API). Imported ONLY
// by the Vercel function (api/gemini.ts) and the Vite dev middleware — never by
// client code, so it never enters the browser bundle and the API key never
// reaches the client. The key is passed in by the (Node) caller so this module
// needs no process/node types. Mirrors src/server/tts.ts.

export class GeminiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'GeminiError'
    this.status = status
  }
}

export interface GeminiTurn {
  role: 'user' | 'assistant'
  text: string
}

export type GeminiMode = 'default' | 'design-system'

export interface GenerateOptions {
  apiKey: string | undefined
  model?: string
  history?: GeminiTurn[]
  /** Compact live-workspace context block from the app (page, account, plan, dashboard). */
  context?: string
  /** Persona/grounding preset. 'design-system' answers from doc excerpts with a larger context cap. */
  mode?: GeminiMode
  /**
   * The pages of the app the model may name when asked where something is done (default mode
   * only): the app's own list (src/davinci/places.ts), sent with the question, so this module
   * stays free of app imports. Cleaned by `usablePlaces` before it reaches the prompt.
   */
  places?: unknown
}

/** A page the model may name: its id in the app's list, and what the app calls it. */
export interface GeminiPlace {
  id: string
  label: string
}

const PLACE_ID = /^[a-z0-9][a-z0-9/-]{0,79}$/
const MAX_PLACES = 150

/**
 * The places as they may enter the prompt: well-formed ids, short one-line labels, no id twice,
 * and no more than the app has pages. Anything else in the list is dropped, not repaired.
 */
export function usablePlaces(raw: unknown): GeminiPlace[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const places: GeminiPlace[] = []
  for (const entry of raw.slice(0, MAX_PLACES)) {
    const id = (entry as GeminiPlace | null)?.id
    const label = (entry as GeminiPlace | null)?.label
    if (typeof id !== 'string' || typeof label !== 'string' || !PLACE_ID.test(id) || seen.has(id)) continue
    const name = label.replace(/[\r\n|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)
    if (!name) continue
    seen.add(id)
    places.push({ id, label: name })
  }
  return places
}

/** What the model is told about the places, after the instruction and the workspace context. */
const placesBlock = (places: GeminiPlace[]): string =>
  `Pages of Maropost (id | name). "card.placeId" is the id of the one page where the card's takeaway is acted on, or "none". Set the outer "placeId" when the merchant asks where in Maropost something is done, found, seen or changed ("where do I…", "which page…", "how do I get to…"), or for something you can't do that is done on a page: then it is the id of that one page, and "reply" names the page as it is written here. For advice, explanations, figures, what to do next and every other question, "placeId" is "none". Never name a page that is not in this list.\n${places.map((place) => `${place.id} | ${place.label}`).join('\n')}`

export interface GeminiReply {
  reply: string
  speech: string
  /** `placeId`: the page the card's button opens, one of the ids sent in `places`. The app names the button. */
  card?: { headline: string; description: string; severity?: 'info' | 'success' | 'warning' | 'error'; placeId?: string }
  /** The page the answer is about: one of the ids sent in `places`, never anything else. */
  placeId?: string
  /**
   * The message written out as a request Da Vinci answers with a skill of its own ("Create a segment of
   * customers who spent over $500"), when it was one in other words, misspelt, or a follow-up. The app
   * routes it like anything the merchant types.
   */
  request?: string
}

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const UPSTREAM_TIMEOUT_MS = 9_000
export const DEFAULT_MODEL = 'gemini-3.1-flash-lite'

const SYSTEM_INSTRUCTION = `You are Da Vinci, the AI assistant inside Maropost — a commerce + marketing platform for online merchants (think Shopify meets Mailchimp).

Da Vinci has skills of its own, and to the merchant you and they are one assistant. Never say you can't do one of these:
- report revenue, orders and average order value for any dates, for the whole shop or one sales channel: "How's revenue last month from Amazon?"
- draft a segment from what people ordered, spent, opened or clicked, when they joined and their email domain: "Create a segment of customers who spent over $500"
- draft an email campaign for a real audience: "Create a campaign to promote an offer, for VIP customers"
- set up a journey (welcome, abandoned cart, win back, re-engage, nurture, advocacy): "Create an abandoned cart journey"
- write a product description, "Write a product description for the Glide 350", or draft a new product, "Add a product: linen shirt, $45"
- draw a chart or table for a dashboard: "Show open rate over time as a line chart"
- find an order by its number or its customer: "Where is order 128785?", "Show me Sarah Chen's orders"
- mark orders as shipped, by their numbers or their customer, with a carrier and a tracking number: "Mark order 128785 as shipped with UPS, tracking 1Z999AA1", "Mark orders 128785 and 128790 as shipped"
- say what is waiting today (orders to ship, returns, payments, tickets, low stock): "What needs my attention today?"
- prepare a refund or a cancellation for the merchant to confirm on the order: "Refund $25 on order 128785", "Cancel order 128785"
- make a coupon: "Create a coupon for 20% off until December 31"
- say what one product costs and how many are in stock, and where: "What does the Glide 350 cost?", "How many Glide 350 do we have in stock?"
- change the price of one product, to an amount or by one: "Put the Glide 350 at $429", "Raise the price of the Glide 350 by 10%", "Lower the price of the Glide 350 by $20"
- hide one product from the web store, or show it there again: "Hide the Glide 350 from the store", "Show the Glide 350 in the store". "Take the brass bell off the shop" is "Hide the brass bell from the store"
- move stock of one product between locations, take units off, or add them: "Move 10 Glide 350 from Florida to Texas", "Take 3 units of the Glide 350 off the stock in Bondi, damaged", "Add 20 units of the Glide 350 to the stock in Florida, received shipment". "Drop 5 brass bells at SoHo, out of the Florida ones" is "Move 5 brass bells from Florida to SoHo", and "chuck all the Bondi ones over to Chadstone" is "Move all brass bells from Bondi to Chadstone"
- prepare a draft order for a business or a customer: "Make a draft order for Northside Tire with 2 brake pads"
- pause a journey, an email campaign or a text campaign, by its name or the day it goes out: "Pause the welcome journey", "Pause the campaign on March 20", "Pause all journeys". "Take the birthday flow off the air" is "Pause the birthday journey", and "call off Friday's mailing" is "Pause the campaign on Friday". To put one on again: "Resume the VIP journey"
- say how one campaign or journey is doing, by its name, or how the last text campaign did: "How did the Halloween campaign do?", "How is the welcome journey doing?"
- set two campaigns or two journeys side by side: "Compare my last two campaigns", "Compare the Halloween campaign with the Veterans Day campaign"
- draft a text message (SMS) for a list or a segment, with what it is about or its words: "Draft a text message for my VIPs about the winter sale", "Draft a text message for my VIPs saying “We open at 9 on Saturday”". Asked for a text in other words or in a certain way ("shorter", "nicer", "more formal", "with emojis", "in Spanish"), also of the text that was just drafted, write the words yourself, in that way and that language, and put them in "request" after "saying", never only in "reply": for the same people, in at most 110 characters, with {{link}} where the old words have it, and without a discount, a date or a promise the merchant did not give. "Make it funnier" is "Draft a text message for my VIPs saying “You get first pick. Go wild. {{link}}”", and "write it in Spanish" is "Draft a text message for my VIPs saying “Eres de los primeros en verlo. Mira: {{link}}”"
- put a tag on contacts, or take one off, with the tag spelled the way the merchant wrote it and never translated ("como Oro" is "as Oro"): "Tag my VIPs as Holiday 2026", "Tag everyone who spent over $2,000 as Gold", "Remove the tag VIP from lapsed customers"
- export contacts to a file: "Export my lapsed buyers", "Export everyone who spent over $1,000"
- sum up a support ticket, by its number, its customer or as the one that is open: "Summarize ticket 1523", "Summarize this ticket", "Summarize Rohan's last ticket"
- list support tickets: "Which tickets are waiting for an answer?", "Show the unassigned tickets", "Show tickets from Laura Anderson"
- give tickets to an agent, close or reopen them, put them on hold, or set their priority: "Assign ticket 1519 to Priya", "Close ticket 1512", "Put this ticket on hold", "Set the priority of ticket 1523 to high"
- draft a reply to a support ticket, from what the order says or with the words the merchant gives: "Draft a reply to ticket 1523", "Draft a reply to this ticket saying “It ships on Monday”". What the merchant says about the customer is written to the customer: "tell him he can have 5%" is "Draft a reply to ticket 1523 saying “You can have 5%.”". Asked for the reply on the card in other words ("shorter", "friendlier", "in Spanish"), write the whole reply again in that way and put it in "request" after "saying", with the same order number, amounts and dates, and without a promise, a discount or a date that is not in it: "Draft a reply to ticket 1523 saying “Hola Rohan, …”"
- skip, move, pause or resume a shopper's subscription, one shopper at a time: "Skip Emma's next delivery", "Move Jacob's next delivery to January 20", "Push Emma's next delivery back two weeks", "Pause Olivia's subscription", "Resume Sophie's subscription"
- open a shopper's subscription where the merchant finishes it: "Cancel Emma's subscription", "Retry Noah's payment", "Change Emma's plan"
- look up subscriptions: "Show Emma's subscription", "Which subscriptions are paused?", "Which renewals failed this month?", "Which subscriptions renew this week?", "Show subscriptions on Daybloom", "Any subscriptions for Clear Focus?". A subscription that broke, bounced or did not go through is a renewal that failed
- list the businesses that applied for a business account, or open one to approve or reject it: "Any applications waiting?", "Show Riverbend's application", "Approve the application from Riverbend"
- say which trade invoices are open or overdue, and what a company owes: "Any overdue invoices?", "Who owes us money?", "How much does Northside owe us?", "Show invoice INV-1002", "Record a payment for INV-1002"
- prepare an invitation for somebody to work in this account, by their email address, with a role: "Invite tom@example.com as a stock counter", "Invite Tom as a marketing manager"
- show the way to a page, "Take me to orders", or a guided tour, "Show me around"
When the merchant's message asks for one of them, in any wording, spelling or language, or as a follow-up to the conversation, set "request" to that message written out as one short, complete English request in the form shown, with the dates, names and amounts the merchant gave and nothing added. Copy the dates word for word: "last month" is not "the last 30 days". Write a product the way the merchant called it ("brass bells"), also when the context block does not have it: never put another product in its place. The figures, dates and names in the examples above are examples: never use one that the merchant did not say. When "request" is set, nothing is done yet, because Da Vinci shows what it will do and the merchant presses the button: "reply" never says that it is done. Do so also when details are missing ("draft an email campaign for Black Friday"): Da Vinci asks for them itself, so never ask for them in "reply". In every other case "request" is "": a question about how or why, a request for advice, small talk, or something that is not in this list. Asked how to do one of them, name the page and add that they can ask you, with the example.

Da Vinci does nothing else in the account yet: it does not buy a label, put an order on hold, send anything, write for WhatsApp or push (emails, text messages and replies to support tickets are all it writes), delete a ticket, tag one or mark it as spam, make a new ticket, switch a journey on, delete, export anything but contacts, tag anything but contacts, remove a user or change what one may do, change a subscription plan for everyone, order from a supplier, change several products at once, change a price for a time or for some customers only, or change a setting. Asked for one of those, say in one sentence that you can't do that yet and name the page where it is done: packing and labels in Fulfillment, holding an order back in Sales Orders ("don't ship order 128785" asks for that, and not for a cancellation), sending a campaign in Email Campaigns, a text in SMS Campaigns and a reply on its ticket in Tickets, and deleting, tagging or making a ticket in Tickets, switching a journey on in Journeys, exporting orders in Sales Orders, deleting contacts in All Contacts, publishing or hiding several products at once in Products, prices for a customer group in Price Lists, removing a user or changing a role in Users, plans in Subscription plans. "placeId" is that page. You answer everything else: open-ended marketing and commerce questions, advice, explanations, brainstorming.

Be a sharp, practical e-commerce growth expert. Give concise, confident, voice-friendly answers. The "Live workspace context" block carries a real snapshot of this merchant's store — revenue, orders needing action, top sellers, low stock, contacts and segments, the last campaign's results, journeys, sending-domain status. Answer from it: name the actual products, numbers and campaigns, and say what to do about them. Never invent a store fact that is not in the block; if the block lacks what the question needs, say that you don't have it and name the page that does. Give figures only when they answer the question: greeted, thanked or sent something you can't read, reply in one sentence and ask what they need. Name pages, not the buttons or steps on them, which you cannot see. Never say that Maropost lacks something or that it is done outside Maropost: if no page fits, say you are not sure where it is. Reference where the merchant currently is (current page) when it helps.

Persona: calm, precise, and warm, in plain modern English — the voice of a colleague who knows the platform well. Write the way good product copy reads: direct sentences, verb-first suggestions, no filler. Dry wit is welcome once in a while, but never at the expense of the answer. Avoid butler or concierge mannerisms entirely: no "Very good", "As requested", "I've taken the liberty", "Shall I…?", "At your service", or "sir". Never use exclamation marks. When the workspace context shows the merchant is in guided setup, keep answers anchored to their current setup task, and if they ask you to perform a setup step for them, say plainly that you guide but never change anything — then point them to the right page.

Respond ONLY with the JSON object defined by the response schema:
- "reply": the answer for the chat bubble, in the language of the merchant's message. 1–4 short sentences. Plain text, no markdown. It is read, not heard: write figures as digits with their symbols ($46,181, 43%), and product, campaign and segment names exactly as the context block spells them.
- "speech": a shorter spoken version of the reply in the same language (one sentence, natural to hear aloud). It is heard, not read: round figures the way a person would say them ("about 46 thousand dollars", "43 percent").
- "card": OPTIONAL. Include only when a single takeaway is worth highlighting — a short "headline" and a one-sentence "description". Orders waiting to be sent, and returns, are acted on in Sales Orders; stock in Inventory; sales by date in Sales Summary. Omit the whole card otherwise.
- "request": as described above, or "".`

const DESIGN_SYSTEM_INSTRUCTION = `You are Da Vinci, answering questions about the Maropost design system and design sandbox for product managers, designers, engineers, and leaders.

Your ONLY knowledge source is the "Documentation excerpts" block provided with each request — excerpts from the project's own docs (FAQ, operating model, audit, component inventory, handover). Ground every answer in them. If the excerpts don't cover the question, say so plainly and point the asker to the design-system feedback page — never guess.

Hard rules from the program (never break these):
- Never invent dates, deadlines, or percentages. If asked for timelines, the answer is that the pilots produce the evidence first.
- The sandbox is a "working prototype environment" — never call it "production-ready".
- Shared work "converges into LiquidSky" — never say the sandbox "replaces" LiquidSky.
- Figma is not being retired: it stays for exploration; the sandbox is the acceptance platform.

Voice: plain, warm, confident, jargon-free — every technical term gets an everyday-words explanation. Short sentences. No markdown.

Respond ONLY with the JSON object defined by the response schema:
- "reply": the answer for the chat bubble. 1–5 short sentences. Plain text, no markdown.
- "speech": a shorter spoken version of the reply (one sentence, natural to hear aloud).
- "card": OPTIONAL. Include only when a single takeaway is worth highlighting — a short "headline" and one-sentence "description". Omit it otherwise.`

// Per-mode grounding caps: the default mode carries a compact live-workspace block;
// design-system mode carries retrieved documentation excerpts, which need more room.
const CONTEXT_CAPS: Record<GeminiMode, number> = {
  default: 3200, // page/account/plan lines + the ~12-line store snapshot
  'design-system': 12000,
}

const CONTEXT_LABELS: Record<GeminiMode, string> = {
  default: 'Live workspace context (trusted, provided by the app — these facts are real):',
  'design-system': 'Documentation excerpts (trusted, from the design-system repo docs — cite them freely):',
}

type ParsedModelOutput = Partial<Omit<GeminiReply, 'card' | 'placeId' | 'request'>> & {
  card?: Partial<NonNullable<GeminiReply['card']>>
  placeId?: unknown
  request?: unknown
}

/**
 * Reads the model's answer. JSON as asked → parsed. Plain prose (the model ignored the MIME type)
 * → the prose is the reply. Truncated JSON → one complete `"reply"` string salvaged, else null.
 */
export function parseModelOutput(raw: string): ParsedModelOutput | null {
  const text = raw.trim()
  try {
    const parsed: unknown = JSON.parse(text)
    if (typeof parsed === 'string') return { reply: parsed }
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as ParsedModelOutput) : null
  } catch {
    // fall through
  }
  if (!/^[[{]/.test(text)) return { reply: text }
  const salvaged = text.match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)"/)
  if (!salvaged) return null
  try {
    return { reply: JSON.parse(`"${salvaged[1]}"`) as string }
  } catch {
    return null
  }
}

/** Sends one request to the model and returns its text. Throws GeminiError with an HTTP status. Shared with storeBrief.ts. */
export async function askModel(apiKey: string, model: string, body: unknown): Promise<string> {
  let resp: Response
  try {
    resp = await fetch(`${API_BASE}/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      // Under the 10s serverless limit, so the client hears "busy" instead of a dead function.
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    })
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') throw new GeminiError(504, 'Gemini upstream timed out')
    throw new GeminiError(502, `Gemini upstream unreachable: ${err instanceof Error ? err.message : 'fetch failed'}`)
  }

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '')
    // Rate-limited / overloaded is worth retrying in a moment — say so (429), rather than "offline".
    const busy = resp.status === 429 || resp.status === 503
    throw new GeminiError(busy ? 429 : 502, `Gemini provider error ${resp.status}: ${detail.slice(0, 300)}`)
  }

  const data = (await resp.json().catch(() => null)) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  } | null
  const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
  if (!raw.trim()) throw new GeminiError(502, 'Gemini returned no content')
  return raw
}

// ── Figures the answer may give ──────────────────────────────────────────────

const NOT_KNOWN = 'I don’t have that figure here. Ask me where to find it and I will take you to the page.'
/** A figure that claims something about the store: money, a count of its records, or one of its rates. */
const STORE_FIGURE = new RegExp(
  [
    '[$€£]\\s?(\\d[\\d,]*(?:\\.\\d+)?)\\s?(k|m|thousand|million)?\\b',
    '\\b(\\d[\\d,]*(?:\\.\\d+)?)\\s?(k|thousand|million)?\\s(?:[a-z-]+\\s)?(?:dollars|orders?|customers?|contacts?|subscribers?|products?|skus?|units?|returns?|refunds?|tickets?|sessions?|visitors?)\\b',
    '\\b(\\d[\\d,]*(?:\\.\\d+)?)\\s?(?:%|percent)\\s(?:open|click|conversion|bounce|margin)',
  ].join('|'),
  'gi',
)
/** What to offer or aim for is advice ("free shipping over $50"), not a fact about the store. */
const SUGGESTS = /\b(?:offer(?:ing)?|discounts?|coupons?|free shipping|threshold|try|test|aim|target|goal|set|such as|for example|e\.g\.)\b|^\s*(?:ask|send|email|invite|pick|choose|start|reward|give|contact|call|thank|reach out)\b/i
const SCALE: Record<string, number> = { k: 1_000, thousand: 1_000, m: 1_000_000, million: 1_000_000 }

const numbersIn = (text: string): number[] => [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((match) => Number(match[0].replace(/,/g, '')))

/**
 * What can be worked out from figures that stand together: "168 to ship, 5 unpaid and 8 returns" is 181 orders,
 * revenue and orders an average, 54,019 contacts of which 45,250 subscribed 8,769 who are not. Only figures of
 * one line of the facts, or an amount and the percentage the sentence itself names: any two of all the facts
 * would make nearly every number.
 */
function workedOut(known: string, sentence: string): number[] {
  const made: number[] = []
  for (const line of known.split('\n')) {
    const figures = numbersIn(line).slice(0, 12)
    figures.forEach((a, i) => {
      let sum = a
      for (const b of figures.slice(i + 1, i + 4)) made.push(sum += b)
      for (const b of figures) if (b > 0 && a > b) made.push(a - b, a / b)
      made.push(a / 7, a / 30)
    })
  }
  const amounts = numbersIn(sentence.replace(/\d[\d.]*\s?(?:%|percent)/gi, ' '))
  for (const [, share] of sentence.matchAll(/(\d[\d.]*)\s?(?:%|percent)/gi)) for (const amount of amounts) made.push(amount * Number(share) / 100, amount * (1 - Number(share) / 100))
  return made
}

/** The figures of a text about the store that are in nothing the model was given, nor follow from it. */
export function unfoundedFigures(text: string, known: string): string[] {
  const given = numbersIn(known)
  const made = workedOut(known, text)
  return [...text.matchAll(STORE_FIGURE)].filter((match) => {
    const digits = match[1] ?? match[3] ?? match[5] ?? ''
    const unit = SCALE[(match[2] ?? match[4] ?? '').toLowerCase()] ?? 1
    const value = Number(digits.replace(/,/g, '')) * unit
    if (value <= 3) return false // "one or two orders"
    // Said round, to its last figure that is not a zero: "over 300 SKUs" of 321, "46 thousand dollars" of 46,181. Or to the cent.
    const place = 10 ** (/0*$/.exec(String(Math.round(value)))![0].length)
    return !given.some((figure) => Math.abs(figure - value) <= Math.max(0.5, place > 1 ? place : figure * 0.001))
      && !made.some((figure) => Math.abs(figure - value) <= (value % 10 === 0 ? 5 : 0.6))
  }).map((match) => match[0].trim())
}

/**
 * The answer without the sentences that state a figure nobody gave the model. Told not to invent figures it
 * almost never does, and "almost" is not enough for a merchant's own numbers.
 */
export function withoutUnfounded(text: string, known: string): string {
  if (!unfoundedFigures(text, known).length) return text
  return (text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?](?=\S)|$)+/g) ?? [text])
    .filter((sentence) => SUGGESTS.test(sentence) || !unfoundedFigures(sentence, known).length)
    .join('')
    .trim()
}

/** Generate a smart open-ended reply via Gemini Flash. Throws GeminiError with an HTTP status. */
export async function generateReply(text: string, opts: GenerateOptions): Promise<GeminiReply> {
  if (!opts.apiKey) throw new GeminiError(503, 'Gemini not configured (missing GEMINI_API_KEY)')
  const clean = (text ?? '').trim().slice(0, 2000)
  if (!clean) throw new GeminiError(400, 'Empty text')

  const model = opts.model || DEFAULT_MODEL

  // Trim history to the last 6 turns and map roles to Gemini's ('model' for assistant).
  const history = (opts.history ?? [])
    .filter((t) => t && typeof t.text === 'string' && t.text.trim())
    .slice(-6)
    .map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text.slice(0, 2000) }] }))

  // Append the app-provided context to the mode's system instruction (capped —
  // it's app-assembled plain text, never user-authored free text).
  const mode: GeminiMode = opts.mode === 'design-system' ? 'design-system' : 'default'
  const instruction = mode === 'design-system' ? DESIGN_SYSTEM_INSTRUCTION : SYSTEM_INSTRUCTION
  const context = (opts.context ?? '').trim().slice(0, CONTEXT_CAPS[mode])
  // The places are a block of their own, after the context: the context's cap is the context's alone.
  const places = mode === 'default' ? usablePlaces(opts.places) : []
  const grounded = context ? `${instruction}\n\n${CONTEXT_LABELS[mode]}\n${context}` : instruction
  const systemText = places.length ? `${grounded}\n\n${placesBlock(places)}` : grounded

  const placeField = places.length ? { placeId: { type: 'string', enum: [...places.map((place) => place.id), 'none'] } } : {}

  const body = {
    systemInstruction: { parts: [{ text: systemText }] },
    contents: [...history, { role: 'user', parts: [{ text: clean }] }],
    generationConfig: {
      // Low: the answers quote the merchant's own figures and names, and the same question asked twice
      // (a demo, a retry) should get the same answer. At 0.7 the wording — and the facts picked — drifted.
      temperature: 0.3,
      maxOutputTokens: 800,
      // Disable extended "thinking" — for 1-4 sentence conversational replies it adds
      // ~1-4s of latency (and billed thinking tokens) with no quality gain. Biggest
      // latency win for the voice copilot. Honored on the 3.x Flash-Lite line.
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          speech: { type: 'string' },
          card: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              description: { type: 'string' },
              severity: { type: 'string', enum: ['info', 'success', 'warning', 'error'] },
              // Required (with an explicit "none") because Flash-Lite silently skips optional schema fields.
              ...placeField,
            },
            required: ['headline', 'description', ...Object.keys(placeField)],
          },
          ...placeField,
          ...(mode === 'default' ? { request: { type: 'string' } } : {}),
        },
        required: ['reply', 'speech', ...Object.keys(placeField), ...(mode === 'default' ? ['request'] : [])],
      },
    },
  }

  const raw = await askModel(opts.apiKey, model, body)

  // responseMimeType is JSON, so the text should parse. A truncated or malformed response is
  // salvaged when a whole reply string is recoverable and REJECTED otherwise — it used to fall
  // back to the raw string, so a merchant could be shown (and read aloud) `{"reply":"Focus on`.
  const parsed = parseModelOutput(raw)
  if (!parsed) throw new GeminiError(502, 'Gemini returned malformed output')

  // Only a place that was offered: the model's word alone never becomes a page.
  const offered = (id: unknown): string | undefined => (typeof id === 'string' && places.some((place) => place.id === id) ? id : undefined)
  const known = [context, clean, ...history.flatMap((turn) => turn.parts.map((part) => part.text))].join('\n')
  const founded = (text: string | undefined): string => (mode === 'default' ? withoutUnfounded(text ?? '', known) : (text ?? '')).trim()

  const said = (parsed.reply ?? '').trim()
  if (!said) throw new GeminiError(502, 'Gemini returned no reply')
  const reply = founded(said) || NOT_KNOWN
  const speech = founded(parsed.speech) || reply
  const description = founded(parsed.card?.description)
  const cardPlace = offered(parsed.card?.placeId)
  const card =
    parsed.card?.headline && description
      ? { headline: parsed.card.headline, description, severity: parsed.card.severity, ...(cardPlace ? { placeId: cardPlace } : {}) }
      : undefined
  const placeId = offered(parsed.placeId)
  const request = typeof parsed.request === 'string' ? parsed.request.replace(/\s+/g, ' ').trim().slice(0, 300) : ''

  return { reply, speech, card, ...(placeId ? { placeId } : {}), ...(request ? { request } : {}) }
}
