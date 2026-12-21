'use client'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useI18n().t.problem
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-12 pb-20">
      <h1 className="text-3xl">{t.errorTitle}</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">{t.errorText}</p>
      <Button className="h-12 px-6 text-base" onClick={reset}>{t.retry}</Button>
    </div>
  )
}
