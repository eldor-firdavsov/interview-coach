'use client'

import { QuietRoom } from '@/components/room/scenes'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useI18n().t.problem
  return (
    <QuietRoom late>
      <h1 className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08]">{t.errorTitle}</h1>
      <p className="mt-3 mb-6 text-lg text-muted-foreground">{t.errorText}</p>
      <div><Button onClick={reset}>{t.retry}</Button></div>
    </QuietRoom>
  )
}
