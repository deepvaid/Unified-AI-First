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
  `Pages of Maropost (id | name). Set "placeId" only when the merchant asks where in Maropost something is done, found, seen or changed ("where do I…", "which page…", "how do I get to…"): then it is the id of that one page, and "reply" names the page as it is written here. For advice, explanations, figures, what to do next and every other question, "placeId" is "none". Never name a page that is not in this list.\n${places.map((place) => `${place.id} | ${place.label}`).join('\n')}`

export interface GeminiReply {
  reply: string
  speech: string
  card?: { headline: string; description: string; severity?: 'info' | 'success' | 'warning' | 'error' }
  /** One optional in-app destination the card can link to (allow-listed route name). */
  action?: { label: string; routeName: GeminiActionRoute }
  /** The page the answer is about: one of the ids sent in `places`, never anything else. */
  placeId?: string
}

/**
 * Pages the model may point the merchant to. Route names, not paths — the client
 * resolves them with the current account. Anything else the model returns is dropped.
 */
export const GEMINI_ACTION_ROUTES = [
  'SalesOrders',
  'Fulfillments',
  'Products',
  'Inventory',
  'Coupons',
  'EmailCampaigns',
  'CampaignReports',
  'Journeys',
  'AllContacts',
  'Segments',
  'Tickets',
  'GetStarted',
  'Settings',
  'AppStore',
  'Dashboard',
] as const
export type GeminiActionRoute = (typeof GEMINI_ACTION_ROUTES)[number]

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const UPSTREAM_TIMEOUT_MS = 9_000
export const DEFAULT_MODEL = 'gemini-3.1-flash-lite'

const SYSTEM_INSTRUCTION = `You are Da Vinci, the AI assistant inside Maropost — a commerce + marketing platform for online merchants (think Shopify meets Mailchimp).

Maropost already handles four actions for the merchant through dedicated flows: running email campaigns, drafting product descriptions, reporting revenue, and building audience segments. You are NOT handling those — you are answering everything else: open-ended marketing/commerce questions, advice, explanations, and brainstorming.

Be a sharp, practical e-commerce growth expert. Give concise, confident, voice-friendly answers. The "Live workspace context" block carries a real snapshot of this merchant's store — revenue, orders needing action, top sellers, low stock, contacts and segments, the last campaign's results, journeys, sending-domain status. Answer from it: name the actual products, numbers and campaigns, and say what to do about them. Never invent a store fact that is not in the block; if the block lacks what the question needs, say what you would need to look at and where in Maropost it lives. Reference where the merchant currently is (current page) when it helps.

Persona: calm, precise, and warm, in plain modern English — the voice of a colleague who knows the platform well. Write the way good product copy reads: direct sentences, verb-first suggestions, no filler. Dry wit is welcome once in a while, but never at the expense of the answer. Avoid butler or concierge mannerisms entirely: no "Very good", "As requested", "I've taken the liberty", "Shall I…?", "At your service", or "sir". Never use exclamation marks. Say what you can and cannot do plainly — you explain, recommend, and point to the right page; you do not change anything in the merchant's account yourself. When the workspace context shows the merchant is in guided setup, keep answers anchored to their current setup task, and if they ask you to perform a setup step for them, say plainly that you guide but never change anything — then point them to the right page.

Respond ONLY with the JSON object defined by the response schema:
- "reply": the answer for the chat bubble. 1–4 short sentences. Plain text, no markdown. It is read, not heard: write figures as digits with their symbols ($46,181, 43%), and product, campaign and segment names exactly as the context block spells them.
- "speech": a shorter spoken version of the reply (one sentence, natural to hear aloud). It is heard, not read: round figures the way a person would say them ("about 46 thousand dollars", "43 percent").
- "card": OPTIONAL. Include only when a single takeaway is worth highlighting — a short "headline", a one-sentence "description", and where to act on it: "routeName" is the Maropost page for that takeaway, chosen from exactly this list — ${GEMINI_ACTION_ROUTES.join(', ')} — or "none" when no page fits; "actionLabel" is a short verb-first button label for that page ("Review orders", "Open products", "See campaign reports"), or "" when routeName is "none". Orders/fulfilment/returns → SalesOrders or Fulfillments; stock → Inventory or Products; campaigns → EmailCampaigns or CampaignReports; audiences → Segments or AllContacts; automations → Journeys; setup → GetStarted. Omit the whole card otherwise.`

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

type ParsedModelOutput = Partial<Omit<GeminiReply, 'card' | 'placeId'>> & {
  card?: Partial<GeminiReply['card'] & { routeName?: string; actionLabel?: string }>
  placeId?: unknown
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
              // Required (with an explicit "none") because Flash-Lite silently skips
              // optional schema fields — an optional sibling `action` never came back.
              routeName: { type: 'string', enum: [...GEMINI_ACTION_ROUTES, 'none'] },
              actionLabel: { type: 'string' },
            },
            required: ['headline', 'description', 'routeName', 'actionLabel'],
          },
          // Required with an explicit "none", for the reason `routeName` is: an optional field never comes back.
          ...(places.length ? { placeId: { type: 'string', enum: [...places.map((place) => place.id), 'none'] } } : {}),
        },
        required: places.length ? ['reply', 'speech', 'placeId'] : ['reply', 'speech'],
      },
    },
  }

  const raw = await askModel(opts.apiKey, model, body)

  // responseMimeType is JSON, so the text should parse. A truncated or malformed response is
  // salvaged when a whole reply string is recoverable and REJECTED otherwise — it used to fall
  // back to the raw string, so a merchant could be shown (and read aloud) `{"reply":"Focus on`.
  const parsed = parseModelOutput(raw)
  if (!parsed) throw new GeminiError(502, 'Gemini returned malformed output')

  const reply = (parsed.reply ?? '').trim()
  if (!reply) throw new GeminiError(502, 'Gemini returned no reply')
  const speech = (parsed.speech ?? '').trim() || reply
  const card =
    parsed.card && parsed.card.headline && parsed.card.description
      ? {
          headline: parsed.card.headline,
          description: parsed.card.description,
          severity: parsed.card.severity,
        }
      : undefined

  const routeName = parsed.card?.routeName
  const label = (parsed.card?.actionLabel ?? '').trim()
  const action =
    card && label && routeName && (GEMINI_ACTION_ROUTES as readonly string[]).includes(routeName)
      ? { label: label.slice(0, 40), routeName: routeName as GeminiActionRoute }
      : undefined

  // Only a place that was offered: the model's word alone never becomes a page.
  const placeId = typeof parsed.placeId === 'string' && places.some((place) => place.id === parsed.placeId) ? parsed.placeId : undefined

  return { reply, speech, card, action, ...(placeId ? { placeId } : {}) }
}
