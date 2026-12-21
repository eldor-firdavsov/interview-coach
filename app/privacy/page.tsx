import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What Markup stores, who processes it, and how to have it deleted.',
}

const CONTACT = 'firdavsove1@gmail.com'

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pt-8 pb-20 leading-relaxed [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mt-2 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="text-3xl font-bold tracking-tight">Privacy</h1>
      <p className="text-muted-foreground">Last updated December 21, 2026</p>
      <p>
        Markup is a personal project for practicing job interviews. It has no ads or analytics, and your data is not sold.
      </p>

      <h2>What is stored</h2>
      <ul>
        <li>The job descriptions you paste, your answers, and the questions, scores, tips and reports made from them.</li>
        <li>If you sign in with Google: your name, email address and profile picture link. Markup never sees your Google password and asks for no other Google data.</li>
        <li>If you practice as a guest: an anonymous account with no name or email.</li>
        <li>A record of each interview you start, with a scrambled form of your IP address. It enforces the daily limits.</li>
        <li>Cookies that keep you signed in, including as a guest.</li>
      </ul>

      <h2>Who processes it</h2>
      <ul>
        <li>Supabase stores the data and handles sign-in. Vercel hosts the site. Both may keep technical logs, which can include IP addresses.</li>
        <li>
          Job descriptions and answers go to an AI service to write questions, scores and reports: Groq, OpenRouter and the
          model providers behind it, or Google Gemini. Some free AI services may keep what they receive or use it to
          improve their models, so leave out anything confidential.
        </li>
        <li>Your name and email from Google are not sent to the AI services.</li>
      </ul>

      <h2>How long it is kept</h2>
      <p>Until you ask for it to be deleted.</p>

      <h2>Deleting your data</h2>
      <p>
        Email <a className="underline underline-offset-4" href={`mailto:${CONTACT}`}>{CONTACT}</a> from the address you signed in with. If you
        practiced as a guest, include the link to your interview. Use the same address for questions.
      </p>
    </div>
  )
}
