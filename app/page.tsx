import { LinkButton } from '@/components/link-button'
import { MarkedAnswer } from '@/components/marked-answer'
import { EXAMPLE } from '@/lib/example-report'
import Link from 'next/link'

const sample = EXAMPLE.questions[2]

const STEPS = [
  { title: 'Paste the posting', text: 'You get five questions about the duties and skills it names, pitched at your level.' },
  { title: 'Answer in writing', text: 'Each answer gets a score out of 10 and the one change that would improve it most.' },
  { title: 'Read your report', text: 'See what worked, what held you back, and a stronger version of your weakest answer.' },
]

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-24">
      <section className="pt-10 pb-14 sm:pt-16">
        <h1 className="max-w-4xl text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
          Practice for this job, not generic questions
        </h1>
        <p className="mt-5 max-w-xl text-xl text-pretty text-muted-foreground">
          Paste a job description. Get an interview written for it, with honest notes on every answer.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <LinkButton href="/interview/new" className="h-14 px-7 text-lg">Try it, no sign-up</LinkButton>
          <Link href="/example" className="py-2 font-medium text-primary underline underline-offset-4">See an example report</Link>
          <Link href="/sign-in" className="py-2 font-medium text-primary underline underline-offset-4">Sign in</Link>
        </div>
      </section>

      <section aria-label="Part of an example report" className="bg-card p-6 ring-1 ring-border sm:p-10">
        <h2 className="mb-6 max-w-2xl text-xl leading-snug font-bold sm:text-2xl">{sample.text}</h2>
        <MarkedAnswer text={sample.answer!.text} score={sample.answer!.score!} tip={sample.answer!.tip!} highlight="It ended up much faster." />
      </section>

      <ol className="mt-16 grid gap-8 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <h2 className="text-lg font-bold"><span className="mr-2 text-primary">{i + 1}.</span>{step.title}</h2>
            <p className="mt-2 text-muted-foreground">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
