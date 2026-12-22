import type { Metadata } from 'next'
import { LinkButton } from '@/components/link-button'
import { ReportRoom } from '@/components/room/scenes'
import { ReportView } from '@/components/report-view'
import { EXAMPLES } from '@/lib/example-report'
import { getI18n } from '@/lib/i18n/server'
import { fill } from '@/lib/i18n/text'
import { pageAlternates } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n()
  return { title: t.meta.example, description: t.meta.exampleDescription, alternates: pageAlternates('/example', locale) }
}

export default async function ExamplePage() {
  const { locale, t } = await getI18n()
  const example = EXAMPLES[locale]
  return (
    <ReportRoom questions={example.questions} posting={{ title: example.jobTitle, company: example.company }}>
      <ReportView
        report={example.report} questions={example.questions}
        title={(
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-lg font-medium tracking-normal text-muted-foreground">{fill(t.report.title, { job: example.jobTitle })}, {example.company}</h1>
            <span className="rounded-full bg-foreground/8 px-3 py-1 text-sm font-semibold">{t.report.example}</span>
          </div>
        )}
        actions={<LinkButton href="/interview/new">{t.report.try}</LinkButton>}
      />
    </ReportRoom>
  )
}
