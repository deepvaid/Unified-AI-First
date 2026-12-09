// What Da Vinci says when its page opens. One place for the words, because the recorded clip
// (public/davinci/greeting-guest.wav, made by scripts/bake-greeting.mjs) is found by this exact text: a
// different dash or apostrophe and the clip is silently not used. Pure — tests/davinci/greeting.test.ts.

/** "Hi Sarah — welcome to Maropost. I'm Da Vinci, how can I help you?" */
export function greetingFor(firstName: string): string {
  return `Hi ${firstName} — welcome to Maropost. I'm Da Vinci, how can I help you?`
}

/**
 * The greeting on a tour link (`?tour=b2b`): the same welcome, then the tour by its name
 * ("B2B tour"), which the page offers on a button under it. Always said live.
 */
export function tourGreetingFor(firstName: string, tourName: string): string {
  return `Hi ${firstName} — welcome to Maropost. I'm Da Vinci. I've set up a short ${tourName} for you. Start it whenever you're ready.`
}

/** The greeting for a visitor without a name, and the one that is recorded. */
export const GUEST_GREETING = greetingFor('there')

/** The recording of `GUEST_GREETING`, in Da Vinci's voice. */
export const GUEST_GREETING_CLIP = '/davinci/greeting-guest.wav'
