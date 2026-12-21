const DEFAULT = '/dashboard'

/** Accepts only a path on this site, so a crafted link can't send someone elsewhere. */
export function safeNext(next: string | null | undefined): string {
  if (!next?.startsWith('/')) return DEFAULT
  const base = 'http://site.invalid'
  const url = URL.parse(next, base)
  if (!url || url.origin !== base || url.pathname.startsWith('//')) return DEFAULT
  return url.pathname + url.search
}
