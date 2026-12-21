import type { LanguageModel } from 'ai'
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

/** Tries each provider in order. Any error, timeout or invalid output moves on to the next. */
export async function runWithFallback<T>(
  models: NamedModel[],
  timeoutMs: number,
  call: (model: LanguageModel, signal: AbortSignal) => Promise<T>,
): Promise<{ value: T; provider: ProviderName }> {
  const failures: ProviderFailure[] = []
  for (const { name, model } of models) {
    const signal = AbortSignal.timeout(timeoutMs)
    try {
      return { value: await untilAborted(call(model, signal), signal), provider: name }
    } catch (error) {
      failures.push({ provider: name, error })
    }
  }
  throw new AllProvidersFailedError(failures)
}
