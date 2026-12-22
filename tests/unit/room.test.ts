import { describe, expect, it } from 'vitest'
import { clearArea } from '@/components/room/frame'
import { advance, blend, readingReport, follow, type Motion, nightVisit, readingBack, REPORT, SEATED, storyAt, takeSeat, targetFor, wrap } from '@/components/room/motion'

const run = (from: Motion, target: ReturnType<typeof targetFor>, seconds: number) => {
  let now = from
  for (let i = 0; i < seconds * 60; i++) now = advance(now, target, 1 / 60)
  return now
}

describe('the home page story', () => {
  it('starts outside the conversation and ends with all five notes on the table', () => {
    expect(storyAt(0)).toMatchObject({ shot: 0, day: 0, write: 0, turn: 0, fan: 0 })
    expect(storyAt(1)).toMatchObject({ shot: 4, day: 4, write: 1, turn: 1, fan: 1 })
  })
  it('finishes the notes before turning the page, and turns it before spreading the rest', () => {
    for (let p = 0; p <= 1; p += 0.01) {
      const m = storyAt(p)
      if (m.turn > 0) expect(m.write).toBe(1)
      if (m.fan > 0) expect(m.turn).toBe(1)
    }
  })
  it('stays inside the story when a page bounces past either end', () => {
    expect(storyAt(-0.2)).toEqual(storyAt(0))
    expect(storyAt(1.2)).toEqual(storyAt(1))
  })
})

describe('the interview', () => {
  it('goes from morning at the first question to night at the last', () => {
    expect(targetFor('answering', 1, 5).day).toBe(0)
    expect(targetFor('answering', 5, 5).day).toBe(4)
  })
  it('never finishes the notes while the score is still on its way', () => {
    const waiting = run(SEATED, targetFor('writing', 1, 5), 60)
    expect(waiting.write).toBeGreaterThan(0.5)
    expect(waiting.write).toBeLessThan(1)
    expect(waiting.turn).toBe(0)
  })
  it('turns the finished page around once the score arrives', () => {
    let now = SEATED
    const target = targetFor('scored', 1, 5)
    for (let i = 0; i < 300; i++) {
      now = advance(now, target, 1 / 60)
      if (now.turn > 0) expect(now.write).toBe(1)
    }
    expect(now.turn).toBe(1)
    expect(now.shot).toBeCloseTo(3, 1)
  })
  it('clears the page only after it has been turned back for the next question', () => {
    let now = run(SEATED, targetFor('scored', 1, 5), 5)
    const target = targetFor('answering', 2, 5)
    for (let i = 0; i < 300; i++) {
      now = advance(now, target, 1 / 60)
      if (now.turn > 0) expect(now.write).toBe(1)
    }
    expect(now).toMatchObject({ write: 0, turn: 0 })
  })
  it('settles on the same picture at 20 and at 120 frames a second', () => {
    const at = (fps: number) => {
      let now = SEATED
      for (let i = 0; i < fps * 6; i++) now = advance(now, targetFor('scored', 3, 5), 1 / fps)
      return now
    }
    expect(at(20).shot).toBeCloseTo(at(120).shot, 2)
    expect(at(20).day).toBeCloseTo(at(120).day, 2)
  })
  it('shows every note on the report', () => expect(REPORT).toMatchObject({ day: 4, fan: 1 }))
})

describe('writing a tip on the paper', () => {
  const measure = (s: string) => s.length
  it('breaks between words', () => expect(wrap('Add a number that shows it', 10, measure)).toEqual(['Add a', 'number', 'that shows', 'it']))
  it('breaks a word that is wider than the paper', () => expect(wrap('aaaaaaaaaaaa b', 5, measure)).toEqual(['aaaaa', 'aaaaa', 'aa b']))
  it('writes nothing for an empty tip', () => expect(wrap('  ', 5, measure)).toEqual([]))
})

describe('the other pages', () => {
  const form = { ready: false, level: 'mid' as const, busy: false }
  const wait = (from: Motion, state: Parameters<typeof takeSeat>[1], seconds: number) => {
    let now = from
    for (let i = 0; i < seconds * 60; i++) now = takeSeat(now, state, 1 / 60)
    return now
  }
  it('a posting gets the visitor a seat, and starting makes the interviewer write', () => {
    const standing = wait({ ...SEATED, shot: 0, sit: 0 }, form, 3)
    expect(standing).toMatchObject({ shot: 0, write: 0 })
    const sitting = wait(standing, { ...form, ready: true }, 6)
    expect(sitting.shot).toBeCloseTo(1, 1)
    expect(sitting.sit).toBeCloseTo(1, 1)
    const waiting = wait(sitting, { ...form, ready: true, busy: true }, 4)
    expect(waiting.shot).toBeCloseTo(2, 1)
    expect(waiting.write).toBeGreaterThan(0.3)
  })
  it('signing in ends with every saved page on the table', () => expect(readingBack(20)).toEqual(REPORT))
  it('a missing page stays outside the conversation', () => {
    for (let s = 0; s < 60; s++) expect(nightVisit(s)).toMatchObject({ write: 0, turn: 0, fan: 0 })
    expect(Math.max(...Array.from({ length: 60 }, (_, s) => nightVisit(s).shot))).toBeLessThan(0.4)
  })
})

describe('fitting the room around a sheet', () => {
  it('uses the space above a sheet at the bottom', () => {
    const area = clearArea(1440, 900, { left: 330, right: 1110, top: 450 })
    expect(area.y + area.height).toBeCloseTo(0.5)
    expect(area.x + area.width / 2).toBeCloseTo(0.5)
  })
  it('uses the space beside a tall sheet at the edge', () => {
    const area = clearArea(1440, 900, { left: 40, right: 660, top: 120 })
    expect(area.x).toBeCloseTo(660 / 1440)
    expect(area.x + area.width).toBeCloseTo(1)
  })
  it('never shrinks to nothing when a sheet covers the screen', () => {
    const area = clearArea(390, 844, { left: 8, right: 382, top: 0 })
    expect(area.height).toBeGreaterThan(0.2)
    expect(area.width).toBeGreaterThan(0.2)
  })
})

describe('moving between pages', () => {
  it('walks from one page to the next without a jump', () => {
    expect(blend(SEATED, REPORT, 0)).toEqual({ ...SEATED, gone: 0 })
    expect(blend(SEATED, REPORT, 1)).toEqual({ ...REPORT, gone: 0 })
    expect(blend(SEATED, REPORT, 0.5).shot).toBeCloseTo(2.5)
  })
  it('catches up with a story that moved on', () => {
    let now = SEATED
    for (let i = 0; i < 120; i++) now = follow(now, REPORT, 1 / 60)
    expect(now.shot).toBeCloseTo(4, 2)
    expect(now.fan).toBeCloseTo(1, 2)
  })
})

describe('reading a report', () => {
  it('looks down at the empty table once the visitor scrolls to the papers', () => {
    expect(readingReport(0)).toMatchObject({ shot: 4, fan: 1, gone: 0 })
    expect(readingReport(1)).toMatchObject({ shot: 3, gone: 1 })
    expect(readingReport(3)).toEqual(readingReport(1))
  })
})
