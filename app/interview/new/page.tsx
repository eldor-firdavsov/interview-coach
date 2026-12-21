import type { Metadata } from 'next'
import { StartForm } from '@/components/start-form'

export const metadata: Metadata = { title: 'New interview' }

export default function NewInterviewPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-8 pb-20">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">What job are you interviewing for?</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">
        You&apos;ll get five questions written for this posting. Answer them one at a time, with a score and a tip after each.
      </p>
      <StartForm />
    </div>
  )
}
