// Vercel serverless function: POST /api/store-brief { task: "idea" | "brand", input } → the model's answer as JSON.
// Keeps GEMINI_API_KEY server-side (Vercel env var), so the key is never shipped
// to the browser. Mirrored by a Vite dev middleware (vite.config.ts) for local dev.
import { GeminiError } from '../src/server/gemini.js'
import { answerStoreBrief } from '../src/server/storeBrief.js'
import { refusal, visitorLimiter } from '../src/server/guard.js'

const wait = visitorLimiter()

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function readJson(req: any): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body
  }
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.statusCode = 405
    res.end('Method Not Allowed')
    return
  }
  const refused = refusal(req.headers, wait)
  if (refused) {
    res.statusCode = refused.status
    if (refused.retryAfter) res.setHeader('Retry-After', String(refused.retryAfter))
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: refused.error }))
    return
  }
  try {
    const { task, input } = await readJson(req)
    const result = await answerStoreBrief(task, input, { apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL })
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.end(JSON.stringify(result))
  } catch (err) {
    const status = err instanceof GeminiError ? err.status : 500
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'store brief failed' }))
  }
}
