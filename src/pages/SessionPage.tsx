import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import { useStore } from '../store'
import { dayKey } from '../domain/dates'
import { plannedItems } from '../domain/plan'
import { computeStats, percent, progressOf } from '../domain/scoring'
import { buildSteps, type SessionStep } from '../domain/session'
import { fmtTarget, fmtWeight } from '../format'
import { beep, bell, buzz, unlockAudio } from '../sound'
import { ProgressBar } from '../components/ProgressBar'
import { HowToLink } from '../components/HowToLink'
import { Burst } from '../components/Burst'
import { useT } from '../hooks'
import type { Vars } from '../i18n'

type T = (s: string, vars?: Vars) => string
const sideLabel = (t: T, side: 'left' | 'right') => t(side === 'left' ? 'left side' : 'right side')

type Phase = 'ready' | 'getready' | 'running' | 'rest' | 'done'

const GET_READY_SEC = 3
const REST_EXTEND_SEC = 15

/** Keep the screen on while exercising; re-acquire after the tab is hidden and shown again. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const acquire = async () => {
      try {
        const l = await navigator.wakeLock?.request('screen')
        if (cancelled) void l?.release()
        else lock = l ?? null
      } catch {
        /* denied or unsupported */
      }
    }
    void acquire()
    const onVisible = () => document.visibilityState === 'visible' && void acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void lock?.release()
    }
  }, [])
}

/**
 * Wall-clock countdown, so a throttled background tab cannot make it drift.
 * Mount it fresh for each phase (give it a key).
 */
function useCountdown(seconds: number, onDone: () => void, onTick?: (secLeft: number) => void) {
  const [endAt, setEndAt] = useState(() => Date.now() + seconds * 1000)
  const [total, setTotal] = useState(seconds)
  const [pausedLeft, setPausedLeft] = useState<number | null>(null)
  const [, force] = useState(0)
  const doneRef = useRef(onDone)
  const tickRef = useRef(onTick)
  doneRef.current = onDone
  tickRef.current = onTick
  const lastSec = useRef(-1)

  useEffect(() => {
    if (pausedLeft !== null) return
    const id = setInterval(() => {
      const left = endAt - Date.now()
      if (left <= 0) {
        clearInterval(id)
        doneRef.current()
        return
      }
      const sec = Math.ceil(left / 1000)
      if (sec !== lastSec.current) {
        lastSec.current = sec
        tickRef.current?.(sec)
      }
      force((n) => n + 1)
    }, 200)
    return () => clearInterval(id)
  }, [endAt, pausedLeft])

  const leftMs = pausedLeft ?? Math.max(0, endAt - Date.now())
  return {
    secLeft: Math.ceil(leftMs / 1000),
    fraction: total > 0 ? Math.min(1, leftMs / (total * 1000)) : 0,
    paused: pausedLeft !== null,
    pause: () => setPausedLeft(Math.max(0, endAt - Date.now())),
    resume: () => {
      if (pausedLeft === null) return
      setEndAt(Date.now() + pausedLeft)
      setPausedLeft(null)
    },
    add: (sec: number) => {
      setTotal((t) => t + sec)
      if (pausedLeft !== null) setPausedLeft(pausedLeft + sec * 1000)
      else setEndAt((e) => e + sec * 1000)
    },
  }
}

function Ring({ fraction, children }: { fraction: number; children: React.ReactNode }) {
  const r = 108
  const c = 2 * Math.PI * r
  return (
    <div className="ring">
      <svg viewBox="0 0 240 240" aria-hidden>
        <circle cx="120" cy="120" r={r} className="ring-track" />
        <circle
          cx="120" cy="120" r={r} className="ring-fill"
          strokeDasharray={c} strokeDashoffset={c * (1 - fraction)}
          transform="rotate(-90 120 120)"
        />
      </svg>
      <div className="ring-body">{children}</div>
    </div>
  )
}

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

/** The clock; in the last three seconds each number lands with a small pop, in time with the beeps. */
const FinalSeconds = ({ secLeft }: { secLeft: number }) => {
  const last = secLeft <= 3
  return <div key={last ? secLeft : 'clock'} className={`ring-num num${last ? ' tick' : ''}`}>{clock(secLeft)}</div>
}

