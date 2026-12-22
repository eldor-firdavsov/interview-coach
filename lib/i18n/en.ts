import type { QuestionType, RoleLevel } from '@/lib/ai/schemas'
import type { Counted } from './text'

type Section = { heading: string; paragraphs?: string[]; items?: string[] }

export type Dictionary = {
  meta: Record<'title' | 'description' | 'exampleDescription' | 'newInterview' | 'interview' | 'report' | 'example' | 'dashboard' | 'signIn' | 'privacy' | 'privacyDescription' | 'picture', string>
  nav: Record<'skip' | 'main' | 'practice' | 'interviews' | 'signIn' | 'language' | 'privacy', string>
  home: {
    steps: { title: string; text: string }[]
    example: string; formTitle: string; formText: string; note: string
  }
  form: Record<
    'heading' | 'intro' | 'job' | 'placeholder' | 'samples' | 'level' | 'start' | 'starting' | 'startingLong', string> & {
    characters: Counted; missing: Counted; tooLong: Counted; levels: Record<RoleLevel, string>
  }
  interview: Record<
    'question' | 'outOf' | 'answer' | 'help' | 'submit' | 'reading' | 'retry' | 'next' | 'toReport' | 'anyJob', string> & {
    types: Record<QuestionType, string>
    /** What the interviewer says before each question. */
    says: string[]
  }
  report: Record<
    'title' | 'anyTitle' | 'example' | 'writing' | 'ready' | 'reading' | 'worked' | 'heldBack'
    | 'stronger' | 'practice' | 'answers' | 'question' | 'guest' | 'guestLink' | 'another' | 'all' | 'try' | 'turn' | 'back' | 'share' | 'shareText' | 'copied', string>
  dashboard: Record<'title' | 'new' | 'signOut' | 'empty' | 'trend' | 'trendSoon' | 'all' | 'continue' | 'untitled' | 'chart', string>
  signIn: Record<
    'title' | 'text' | 'guest' | 'google' | 'email' | 'send'
    | 'lostTitle' | 'lostText' | 'lostLink' | 'moveTitle' | 'moveText' | 'move', string>
  /** Messages that open in a window or pop up. */
  notice: Record<'close' | 'ok' | 'signIn' | 'seeExample' | 'lost' | 'back', string> & Record<
    'startOffline' | 'startFailed' | 'startBusy' | 'botCheck' | 'scoreBusy' | 'answerOffline' | 'answerFailed' | 'signedOut'
    | 'reportFailed' | 'signInError' | 'signInFailed' | 'emailSent', { title: string; text: string }>
  problem: Record<'errorTitle' | 'errorText' | 'retry' | 'missingTitle' | 'missingText' | 'toInterviews' | 'startNew', string>
  privacy: { updated: string; intro: string; sections: Section[] }
}

