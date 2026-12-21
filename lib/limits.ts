export const JOB_DESCRIPTION = { min: 100, max: 12_000 }
/** Removes what Postgres can't store, so a paste never fails after the AI has already run. */
export const cleanText = (text: string) => text.replaceAll('\0', '').toWellFormed().trim()

/** Counts characters the way the database does: an emoji is one. */
export const textLength = (text: string) => [...cleanText(text)].length

export const ANSWER = { min: 1, max: 4_000 }
