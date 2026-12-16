import { useSyncExternalStore } from 'react'
import { Download, LogOut, RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import { useAuth } from '../auth'
import { useT } from '../hooks'
import { cloudEnabled } from '../supabase'
import { RemindersCard } from '../components/RemindersCard'
import { ProfileCard } from '../components/ProfileCard'
import { getSyncStatus, onSyncStatus, syncNow } from '../sync'

const STATUS_TEXT = {
  idle: 'Not syncing', syncing: 'Syncing…', synced: 'Up to date', offline: 'Offline, will sync later', error: 'Sync failed, will retry',
} as const

// Each language is named in its own script, so it can be found whichever one is showing.
const LANGS = [{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }] as const

export default function SettingsPage() {
  const data = useStore((s) => s.data)
  const update = useStore((s) => s.updateSettings)
  const reset = useStore((s) => s.resetToStarter)
  const { session, guest, signOut } = useAuth()
  const status = useSyncExternalStore(onSyncStatus, getSyncStatus)
  const t = useT()
  const lang = data.settings.lang ?? 'en'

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
      <div className="page-head"><h1>{t('Settings')}</h1></div>
      <div className="stack">
        <section className="card stack">
          <h2>{t('Appearance, language and units')}</h2>
          <div className="field">{t('Language')}
            <div className="seg" role="group" aria-label={t('Language')}>
              {LANGS.map((l) => (
                <button key={l.value} lang={l.value} aria-pressed={lang === l.value} onClick={() => update({ lang: l.value })}>{l.label}</button>
              ))}
            </div>
          </div>
          <div className="field">{t('Theme')}
            <div className="seg" role="group" aria-label={t('Theme')}>
              {(['dark', 'light'] as const).map((th) => (
                <button key={th} aria-pressed={data.settings.theme === th} onClick={() => update({ theme: th })}>{t(th === 'dark' ? 'Dark' : 'Light')}</button>
              ))}
            </div>
          </div>
          <div className="field">{t('Weight unit')}
            <div className="seg" role="group" aria-label={t('Weight unit')}>
              {(['kg', 'lb'] as const).map((u) => (
                <button key={u} aria-pressed={data.settings.unit === u} onClick={() => update({ unit: u })}>{u}</button>
              ))}
            </div>
          </div>
        </section>

        <section className="card stack">
          <h2>{t('Account')}</h2>
          {session ? (
            <>
              <p className="sub">{t('Signed in as')} <b style={{ color: 'var(--text)' }}>{session.user.email}</b></p>
              <p className="sub">{t(STATUS_TEXT[status])}</p>
              <div className="row">
                <button className="btn" onClick={() => void syncNow()}>{t('Sync now')}</button>
                <button className="btn danger" onClick={() => void signOut()}><LogOut size={16} /> {t('Sign out')}</button>
              </div>
            </>
          ) : cloudEnabled && guest ? (
            <>
              <p className="sub">{t('You are using Setly on this device only. Sign in to back up and use it on your phone.')}</p>
              <button className="btn primary" onClick={() => void signOut()}>{t('Sign in or create account')}</button>
            </>
          ) : (
            <p className="sub">{t('Cloud sync is not set up, so your data is stored on this device only. See the README to connect Supabase.')}</p>
          )}
        </section>

        <ProfileCard />

        <RemindersCard />

        <section className="card stack">
          <h2>{t('Data')}</h2>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn" onClick={exportJson}><Download size={16} /> {t('Export backup')}</button>
            <button className="btn danger" onClick={() => {
              if (confirm(t('Reset exercises, workouts and your weekly plan to the starter set? Your history is cleared too.'))) reset()
            }}><RotateCcw size={16} /> {t('Reset to starter plan')}</button>
          </div>
        </section>
      </div>
    </div>
  )
}
