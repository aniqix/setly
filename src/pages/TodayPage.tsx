import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { hasProfileData } from '../domain/profile'
import { Check, ChevronLeft, ChevronRight, Flame, Play } from 'lucide-react'
import { useStore } from '../store'
import { useLang, useT, useToday } from '../hooks'
import { dateLocale } from '../i18n'
import { addDays, describeDay, dowOf, shortDate, EDIT_WINDOW_DAYS } from '../domain/dates'
import { exerciseById, plannedItems, templateFor } from '../domain/plan'
import { computeStats, percent, progressOf } from '../domain/scoring'
import { fmtTarget, fmtWeight } from '../format'
import { buzz } from '../sound'
import { ProgressBar } from '../components/ProgressBar'
import { HowToLink } from '../components/HowToLink'
import { Roll } from '../components/Roll'
import { Burst } from '../components/Burst'

export default function TodayPage() {
  const data = useStore((s) => s.data)
  const toggleSet = useStore((s) => s.toggleSet)
  const toggleExercise = useStore((s) => s.toggleExercise)
  const setOverride = useStore((s) => s.setOverride)
  const updateSettings = useStore((s) => s.updateSettings)
  const today = useToday()
  const nav = useNavigate()
  const [back, setBack] = useState(0)
  const t = useT()
  const lang = useLang()
  const date = addDays(today, -back)

  const items = plannedItems(data, date)
  const log = data.logs[date]
  const progress = progressOf(items, log)
  const stats = useMemo(() => computeStats(data, today), [data, today])
  const result = stats.days.find((d) => d.date === date)
  const tpl = templateFor(data, date)
  const plannedId = data.weekly[dowOf(date)]
  const overridden = date in data.overrides
  const pct = percent(progress.ratio)
  const isRest = items.length === 0
  const defaultName = data.templates.find((t) => t.id === plannedId)?.name ?? t('Rest day')

  // Celebrate only the tap that finishes the day, not opening a day that is already finished.
  const [bursts, setBursts] = useState(0)
  const seen = useRef({ date, done: progress.done })
  useEffect(() => {
    const was = seen.current
    seen.current = { date, done: progress.done }
    if (was.date === date && was.done < progress.done && progress.done === progress.total) {
      setBursts((n) => n + 1)
      buzz([30, 60, 50])
    }
  }, [date, progress.done, progress.total])

  const tick = (exerciseId: string, i: number, wasDone: boolean) => {
    if (!wasDone) buzz(10)
    toggleSet(date, exerciseId, i)
  }

  const selectValue = overridden ? (data.overrides[date] ?? '__rest') : '__default'
  const onSelect = (v: string) => setOverride(date, v === '__default' ? undefined : v === '__rest' ? null : v)

  return (
    <div className="page">
      <div className="datenav">
        <button className="iconbtn" aria-label={t('Previous day')} disabled={back >= EDIT_WINDOW_DAYS} onClick={() => setBack(back + 1)}>
          <ChevronLeft size={20} />
        </button>
        <div className="label" key={date}>
          <b>{t(describeDay(date, today))}</b>
          <span className="sub">{shortDate(date, dateLocale(lang))}</span>
        </div>
        <button className="iconbtn" aria-label={t('Next day')} disabled={back === 0} onClick={() => setBack(back - 1)}>
          <ChevronRight size={20} />
        </button>
      </div>

      {back === 0 && !hasProfileData(data.settings.profile) && !data.settings.profile?.bannerDismissed && (
        <div className="card nudge row">
          <p className="grow">
            <b>{t('Get plans that fit you.')}</b> {t('Add your age, weight or any injuries so an AI can suggest the right exercises. All optional.')}
          </p>
          <Link className="btn small primary" to="/settings">{t('Add details')}</Link>
          <button className="btn small ghost" onClick={() => updateSettings({ profile: { ...data.settings.profile, bannerDismissed: true } })}>{t('Not now')}</button>
        </div>
      )}

      <div className="today-grid">
        <div className="today-summary stack">
          <section className="card" aria-label={t('Day progress')}>
            <div className="row between">
              <h1 className="sub" style={{ fontWeight: 600 }}>{tpl ? t('{name} day', { name: tpl.name }) : t('Rest day')}</h1>
              <span className="sub num">{t('{done}/{total} sets', { done: progress.done, total: progress.total })}</span>
            </div>
            <div className="pct num" style={{ marginTop: 10 }}>
              <span className="burst-anchor"><Roll value={pct} />{bursts > 0 && <Burst key={bursts} />}</span><small>%</small>
            </div>
            <ProgressBar ratio={progress.ratio} label={t('Workout progress')} />
            <div className="stats3">
              <div className="stat"><b className="num">+<Roll value={result?.earned ?? 0} /></b><span>{t('points')}</span></div>
              <div className={`stat ${stats.streak > 0 ? 'streak-on' : ''}`}>
                <b className="num"><Flame size={16} style={{ verticalAlign: -2 }} /> <Roll value={stats.streak} /></b><span>{t('day streak')}</span>
              </div>
              <div className="stat"><b className="num"><Roll value={stats.total} /></b><span>{t('total')}</span></div>
            </div>
            {back === 0 && !isRest && progress.done < progress.total && (
              <button className="btn primary big" style={{ width: '100%', marginTop: 14 }} onClick={() => nav('/session')}>
                <Play size={20} /> {t(progress.done > 0 ? 'Resume workout' : 'Start workout')}
              </button>
            )}
          </section>

          <label className="field card">
            {t('Workout for this day')}
            <select value={selectValue} onChange={(e) => onSelect(e.target.value)}>
              <option value="__default">{t('Planned: {name}', { name: defaultName })}</option>
              <option value="__rest">{t('Rest day')}</option>
              {data.templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>
        </div>

        <div>
          {isRest ? (
            <div className="card empty">
              <h2 style={{ color: 'var(--text)', marginBottom: 6 }}>{t('Rest day')}</h2>
              <p>{t('Recovery counts too, and it never breaks your streak. Feeling strong? Pick a workout above.')}</p>
            </div>
          ) : (
            <ul className="exlist">
              {items.map((item, idx) => {
                const ex = exerciseById(data, item.exerciseId)
                const flags = log?.done[item.exerciseId] ?? []
                const doneCount = item.sets.filter((_, i) => flags[i]).length
                const complete = doneCount === item.sets.length
                const type = ex?.type ?? 'reps'
                return (
                  <li key={item.exerciseId} className={`ex ${complete ? 'done' : ''}`} style={{ '--d': idx } as CSSProperties}>
                    <button
                      className="check"
                      aria-pressed={complete}
                      aria-label={t(complete ? '{name}: mark all sets not done' : '{name}: mark all sets done', { name: ex?.name ?? t('Exercise') })}
                      onClick={() => { if (!complete) buzz(10); toggleExercise(date, item.exerciseId) }}
                    >
                      {complete && <Check size={20} strokeWidth={3} />}
                    </button>
                    <div className="grow">
                      <div className="ex-name">
                        {ex?.name ?? t('Removed exercise')}
                        {ex?.perSide && <span className="tag">{t('each side')}</span>}
                        {ex && <HowToLink name={ex.name} />}
                      </div>
                      <div className="ex-meta">
                        {t(item.sets.length === 1 ? '{n} set' : '{n} sets', { n: item.sets.length })}
                        {ex?.weightKg ? ` · ${fmtWeight(ex.weightKg, data.settings.unit)}` : ''}
                        {' · '}{t('{done}/{total} done', { done: doneCount, total: item.sets.length })}
                      </div>
                      <div className="chips">
                        {item.sets.map((target, i) => (
                          <button
                            key={i}
                            className="chip num"
                            aria-pressed={!!flags[i]}
                            aria-label={t(type === 'timed' ? 'Set {n}, {target}' : 'Set {n}, {target} reps', { n: i + 1, target: fmtTarget(type, target) })}
                            onClick={() => tick(item.exerciseId, i, !!flags[i])}
                          >
                            {fmtTarget(type, target)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
