import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { LocalNotifications } from '@capacitor/local-notifications'
import { useStore } from './store'
import { describeReminder, dueReminders, upcomingReminders } from './domain/reminders'
import { isNative } from './platform'
import { translate } from './i18n'

const ENABLED_KEY = 'setly:reminders-on'
const FIRED_KEY = 'setly:reminders-fired'
const CHANNEL = 'reminders'
/** Android keeps a limited number of pending alarms, so schedule a rolling window. */
const NATIVE_HORIZON_DAYS = 14
const NATIVE_MAX = 60

export type PermissionState = 'unsupported' | 'default' | 'granted' | 'denied'

function webPermission(): PermissionState {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

export async function readPermission(): Promise<PermissionState> {
  if (!isNative) return webPermission()
  const r = await LocalNotifications.checkPermissions()
  return r.display === 'granted' ? 'granted' : r.display === 'denied' ? 'denied' : 'default'
}

/** Current permission, refreshed when `dep` changes. Starts as 'default' until read. */
export function usePermission(dep: unknown): PermissionState {
  const [perm, setPerm] = useState<PermissionState>(() => (isNative ? 'default' : webPermission()))
  useEffect(() => {
    void readPermission().then(setPerm)
  }, [dep])
  return perm
}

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

export async function enableReminders(): Promise<{ ok: true; note?: string } | { ok: false; message: string }> {
  if (isNative) {
    const r = await LocalNotifications.requestPermissions()
    if (r.display !== 'granted') {
      return { ok: false, message: 'Notifications are blocked. Turn them on for Setly in Android Settings, then try again.' }
    }
    await LocalNotifications.createChannel({ id: CHANNEL, name: 'Workout reminders', importance: 4, vibration: true, visibility: 1 })
    useDeviceReminders.getState().set(true)
    try {
      const exact = await LocalNotifications.checkExactNotificationSetting()
      if (exact.exact_alarm !== 'granted') {
        return { ok: true, note: 'For on-time reminders, allow "Alarms & reminders" for Setly in Android Settings. Until then they may arrive a few minutes late.' }
      }
    } catch {
      /* older Android: exact alarms need no permission */
    }
    return { ok: true }
  }

  let perm = webPermission()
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

/** Show a notification right now (web) or in a second (Android). Used for the test button. */
export async function showReminder(title: string, body: string, url = '#/session', tag = 'setly-reminder') {
  if (isNative) {
    await LocalNotifications.schedule({
      notifications: [{
        id: 1, title, body, channelId: CHANNEL, smallIcon: 'ic_stat_setly',
        schedule: { at: new Date(Date.now() + 1000), allowWhileIdle: true }, extra: { url },
      }],
    })
    return
  }
  if (webPermission() !== 'granted') return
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

// ---------------------------------------------------------------- web engine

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

function useWebEngine(enabled: boolean) {
  useEffect(() => {
    if (isNative || !enabled) return
    const check = () => {
      if (webPermission() !== 'granted' || location.hash.startsWith('#/session')) return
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

// ------------------------------------------------------------- native engine

/** Stable 31-bit id from a reminder key so rescheduling replaces rather than duplicates. */
function idFor(key: string): number {
  let h = 7
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0
  return (h & 0x7fffffff) || 1
}

/** Replace all pending alarms with the next two weeks of reminders. Alarms fire with the app closed. */
export async function syncNativeReminders(enabled: boolean) {
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length > 0) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  }
  if (!enabled || (await readPermission()) !== 'granted') return

  const data = useStore.getState().data
  const notifications = upcomingReminders(data, new Date(), NATIVE_HORIZON_DAYS)
    .slice(0, NATIVE_MAX)
    .map((r) => {
      const text = describeReminder(data, r.appDay)
      return {
        id: idFor(r.key),
        title: text?.title ?? translate(data.settings.lang, 'Time for your {workout} workout', { workout: r.workout }),
        body: text?.body ?? translate(data.settings.lang, 'Tap to start.'),
        channelId: CHANNEL,
        smallIcon: 'ic_stat_setly',
        schedule: { at: r.at, allowWhileIdle: true },
        extra: { url: '#/session' },
      }
    })
  if (notifications.length > 0) await LocalNotifications.schedule({ notifications })
}

function useNativeEngine(enabled: boolean) {
  // Tapping a reminder opens the guided session.
  useEffect(() => {
    if (!isNative) return
    const handle = LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
      const url = (e.notification.extra as { url?: string } | undefined)?.url ?? '#/session'
      location.hash = url.replace(/^#/, '')
    })
    return () => {
      void handle.then((h) => h.remove())
    }
  }, [])

  // Reschedule on start and whenever the plan, times or progress change, so a finished day cancels its reminder.
  useEffect(() => {
    if (!isNative) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void syncNativeReminders(enabled).catch((e) => console.error('reminder sync failed', e)), 800)
    }
    run()
    const unsub = useStore.subscribe((s, prev) => {
      if (s.data !== prev.data) run()
    })
    return () => {
      clearTimeout(timer)
      unsub()
    }
  }, [enabled])
}

/** Mount once near the top of the app. Picks the web or Android engine itself. */
export function useReminderEngine() {
  const enabled = useDeviceReminders((s) => s.enabled)
  useWebEngine(enabled)
  useNativeEngine(enabled)
}
