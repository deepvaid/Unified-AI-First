// Client wrapper for /api/store-brief: what the AI adds to a store Da Vinci is making. The
// answer is unchecked (src/storeMaker/aiAnswers.ts checks it field by field); null on any
// failure, and the flow goes on with its own rules. Photos never leave the browser: only the
// colours read from them are sent.

const TIMEOUT_MS = 9_500

export async function askStoreBrief(task: 'idea' | 'brand' | 'catalog' | 'edit', input: Record<string, unknown>): Promise<unknown> {
  try {
    const resp = await fetch('/api/store-brief', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, input }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return resp.ok ? await resp.json() : null
  } catch {
    return null
  }
}
