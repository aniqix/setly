import { useEffect } from 'react'
import { create } from 'zustand'
import { useStore } from './store'
import { dueReminders } from './domain/reminders'

const ENABLED_KEY = 'setly:reminders-on'
const FIRED_KEY = 'setly:reminders-fired'

export type PermissionState = 'unsupported' | 'default' | 'granted' | 'denied'

export const getPermission = (): PermissionState =>
  typeof Notification === 'undefined' ? 'unsupported' : Notification.permission

/**
 * Whether this device shows reminders. Kept per device on purpose: the reminder
 * times sync with your account, but notification permission does not.
 */
export const useDeviceReminders = create<{ enabled: boolean; set: (v: boolean) => void }>((set) => ({
  enabled: localStorage.getItem(ENABLED_KEY) === '1',
  set: (enabled) => {
    localStorage.setItem(ENABLED_KEY, enabled ? '1' : '0')
    set({ enabled })
  },
}))

export async function enableReminders(): Promise<{ ok: true } | { ok: false; message: string }> {
  let perm = getPermission()
  if (perm === 'unsupported') {
    return { ok: false, message: 'This browser cannot show notifications. On iPhone, add Setly to your Home Screen first.' }
  }
  if (perm === 'default') perm = (await Notification.requestPermission()) as PermissionState
  if (perm !== 'granted') {
    return { ok: false, message: 'Notifications are blocked. Allow them for this site in your browser settings, then try again.' }
  }
  useDeviceReminders.getState().set(true)
  return { ok: true }
}

/** Uses the service worker when there is one (required on Android Chrome), else a plain Notification. */
export async function showReminder(title: string, body: string, url = '#/session', tag = 'setly-reminder') {
  if (getPermission() !== 'granted') return
  const options = { body, icon: 'favicon.svg', badge: 'favicon.svg', tag, data: { url } }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) return await reg.showNotification(title, options)
  } catch {
    /* fall back below */
  }
  const n = new Notification(title, options)
  n.onclick = () => {
    window.focus()
    location.hash = url.replace(/^#/, '')
    n.close()
  }
}

function loadFired(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(FIRED_KEY) ?? '[]') as string[])
  } catch {
    return new Set()
  }
}

function saveFired(fired: Set<string>) {
  localStorage.setItem(FIRED_KEY, JSON.stringify([...fired].slice(-100)))
}

/**
 * Checks every 30 seconds and whenever the app regains focus. A reminder missed
 * while the app was closed or asleep still fires if it is under 30 minutes late.
 * Mount once, near the top of the app.
 */
export function useReminderEngine() {
  const enabled = useDeviceReminders((s) => s.enabled)

  useEffect(() => {
    if (!enabled) return
    const check = () => {
      if (getPermission() !== 'granted' || location.hash.startsWith('#/session')) return
      const fired = loadFired()
      const { fire, seen } = dueReminders(useStore.getState().data, new Date(), fired)
      if (seen.length === 0) return
      seen.forEach((k) => fired.add(k))
      saveFired(fired)
      if (fire) void showReminder(fire.title, fire.body)
    }
    check()
    const id = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [enabled])
}
