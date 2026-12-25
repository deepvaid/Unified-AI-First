/**
 * The cut of a framed film, from beats and named moments to seconds. A film's `cut(beat)` says what is
 * shown from which beat to which; a shot's `time` pins beats to moments of its take ('typed', 'typed+0.3'),
 * and the take plays at whatever speed gets it from one to the next. Two pins on one beat are a jump.
 */
export function timeCut({ cut, takes }) {
  const { beat, beats } = cut
  const at = (value) => Number((value * beat).toFixed(4))
  const moment = (take, name) => {
    if (typeof name === 'number') return name
    const [, mark, more = '0'] = /^([a-z]+)([+-][\d.]+)?$/i.exec(name) ?? []
    const known = takes[take].marks[mark]
    if (known === undefined) throw new Error(`The take "${take}" has no moment "${mark}". It has ${Object.keys(takes[take].marks).join(', ')}.`)
    return Math.max(0, known + Number(more))
  }
  const sounds = []
  const shots = cut.shots.map((shot) => {
    const time = shot.time.map(([when, name]) => [at(when), moment(shot.take, name)])
    /** When the film shows a moment of the take, if it does. */
    const shown = (source) => {
      for (const [index, [from, start]] of time.entries()) {
        const [to, stop] = time[index + 1] ?? [Infinity, Infinity]
        if (source < start || source >= stop || to === from) continue
        const when = stop === Infinity ? from + source - start : from + ((source - start) / (stop - start)) * (to - from)
        return when >= at(shot.at) && when <= at(shot.to) ? when : null
      }
      return null
    }
    const events = takes[shot.take].events.map((event) => ({ ...event, at: shown(event.at) })).filter((event) => event.at !== null)
    sounds.push(...events.map((event) => ({ kind: event.kind === 'press' && shot.on === 'phone' ? 'tap' : event.kind, at: event.at })))
    return {
      take: shot.take, on: shot.on, at: at(shot.at), to: at(shot.to), enter: shot.enter, leave: shot.leave, hand: shot.hand,
      time, camera: shot.camera.map(([when, ...view]) => [at(when), ...view]), presses: events.filter((event) => event.kind === 'press'),
    }
  })
  const spans = (list = []) => list.map((item) => ({ ...item, at: at(item.at), to: at(item.to) }))
  return {
    beat, beats, seconds: at(beats),
    colors: cut.colors.map((color) => ({ ...color, at: at(color.at) })),
    cards: spans(cut.cards), behind: spans(cut.behind), shots,
    end: cut.end && { ...cut.end, at: at(cut.end.at) },
    sounds: sounds.concat((cut.chimes ?? []).map((chime) => ({ kind: 'chime', at: at(chime) }))).sort((a, b) => a.at - b.at),
  }
}