function describe(step: SessionStep, t: T) {
  const amount = step.type === 'timed' ? fmtTarget('timed', step.target) : t('{n} reps', { n: step.target })
  return [step.name, t('set {n}', { n: step.setIndex + 1 }), step.side && sideLabel(t, step.side), amount].filter(Boolean).join(' · ')
}

export default function SessionPage() {
  const nav = useNavigate()
  const unit = useStore((s) => s.data.settings.unit)
  const soundOn = useStore((s) => s.data.settings.sound !== false)
  const updateSettings = useStore((s) => s.updateSettings)
  const setSetDone = useStore((s) => s.setSetDone)
  const t = useT()

  const [date] = useState(() => dayKey())
  const [steps] = useState(() => buildSteps(useStore.getState().data, date))
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<Phase>(steps.length ? 'ready' : 'done')
  useWakeLock()

  const step = steps[i]
  const next = steps[i + 1]
  const cue = (kind: 'bell' | 'beep') => {
    if (soundOn) (kind === 'bell' ? bell : beep)()
  }

  const advance = () => {
    setI((n) => n + 1)
    setPhase('ready')
  }

  const finishStep = () => {
    if (step.completesSet) setSetDone(date, step.exerciseId, step.setIndex, true)
    if (!next) return setPhase('done')
    setPhase(step.restAfterSec > 0 ? 'rest' : 'ready')
    if (step.restAfterSec <= 0) setI((n) => n + 1)
  }

  const skipStep = () => (next ? advance() : setPhase('done'))

  return (
    <div className="session">
      <header className="session-head">
        <button className="iconbtn" aria-label={t('Leave workout')} onClick={() => nav('/')}><X size={20} /></button>
        <div className="grow">
          <div className="sub num">
            {phase === 'done' ? t('Finished') : t('Step {n} of {total}', { n: Math.min(i + 1, steps.length), total: steps.length })}
          </div>
          {/* steps finished so far: during a rest the step just done already counts */}
          <ProgressBar ratio={steps.length ? (phase === 'done' ? 1 : (i + (phase === 'rest' ? 1 : 0)) / steps.length) : 1} label={t('Session progress')} />
        </div>
        <button
          className="iconbtn"
          aria-label={t(soundOn ? 'Mute sounds' : 'Unmute sounds')}
          aria-pressed={!soundOn}
          onClick={() => {
            unlockAudio()
            updateSettings({ sound: !soundOn })
          }}
        >
          {soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </header>

      <main className="session-main" aria-live="polite">
        {/* keyed so each new step or phase slides in */}
        <div className="session-step" key={`${phase}-${i}`}>
          {phase === 'done' && <Summary date={date} onClose={() => nav('/')} />}

          {phase === 'ready' && step && (
            <>
              <div className="session-kicker">
                {t('Set {n} of {total}', { n: step.setIndex + 1, total: step.setCount })}
                {step.side && <span className="tag side">{sideLabel(t, step.side)}</span>}
              </div>
              <h1 className="session-name">{step.name}</h1>
              <HowToLink name={step.name} className="big" />
              <div className="session-target num">
                {step.type === 'timed' ? fmtTarget('timed', step.target) : step.target}
                {step.type !== 'timed' && <small> {t('reps')}</small>}
              </div>
              {step.weightKg ? <p className="sub">{t('with {weight}', { weight: fmtWeight(step.weightKg, unit) })}</p> : null}

              <div className="session-actions">
                {step.type === 'timed' ? (
                  <button className="btn primary big" onClick={() => { unlockAudio(); setPhase('getready') }}>
                    <Play size={22} /> {t('Start timer')}
                  </button>
                ) : (
                  <button className="btn primary big" onClick={() => { unlockAudio(); finishStep() }}>{t('Done')}</button>
                )}
                <button className="btn ghost" onClick={skipStep}>{t(step.side ? 'Skip this side' : 'Skip this set')}</button>
              </div>
              {next && <p className="sub session-next">{t('Next: {step}', { step: describe(next, t) })}</p>}
            </>
          )}

          {phase === 'getready' && step && (
            <CountdownPhase key={`g-${i}`} seconds={GET_READY_SEC} onDone={() => setPhase('running')} onTick={() => cue('beep')} label={t('Get ready')}>
              {({ secLeft }) => <div key={secLeft} className="ring-num num tick">{secLeft}</div>}
            </CountdownPhase>
          )}

          {phase === 'running' && step && (
            <CountdownPhase
              key={`r-${i}`} seconds={step.target} label={step.side ? `${step.name} · ${sideLabel(t, step.side)}` : step.name}
              onTick={(s) => s <= 3 && cue('beep')}
              onDone={() => { cue('bell'); buzz([300, 120, 300]); finishStep() }}
              controls={({ paused, pause, resume }) => (
                <div className="session-actions">
                  <button className="btn big" onClick={paused ? resume : pause}>
                    {paused ? <><Play size={20} /> {t('Resume')}</> : <><Pause size={20} /> {t('Pause')}</>}
                  </button>
                  <button className="btn ghost" onClick={() => finishStep()}>{t('Finish early')}</button>
                </div>
              )}
            >
              {({ secLeft }) => <FinalSeconds secLeft={secLeft} />}
            </CountdownPhase>
          )}

          {phase === 'rest' && step && next && (
            <CountdownPhase
              key={`rest-${i}`} seconds={step.restAfterSec}
              label={t(step.side === 'left' ? 'Switch sides' : 'Rest')}
              onTick={(s) => s <= 3 && cue('beep')}
              onDone={() => { cue('bell'); buzz(200); advance() }}
              controls={({ add }) => (
                <div className="session-actions">
                  <button className="btn big" onClick={() => add(REST_EXTEND_SEC)}>+{REST_EXTEND_SEC}s</button>
                  <button className="btn ghost" onClick={advance}>{t('Skip rest')}</button>
                </div>
              )}
            >
              {({ secLeft }) => <FinalSeconds secLeft={secLeft} />}
            </CountdownPhase>
          )}
          {phase === 'rest' && step && next && <p className="sub session-next">{t('Up next: {step}', { step: describe(next, t) })}</p>}
        </div>
      </main>
    </div>
  )
}

interface CountdownApi {
  secLeft: number
  paused: boolean
  pause: () => void
  resume: () => void
  add: (sec: number) => void
}

function CountdownPhase({ seconds, label, onDone, onTick, controls, children }: {
  seconds: number
  label: string
  onDone: () => void
  onTick?: (secLeft: number) => void
  controls?: (api: CountdownApi) => React.ReactNode
  children: (api: CountdownApi) => React.ReactNode
}) {
  const t = useCountdown(seconds, onDone, onTick)
  return (
    <>
      <div className="session-kicker">{label}</div>
      <Ring fraction={t.fraction}>{children(t)}</Ring>
      {controls?.(t)}
    </>
  )
}

function Summary({ date, onClose }: { date: string; onClose: () => void }) {
  const data = useStore((s) => s.data)
  const progress = progressOf(plannedItems(data, date), data.logs[date])
  const stats = computeStats(data, date)
  const pct = percent(progress.ratio)
  const t = useT()
  return (
    <>
      <div className="session-kicker">{t(pct === 100 ? 'Workout complete' : 'Session ended')}</div>
      <div className="session-target num"><span className="burst-anchor">{pct}{pct === 100 && <Burst />}</span><small>%</small></div>
      <p className="sub">{t('{done} of {total} sets done today', { done: progress.done, total: progress.total })}</p>
      <div className="stats3" style={{ width: '100%', maxWidth: 360 }}>
        <div className="stat"><b className="num">+{stats.today?.earned ?? 0}</b><span>{t('points today')}</span></div>
        <div className="stat"><b className="num">{stats.streak}</b><span>{t('day streak')}</span></div>
        <div className="stat"><b className="num">{stats.total}</b><span>{t('total')}</span></div>
      </div>
      <div className="session-actions"><button className="btn primary big" onClick={onClose}>{t('Back to today')}</button></div>
    </>
  )
}
