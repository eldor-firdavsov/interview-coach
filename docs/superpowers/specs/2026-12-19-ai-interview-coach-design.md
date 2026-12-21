# AI Interview Coach — Design

Date: 2026-12-19
Status: Draft for approval

## 1. Intent and why

A web app where someone preparing for a job interview pastes a job description, answers tailored interview questions, and gets AI feedback: a quick score after each answer, then a full report at the end.

It is a **portfolio project**. The real audience is recruiters and hiring managers looking at the author's portfolio. It must:
- make its value obvious within seconds of opening the live link,
- be easy to try with no sign-up (no login wall in front of a demo),
- show real fullstack + AI engineering depth (auth, data modeling, row-level security, streaming, multi-provider AI with fallback),
- cost **nothing** to run: free tiers only.

## 2. Goals

- A complete, polished, deployed core loop: paste a job description, answer 5 questions, get feedback after each, get an end report.
- Guests can try it instantly. Signed-in users keep their history and see progress over time.
- Stays reliably within the free tiers of Vercel, Supabase, and the author's free AI keys.
- The codebase is clean enough to walk through in an interview and has a strong README (GIF demo, architecture diagram, tradeoffs).

## 3. Non-goals (MVP)

- Voice answers (first post-MVP feature).
- Follow-up questions, resume upload, shareable report links, timed mode (later, in that order after voice).
- Video interviews, paid plans, a company-specific question database (out of scope entirely).

## 4. Anti-goals: failure even if it technically works

- A recruiter clicks the link and hits a login wall or a cold-start wait.
- Feedback is generic and reads the same no matter what was answered.
- A single provider's rate limit takes the app down.
- An AI key leaks to the browser or into the repo.
- The free tier gets exhausted by abuse (bots or guests spamming sessions).
- It looks like a tutorial clone: default styling, no real product polish.

## 5. Constraints

- **Hosting:** Vercel Hobby (free). Serverless function time limits are short, so long AI calls must stream.
- **Backend services:** Supabase free tier (Postgres, Auth, Row-Level Security). Free projects pause after about a week of inactivity, so a keep-alive is needed (see 8.7).
- **AI:** the author's own free keys for **Gemini, Groq, and OpenRouter**. All are rate-limited, so calls must be few, small, and server-side only.
- **Code hosting:** GitHub, deployed to Vercel through its Git integration.
- **Cost:** $0. No paid add-ons.

## 6. Approaches considered

| Approach | Tradeoff | Decision |
|---|---|---|
| **A. Everything in Next.js on Vercel**: server routes call AI through the Vercel AI SDK, Supabase for auth and data | One codebase, one deploy, simplest to explain and demo. Backend logic lives inside Next.js. | **Chosen** |
| B. Next.js frontend + Supabase Edge Functions for AI | Clearer backend separation, but two deploy targets, a different runtime (Deno), harder local dev, and no user-visible gain. | Rejected |
| C. Separate Express or FastAPI backend on a free host | Free backend hosts sleep, so the first request can take 30+ seconds: the worst possible first impression for a recruiter. | Rejected |

The author chose A.

## 7. The product: what users see and do

### 7.1 Landing page (`/`)
- A short pitch ("Practice for *this* job, not generic questions"), a product screenshot or GIF, and a primary button: **"Try it, no sign-up"**.
- A secondary **"See an example report"** link (7.8) and a "Sign in" link.

### 7.2 New session (`/interview/new`)
- A **"Use a sample job description"** button that fills the text area with one of a few realistic built-in samples (e.g. frontend engineer, data analyst, product manager), so visitors without a description ready can start in one click.
- A large text area: **paste a job description** (required). Enforce a sensible minimum and maximum length so junk and token-burning pastes are rejected.
- Optional **role level**: Junior / Mid / Senior (default Mid).
- Button: **Start interview**.
- On submit, the server generates **5 questions** from the description:
  - about 2 behavioral (tailored to the role, e.g. "Tell me about a time…"),
  - about 2 technical (based on the skills listed in the description),
  - 1 role- or company-specific (motivation and fit for this posting).
