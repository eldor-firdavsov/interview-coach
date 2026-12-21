import { LinkButton } from '@/components/link-button'

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-12 pb-20">
      <h1 className="text-3xl font-bold tracking-tight">This page isn&apos;t here</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">
        The link may be wrong, or the interview may belong to another account or browser. If it&apos;s yours, sign in to find it.
      </p>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/dashboard">Go to your interviews</LinkButton>
        <LinkButton href="/interview/new" variant="outline">Start a new one</LinkButton>
      </div>
    </div>
  )
}
