import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { chooseLocale, LOCALE_COOKIE, splitLocale } from '@/lib/i18n/config'

// The parts of the site that read the session. The rest are the same for everyone.
const READS_SESSION = /^\/(interview|dashboard|sign-in|api)(\/|$)/

/**
 * Picks the language, and keeps the Supabase session fresh, since Server Components can't write cookies.
 * Addresses stay the same in every language: "/example" shows "/ru/example" to someone who reads Russian.
 * Opening an address that names a language, such as "/ru", also remembers it.
 */
export async function proxy(request: NextRequest) {
  const { locale: named, path } = splitLocale(request.nextUrl.pathname)
  const saved = request.cookies.get(LOCALE_COOKIE)?.value

  const respond = () => {
    if (path.startsWith('/api/')) return NextResponse.next({ request })
    if (!named) {
      const url = request.nextUrl.clone()
      url.pathname = `/${chooseLocale(saved, request.headers.get('accept-language'))}${path === '/' ? '' : path}`
      return NextResponse.rewrite(url, { request })
    }
    const response = NextResponse.next({ request })
    if (named !== saved) response.cookies.set(LOCALE_COOKIE, named, { path: '/', maxAge: 31_536_000, sameSite: 'lax' })
    return response
  }

  let response = respond()
  if (!READS_SESSION.test(path)) return response

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
          response = respond()
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
        },
      },
    },
  )
  await supabase.auth.getClaims()
  return response
}

// Everything except built files, files with an extension, and the sign-in callback, which only redirects.
export const config = { matcher: ['/((?!_next/|_vercel/|auth/|.*\\..*).*)'] }
