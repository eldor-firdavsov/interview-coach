'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { createBrowserSupabase } from '@/lib/db/client-browser'
import { useI18n } from '@/lib/i18n/client'

export function SignOutButton() {
  const { t } = useI18n()
  const router = useRouter()
  return (
    <Button variant="quiet" onClick={async () => {
      await createBrowserSupabase().auth.signOut({ scope: 'local' })
      router.push('/')
      router.refresh()
    }}>
      {t.dashboard.signOut}
    </Button>
  )
}
