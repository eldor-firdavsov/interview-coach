# Markup

A free AI mock interview for one specific job. Paste a job description, answer five questions written for it, and get a score and a tip after each answer, then a full report. It works in English, Russian and Uzbek, with no sign-up.

**[Try it](https://interview-coach-chi-one.vercel.app)** or **[see an example report](https://interview-coach-chi-one.vercel.app/example)**

[![A job is chosen, a question is answered in a 3D interview room, and the report lands on the table as papers.](docs/media/demo.webp)](https://interview-coach-chi-one.vercel.app)

<sub>Recorded with sample AI replies.</sub>

## What it does

- **Tailored questions.** Two behavioral, two technical and one about the role, written from the posting.
- **Feedback on every answer.** A score out of 10 against a fixed rubric, and the one change that would help most.
- **A streamed report.** Strengths, weak spots, a stronger version of your weakest answer, and what to practice next.
- **Three languages.** The site and the interview work in English, Russian and Uzbek. The browser's language picks the first one, and addresses stay the same in all three.
- **No sign-up needed.** Guests can start at once. Signing in keeps their interviews and adds a score history.

## How it works

```mermaid
flowchart LR
  B[Browser] -->|route handlers| N[Next.js on Vercel]
  B -->|sign-in, bot check| A[Supabase Auth]
  N -->|as the user, RLS on| D[(Supabase Postgres)]
  N --> G[Gemini] -.fails.-> Q[Groq] -.fails.-> O[OpenRouter]
```

**Stack:** Next.js 16, React 19, TypeScript, Tailwind 4, three.js, Supabase, Vercel AI SDK 7, Zod, Recharts, Vitest, PGlite, Playwright.

### AI fallback chain

Every AI call tries Gemini, then Groq, then OpenRouter. A rate limit, a timeout, an error, or output that doesn't match its schema all count as failures and move on to the next provider. If they all fail but one is only over its per-minute limit, the call waits for that limit to end and tries again, within the function's 60 seconds. The provider that scored each answer is stored with it.

The report is harder, because a provider can fail after half of it is on screen. The stream then sends a `reset` event, the page clears, and the next provider starts from the top, so two reports are never mixed. Closing the tab doesn't stop the report from being finished and saved.

If every provider is down, or the daily budget is spent, visitors see an example report instead of an error.

### Guests become accounts

A guest is a real Supabase user without an email. Signing in for the first time attaches the Google account or email to that same user, so nothing has to move. If the Google account or email already belongs to another user, a signed, one-hour token proves which guest the browser held, and the server moves those interviews across. The guest is deleted only after the move succeeds.

### Limits that hold

Browsers can reach the database directly, so limits enforced only in the app could be skipped. Reserving an interview and creating it are Postgres functions: they take the caller from the verified token, hold the limits as constants, and run one at a time. The tables grant no direct insert on interviews or questions.

Nobody has a limit of their own. Everyone together can start 50 interviews a day, so a script can't fill the database. In practice the free AI plans run out sooner.

## Tradeoffs

- **Uzbek depends on the provider.** Small free models write weaker Uzbek than English or Russian. The interviewer's lines between questions are hand-written, and the prompts carry examples in each language.
- **Free tiers everywhere.** Function time is capped, so each AI attempt has a tight timeout. The keep-alive workflow stops the database from pausing. GitHub disables scheduled workflows after 60 days without repository activity.
- **Scores can be faked, but only your own.** Scores are written with the user's own permissions, so someone could edit an unscored answer through the API. It affects nobody else, and preventing it would mean using the all-powerful secret key in more places.
- **One visitor can use up the day.** Without personal limits, a single person can spend everyone's free AI allowance. The bot check makes that harder for scripts.

## Run it locally

You need Node 24 or later and a free Supabase project.

1. `npm install`
2. `cp .env.example .env.local`, then fill it in. Set `AI_MOCK=1` to work without AI keys.
3. In Supabase Auth, turn on **anonymous sign-ins** and **manual linking**, leave **Confirm email** on, and add `http://localhost:3000/auth/callback` as a redirect URL.
4. Run the files in `supabase/migrations` in the SQL editor, in order.
5. `npm run dev`

To run without a Supabase account, use a local one instead of steps 3 and 4: `npx supabase@3.7.0 start`, then copy the URL and keys it prints into `.env.local`. It needs Docker. On Apple silicon, `SUPABASE_EXPERIMENTAL_STACK_ENABLED=1` in front of the command works without it. Set `NEXT_PUBLIC_EMAIL_SIGNIN=1` to sign in by email; messages arrive at `http://127.0.0.1:54324`.

| Command | What it does |
|---|---|
| `npm test` | Unit tests, plus security and limit tests on an in-memory Postgres |
| `npm run e2e` | The whole flow in a browser, including sign-in, with canned AI replies. Stop the dev server first. Needs a build and a local Supabase, with `NEXT_PUBLIC_EMAIL_SIGNIN=1` |
| `npm run check-models` | Checks that each configured AI model can produce every output shape |

## Next

Voice answers, follow-up questions, resume upload, shareable reports, and a timed mode.
