/**
 * The spoken narration of a film (see record-film.mjs): turns each line into a clip in Da
 * Vinci's voice, the same way scripts/bake-lines.mjs voices the canned replies (Gemini TTS,
 * the voice Charon, the style and temperature in src/server/tts.ts, then 1.12× the pace).
 *
 * A clip is `output/demo-video/narration/<hash>.wav`, named by its voice, model, style, pace
 * and words, so a line is voiced once and a later run only voices the lines that are new or
 * changed. Needs GEMINI_API_KEY (only when a line has no clip yet), ffmpeg and ffprobe.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const VOICE = process.env.TTS_VOICE || 'Charon'
const MODEL = process.env.TTS_MODEL || 'gemini-3.1-flash-tts-preview'
// The audition-locked pace, as the baked lines carry it.
const ATEMPO = process.env.BAKE_ATEMPO || '1.12'
// Silence before the first word and after the last is cut to 80 ms, so a line starts at its cue.
// The end is trimmed as a start, on the clip turned round: a pause inside the line is never cut.
const TRIM_START = 'silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB'
const TRIM = `${TRIM_START},areverse,${TRIM_START},areverse`

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** How long a sound or film file runs, in seconds. */
export function clipSeconds(file) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }))
}

/** Prepend a 44-byte PCM WAV header to the raw L16 bytes. */
function pcmToWav(pcm, sampleRate) {
  const numChannels = 1
  const bitsPerSample = 16
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8)
  const blockAlign = numChannels * (bitsPerSample / 8)
  const out = new Uint8Array(44 + pcm.length)
  const dv = new DataView(out.buffer)
  const w = (off, s) => {
    for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i))
  }
  w(0, 'RIFF')
  dv.setUint32(4, 36 + pcm.length, true)
  w(8, 'WAVE')
  w(12, 'fmt ')
  dv.setUint32(16, 16, true)
  dv.setUint16(20, 1, true)
  dv.setUint16(22, numChannels, true)
  dv.setUint32(24, sampleRate, true)
  dv.setUint32(28, byteRate, true)
  dv.setUint16(32, blockAlign, true)
  dv.setUint16(34, bitsPerSample, true)
  w(36, 'data')
  dv.setUint32(40, pcm.length, true)
  out.set(pcm, 44)
  return out
}

/** One take of a line, as the voice service returns it. Up to 3 tries: a busy or failing service is asked again after a wait. */
async function synth(text, voice, key) {
  let prompt = `${voice.style}\n\n${text}`
  for (let attempt = 1; ; attempt++) {
    let problem
    let wait = 5000 * attempt ** 2
    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: voice.temperature,
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
          },
        }),
      })
      if (resp.ok) {
        const data = await resp.json()
        const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
        if (part) {
          const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType || '')?.[1]) || 24000
          return pcmToWav(new Uint8Array(Buffer.from(part.inlineData.data, 'base64')), rate)
        }
        // The service's filter refuses the style with some lines (a blockReason and no audio). Such a
        // line is read without the style, as src/server/tts.ts does: a plainer read, not silence.
        if (data?.promptFeedback?.blockReason && prompt !== text) {
          console.warn(`  The voice service refused the voice style with this line (${data.promptFeedback.blockReason}): it is read without the style. "${text.slice(0, 70)}"`)
          prompt = text
          attempt = 0
          continue
        }
        problem = 'No audio returned'
      } else {
        const body = await resp.text()
        problem = `TTS ${resp.status}: ${body.slice(0, 200)}`
        if (resp.status !== 429 && resp.status < 500) throw Object.assign(new Error(problem), { final: true })
        // A full quota says how long to wait.
        const asked = Number(/"retryDelay":\s*"(\d+)/.exec(body)?.[1])
        if (asked) wait = Math.min(asked + 1, 60) * 1000
      }
    } catch (error) {
      if (error.final) throw error
      problem = error.message
    }
    if (attempt === 3) throw new Error(problem)
    console.warn(`  ${problem.slice(0, 80)}: trying again in ${Math.round(wait / 1000)} s`)
    await sleep(wait)
  }
}

/**
 * Voices each line once and returns Map<text, { file, seconds }>. A line that already has a
 * clip keeps it, unless it is in `force` (a Set of texts; `true` voices every line again).
 */
export async function voiceLines(lines, { dir = path.join(ROOT, 'output/demo-video/narration'), force } = {}) {
  const { DV_VOICE_STYLE, DV_VOICE_TEMPERATURE } = await import('../../src/server/tts.ts')
  const voice = { style: DV_VOICE_STYLE, temperature: DV_VOICE_TEMPERATURE }
  fs.mkdirSync(dir, { recursive: true })
  const clips = new Map()
  for (const text of new Set(lines)) {
    const name = createHash('sha1').update(JSON.stringify([VOICE, MODEL, DV_VOICE_STYLE, ATEMPO, text])).digest('hex').slice(0, 12)
    const file = path.join(dir, `${name}.wav`)
    if (force !== true && !force?.has(text) && fs.existsSync(file)) {
      clips.set(text, { file, seconds: clipSeconds(file) })
      continue
    }
    const key = process.env.GEMINI_API_KEY
    if (!key) throw new Error('GEMINI_API_KEY is not set. Set it in the environment to voice the narration (--silent films without it).')

    // Gemini TTS occasionally returns a malformed take (many seconds of rambling for a short line,
    // or a clipped one). A take far from the line's length is voiced again, up to twice, and the
    // most plausible take is kept.
    const words = text.trim().split(/\s+/).length
    const longest = 1.2 + 0.62 * words
    const shortest = 0.12 * words
    let best
    for (let take = 1; take <= 3; take++) {
      const raw = path.join(dir, `.${name}.raw.wav`)
      const made = path.join(dir, `.${name}.take${take}.wav`)
      fs.writeFileSync(raw, await synth(text, voice, key))
      try {
        execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', `atempo=${ATEMPO},${TRIM}`, made])
      } finally {
        fs.rmSync(raw, { force: true })
      }
      const seconds = clipSeconds(made)
      const off = Math.max(0, shortest - seconds, seconds - longest)
      if (best && best.off <= off) fs.rmSync(made)
      else {
        if (best) fs.rmSync(best.made)
        best = { made, seconds, off }
      }
      if (!best.off) break
    }
    fs.renameSync(best.made, file)
    const said = `"${text.slice(0, 70)}${text.length > 70 ? '…' : ''}"`
    console.log(`  voiced ${best.seconds.toFixed(2)} s  ${said}`)
    if (best.off) console.warn(`  Warning: ${best.seconds.toFixed(2)} s is an unlikely length for ${words} words (${shortest.toFixed(1)} to ${longest.toFixed(1)} s expected), after 3 takes: ${said}`)
    clips.set(text, { file, seconds: best.seconds })
  }
  return clips
}
