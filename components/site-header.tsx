import Link from 'next/link'

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
      <Link href="/" className="text-lg font-bold tracking-tight">
        <span className="bg-marker px-1.5 py-0.5 text-marker-foreground">Markup</span>
      </Link>
      <nav aria-label="Main" className="flex gap-1 text-sm font-medium">
        <Link href="/interview/new" className="rounded-md px-3 py-2.5 hover:bg-secondary">Practice</Link>
        <Link href="/dashboard" className="rounded-md px-3 py-2.5 hover:bg-secondary">Your interviews</Link>
      </nav>
    </header>
  )
}
