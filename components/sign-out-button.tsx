'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { createBrowserSupabase } from '@/lib/db/client-browser'

export function SignOutButton() {
  const router = useRouter()
  return (
    <Button variant="outline" className="h-11 px-5 text-base" onClick={async () => {
      await createBrowserSupabase().auth.signOut({ scope: 'local' })
      router.push('/')
      router.refresh()
    }}>
      Sign out
    </Button>
  )
}
