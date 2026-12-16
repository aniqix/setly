import { CirclePlay } from 'lucide-react'
import { Browser } from '@capacitor/browser'
import { isNative } from '../platform'

/** Opens YouTube's search for the exercise, so nothing has to be hosted or kept up to date. */
export const howToUrl = (name: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise proper form`)}`

export function HowToLink({ name, className = '' }: { name: string; className?: string }) {
  const url = howToUrl(name)
  return (
    <a
      className={`howto ${className}`}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`How to do ${name} (opens YouTube)`}
      onClick={(e) => {
        // Inside the Android app, use the system browser sheet so the app and any running timer stay put.
        if (isNative) {
          e.preventDefault()
          void Browser.open({ url })
        }
      }}
    >
      <CirclePlay size={14} aria-hidden /> How to
    </a>
  )
}
