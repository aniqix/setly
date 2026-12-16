import { useSyncExternalStore } from 'react'
import { Download, LogOut, RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import { useAuth } from '../auth'
import { cloudEnabled } from '../supabase'
import { RemindersCard } from '../components/RemindersCard'
import { ProfileCard } from '../components/ProfileCard'
import { getSyncStatus, onSyncStatus, syncNow } from '../sync'

const STATUS_TEXT = {
  idle: 'Not syncing', syncing: 'Syncing…', synced: 'Up to date', offline: 'Offline, will sync later', error: 'Sync failed, will retry',
} as const

export default function SettingsPage() {
  const data = useStore((s) => s.data)
  const update = useStore((s) => s.updateSettings)
  const reset = useStore((s) => s.resetToStarter)
  const { session, guest, signOut } = useAuth()
  const status = useSyncExternalStore(onSyncStatus, getSyncStatus)

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `setly-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page">
      <div className="page-head"><h1>Settings</h1></div>
      <div className="stack">
        <section className="card stack">
          <h2>Account</h2>
          {session ? (
            <>
              <p className="sub">Signed in as <b style={{ color: 'var(--text)' }}>{session.user.email}</b></p>
              <p className="sub">{STATUS_TEXT[status]}</p>
              <div className="row">
                <button className="btn" onClick={() => void syncNow()}>Sync now</button>
                <button className="btn danger" onClick={() => void signOut()}><LogOut size={16} /> Sign out</button>
              </div>
            </>
          ) : cloudEnabled && guest ? (
            <>
              <p className="sub">You are using Setly on this device only. Sign in to back up and use it on your phone.</p>
              <button className="btn primary" onClick={() => void signOut()}>Sign in or create account</button>
            </>
          ) : (
            <p className="sub">Cloud sync is not set up, so your data is stored on this device only. See the README to connect Supabase.</p>
          )}
        </section>

        <ProfileCard />

        <RemindersCard />

        <section className="card stack">
          <h2>Appearance and units</h2>
          <div className="field">Theme
            <div className="seg" role="group" aria-label="Theme">
              {(['dark', 'light'] as const).map((t) => (
                <button key={t} aria-pressed={data.settings.theme === t} onClick={() => update({ theme: t })}>{t === 'dark' ? 'Dark' : 'Light'}</button>
              ))}
            </div>
          </div>
          <div className="field">Weight unit
            <div className="seg" role="group" aria-label="Weight unit">
              {(['kg', 'lb'] as const).map((u) => (
                <button key={u} aria-pressed={data.settings.unit === u} onClick={() => update({ unit: u })}>{u}</button>
              ))}
            </div>
          </div>
        </section>

        <section className="card stack">
          <h2>Data</h2>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn" onClick={exportJson}><Download size={16} /> Export backup</button>
            <button className="btn danger" onClick={() => {
              if (confirm('Reset exercises, workouts and your weekly plan to the starter set? Your history is cleared too.')) reset()
            }}><RotateCcw size={16} /> Reset to starter plan</button>
          </div>
        </section>
      </div>
    </div>
  )
}
