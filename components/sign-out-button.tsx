'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { createBrowserSupabase } from '@/lib/db/client-browser'
import { useI18n } from '@/lib/i18n/client'

export function SignOutButton() {
  const { t } = useI18n()
  const router = useRouter()
  return (
    <Button variant="outline" className="h-12 px-6 text-base text-foreground" onClick={async () => {
      await createBrowserSupabase().auth.signOut({ scope: 'local' })
      router.push('/')
      router.refresh()
    }}>
      {t.dashboard.signOut}
    </Button>
  )
}
