'use client'

import { useEffect, useState } from 'react'
import { useI18n } from '@/lib/i18n/client'

/** A small popup that says when the internet goes away, and for a moment when it returns. */
export function ConnectionNote() {
  const { t } = useI18n()
  const [state, setState] = useState<'lost' | 'back'>()

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const lost = () => { clearTimeout(timer); setState('lost') }
    const back = () => { setState('back'); timer = setTimeout(() => setState(undefined), 4000) }
    addEventListener('offline', lost)
    addEventListener('online', back)
    return () => {
      clearTimeout(timer)
      removeEventListener('offline', lost)
      removeEventListener('online', back)
    }
  }, [])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-5 bottom-5 z-40 flex justify-center">
      {state && (
        <p className="sheet animate-in px-5 py-3.5 text-base font-semibold shadow-[0_14px_30px_-10px_rgb(6_20_19/.6)] duration-300 slide-in-from-bottom-8 fade-in">
          {state === 'lost' ? t.notice.lost : t.notice.back}
        </p>
      )}
    </div>
  )
}
