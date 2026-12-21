'use client'

import { useSearchParams } from 'next/navigation'

export function BusyNote() {
  if (useSearchParams().get('busy') !== '1') return null
  return (
    <p role="status" className="mb-8 border-l-4 border-marker bg-card p-4">
      Practice is busy right now, so here&apos;s what a full report looks like.
    </p>
  )
}