- Each question has a type label (Behavioral / Technical / Role fit).

### 7.3 Interview (`/interview/[id]`)
- One question at a time: "Question 2 of 5 · Technical", the question text, a text area for the answer, and **Submit**.
- After submitting, a **quick score** appears within seconds: a **score from 1 to 10** and **one actionable tip**. Then **Next question**.
- Answers can't be edited after submitting (it's an interview).
- Leaving and coming back resumes where the user stopped (the state lives in the database).

### 7.4 End report (`/interview/[id]/report`)
Streams in once the last answer is scored. Contents:
- **Overall score** (1–10) and a one-line verdict.
- **Strengths** (2–4 bullets) and **weak spots** (2–4 bullets), citing the user's actual answers.
- **A stronger example answer** for the user's lowest-scoring question.
- **What to practice next** (2–3 concrete items).
- A per-question list: question, the user's answer, score, tip.
- For guests, a call to action: **"Sign in to save this and track your progress."**

### 7.5 Dashboard (`/dashboard`, signed-in users only)
- A list of past sessions: job title or company (extracted from the description), date, overall score, and status (in progress / completed). Each links to its report or resumes the interview.
- A **score trend chart** across completed sessions.
- A "New interview" button.

### 7.6 Auth
- **Guests** get a Supabase **anonymous user** automatically on their first "Try it". Their sessions are stored like anyone else's.
- **Sign in** with **Google OAuth** or an **email magic link**.
- **Guest sessions always carry over when the guest signs in:**
  - **New account** (the Google account or email has never been used here): the anonymous user is **upgraded in place** by linking the identity. Nothing moves.
  - **Existing account** (e.g. a returning user on a new device): linking fails because the identity belongs to another user. The app then signs the user into the existing account and runs a **server-side merge**: it moves the guest's `interview_sessions` rows from the anonymous user ID to the existing user ID, then deletes the anonymous user.
  - The merge is the **only** place the Supabase service-role key is used (see 8.5). It must prove the caller owns both accounts: the anonymous user ID comes from a verified token captured before sign-in, never from a plain request parameter.
  - Merged sessions **don't count** against the existing account's daily cap: they've already happened.
- Guests pass an **invisible bot check (Cloudflare Turnstile, free)** before their anonymous user is created. It uses Supabase Auth's built-in CAPTCHA support and is verified server-side.

### 7.7 Limits (protecting the free AI quota)
- **Guests:** at most **2 sessions** per anonymous user, plus a per-IP cap per day to stop someone clearing cookies to get more.
- **Signed-in users:** a daily session cap (e.g. 10 a day).
- **A global daily AI budget:** a cap on new sessions per day across all users, set safely below what the free keys allow together.
- When a limit is hit, show a friendly message: for guests, "Sign in to keep practicing"; for signed-in users, "Come back tomorrow". When the **global** budget is used up, or every provider in the fallback chain is failing, show the **example report** (7.8) with a short note: "Practice is busy right now, so here's what a full report looks like."
- Limits are enforced on the server, by counting rows in the database.

### 7.8 Example report (`/example`)
- A complete, polished end report (the same layout as 7.4) for a sample job description, built from **seed data committed to the repo**. It makes **no AI calls**, so it always works and costs nothing.
- Clearly labeled "Example". Ends with a "Try it yourself" button.
- Doubles as the fallback page in 7.7.

## 8. How it's built (decided)

### 8.1 Stack
- **Next.js (App Router) + TypeScript**, deployed on Vercel.
- **Tailwind CSS + shadcn/ui** for the UI, plus a chart library for the trend chart (Recharts or similar).
- **Supabase:** Postgres, Auth (anonymous, Google, magic link), Row-Level Security.
- **Vercel AI SDK**, with providers for Gemini, Groq, and OpenRouter.

### 8.2 AI calls

The app makes three kinds of AI calls:
1. **Generate questions:** one call per session, with **structured output** (a validated JSON schema: an array of 5 `{type, text}` items, plus the job title and company extracted from the description).
2. **Score an answer:** one small call per answer, with structured output `{score: 1–10, tip: string}`.
3. **End report:** one call per session, **streamed** to the page, with structured content (overall score, strengths, weak spots, stronger example answer, what to practice next).

