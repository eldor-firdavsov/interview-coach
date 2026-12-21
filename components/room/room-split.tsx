'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A page with its words on the left and the room on the right. On a phone the room is a strip on top. */
export function RoomSplit({ room, children, className }: { room: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative h-[34svh] min-h-60 lg:sticky lg:top-0 lg:order-2 lg:h-[calc(100svh-4.75rem)]">{room}</div>
      <div className={cn('flex w-full flex-col justify-center px-5 py-9 md:px-14 lg:min-h-[calc(100svh-4.75rem)] lg:py-8', className)}>
        {children}
      </div>
    </div>
  )
}
