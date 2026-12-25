// Days and times out of a sentence: "Saturdays at 10 and 2, Sundays at 11", "weekdays 9 to 5",
// "every day except Monday, noon and 6pm". Pure.

import { inOrder, type WeekTime } from './setup.ts'

export interface WeekSaid {
  week: WeekTime[]
  /** Days said without a time, and times said without a day. */
  days: number[]
  times: string[]
  /** Days ruled out: "not on Sundays". */
  except: number[]
}

const FULL = String.raw`(?:sun|mon|tues|wednes|thurs|fri|satur)days?`
const SHORT = String.raw`(?:Sun|Mon|Tues?|Weds?|Thu(?:rs?)?|Fri|Sat)\b\.?`
const HOUR = String.raw`(?:(?<![\d.:])\d{1,2}(?:[:.]\d{2})?(?![\d%])\s*(?:[apAP]\.?\s?[mM]\b\.?|[oO]['’]?clock)?|[nN]oon|[mM]idday)`
const TO = String.raw`\s*(?:-|–|—|to|through|thru|until|till|and)\s*`
const RANGE_TO = String.raw`\s*(?:-|–|—|to|until|till)\s*`

const STARTS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const dayNumber = (word: string): number => STARTS.indexOf(word.slice(0, 3).toLowerCase())

interface Clock { hour: number; minutes: number; half: 'am' | 'pm' | null }
function clock(word: string): Clock | null {
  if (/noon|midday/i.test(word)) return { hour: 12, minutes: 0, half: 'pm' }
  const match = /(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?/i.exec(word)
  if (!match) return null
  const [hour, minutes] = [Number(match[1]), Number(match[2] ?? 0)]
  return hour > 23 || minutes > 59 || (!hour && match[3]) ? null : { hour, minutes, half: match[3] ? (match[3].toLowerCase() === 'a' ? 'am' : 'pm') : null }
}
/** Minutes since midnight. A shop's bare "10" is in the morning and its "2" in the afternoon. */
function atMinute({ hour, minutes, half }: Clock, later: Clock | null, part: string): number {
  let h = hour
  if (half === 'pm' || (!half && /evening|night|afternoon/i.test(part))) h = hour < 12 ? hour + 12 : hour
  else if (half === 'am' || (!half && /morning/i.test(part))) h = hour === 12 ? 0 : hour
  // "8 and 10 pm": both in the evening. "9 to 5 pm": not.
  else if (later?.half === 'pm' && hour < 12 && hour < later.hour && later.hour < 12) h = hour + 12
  else if (hour >= 1 && hour <= 7) h = hour + 12
  return h * 60 + minutes
}
const text = (minute: number): string => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/**
 * What a message says about days and times. Counts, prices and lengths should be out of it already:
 * any small number left is taken for an hour when `loose`, or beside a day or another time.
 * `step`: how far apart times are inside "from 10 to 4", in minutes.
 */
export function readWeek(message: string, { loose = false, step = 60 }: { loose?: boolean; step?: number } = {}): WeekSaid {
  const words = message.replace(new RegExp(String.raw`\b(?:${NUMBERS.join('|')})\b`, 'gi'), (word) => String(NUMBERS.indexOf(word.toLowerCase()) + 1)).replace(/\bhalf (?:past )?(\d{1,2})\b(?!\s*(?:hours?|hrs?|minutes?|price|off))/gi, '$1:30')
  const short = loose ? `(?:${SHORT}|${SHORT.toLowerCase()})` : SHORT
  const dayWord = String.raw`\b(?:${FULL.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`)}|${short})`
  // Without a day, "at", a.m. or a colon, a number is only a number.
  const timely = loose || new RegExp(dayWord).test(words) || /\b(?:week(?:days?|ends?)|every day|daily|noon|midday)\b|\d\s*[ap]\.?m\b|\d:\d\d|\bat \d/i.test(words)
  const token = new RegExp([
    `(?<from>${dayWord})${TO.replace('|and', '')}(?<until>${dayWord})`,
    String.raw`(?<many>\b[Ww]eek ?days?\b|\b[Ww]eek ?ends?\b|\b(?:[Ee]very|[Ee]ach) (?:single )?day\b|\b[Dd]aily\b|\b(?:[Aa]ll|7 days a) week\b)`,
    `(?<day>${dayWord})`,
    ...(timely ? [`(?<first>${HOUR})${RANGE_TO}(?<last>${HOUR})`, `(?<time>${HOUR})`] : []),
  ].join('|'), 'g')

  const groups: { days: number[]; times: number[] }[] = [{ days: [], times: [] }]
  const except: number[] = []
  const found = [...words.matchAll(token)]
  for (const [index, match] of found.entries()) {
    const { from, until, many, day, first, last, time } = match.groups!
    const days = from ? span(dayNumber(from), dayNumber(until!)) : many ? (/end/i.test(many) ? [6, 0] : /week ?day/i.test(many) ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]) : day ? [dayNumber(day)] : []
    if (days.length) {
      if (/\b(?:except(?: for| on)?|but not(?: on)?|not(?: on)?|no|never(?: on)?|without|closed(?: on)?|(?:except|not|no) .{0,20}\b(?:and|or))\s*$/i.test(words.slice(0, match.index))) {
        except.push(...days)
        continue
      }
      let group = groups[groups.length - 1]!
      if (group.times.length && group.days.length) groups.push(group = { days: [], times: [] })
      group.days.push(...days)
      continue
    }
    const after = words.slice(match.index! + match[0].length)
    // "2 classes", "3 weeks": a number of something.
    if (time && /^\d{1,2}$/.test(time.trim()) && /^\s*(?!(?:and|or|to|on|in|at|for|until|till|each|every|then|too|also|as|please|sharp)\b)[a-z]{3,}/i.test(after)) continue
    const part = /^\s*(?:in the |at )?(morning|afternoon|evening|night)/i.exec(after)?.[1] ?? /\b(morning|afternoon|evening)s?\s*(?:at|around|from|,)?\s*$/i.exec(words.slice(0, match.index))?.[1] ?? ''
    const group = groups[groups.length - 1]!
    if (time) {
      const at = clock(time)
      const next = found[index + 1]?.groups
      if (at) group.times.push(atMinute(at, next?.time ? clock(next.time) : null, part))
    } else if (first && last) {
      const [start, end] = [clock(first), clock(last)]
      if (!start || !end) continue
      const begin = atMinute(start, end, part)
      let stop = atMinute(end, null, '')
      if (stop <= begin) stop += 12 * 60
      // "From 9 to 5" ends at five; "every hour from 9 to 4" names the last time itself.
      const each = /\bevery (half )?(?:an )?hour,?(?: from| between)?\s*$/i.exec(words.slice(0, match.index))
      const apart = each ? (each[1] ? 30 : 60) : step
      for (let at = begin; at + (each ? 0 : apart) <= Math.min(stop, 24 * 60 - 1); at += apart) group.times.push(at)
    }
  }
  const said: WeekSaid = { week: [], days: [], times: [], except: [...new Set(except)] }
  for (const { days, times } of groups) {
    const open = days.filter((day) => !except.includes(day))
    if (open.length && times.length) said.week.push(...open.flatMap((day) => times.map((at) => ({ day, time: text(at) }))))
    else if (open.length) said.days.push(...open)
    else said.times.push(...times.map(text))
  }
  said.week = inOrder(said.week)
  return said
}

function span(from: number, until: number): number[] {
  const days = [from]
  while (days[days.length - 1] !== until) days.push((days[days.length - 1]! + 1) % 7)
  return days
}
