'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/client'
import { SITE } from '@/lib/site'

/** Shares a link to the site, never the report: that belongs to the person who earned it. */
export function ShareButton() {
  const { locale, t } = useI18n()
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const link = { text: t.report.shareText, url: `${SITE}/${locale}` }
    try {
      if (navigator.share) return await navigator.share(link)
      await navigator.clipboard.writeText(`${link.text} ${link.url}`)
      setCopied(true)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') console.error(error) // Closing the share window isn't a problem.
    }
  }
  return <Button variant="plain" onClick={share}><span aria-live="polite">{copied ? t.report.copied : t.report.share}</span></Button>
}
