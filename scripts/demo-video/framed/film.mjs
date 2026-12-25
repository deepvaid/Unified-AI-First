/**
 * Makes a framed film: the app in a window on bold color, big word cards, music, no voice. It films the
 * takes (record.mjs), draws the picture (stage.html, picture.mjs) and plays the music (score.mjs).
 *
 * The film exports `framed`: `size` (the app's window), `takes` (what is filmed) and `cut` (what is shown
 * when, in beats; cut.mjs). What was filmed is kept in output/demo-video/raw-<name>, about 1.5 GB, so the cut
 * can change without filming again:
 *
 *   --steps=picture,music   only these of takes, picture and music
 *   --takes=ask,pay         films only these takes (the others run through, unfilmed)
 *   --stills=20,60.5        draws single beats into the raw folder, and stops
 *   --music=<file>          another track in place of the one played here
 *   --fps=15                a quick, rough picture (60 otherwise)
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { serveBuild } from '../serve.mjs'
import { timeCut } from './cut.mjs'
import { drawPicture, openStage } from './picture.mjs'
import { recordTakes } from './record.mjs'
import { writeScore } from './score.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3)

export async function makeFramedFilm({ name, film, dist, out }) {
  const raw = path.join(out, `raw-${name}`)
  const steps = option('steps')?.split(',') ?? ['takes', 'picture', 'music']
  const server = await serveBuild(dist, { __film: HERE, __raw: raw })
  try {
    if (steps.includes('takes')) await recordTakes({ takes: film.takes, size: film.size, origin: server.origin, raw, only: option('takes')?.split(',') })
    const names = [...new Set(film.cut.shots.map((shot) => shot.take))]
    const cut = timeCut({ cut: film.cut, takes: Object.fromEntries(names.map((take) => [take, JSON.parse(fs.readFileSync(path.join(raw, take, 'take.json'), 'utf8'))])) })
    fs.writeFileSync(path.join(raw, 'cut.json'), JSON.stringify(cut))
    if (option('stills')) {
      const stage = await openStage(server.origin)
      const draw = await stage.open()
      for (const beat of option('stills').split(',').map(Number)) fs.writeFileSync(path.join(raw, `still-${beat.toFixed(2).padStart(6, '0')}.jpg`), await draw(beat * cut.beat))
      await stage.close()
      return
    }
    await Promise.all([
      steps.includes('picture') && drawPicture({ origin: server.origin, cut, raw, file: path.join(out, `${name}.silent.mp4`), fps: Number(option('fps') ?? 60) }),
      steps.includes('music') && !option('music') && writeScore({ cut, music: film.cut.music, file: path.join(raw, 'score.wav') }),
    ])
    const [picture, music] = [path.join(out, `${name}.silent.mp4`), option('music') ?? path.join(raw, 'score.wav')]
    if (fs.existsSync(picture) && fs.existsSync(music)) join(picture, music, path.join(out, `${name}.mp4`), cut.seconds)
  } finally {
    server.close()
  }
}

/** Lays the music under the picture, at the loudness films are watched at online (-14 LUFS). */
function join(picture, music, file, seconds) {
  const heard = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', music, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
  const loudness = Number(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/.exec(heard)[1])
  const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', picture, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${(-14 - loudness).toFixed(2)}dB,alimiter=limit=0.77:attack=2:release=70:level=false,afade=t=out:st=${seconds - 0.6}:d=0.6`, '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-t', String(seconds), '-movflags', '+faststart', file], { stdio: 'inherit' })
  if (made.status !== 0) throw new Error('ffmpeg could not join the picture and the music.')
  console.log(`\n${path.relative(process.cwd(), file)}  (${seconds} s, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB)`)
}
