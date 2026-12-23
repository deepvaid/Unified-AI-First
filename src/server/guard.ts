// Who the AI endpoints (api/gemini.ts, api/tts.ts) answer: the app's own pages, and each visitor only so
// often. Every answer costs money, and the endpoints have no sign-in.
// Pure apart from the counts it holds: `npm run test:davinci` runs it in Node.

type Headers = Record<string, string | string[] | undefined>

const one = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? ''

/**
 * The request comes from a page on the address it was sent to: production, a preview, localhost. A browser
 * names the page's origin on every POST and a page cannot change it.
 */
export function fromOwnPage(headers: Headers): boolean {
  const host = one(headers['x-forwarded-host']) || one(headers.host)
  try {
    return !!host && new URL(one(headers.origin)).host === host
  } catch {
    return false
  }
}

/** The visitor's address, as the host reports it. */
export function visitorOf(headers: Headers): string {
  return one(headers['x-real-ip']) || one(headers['x-forwarded-for']).split(',')[0]!.trim() || 'unknown'
}

export interface Limit {
  /** At most this many… */
  max: number
  /** …in this many milliseconds. */
  per: number
}

const MINUTE = 60_000
/** Generous for one person talking to Da Vinci, and for a room sharing one connection during a demo. */
export const LIMITS: readonly Limit[] = [{ max: 30, per: MINUTE }, { max: 300, per: 60 * MINUTE }]

/**
 * Counts each visitor's requests. The counts live as long as the server instance does, and each instance has
 * its own, so this slows a visitor down rather than stopping them for certain: a rule in the host's firewall
 * is what does that.
 */
export function visitorLimiter(limits: readonly Limit[] = LIMITS) {
  const longest = Math.max(...limits.map((limit) => limit.per))
  const seen = new Map<string, number[]>()

  /** Seconds to wait, or 0 when the request may go ahead (and is counted). */
  return function wait(visitor: string, now = Date.now()): number {
    if (seen.size > 5000) for (const [who, times] of seen) if (now - times[times.length - 1]! >= longest) seen.delete(who)
    const times = (seen.get(visitor) ?? []).filter((at) => now - at < longest)
    const waits = limits.map(({ max, per }) => {
      const recent = times.filter((at) => now - at < per)
      return recent.length < max ? 0 : recent[recent.length - max]! + per - now
    })
    const ms = Math.max(...waits)
    if (ms <= 0) times.push(now)
    seen.set(visitor, times)
    return Math.ceil(Math.max(0, ms) / 1000)
  }
}

/** Why a request is refused, or null when it may go ahead. */
export function refusal(headers: Headers, wait: (visitor: string) => number): { status: number; error: string; retryAfter?: number } | null {
  if (!fromOwnPage(headers)) return { status: 403, error: 'Only the app can use this address.' }
  const seconds = wait(visitorOf(headers))
  return seconds ? { status: 429, error: 'Too many requests. Try again shortly.', retryAfter: seconds } : null
}
