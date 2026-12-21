import { clamp } from './motion'

/** The part of the window where the room can be seen, in fractions of its size. */
export type Area = { x: number; y: number; width: number; height: number }

const NAV = 72
const SMALLEST = 0.25

/** The larger of the spaces above, left and right of a sheet. */
export function clearArea(width: number, height: number, sheet: { left: number; right: number; top: number }): Area {
  const top = NAV / height
  const beside = (x: number, space: number): Area => ({ x, y: top, width: space, height: 1 - top })
  const spaces = [
    { x: 0, y: top, width: 1, height: clamp(sheet.top / height - top, SMALLEST, 1) },
    beside(0, clamp(sheet.left / width, 0, 1)),
    beside(clamp(sheet.right / width), clamp(1 - sheet.right / width)),
  ]
  return spaces.reduce((best, space) => (space.width * space.height > best.width * best.height ? space : best))
}
