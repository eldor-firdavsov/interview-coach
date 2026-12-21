'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { LanguagePicker } from '@/components/language-picker'
import { createBrowserSupabase } from '@/lib/db/client-browser'
import { useI18n } from '@/lib/i18n/client'

const item = 'flex min-h-11 items-center rounded-full px-2.5 hover:bg-foreground/8 sm:px-3.5'

/** Whether a visitor has an account here. Guests don't. */
function useAccount() {
  const [account, setAccount] = useState<boolean>()
  useEffect(() => {
    const { data } = createBrowserSupabase().auth.onAuthStateChange((_, session) => setAccount(!!session && !session.user.is_anonymous))
    return () => data.subscription.unsubscribe()
  }, [])
  return account
}

export function SiteHeader() {
  const { t } = useI18n()
  const account = useAccount()
  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-20 flex justify-center px-2 md:top-4">
      <div className="glass pointer-events-auto flex items-center rounded-full px-1.5 py-1 text-[0.9375rem] font-medium whitespace-nowrap">
        <nav aria-label={t.nav.main} className="flex items-center">
          <Link href="/" className={`${item} text-[1.0625rem] font-bold tracking-tight`}>Markup</Link>
          <Link href="/interview/new" className={item}>{t.nav.practice}</Link>
          <Link href="/dashboard" className={item}>{t.nav.interviews}</Link>
          {account === false && <Link href="/sign-in" className={`${item} max-sm:hidden`}>{t.nav.signIn}</Link>}
        </nav>
        <LanguagePicker className={item} />
      </div>
    </header>
  )
}