export const en: Dictionary = {
  meta: {
    title: 'Free AI mock interview for your exact job | Markup',
    description: 'Paste a job description and practice the interview with AI: five questions written for that job, a score and tip after each, and a full report. Free, no sign-up.',
    exampleDescription: 'A finished mock interview report: the scores, the tips, and a stronger version of the weakest answer.',
    newInterview: 'New interview', interview: 'Interview', report: 'Report', example: 'Example report',
    dashboard: 'Your interviews', signIn: 'Sign in', privacy: 'Privacy',
    privacyDescription: 'What Markup stores, who processes it, and how to have it deleted.',
    picture: 'A sunlit interview room with a table, two red chairs and a city outside.',
  },
  nav: { skip: 'Skip to content', main: 'Main', practice: 'Practice', interviews: 'Reports', signIn: 'Sign In', language: 'Language', privacy: 'Privacy' },
  home: {
    steps: [
      { title: 'Sit down before it counts', text: 'Practice the interview for one specific job. Five questions, a score after each answer, and a report to take with you.' },
      { title: 'They ask about the job you pasted', text: 'Five questions, written from its duties and skills. You answer in your own words.' },
      { title: 'While you answer, they take notes', text: 'Every answer gets a score out of 10, based on what you actually said.' },
      { title: 'Then they turn the page around', text: 'You see the score, and the one change that would improve it most.' },
    ],
    example: 'See an Example Report',
    formTitle: 'Leave with all five',
    formText: 'Your report puts the notes together and says what to practice next.',
    note: 'You measured before changing anything, and you named the tool you would use.',
  },
  form: {
    heading: 'What job are you interviewing for?',
    intro: "You'll get five questions written for this posting. Answer them one at a time, with a score and a tip after each.",
    job: 'Job description',
    placeholder: 'Paste the whole posting, including duties and requirements.',
    samples: 'Or use a sample job description:',
    level: 'Role level',
    levels: { junior: 'Junior', mid: 'Mid', senior: 'Senior' },
    characters: { one: '{n} character', other: '{n} characters' },
    missing: { one: '{n} more character needed', other: '{n} more characters needed' },
    tooLong: { one: '{n} character too long', other: '{n} characters too long' },
    start: 'Start Interview', starting: 'Writing your questions…',
    startingLong: 'Reading the job description and writing your questions…',
  },
  interview: {
    question: 'Question {n} of {total}', outOf: 'out of 10', anyJob: 'Your next job',
    types: { behavioral: 'Behavioral', technical: 'Technical', role_fit: 'Role fit' },
    says: [
      "Hi, thanks for coming in. Have a seat. Let's start with you.",
      "Okay, thank you. Let's stay with your experience for a moment.",
      "Good, I've got that. Now let's picture a normal day in this job.",
      "Thanks. Here's another situation.",
      'All right, last question from me.',
    ],
    answer: 'Your answer', help: "Answer as you would out loud. You can't edit it after submitting.",
    submit: 'Submit Answer', reading: 'Reading your answer…', retry: 'Try Again', next: 'Next Question', toReport: 'See Your Report',
  },
  report: {
    title: 'Report for {job}', anyTitle: 'Your interview report', example: 'Example',
    writing: 'Writing your report', ready: 'Your report is ready', reading: 'Reading your five answers…',
    worked: 'What worked', heldBack: 'What held you back', stronger: 'A stronger answer to question {n}',
    practice: 'Practice next', answers: 'Your answers', question: 'Question {n}',
    guest: 'This report is only on this device for now.', guestLink: 'Sign In to Save It',
    another: 'Practice Again', all: 'See All Interviews', try: 'Try It Yourself', turn: 'Read Your Answer', back: 'Turn It Back',
    share: 'Share Markup', shareText: 'I just practiced a job interview with AI. It asks about the exact job you paste, and it is free:', copied: 'Link Copied',
  },
  dashboard: {
    title: 'Your interviews', new: 'New Interview', signOut: 'Sign Out',
    empty: 'Nothing here yet. Paste a job description to start your first interview.',
    trend: 'Score over time', trendSoon: 'Finish two interviews to see your trend.', all: 'All interviews',
    continue: 'Continue interview', untitled: 'Untitled role', chart: 'Overall scores, oldest first: {scores}',
  },
  signIn: {
    title: 'Sign in to keep your interviews', text: 'See past reports and how your scores change.',
    guest: 'The interviews you did as a guest come with you.',
    google: 'Continue with Google', email: 'Email', send: 'Email Me a Sign-In Link',
    lostTitle: "Your guest interviews couldn't be moved",
    lostText: 'Too much time passed after you signed in, so this browser can no longer prove they were yours. New interviews are saved to your account.',
    lostLink: 'Go to Your Interviews',
    moveTitle: "You're signed in, but one step is left",
    moveText: "Your guest interviews are safe, but they couldn't be moved into your account yet.",
    move: 'Move My Interviews',
  },
  notice: {
    close: 'Close', ok: 'Got It', signIn: 'Sign In', seeExample: 'See an Example Report',
    lost: 'No internet. Your text stays here.', back: "You're back online.",
    startOffline: { title: 'No connection', text: "The interview didn't start. Check your internet and try again. Your text is still here." },
    startFailed: { title: "The interview didn't start", text: 'Something broke on our side. Try again. Your text is still here.' },
    startBusy: { title: 'The interviewer is busy', text: 'Many people are practicing right now. Try again in a minute. Your text is still here.' },
    botCheck: { title: "We couldn't check you're not a bot", text: 'Turn off your ad blocker for this page, then reload it.' },
    scoreBusy: { title: 'Your answer is saved', text: "We couldn't score it yet because the AI is busy. Try again in a minute." },
    answerOffline: { title: "Your answer wasn't sent", text: 'Check your internet and try again. Your answer is still here.' },
    answerFailed: { title: "Your answer wasn't sent", text: 'Something broke on our side. Your answer is still here, so try again.' },
    signedOut: { title: "You're no longer signed in", text: 'Copy your answer first. Then sign in to continue this interview.' },
    reportFailed: { title: "Your report isn't ready yet", text: 'The AI is busy. Your answers and scores are saved. Try again in a minute.' },
    signInError: { title: "Sign-in didn't finish", text: 'Try again. If you used an email link, open it in the browser where you asked for it.' },
    signInFailed: { title: "Sign-in didn't start", text: 'Check your internet and try again.' },
    emailSent: { title: 'Check your email', text: 'We sent you a link. Open it in this browser.' },
  },
  problem: {
    errorTitle: "This page didn't load", errorText: 'Anything you already submitted is saved. Try loading the page again.', retry: 'Try Again',
    missingTitle: "This page isn't here",
    missingText: "The link may be wrong, or the interview may belong to another account or browser. If it's yours, sign in to find it.",
    toInterviews: 'Go to Your Interviews', startNew: 'Start a New One',
  },
  privacy: {
    updated: 'Last updated December 21, 2026',
    intro: 'Markup is a personal project for practicing job interviews. It has no ads or analytics, and your data is not sold.',
    sections: [
      { heading: 'What is stored', items: [
        'The job descriptions you paste, your answers, and the questions, scores, tips and reports made from them.',
        'If you sign in with Google: your name, email address and profile picture link. Markup never sees your Google password and asks for no other Google data.',
        'If you practice as a guest: an anonymous account with no name or email.',
        'A record of each interview you start, with a scrambled form of your IP address. It helps us spot abuse.',
        'Cookies that keep you signed in, including as a guest, and one that remembers your language.',
      ] },
      { heading: 'Who processes it', items: [
        'Supabase stores the data and handles sign-in. Vercel hosts the site. Both may keep technical logs, which can include IP addresses.',
        'Job descriptions and answers go to an AI service to write questions, scores and reports: Groq, OpenRouter and the model providers behind it, or Google Gemini. Some free AI services may keep what they receive or use it to improve their models, so leave out anything confidential.',
        'Your name and email from Google are not sent to the AI services.',
      ] },
      { heading: 'How long it is kept', paragraphs: ['Until you ask for it to be deleted.'] },
      { heading: 'Deleting your data', paragraphs: ['Email {email} from the address you signed in with. If you practiced as a guest, include the link to your interview. Use the same address for questions.'] },
    ],
  },
}
