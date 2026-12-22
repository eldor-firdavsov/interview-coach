import type { InterviewQuestion } from '@/lib/db/types'
import type { ClientDictionary } from '@/lib/i18n/client'
import { fill } from '@/lib/i18n/text'
import { clamp, wrap } from './motion'

type Words = ClientDictionary['interview']

/** One page of the interviewer's notes. Without a score, it is still being written. */
export type Sheet = { heading: string; outOf: string; score: number | null; tip: string; note?: string }
export const blankSheet = (t: Words, position: number, total: number) =>
  ({ heading: fill(t.question, { n: position, total }), outOf: t.outOf })

/** The finished notes for a whole interview. */
export const sheetsFor = (t: Words, questions: InterviewQuestion[]): Sheet[] => questions.map(q => ({
  ...blankSheet(t, q.position, questions.length), score: q.answer?.score ?? 0, tip: q.answer?.tip ?? '',
}))

export type Fonts = { display: string; text: string }

export const SHEET = { width: 1024, height: 1400 }
const LEFT = 90
const WIDTH = SHEET.width - LEFT * 2

type Line = { y: number; height: number; draw: (g: CanvasRenderingContext2D) => void }

function layout(g: CanvasRenderingContext2D, sheet: Sheet, fonts: Fonts): Line[] {
  const text = (value: string, font: string, y: number, height: number): Line => ({
    y, height, draw: c => { c.font = font; c.fillText(value, LEFT, y) },
  })
  const heading = text(sheet.heading, `600 44px ${fonts.text}`, 140, 92)

  if (sheet.score === null) {
    // Handwriting seen from across the table: rows of loops, with gaps between words.
    return [heading, ...Array.from({ length: 7 }, (_, row): Line => {
      const y = 300 + row * 130
      return { y, height: 110, draw: c => {
        c.lineWidth = 7
        c.beginPath()
        for (let x = 0; x < WIDTH * (row % 3 === 2 ? 0.6 : 0.95); x += 4) {
          const at: [number, number] = [LEFT + x, y - 18 + Math.sin(x * 0.11 + row) * 17 + Math.sin(x * 0.043) * 9]
          if (Math.sin(x * 0.02 + row * 2) > 0.86) c.moveTo(...at)
          else c.lineTo(...at)
        }
        c.stroke()
      } }
    })]
  }

  const score: Line = { y: 600, height: 440, draw: c => {
    c.font = `700 560px ${fonts.display}`
    c.fillText(String(sheet.score), 70, 600)
    const end = 70 + c.measureText(String(sheet.score)).width
    c.font = `600 60px ${fonts.text}`
    c.fillText(sheet.outOf, end + 30, 590)
    c.fillRect(LEFT, 650, WIDTH, 6)
  } }

  // Long tips are set smaller, so the whole tip always fits on the page.
  let size = 84
  let lines: string[] = []
  do {
    size -= 4
    g.font = `600 ${size}px ${fonts.display}`
    lines = wrap(sheet.tip, WIDTH, s => g.measureText(s).width)
  } while (size > 34 && lines.length * size * 1.45 > (sheet.note ? 380 : 600))
  const tip = lines.map((line, i) => text(line, `600 ${size}px ${fonts.display}`, 810 + i * size * 1.45, size * 1.5))

  g.font = `500 48px ${fonts.display}`
  const noteTop = 810 + lines.length * size * 1.45 + 70
  const note = wrap(sheet.note ?? '', WIDTH, s => g.measureText(s).width)
    .map((line, i) => text(line, `500 48px ${fonts.display}`, noteTop + i * 62, 62))
  return [heading, score, ...tip, ...note]
}

/** Draws the page as far as it has been written, and returns where the pen is, from 0 to 1 each way. */
export function drawSheet(g: CanvasRenderingContext2D, sheet: Sheet, fonts: Fonts, progress: number): { x: number; y: number } {
  g.fillStyle = '#fffdf8'
  g.fillRect(0, 0, SHEET.width, SHEET.height)
  g.fillStyle = g.strokeStyle = '#0b1f1d'
  const lines = layout(g, sheet, fonts)
  const at = clamp(progress) * lines.length
  lines.forEach((line, i) => {
    const done = clamp(at - i)
    if (!done) return
    g.save()
    g.beginPath()
    g.rect(0, line.y - line.height * 0.8, 60 + (WIDTH + 60) * done, line.height * 1.2)
    g.clip()
    line.draw(g)
    g.restore()
  })
  const current = Math.min(lines.length - 1, Math.floor(at))
  return {
    x: (60 + (WIDTH + 60) * clamp(at - current)) / SHEET.width,
    y: (lines[current].y - lines[current].height * 0.3 * Math.abs(Math.sin(at * 14))) / SHEET.height,
  }
}
