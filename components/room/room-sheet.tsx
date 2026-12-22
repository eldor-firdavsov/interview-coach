import type { ReactNode, RefObject } from 'react'
import { cn } from '@/lib/utils'

const PLACES = {
  /** Beside the table: a short task. On a phone it comes up from the bottom. */
  side: ['justify-end pt-[28svh] pb-2 md:justify-center md:px-10 md:pt-24 md:pb-10', 'glass max-w-[620px]'],
  /** At the bottom, in front of the table. */
  dock: ['items-center justify-end pt-[26svh] pb-2 md:pb-8', 'glass max-w-[780px]'],
  /** Something to read, so it is solid and scrolls up over the room. */
  /** Papers lying on the table itself. */
  table: ['items-center pt-[30svh] pb-10 md:px-6 md:pt-[38svh]', 'max-w-[1120px] p-0! md:p-0!'],
  page: ['items-center pt-[34svh] pb-2 md:px-6 md:pt-[44svh] md:pb-10', 'panel max-w-[1080px] flex-1 md:p-12'],
}

type Props = { place: keyof typeof PLACES; sheet: RefObject<HTMLDivElement | null>; className?: string; children: ReactNode }

/** Everything on the site lies on a sheet in front of the room. */
export function RoomSheet({ place, sheet, className, children }: Props) {
  const [outside, inside] = PLACES[place]
  return (
    <div className={cn('flex min-h-svh flex-col px-2', outside)}>
      <div ref={sheet} className={cn('rise w-full p-5 md:p-8', inside, className)}>{children}</div>
    </div>
  )
}
