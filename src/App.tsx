import { useEffect, useSyncExternalStore } from 'react'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { CalendarCheck, CalendarDays, Dumbbell, Settings, TrendingUp } from 'lucide-react'
import { useStore } from './store'
import { useAuth } from './auth'
import { cloudEnabled } from './supabase'
import { getSyncStatus, onSyncStatus } from './sync'
import { useReminderEngine } from './notify'
import TodayPage from './pages/TodayPage'
import PlanPage from './pages/PlanPage'
import ExercisesPage from './pages/ExercisesPage'
import ProgressPage from './pages/ProgressPage'
import SettingsPage from './pages/SettingsPage'
import SessionPage from './pages/SessionPage'
import ImportPage from './pages/ImportPage'
import LoginPage from './pages/LoginPage'

const NAV = [
  { to: '/', label: 'Today', icon: CalendarCheck },
  { to: '/plan', label: 'Plan', icon: CalendarDays },
  { to: '/exercises', label: 'Exercises', icon: Dumbbell },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const SYNC_LABEL = { idle: '', syncing: 'Syncing…', synced: 'Synced', offline: 'Offline', error: 'Sync error' } as const

export default function App() {
  const theme = useStore((s) => s.data.settings.theme)
  const { ready, session, guest } = useAuth()
  const status = useSyncExternalStore(onSyncStatus, getSyncStatus)
  useReminderEngine()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0e11' : '#f3f4f0')
  }, [theme])

  if (!ready) return <div className="login"><p className="sub">Loading…</p></div>
  if (cloudEnabled && !session && !guest) return <LoginPage />

  return (
    <HashRouter>
      <Shell session={!!session} status={status} />
    </HashRouter>
  )
}

function Shell({ session, status }: { session: boolean; status: keyof typeof SYNC_LABEL }) {
  const focus = useLocation().pathname === '/session'
  if (focus) {
    return (
      <Routes>
        <Route path="/session" element={<SessionPage />} />
      </Routes>
    )
  }
  return (
    <>
      <div className="shell">
        <aside className="sidebar">
          <div className="brand"><span className="brand-mark" aria-hidden>S</span> Setly</div>
          <nav aria-label="Main" style={{ display: 'grid', gap: 4 }}>
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} className="navlink">
                <Icon size={20} /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="sync-note">{session ? SYNC_LABEL[status] : cloudEnabled ? 'This device only' : ''}</div>
        </aside>

        <main className="main">
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/exercises" element={<ExercisesPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <nav className="bottomnav" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icon size={22} /> {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  )
}
