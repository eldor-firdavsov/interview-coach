import { LinkButton } from '@/components/link-button'
import { getI18n } from '@/lib/i18n/server'

export default async function NotFound() {
  const t = (await getI18n()).t.problem
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-12 pb-20">
      <h1 className="text-3xl">{t.missingTitle}</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">
        {t.missingText}
      </p>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/dashboard">{t.toInterviews}</LinkButton>
        <LinkButton href="/interview/new" variant="outline">{t.startNew}</LinkButton>
      </div>
    </div>
  )
}
