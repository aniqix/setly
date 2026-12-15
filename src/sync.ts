import type { AppData } from './domain/types'
import { supabase } from './supabase'
import { useStore } from './store'

/**
 * One row per user holds the whole app state as JSON; the newest copy wins.
 * Runs on sign-in, on every change (debounced), when back online and when
 * the tab becomes visible again.
 */
let running = false
let debounce: ReturnType<typeof setTimeout> | undefined
let activeUser: string | null = null

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
type Listener = (s: SyncStatus) => void
const listeners = new Set<Listener>()
let status: SyncStatus = 'idle'
const setStatus = (s: SyncStatus) => {
  status = s
  listeners.forEach((l) => l(s))
}
export const getSyncStatus = () => status
export function onSyncStatus(l: Listener) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export async function syncNow(): Promise<void> {
  if (!supabase || !activeUser || running) return
  if (!navigator.onLine) return setStatus('offline')
  running = true
  setStatus('syncing')
  try {
    const startStamp = useStore.getState().data.updatedAt
    const { data: row, error } = await supabase
      .from('user_data')
      .select('data')
      .eq('user_id', activeUser)
      .maybeSingle()
    if (error) throw error

    const remote = (row?.data as AppData | undefined) ?? null
    const local = useStore.getState().data
    if (local.updatedAt !== startStamp) return // edited meanwhile; the change will re-trigger

    if (remote && remote.updatedAt > local.updatedAt) {
      useStore.getState().replaceAll(remote)
    } else if (!remote || local.updatedAt > remote.updatedAt) {
      const { error: upErr } = await supabase
        .from('user_data')
        .upsert({ user_id: activeUser, data: local, updated_at: local.updatedAt })
      if (upErr) throw upErr
    }
    setStatus('synced')
  } catch (e) {
    console.error('sync failed', e)
    setStatus(navigator.onLine ? 'error' : 'offline')
  } finally {
    running = false
  }
}

const schedule = () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => void syncNow(), 1500)
}

let wired = false
export function startSync(userId: string) {
  activeUser = userId
  void syncNow()
  if (wired) return
  wired = true
  let last = useStore.getState().data.updatedAt
  useStore.subscribe((s) => {
    if (s.data.updatedAt !== last) {
      last = s.data.updatedAt
      if (activeUser && s.data.updatedAt > 0) schedule()
    }
  })
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow()
  })
}

export function stopSync() {
  activeUser = null
  clearTimeout(debounce)
  setStatus('idle')
}
