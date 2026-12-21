import { LinkButton } from '@/components/link-button'
import { QuietRoom } from '@/components/room/scenes'
import { getI18n } from '@/lib/i18n/server'

export default async function NotFound() {
  const t = (await getI18n()).t.problem
  return (
    <QuietRoom late>
      <h1 className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08]">{t.missingTitle}</h1>
      <p className="mt-3 mb-6 text-lg text-muted-foreground">{t.missingText}</p>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/interview/new">{t.startNew}</LinkButton>
        <LinkButton href="/dashboard" variant="quiet">{t.toInterviews}</LinkButton>
      </div>
    </QuietRoom>
  )
}
