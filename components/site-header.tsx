import Link from 'next/link'

export function SiteHeader() {
  return (
    <header className="site-header flex h-19 w-full items-center justify-between px-5 md:px-14">
      <Link href="/" className="rounded-md bg-marker px-3 py-1.5 font-heading text-xl font-extrabold tracking-tight text-marker-foreground">
        Markup
      </Link>
      <nav aria-label="Main" className="flex gap-1.5 text-sm font-semibold">
        <Link href="/interview/new" className="rounded-md px-3 py-2.5 hover:bg-secondary">Practice</Link>
        <Link href="/dashboard" className="rounded-md px-3 py-2.5 hover:bg-secondary">Your interviews</Link>
      </nav>
    </header>
  )
}
