import { useEffect, useEffectEvent } from 'react'

const LEAVING = 'markup:language'

/** Lets every open form put its text away before the page reloads in another language. */
export const keepDrafts = () => dispatchEvent(new Event(LEAVING))

/** Keeps half-written text when the visitor changes the language. */
export function useDraft(key: string, text: string, restore: (text: string) => void) {
  const save = useEffectEvent(() => { if (text) sessionStorage.setItem(`draft-${key}`, text) })
  const load = useEffectEvent(() => {
    const kept = sessionStorage.getItem(`draft-${key}`)
    sessionStorage.removeItem(`draft-${key}`)
    if (kept && !text) restore(kept)
  })
  useEffect(() => {
    load()
    const onLeave = () => save()
    addEventListener(LEAVING, onLeave)
    return () => removeEventListener(LEAVING, onLeave)
  }, [key])
}
