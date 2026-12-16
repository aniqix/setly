import { useCallback, useEffect, useState } from 'react'
import { dayKey } from './domain/dates'
import { useStore } from './store'
import { translate, type Vars } from './i18n'

/** Today's date key, refreshed so the 4 AM rollover is picked up. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey())
  useEffect(() => {
    const id = setInterval(() => setToday(dayKey()), 30_000)
    return () => clearInterval(id)
  }, [])
  return today
}

export const useLang = () => useStore((s) => s.data.settings.lang ?? 'en')

/** t('English text', {vars}) in the user's language. */
export function useT() {
  const lang = useLang()
  return useCallback((s: string, vars?: Vars) => translate(lang, s, vars), [lang])
}
