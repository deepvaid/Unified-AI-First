/**
 * The music of a framed film, played by Chrome's own synthesizer (an OfflineAudioContext) and written
 * to a WAV file: no recording and no sample is used, so there is nothing to license. Every note comes
 * from the film's cut, so the drop, the word cards and the clicks fall where the picture has them.
 */
import fs from 'node:fs'
import { chromium } from 'playwright-core'

export async function writeScore({ cut, music, file }) {
  const browser = await chromium.launch({ channel: process.env.DEMO_BROWSER_CHANNEL ?? 'chrome' })
  try {
    const page = await browser.newPage()
    const sound = await page.evaluate(play, { cut: { beat: cut.beat, beats: cut.beats, seconds: cut.seconds, sounds: cut.sounds }, music })
    fs.writeFileSync(file, Buffer.from(sound, 'base64'))
  } finally {
    await browser.close()
  }
}

/** Runs in the page. `music` says which bars each part plays in, in beats. */
async function play({ cut, music }) {
  const RATE = 48000
  const audio = new OfflineAudioContext(2, Math.ceil(cut.seconds * RATE), RATE)
  const at = (beats) => beats * cut.beat
  let seed = 7
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const hertz = (note) => 440 * 2 ** ((note - 69) / 12)
  const within = (ranges, beat) => (ranges ?? []).some(([from, to]) => beat >= from && beat < to)

  // ── The desk: a dry bus, a room, an echo, and a gentle hold on the whole ──
  const master = new DynamicsCompressorNode(audio, { threshold: -16, ratio: 2.5, attack: 0.012, release: 0.18, knee: 12 })
  master.connect(audio.destination)
  const bus = new GainNode(audio, { gain: 0.8 })
  bus.connect(new BiquadFilterNode(audio, { type: 'lowshelf', frequency: 170, gain: -2 }))
    .connect(new BiquadFilterNode(audio, { type: 'highshelf', frequency: 3200, gain: 4.5 }))
    .connect(master)
  const noise = audio.createBuffer(1, RATE * 4, RATE)
  noise.getChannelData(0).forEach((_, index, data) => { data[index] = random() * 2 - 1 })
  const room = new ConvolverNode(audio)
  const hall = audio.createBuffer(2, RATE * 2.4, RATE)
  for (const side of [0, 1]) {
    const data = hall.getChannelData(side)
    let soft = 0
    for (let index = 0; index < data.length; index++) {
      const time = index / RATE
      soft += (0.65 - time * 0.2) * ((random() * 2 - 1) - soft)
      data[index] = soft * Math.exp(-time * 2.9) * Math.min(1, time / 0.008)
    }
  }
  room.buffer = hall
  const wet = new GainNode(audio, { gain: 0.5 })
  room.connect(new BiquadFilterNode(audio, { type: 'highpass', frequency: 260 })).connect(wet).connect(bus)
  const echo = new DelayNode(audio, { delayTime: at(0.75), maxDelayTime: 2 })
  const again = new GainNode(audio, { gain: 0.34 })
  const dim = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 3200 })
  echo.connect(dim).connect(again).connect(echo)
  dim.connect(new GainNode(audio, { gain: 0.5 })).connect(bus)

  /** What gives way when the kick lands: the pad and the bass breathe with it. */
  const pumped = new GainNode(audio, { gain: 1 })
  pumped.connect(bus)

  const shape = (param, points) => {
    param.setValueAtTime(points[0][1], Math.max(0, points[0][0]))
    for (const [time, value, how] of points.slice(1)) {
      if (how === 'line') param.linearRampToValueAtTime(value, time)
      else param.exponentialRampToValueAtTime(Math.max(0.0001, value), time)
    }
  }
  const tone = (type, frequency, start, stop, out, detune = 0) => {
    const node = new OscillatorNode(audio, { type, frequency, detune })
    node.connect(out)
    node.start(Math.max(0, start))
    node.stop(stop)
    return node
  }
  const hiss = (start, stop, out) => {
    const node = new AudioBufferSourceNode(audio, { buffer: noise, loop: true })
    node.connect(out)
    node.start(Math.max(0, start), random() * 3)
    node.stop(stop)
  }
  const pan = (value, ...outs) => {
    const node = new StereoPannerNode(audio, { pan: value })
    for (const [out, gain] of outs) node.connect(new GainNode(audio, { gain })).connect(out)
    return node
  }

  // ── The players ──────────────────────────────────────────────────────────
  /** A wooden bar struck softly: a warm note with a short bright knock on top. */
  function mallet(note, start, loud, side, { ring = 0.42, room: much = 0.28, echo: heard = 0 } = {}) {
    const out = pan(side, [bus, 1], [room, much], ...(heard ? [[echo, heard]] : []))
    const body = new GainNode(audio, { gain: 0 })
    body.connect(out)
    shape(body.gain, [[start, 0.0001], [start + 0.004, loud], [start + ring, 0.0001]])
    tone('sine', hertz(note), start, start + ring, body)
    tone('triangle', hertz(note), start, start + ring, body, 4)
    const upper = new GainNode(audio, { gain: 0 })
    upper.connect(out)
    shape(upper.gain, [[start, 0.0001], [start + 0.003, loud * 0.34], [start + ring * 0.55, 0.0001]])
    tone('triangle', hertz(note + 12), start, start + ring, upper, -3)
    const knock = new GainNode(audio, { gain: 0 })
    knock.connect(out)
    shape(knock.gain, [[start, 0.0001], [start + 0.002, loud * 0.75], [start + 0.09, 0.0001]])
    tone('sine', hertz(note) * 3.98, start, start + 0.08, knock)
  }
  function bell(note, start, loud, side = 0, ring = 1.3) {
    const out = pan(side, [bus, 1], [room, 0.6], [echo, 0.3])
    const level = new GainNode(audio, { gain: 0 })
    level.connect(out)
    shape(level.gain, [[start, 0.0001], [start + 0.003, loud], [start + ring, 0.0001]])
    const carrier = tone('sine', hertz(note), start, start + ring, level)
    const bright = new GainNode(audio, { gain: 0 })
    shape(bright.gain, [[start, hertz(note) * 1.6], [start + 0.22, hertz(note) * 0.12], [start + ring, 0.01]])
    bright.connect(carrier.frequency)
    tone('sine', hertz(note) * 3.01, start, start + ring, bright)
  }
  function pad(notes, start, stop, loud, dark) {
    const filter = new BiquadFilterNode(audio, { type: 'lowpass', frequency: dark, Q: 0.4 })
    const level = new GainNode(audio, { gain: 0 })
    filter.connect(level).connect(pumped)
    level.connect(new GainNode(audio, { gain: 0.35 })).connect(room)
    shape(level.gain, [[start, 0.0001], [start + 0.25, loud, 'line'], [stop - 0.12, loud * 0.85, 'line'], [stop + 0.25, 0, 'line']])
    for (const note of notes) for (const [detune, side] of [[-7, -0.5], [6, 0.5]]) {
      const place = new StereoPannerNode(audio, { pan: side })
      place.connect(filter)
      tone('sawtooth', hertz(note), start, stop + 0.3, place, detune)
    }
  }
  function bass(note, start, long, loud) {
    const filter = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 300, Q: 1.2 })
    const level = new GainNode(audio, { gain: 0 })
    filter.connect(level).connect(pumped)
    shape(level.gain, [[start, 0.0001], [start + 0.012, loud], [start + long * 0.7, loud * 0.6], [start + long, 0.0001]])
    shape(filter.frequency, [[start, 900], [start + 0.16, 260]])
    const saw = new GainNode(audio, { gain: 0.4 })
    saw.connect(filter)
    tone('sawtooth', hertz(note), start, start + long, saw)
    tone('sine', hertz(note), start, start + long, filter)
  }
  function kick(start, loud) {
    const level = new GainNode(audio, { gain: 0 })
    level.connect(bus)
    shape(level.gain, [[start, 0.0001], [start + 0.003, loud], [start + 0.3, 0.0001]])
    const drum = tone('sine', 50, start, start + 0.32, level)
    shape(drum.frequency, [[start, 165], [start + 0.05, 62], [start + 0.28, 46]])
    shape(pumped.gain, [[start, 0.42], [start + 0.02, 0.42, 'line'], [start + at(0.62), 1, 'line']])
  }
  function clap(start, loud) {
    const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency: 1750, Q: 0.9 })
    const level = new GainNode(audio, { gain: 0 })
    filter.connect(level)
    level.connect(bus)
    level.connect(new GainNode(audio, { gain: 0.5 })).connect(room)
    shape(level.gain, [[start, 0.0001], [start + 0.002, loud], [start + 0.011, loud * 0.2], [start + 0.013, loud * 0.9], [start + 0.024, loud * 0.2], [start + 0.026, loud], [start + 0.17, 0.0001]])
    hiss(start, start + 0.2, filter)
  }
  function shaker(start, loud, long = 0.05) {
    const filter = new BiquadFilterNode(audio, { type: 'highpass', frequency: 7600 })
    const level = new GainNode(audio, { gain: 0 })
    filter.connect(level).connect(pan(0.22, [bus, 1]))
    shape(level.gain, [[start, 0.0001], [start + 0.008, loud], [start + long, 0.0001]])
    hiss(start, start + long + 0.02, filter)
  }
  function impact(start, loud) {
    const level = new GainNode(audio, { gain: 0 })
    level.connect(bus)
    level.connect(new GainNode(audio, { gain: 0.25 })).connect(room)
    shape(level.gain, [[start, 0.0001], [start + 0.004, loud], [start + 0.9, 0.0001]])
    const drum = tone('sine', 45, start, start + 1, level)
    shape(drum.frequency, [[start, 130], [start + 0.08, 55], [start + 0.9, 36]])
    const air = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 5000 })
    const splash = new GainNode(audio, { gain: 0 })
    air.connect(splash).connect(bus)
    splash.connect(new GainNode(audio, { gain: 0.8 })).connect(room)
    shape(splash.gain, [[start, 0.0001], [start + 0.003, loud * 0.3], [start + 0.45, 0.0001]])
    hiss(start, start + 0.5, air)
  }
  function whoosh(start, loud, long = 0.5) {
    const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency: 600, Q: 1.1 })
    const level = new GainNode(audio, { gain: 0 })
    filter.connect(level).connect(bus)
    shape(filter.frequency, [[start, 380], [start + long * 0.7, 2600], [start + long, 900]])
    shape(level.gain, [[start, 0.0001], [start + long * 0.65, loud], [start + long, 0.0001]])
    hiss(start, start + long, filter)
  }
  function riser(start, stop, loud) {
    const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency: 500, Q: 0.8 })
    const level = new GainNode(audio, { gain: 0 })
    filter.connect(level).connect(bus)
    level.connect(new GainNode(audio, { gain: 0.3 })).connect(room)
    shape(filter.frequency, [[start, 420], [stop, 7200]])
    shape(level.gain, [[start, 0.0001], [stop - 0.04, loud], [stop, 0.0001]])
    hiss(start, stop, filter)
  }

  // ── The tune: four bars in D, over and over; the word cards and the end have their own chord ──
  const CHORDS = {
    G: { low: 43, notes: [59, 62, 66, 69] },
    A: { low: 45, notes: [57, 61, 64, 71] },
    B: { low: 47, notes: [59, 62, 66, 69] },
    F: { low: 42, notes: [57, 62, 66, 69] },
    D: { low: 38, notes: [57, 62, 66, 69] },
    E: { low: 40, notes: [59, 62, 66, 71] },
  }
  const ROUND = ['G', 'A', 'B', 'F']
  const bars = cut.beats / 4
  const chordOf = (bar) => CHORDS[music.chords?.[bar] ?? ROUND[(((bar - music.home) % 4) + 4) % 4]]
  const FIGURE = [0, 2, 1, 3, 2, 1, 3, 2, 0, 3, 1, 2, 3, 2, 1, 3]
  const HOOK = [[0, 78], [1.5, 81], [3, 83], [4, 81], [5.5, 76], [8, 78], [9.5, 74], [11, 71], [12, 69], [13.5, 74], [15, 76]]

  for (let bar = 0; bar < bars; bar++) {
    const chord = chordOf(bar)
    const first = bar * 4
    if (within(music.pad, first)) pad(chord.notes, at(first), at(first + 4), 0.024, within(music.bright, first) ? 4600 : 2000)
    for (let sixteenth = 0; sixteenth < 16; sixteenth++) {
      const beat = first + sixteenth / 4
      const late = sixteenth % 2 ? 0.012 : 0 // a little behind, as a hand is
      const time = at(beat) + late
      const full = within(music.full, beat)
      if (within(music.mallets, beat) && (full || sixteenth % 2 === 0)) {
        const accent = [0, 6, 12].includes(sixteenth) ? 1 : 0.62
        mallet(chord.notes[FIGURE[sixteenth]] + (sixteenth % 8 === 3 ? 24 : 12), time, 0.13 * accent * (0.9 + random() * 0.2), sixteenth % 4 < 2 ? -0.3 : 0.3, { echo: full ? 0 : 0.2 })
      }
      if (within(music.shaker, beat)) shaker(time, sixteenth % 4 === 2 ? 0.2 : 0.085 + random() * 0.03, sixteenth % 4 === 2 ? 0.11 : 0.045)
      if (within(music.kick, beat) && sixteenth % 4 === 0) kick(at(beat), 0.62)
      if (within(music.soft, beat) && [0, 10].includes(sixteenth)) kick(at(beat), 0.4)
      if (within(music.clap, beat) && [4, 12].includes(sixteenth)) clap(at(beat), 0.4)
    }
    for (const [step, long, up] of [[0, 0.7, 0], [1.5, 0.45, 0], [2.5, 0.4, 12], [3.25, 0.5, 0]]) {
      if (within(music.bass, first + step)) bass(chord.low + up, at(first + step), at(long), 0.3)
    }
  }
  for (let phrase = music.home * 4 - 64; phrase < cut.beats; phrase += 16) {
    for (const [step, note] of HOOK) if (phrase + step >= 0 && within(music.lead, phrase + step)) bell(note, at(phrase + step), 0.13, step % 3 ? 0.2 : -0.2)
  }
  for (const [beat, name, loud = 1] of music.stabs ?? []) {
    impact(at(beat), 0.5 * loud)
    for (const [index, note] of [CHORDS[name].low + 12, ...CHORDS[name].notes, CHORDS[name].notes[1] + 12].entries()) mallet(note + 12, at(beat) + index * 0.006, 0.15 * loud, (index - 2.5) * 0.2, { ring: 1.5, room: 0.7, echo: 0.15 })
  }
  for (const beat of music.whooshes ?? []) whoosh(at(beat) - 0.44, 0.17)
  for (const [from, to] of music.risers ?? []) riser(at(from), at(to), 0.24)
  // The last chord, left to ring.
  for (const [index, note] of (music.last?.notes ?? []).entries()) bell(note, at(music.last.at) + index * 0.09, 0.085, (index - 2) * 0.22, 3.2)

  // ── What is done on screen ───────────────────────────────────────────────
  let before = -1
  for (const sound of cut.sounds) {
    const { kind, at: time } = sound
    if (kind === 'key') {
      if (time - before < 0.034) continue // typed fast, keys run together
      before = time
      const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency: 1900 + random() * 1500, Q: 1.6 })
      const level = new GainNode(audio, { gain: 0 })
      filter.connect(level).connect(pan(random() * 0.3 - 0.15, [bus, 1], [room, 0.06]))
      shape(level.gain, [[time, 0.0001], [time + 0.001, 0.09 + random() * 0.05], [time + 0.022, 0.0001]])
      hiss(time, time + 0.03, filter)
    } else if (kind === 'press' || kind === 'tap') {
      const level = new GainNode(audio, { gain: 0 })
      level.connect(pan(0, [bus, 1], [room, 0.12]))
      shape(level.gain, [[time, 0.0001], [time + 0.001, kind === 'tap' ? 0.2 : 0.16], [time + 0.045, 0.0001]])
      shape(tone('sine', 800, time, time + 0.05, level).frequency, [[time, kind === 'tap' ? 620 : 1150], [time + 0.04, kind === 'tap' ? 240 : 420]])
    } else if (kind === 'drop') {
      for (let index = 0; index < 6; index++) mallet([74, 76, 78, 81, 83, 86][index], time + index * 0.055, 0.1, index * 0.15 - 0.4, { room: 0.4 })
    } else if (kind === 'chime') {
      bell(86, time, 0.12, 0.1, 1.6)
      bell(90, time + 0.09, 0.12, 0.2, 1.8)
    }
  }

  const sound = await audio.startRendering()
  const [left, right] = [sound.getChannelData(0), sound.getChannelData(1)]
  const bytes = new DataView(new ArrayBuffer(44 + left.length * 4))
  const say = (offset, words) => [...words].forEach((letter, index) => bytes.setUint8(offset + index, letter.charCodeAt(0)))
  say(0, 'RIFF'); bytes.setUint32(4, 36 + left.length * 4, true); say(8, 'WAVEfmt '); bytes.setUint32(16, 16, true)
  bytes.setUint16(20, 1, true); bytes.setUint16(22, 2, true); bytes.setUint32(24, RATE, true); bytes.setUint32(28, RATE * 4, true)
  bytes.setUint16(32, 4, true); bytes.setUint16(34, 16, true); say(36, 'data'); bytes.setUint32(40, left.length * 4, true)
  for (let index = 0; index < left.length; index++) {
    bytes.setInt16(44 + index * 4, Math.max(-1, Math.min(1, left[index] * 0.8)) * 32767, true)
    bytes.setInt16(46 + index * 4, Math.max(-1, Math.min(1, right[index] * 0.8)) * 32767, true)
  }
  const blob = new Blob([bytes.buffer])
  return new Promise((done) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result.split(',')[1])
    reader.readAsDataURL(blob)
  })
}
