import { useEffect, useState } from 'react'
import { dayKey } from './domain/dates'

/** Today's date key, refreshed so the 4 AM rollover is picked up. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey())
  useEffect(() => {
    const id = setInterval(() => setToday(dayKey()), 30_000)
    return () => clearInterval(id)
  }, [])
  return today
}
