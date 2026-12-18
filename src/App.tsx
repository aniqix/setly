import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { CalendarCheck, CalendarDays, Dumbbell, Settings, TrendingUp } from 'lucide-react'
import { useStore } from './store'
import { useAuth } from './auth'
import { cloudEnabled } from './supabase'
import { getSyncStatus, onSyncStatus } from './sync'
import { useReminderEngine } from './notify'
import { useT } from './hooks'
import { translate } from './i18n'
import TodayPage from './pages/TodayPage'
import PlanPage from './pages/PlanPage'
import ExercisesPage from './pages/ExercisesPage'
import ProgressPage from './pages/ProgressPage'
import SettingsPage from './pages/SettingsPage'
import SessionPage from './pages/SessionPage'
import ImportPage from './pages/ImportPage'
import LoginPage from './pages/LoginPage'

// Displacement map: neutral grey in the middle, red/blue ramps at the edges, so only the rim bends what's behind it.
const LENS_MAP = 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="64"><defs>` +
  `<linearGradient id="r"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>` +
  `<linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#00f"/></linearGradient>` +
  `<filter id="s"><feGaussianBlur stdDeviation="7"/></filter></defs>` +
  `<rect width="360" height="64" fill="url(#r)"/><rect width="360" height="64" fill="url(#b)" style="mix-blend-mode:screen"/>` +
  `<rect x="18" y="12" width="324" height="40" rx="20" fill="#808080" filter="url(#s)"/></svg>`,
)
// Only Chromium (Chrome, Edge, the Android app's WebView) applies SVG filters in backdrop-filter; others would show nothing.
const REFRACT = /Chrome\//.test(navigator.userAgent)

const NAV = [
  { to: '/', label: 'Today', icon: CalendarCheck },
  { to: '/plan', label: 'Plan', icon: CalendarDays },
  { to: '/exercises', label: 'Exercises', icon: Dumbbell, also: '/import' },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const SYNC_LABEL = { idle: '', syncing: 'Syncing…', synced: 'Synced', offline: 'Offline', error: 'Sync error' } as const

export default function App() {
  const theme = useStore((s) => s.data.settings.theme)
  const lang = useStore((s) => s.data.settings.lang)
  const { ready, session, guest } = useAuth()
  const status = useSyncExternalStore(onSyncStatus, getSyncStatus)
  useReminderEngine()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0e11' : '#f3f4f0')
  }, [theme])
  useEffect(() => { document.documentElement.lang = lang ?? 'en' }, [lang])

  if (!ready) return <div className="login"><p className="sub">{translate(lang, 'Loading…')}</p></div>
  if (cloudEnabled && !session && !guest) return <LoginPage />

  return (
    <HashRouter>
      <Shell session={!!session} status={status} />
    </HashRouter>
  )
}

function Shell({ session, status }: { session: boolean; status: keyof typeof SYNC_LABEL }) {
  const { pathname } = useLocation()
  const focus = pathname === '/session'
  const tab = NAV.findIndex((n) => n.to === pathname || n.also === pathname)
  // Which way the droplet travels, so its leading edge can stretch ahead (see .bottomnav[data-dir]).
  const [moved, setMoved] = useState({ tab, dir: '' })
  if (moved.tab !== tab) setMoved({ tab, dir: tab > moved.tab ? 'right' : 'left' })
  const t = useT()
  const navRef = useRef<HTMLElement>(null)
  const [navSize, setNavSize] = useState({ w: 360, h: 64 })
  useEffect(() => {
    const el = navRef.current
    if (!REFRACT || !el) return
    const ro = new ResizeObserver(([e]) => setNavSize({ w: Math.round(e.borderBoxSize[0].inlineSize), h: Math.round(e.borderBoxSize[0].blockSize) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [focus])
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
          <nav aria-label={t('Main')} style={{ display: 'grid', gap: 4 }}>
            {NAV.map(({ to, label, icon: Icon }, i) => (
              <NavLink key={to} to={to} end={to === '/'} className={`navlink${i === tab ? ' on' : ''}`}>
                <Icon size={20} /> {t(label)}
              </NavLink>
            ))}
          </nav>
          <div className="sync-note">{t(session ? SYNC_LABEL[status] : cloudEnabled ? 'This device only' : '')}</div>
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

        {REFRACT && (
          <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
            {/* backdrop-filter ignores % sizes here, so the map is sized to the bar in pixels */}
            <filter id="liquid-glass" filterUnits="userSpaceOnUse" x="0" y="0" width={navSize.w} height={navSize.h} colorInterpolationFilters="sRGB">
              <feImage href={LENS_MAP} x="0" y="0" width={navSize.w} height={navSize.h} preserveAspectRatio="none" result="map" />
              <feDisplacementMap in="SourceGraphic" in2="map" scale="-60" xChannelSelector="R" yChannelSelector="B" />
            </filter>
          </svg>
        )}
        <nav
          ref={navRef} className={`bottomnav${REFRACT ? ' refract' : ''}`} aria-label={t('Main')}
          data-dir={moved.dir || undefined} style={{ '--i': tab, '--n': NAV.length } as CSSProperties}
        >
          {/* one droplet for the selected tab, so it can slide from tab to tab */}
          {tab >= 0 && <span className="pill" aria-hidden />}
          {NAV.map(({ to, label, icon: Icon }, i) => (
            <NavLink key={to} to={to} end={to === '/'} className={i === tab ? 'on' : undefined}>
              <Icon size={22} /> {t(label)}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  )
}
