import { LinkButton } from '@/components/link-button'
import { QuietRoom } from '@/components/room/scenes'
import { getI18n } from '@/lib/i18n/server'

export default async function NotFound() {
  const t = (await getI18n()).t.problem
  return (
    <QuietRoom late>
      <h1 className="text-4xl leading-none md:text-6xl">{t.missingTitle}</h1>
      <p className="mt-5 mb-8 max-w-prose text-lg text-muted-foreground">{t.missingText}</p>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/interview/new" className="min-h-12 px-6">{t.startNew}</LinkButton>
        <LinkButton href="/dashboard" variant="outline" className="min-h-12 px-6">{t.toInterviews}</LinkButton>
      </div>
    </QuietRoom>
  )
}
