import { useMemo, type CSSProperties } from 'react'
import { useStore } from '../store'
import { useLang, useT, useToday } from '../hooks'
import { dateLocale } from '../i18n'
import { computeStats, percent } from '../domain/scoring'
import { addDays, dowOf, shortDate } from '../domain/dates'

const INITIAL = { en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'], bn: ['র', 'সো', 'ম', 'বু', 'বৃ', 'শু', 'শ'] }

export default function ProgressPage() {
  const data = useStore((s) => s.data)
  const today = useToday()
  const t = useT()
  const lang = useLang()
  const stats = useMemo(() => computeStats(data, today), [data, today])
  // Always 14 columns; days before you started stay empty, so a new chart doesn't look broken.
  const byDate = new Map(stats.days.map((d) => [d.date, d]))
  const last = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
  const week = stats.days.slice(-7).filter((d) => d.hasPlan)
  const weekDone = week.length ? percent(week.reduce((n, d) => n + d.progress.ratio, 0) / week.length) : 0

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('Progress')}</h1>
          <p className="sub">{t('Points go up when you train and down when you skip a planned day.')}</p>
        </div>
      </div>

      <div className="tiles">
        <div className="card tile"><b className="num">{stats.total}</b><span>{t('total points')}</span></div>
        <div className="card tile"><b className="num">{stats.streak}</b><span>{t('current streak')}</span></div>
        <div className="card tile"><b className="num">{stats.best}</b><span>{t('best streak')}</span></div>
        <div className="card tile"><b className="num">{weekDone}%</b><span>{t('last 7 days, avg')}</span></div>
      </div>

      <h2 className="section-title">{t('Last 14 days')}</h2>
      <section className="card">
        <div className="history" role="img" aria-label={t('Daily completion for the last 14 days')}>
          {last.map((date, i) => {
            const d = byDate.get(date)
            const label = shortDate(date, dateLocale(lang))
            return d ? (
              <div className="hcol" key={date} title={`${label}: ${d.hasPlan ? percent(d.progress.ratio) + '%' : t('rest')}`}>
                <div
                  className={`hbar ${d.counted ? 'counted' : d.hasPlan && d.date !== today ? 'partial' : ''}`}
                  style={{ height: d.hasPlan ? `${Math.max(4, d.progress.ratio * 100)}%` : '4px', opacity: d.hasPlan ? 1 : 0.5, '--d': i } as CSSProperties}
                />
                <small>{INITIAL[lang][dowOf(date)]}</small>
              </div>
            ) : (
              <div className="hcol before" key={date} title={label}><small>{INITIAL[lang][dowOf(date)]}</small></div>
            )
          })}
        </div>
        <p className="sub" style={{ marginTop: 12 }}>
          {t('Green: 50% or more of sets, so your streak lives. Red: below 50% on a past day. Grey: rest or today so far.')}
        </p>
      </section>

      <h2 className="section-title">{t('How scoring works')}</h2>
      <section className="card sub">
        {t('10 points per set, +50 for finishing the whole day. Your streak adds up to +100% on top. A planned day under 50% resets the streak and costs 20 points, and your total never drops below zero. Rest days never break a streak.')}
      </section>
    </div>
  )
}
