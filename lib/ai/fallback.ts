import { APICallError, type LanguageModel } from 'ai'
import type { NamedModel, ProviderName } from './providers'

export type ProviderFailure = { provider: ProviderName; error: unknown }

export class AllProvidersFailedError extends Error {
  constructor(readonly failures: ProviderFailure[]) {
    super(`All AI providers failed: ${failures.map(f => `${f.provider} (${String(f.error)})`).join(', ') || 'none configured'}`)
    this.name = 'AllProvidersFailedError'
  }
}

/** Rejects as soon as the signal aborts, even if the work ignores the signal. */
export function untilAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason)
    if (signal.aborted) return onAbort()
    signal.addEventListener('abort', onAbort, { once: true })
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort))
  })
}

// Functions stop at 60 seconds. This leaves a little time to save the result.
const BUDGET_MS = 55_000

/** How long until a rate limit ends, if the provider says. */
function waitFor(error: unknown): number {
  const seconds = APICallError.isInstance(error) && error.statusCode === 429 ? Number(error.responseHeaders?.['retry-after']) : NaN
  return Number.isFinite(seconds) ? seconds * 1000 + 500 : Infinity
}

export type Attempt = NamedModel & { signal: AbortSignal; fail: (error: unknown) => void }

/**
 * Yields the providers to try, in order. If all of them fail and one is only rate-limited for some
 * seconds, waits and yields it again. Free plans have small per-minute limits, so this is common.
 */
export async function* attempts(models: NamedModel[], timeoutMs: number): AsyncGenerator<Attempt> {
  const end = Date.now() + BUDGET_MS
  let soonest: { model: NamedModel; at: number } | undefined

  async function* attempt(model: NamedModel) {
    const left = Math.min(timeoutMs, end - Date.now())
    if (left <= 0) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new DOMException('The AI took too long', 'TimeoutError')), left)
    try {
      yield { ...model, signal: controller.signal, fail(error: unknown) {
        const at = Date.now() + waitFor(error)
        if (at < (soonest?.at ?? Infinity)) soonest = { model, at }
      } }
    } finally {
      clearTimeout(timer)
    }
  }

  for (const model of models) yield* attempt(model)
  // Worth waiting only if there is still time for a normal answer afterwards.
  while (soonest && soonest.at + Math.min(timeoutMs, 10_000) <= end) {
    const { model, at } = soonest
    soonest = undefined
    await new Promise(resolve => setTimeout(resolve, Math.max(0, at - Date.now())))
    yield* attempt(model)
  }
}

/** Tries each provider in order. Any error, timeout or invalid output moves on to the next. */
export async function runWithFallback<T>(
  models: NamedModel[],
  timeoutMs: number,
  call: (model: LanguageModel, signal: AbortSignal) => Promise<T>,
): Promise<{ value: T; provider: ProviderName }> {
  const failures: ProviderFailure[] = []
  for await (const { name, model, signal, fail } of attempts(models, timeoutMs)) {
    try {
      return { value: await untilAborted(call(model, signal), signal), provider: name }
    } catch (error) {
      fail(error)
      failures.push({ provider: name, error })
    }
  }
  throw new AllProvidersFailedError(failures)
}
