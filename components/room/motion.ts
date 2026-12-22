/** Where everything in the room is. `shot` picks the camera view and `day` the time, both from 0 to 4. */
export type Motion = {
  shot: number; day: number
  /** Each of these runs from 0 to 1. */
  sit: number; pen: number; write: number; turn: number; fan: number
  /** How far the pages have slid off the table toward the visitor, from 0 to 1. */
  gone?: number
}

export type Phase = 'answering' | 'writing' | 'scored'

export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** The home page: `progress` is how far the visitor has scrolled through the story. */
export function storyAt(progress: number): Motion {
  const p = clamp(progress)
  const scene = Math.min(Math.floor(p * 4), 3)
  const shot = scene + smooth(0.12, 0.88, p * 4 - scene)
  return {
    shot, day: shot,
    sit: smooth(0.04, 0.2, p),
    pen: smooth(0.27, 0.3, p) * (1 - smooth(0.545, 0.58, p)),
    write: clamp((p - 0.3) / 0.25),
    turn: smooth(0.585, 0.72, p),
    fan: smooth(0.8, 0.96, p),
  }
}

export const SEATED: Motion = { shot: 1, day: 0, sit: 1, pen: 0, write: 0, turn: 0, fan: 0 }
export const REPORT: Motion = { shot: 4, day: 4, sit: 1, pen: 0, write: 1, turn: 1, fan: 1 }

/** Part of the way from one picture to another. */
export const blend = (from: Motion, to: Motion, part: number): Motion => ({
  shot: mix(from.shot, to.shot, part), day: mix(from.day, to.day, part), sit: mix(from.sit, to.sit, part), pen: mix(from.pen, to.pen, part),
  write: mix(from.write, to.write, part), turn: mix(from.turn, to.turn, part), fan: mix(from.fan, to.fan, part),
  gone: mix(from.gone ?? 0, to.gone ?? 0, part),
})
export const follow = (now: Motion, target: Motion, dt: number) => blend(now, target, 1 - Math.exp(-6 * dt))

type Target = { phase: Phase; shot: number; day: number }

/** Each question is asked a little later in the day, so the last one happens at night. */
export function targetFor(phase: Phase, position: number, total: number): Target {
  return {
    phase,
    shot: { answering: 1, writing: 2, scored: 3 }[phase],
    day: total > 1 ? ((position - 1) / (total - 1)) * 4 : 0,
  }
}

// Notes stay unfinished until the score is known.
const UNFINISHED = 0.86
const toward = (from: number, to: number, step: number) =>
  Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step

/** Moves the interview scene on by `dt` seconds. */
export function advance(now: Motion, { phase, shot, day }: Target, dt: number): Motion {
  const ease = (from: number, to: number, speed: number) => mix(from, to, 1 - Math.exp(-speed * dt))
  let { write, turn } = now
  if (phase === 'scored') {
    write = toward(write, 1, dt / 0.7)
    if (now.write === 1) turn = toward(turn, 1, dt / 1.3)
  } else {
    turn = toward(turn, 0, dt / 0.7)
    // Turned back first, then replaced by a clean page.
    if (now.turn === 0) write = phase === 'writing' ? Math.min(UNFINISHED, (write > UNFINISHED ? 0 : write) + dt / 7) : 0
  }
  const writing = phase !== 'answering' && write > 0 && write < 1
  return {
    ...now, write, turn,
    // The camera waits for the page to be finished before moving in on it.
    shot: ease(now.shot, phase === 'scored' && write < 1 ? 2 : shot, 2.6),
    day: ease(now.day, day, 0.9),
    pen: ease(now.pen, writing ? 1 : 0, 7),
  }
}

type FormState = { ready: boolean; level: 'junior' | 'mid' | 'senior'; busy: boolean }

/** The start page. A posting gets you a seat, a higher level a later hour, and starting makes the interviewer write. */
export function takeSeat(now: Motion, { ready, level, busy }: FormState, dt: number): Motion {
  const seated = ready || busy
  const next = advance(now, {
    phase: busy ? 'writing' : 'answering',
    shot: busy ? 2 : seated ? 1 : 0,
    day: { junior: 0, mid: 1, senior: 2.4 }[level],
  }, dt)
  // Walking over takes a moment, so the camera is slower here than between questions.
  return { ...next, shot: mix(now.shot, next.shot, 0.5), sit: mix(now.sit, seated ? 1 : 0, 1 - Math.exp(-2.2 * dt)) }
}

/** The sign-in page, `time` seconds after opening: the sun sets while the notes are laid out. */
export const readingBack = (time: number): Motion => ({
  ...REPORT, day: mix(2.4, 4, smooth(0, 7, time)), shot: mix(3.55, 4, smooth(0, 4, time)), fan: smooth(0.8, 4, time),
})

/** A report, `scrolled` of the way to its papers: the pages come off the table and the view turns down to the empty wood. */
export function readingReport(scrolled: number): Motion {
  const p = smooth(0, 1, scrolled)
  return { ...REPORT, shot: 4 - p, gone: p }
}

/** A slow walk around the room, there and back. */
const stroll = (time: number) => 0.18 - 0.18 * Math.cos(time * 0.16)
export const arrival = (time: number): Motion => ({ ...SEATED, sit: 0, shot: stroll(time), day: 0.4 })
export const nightVisit = (time: number): Motion => ({ ...SEATED, sit: 0, shot: stroll(time), day: mix(3.2, 4, smooth(0, 5, time)) })

/** Breaks text into lines no wider than `width`, splitting words only when one doesn't fit alone. */
export function wrap(text: string, width: number, measure: (text: string) => number): string[] {
  const lines: string[] = []
  let line = ''
  for (let word of text.trim().split(/\s+/).filter(Boolean)) {
    if (line && measure(`${line} ${word}`) > width) {
      lines.push(line)
      line = ''
    }
    while (measure(word) > width && [...word].length > 1) {
      const letters = [...word]
      let fit = letters.length - 1
      while (fit > 1 && measure(letters.slice(0, fit).join('')) > width) fit--
      lines.push(letters.slice(0, fit).join(''))
      word = letters.slice(fit).join('')
    }
    line = line ? `${line} ${word}` : word
  }
  return line ? [...lines, line] : lines
}
