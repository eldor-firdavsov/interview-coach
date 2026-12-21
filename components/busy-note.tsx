'use client'

import { useSearchParams } from 'next/navigation'
import { useI18n } from '@/lib/i18n/client'

export function BusyNote() {
  const { t } = useI18n()
  if (useSearchParams().get('busy') !== '1') return null
  return (
    <p role="status" className="mb-8 border-l-4 border-marker bg-card p-4">
      {t.report.busy}
    </p>
  )
}
