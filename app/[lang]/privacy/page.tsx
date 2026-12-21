import type { Metadata } from 'next'
import { QuietRoom } from '@/components/room/scenes'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t.meta.privacy, description: t.meta.privacyDescription }
}

const CONTACT = 'firdavsove1@gmail.com'

/** Turns {email} into a link. */
const withEmail = (text: string) => text.split('{email}').flatMap((part, i) => i === 0 ? [part] : [
  <a key={i} className="underline underline-offset-4" href={`mailto:${CONTACT}`}>{CONTACT}</a>, part,
])

export default async function PrivacyPage() {
  const { t } = await getI18n()
  return (
    <QuietRoom>
    <div className="max-w-2xl text-lg leading-relaxed [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-bold [&_li]:mt-2 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="text-4xl md:text-6xl">{t.meta.privacy}</h1>
      <p className="text-muted-foreground">{t.privacy.updated}</p>
      <p>{t.privacy.intro}</p>
      {t.privacy.sections.map(({ heading, paragraphs = [], items }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {paragraphs.map(text => <p key={text}>{withEmail(text)}</p>)}
          {items && <ul>{items.map(text => <li key={text}>{text}</li>)}</ul>}
        </section>
      ))}
    </div>
    </QuietRoom>
  )
}
