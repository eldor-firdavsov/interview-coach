import type { Report } from '@/lib/ai/schemas'
import type { InterviewQuestion } from '@/lib/db/types'

/** A complete made-up interview for the "Frontend engineer" sample. Uses no AI. */
export const EXAMPLE: { jobTitle: string; company: string; report: Report; questions: InterviewQuestion[] } = {
  jobTitle: 'Frontend Engineer',
  company: 'Larkfield Maps',
  report: {
    overallScore: 6,
    verdict: 'Strong technical instincts, held back by stories that stop before the result.',
    strengths: [
      'You would measure the stutter before changing anything, and you named the tool you would use.',
      'You tied accessibility to a real person, the dispatcher who never touched the mouse.',
      'You admitted that guessing once cost you time, and said what you do differently now.',
    ],
    weakSpots: [
      'Your disagreement story never says what was decided or how it turned out.',
      '"Much faster" has no number behind it, so the listener can\'t judge the result.',
      'Your reason for wanting this job would fit almost any product company.',
    ],
    strongerAnswer:
      'On my last team, a colleague wanted to rewrite our table component and I wanted to fix the one we had. I asked if we could spend a day measuring before we chose. I profiled the page, and they built a rough version of the rewrite. The numbers showed that most of the delay came from one unneeded re-render, so we fixed that first and agreed to look at the rewrite again in [timeframe]. Load time went from [before] to [after]. What I took from it is that we were both arguing from guesses, and a day of evidence settled what a week of discussion had not.',
    practiceNext: [
      'Take two of your stories and add one number to each: time saved, users affected or errors removed.',
      'Record yourself telling the disagreement story in 90 seconds, ending on what was decided.',
      'Write three sentences on why route planning interests you, using details from the posting.',
    ],
  },
  questions: [
    {
      id: 'example-1', position: 1, type: 'behavioral',
      text: 'Tell me about a time you disagreed with a teammate about how to build something. What happened?',
      answer: {
        text: 'A teammate wanted to rewrite our table component from scratch and I thought we should fix the existing one. We talked about it a lot in reviews. I explained that a rewrite was risky and in the end we worked it out and kept a good relationship.',
        score: 4, tip: 'Say what "worked it out" meant: which option you chose, who decided, and what happened next.',
      },
    },
    {
      id: 'example-2', position: 2, type: 'behavioral',
      text: 'Describe something you learned by watching a customer use your work.',
      answer: {
        text: 'I sat with a dispatcher who never touched the mouse. Our date picker trapped her focus, so she had been typing dates in a notes app and pasting them in. I rebuilt it with proper keyboard support and she stopped needing the workaround.',
        score: 8, tip: 'Strong story. Add how many other people had the same problem to show the size of the fix.',
      },
    },
    {
      id: 'example-3', position: 3, type: 'technical',
      text: 'Our map shows thousands of moving buses and stutters when panning. How would you find the cause?',
      answer: {
        text: 'I would record a pan in the Performance panel first to see if time goes to scripting, layout or painting. If React is re-rendering every marker I would move positions out of state and draw to a canvas. I once guessed and memoized everything, and it changed nothing, so now I measure first. It ended up much faster.',
        score: 8, tip: 'Replace "much faster" with a frame time before and after.',
      },
    },
    {
      id: 'example-4', position: 4, type: 'technical',
      text: 'How would you set a performance budget that a small team can actually keep?',
      answer: {
        text: 'I would pick a couple of metrics like bundle size and interaction delay, check them in CI, and fail the build when they go over. The team should agree on the numbers together.',
        score: 6, tip: 'Explain how you would choose the starting numbers, and what happens when a needed feature breaks the budget.',
      },
    },
    {
      id: 'example-5', position: 5, type: 'role_fit',
      text: 'Why do you want to build software for bus route planners in particular?',
      answer: {
        text: 'I like working on products with real users and hard technical problems, and a small team means I can have a lot of impact.',
        score: 4, tip: 'Name something only this job offers, such as joining customer calls with planners twice a month.',
      },
    },
  ],
}
