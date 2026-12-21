'use client'

import { Button } from '@/components/ui/button'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-12 pb-20">
      <h1 className="text-3xl font-bold tracking-tight">This page didn&apos;t load</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">Anything you already submitted is saved. Try loading the page again.</p>
      <Button className="h-12 px-6 text-base" onClick={reset}>Try again</Button>
    </div>
  )
}
