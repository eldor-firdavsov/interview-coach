'use client'

import { QuietRoom } from '@/components/room/scenes'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useI18n().t.problem
  return (
    <QuietRoom late>
      <h1 className="text-4xl leading-none md:text-6xl">{t.errorTitle}</h1>
      <p className="mt-5 mb-8 max-w-prose text-lg text-muted-foreground">{t.errorText}</p>
      <div><Button className="h-12 px-6 text-base" onClick={reset}>{t.retry}</Button></div>
    </QuietRoom>
  )
}