Rules:
- **Every AI call runs on the server**, in Next.js route handlers or server actions. Keys live only in Vercel environment variables and are never shipped to the browser.
- **Fallback chain: Gemini → Groq → OpenRouter.** On a rate limit, timeout, or provider error, retry with the next provider. Record which provider answered each call (useful for debugging and a nice README detail).
- All AI output is **validated against its schema** before being saved. Invalid output counts as a failure and moves on to the next provider.
- The pasted job description and the user's answers are treated as **untrusted input** in prompts: delimit them clearly, and instruct the model not to follow instructions found inside them.

### 8.3 Data model (Supabase Postgres)

- `interview_sessions`: `id`, `user_id` (references `auth.users`), `job_description`, `role_level`, `job_title`, `company`, `status` (`in_progress` | `completed`), `overall_score`, `report` (jsonb), `created_at`, `completed_at`.
- `questions`: `id`, `session_id`, `position` (1–5), `type` (`behavioral` | `technical` | `role_fit`), `text`.
- `answers`: `id`, `question_id`, `answer_text`, `score`, `tip`, `provider`, `created_at`.

**Row-Level Security** on every table: a user can read and write only their own rows (through `session.user_id = auth.uid()`). This also covers anonymous users, who have a real `auth.uid()`.

### 8.4 Streaming and time limits
- The end report streams so it never trips Vercel's function time limit and feels fast.
- Question generation and scoring are small, bounded calls. Keep prompts and output lengths tight.

### 8.5 Security
- No AI keys or Supabase service-role key in client code or in the repo. Commit `.env.example` with placeholder values only.
- Use the Supabase publishable (anon) key in the browser, with RLS doing the protecting.
- The service-role key is used **only** by the server-side guest merge (7.6), in one small, tested module. Nothing else touches it.
- The Turnstile secret key is server-side only.

### 8.6 Quality
- Unit tests for the fallback chain, schema validation, limit logic (per-user, per-IP, global), and the guest merge (including a test that it refuses an unverified anonymous ID).
- Turnstile is mocked in tests.
- At least one end-to-end test of the core loop (with AI calls mocked).
- GitHub Actions CI: typecheck, lint, test on every push.

### 8.7 Ops
- A **GitHub Actions scheduled workflow** pings the Supabase project a few times a week so the free project doesn't pause.
- The README contains: a live link, a GIF demo, an architecture diagram, the stack, the AI fallback design, the guest-to-account upgrade, free-tier tradeoffs, and how to run it locally.

## 9. Post-MVP roadmap (in order)
1. **Voice answers:** the browser's Web Speech API fills the same answer text box. No change to scoring or data.
2. **Follow-up questions:** the AI asks one follow-up based on the answer.
3. **Resume upload:** questions reference the user's own experience.
4. **Shareable report link:** a public, read-only report page.
5. **Timed mode:** a countdown per question.

## 10. Calls made during design review (Claude's, accepted by the author)
- Guest sessions merge into an existing account on sign-in (7.6).
- A sample job description button plus a seeded, AI-free example report, which doubles as the fallback when the global budget runs out (7.2, 7.7, 7.8).
- Invisible Cloudflare Turnstile before guest accounts are created (7.6).
- Merged sessions don't count against the daily cap, and the service-role key is limited to the merge module (7.6, 8.5). These are Claude's own calls.

## 11. Left to the builder
- Exact prompts and the wording of the AI instructions.
- Visual design details within the "polished, not a template" bar: palette, typography, motion.
- The exact length limits for the job description and answers, and the exact rate-limit numbers, including the global budget (within the spirit of 7.7).
- The content of the sample job descriptions and the example report seed data.
- How to get the client IP and store per-IP counts (e.g. a small table keyed by a hashed IP).
- Which model to use from each provider. Pick fast models that are good at structured output.
- Folder structure, component breakdown, and state-management details.
- The choice of test runner and end-to-end tool.
