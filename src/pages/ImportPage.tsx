import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronLeft, Copy } from 'lucide-react'
import { useStore } from '../store'
import { buildPrompt } from '../domain/importPrompt'
import { profileLines } from '../domain/profile'
import { mergePlan, parseImport, type ImportSummary, type ParsedPlan } from '../domain/importPlan'
import { weekdayName } from '../domain/dates'
import { GROUP_LABEL, TYPE_LABEL, fmtTarget } from '../format'
import { useT } from '../hooks'

const ORDER = [1, 2, 3, 4, 5, 6, 0]

export default function ImportPage() {
  const data = useStore((s) => s.data)
  const importPlan = useStore((s) => s.importPlan)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const [replaceWeek, setReplaceWeek] = useState(false)
  const [done, setDone] = useState<ImportSummary | null>(null)
  const promptRef = useRef<HTMLTextAreaElement>(null)
  const t = useT()
  const profile = data.settings.profile
  const aboutLines = useMemo(() => profileLines(profile), [profile])
  const [includeProfile, setIncludeProfile] = useState(true)
  const prompt = useMemo(() => buildPrompt(includeProfile ? profile : undefined), [includeProfile, profile])

  const result = useMemo(() => (text.trim() ? parseImport(text) : null), [text])
  const preview = useMemo(() => {
    if (!result?.ok) return null
    const clone = structuredClone(data)
    return mergePlan(clone, result.plan, { replaceWeek })
  }, [result, data, replaceWeek])

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
    } catch {
      promptRef.current?.select()
      document.execCommand('copy')
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (done) {
    return (
      <div className="page">
        <div className="card stack" role="status">
          <h1>{t('Plan imported')}</h1>
          <p>
            {t(done.reusedExercises > 0
              ? 'Added {ex} new {exWord} and {wo} {woWord}, reused {r} you already had.'
              : 'Added {ex} new {exWord} and {wo} {woWord}.', {
              ex: done.addedExercises, exWord: t(done.addedExercises === 1 ? 'exercise' : 'exercises'),
              wo: done.addedWorkouts, woWord: t(done.addedWorkouts === 1 ? 'workout' : 'workouts'), r: done.reusedExercises,
            })}{' '}
            {t(done.weekReplaced ? 'Your weekly schedule was replaced.' : 'Your weekly schedule is unchanged.')}
          </p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <Link className="btn primary" to="/plan">{t('Open plan')}</Link>
            <button className="btn" onClick={() => { setDone(null); setText(''); setReplaceWeek(false) }}>{t('Import another')}</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <Link to="/exercises" className="sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 8 }}>
        <ChevronLeft size={16} /> {t('Exercises')}
      </Link>
      <div className="page-head">
        <div>
          <h1>{t('Import with AI')}</h1>
          <p className="sub">{t('Let a chatbot design your plan, then paste the result here.')}</p>
        </div>
      </div>

      <div className="stack">
        <section className="card stack">
          <h2>{t('1. Copy the prompt')}</h2>
          <p className="sub">
            {t('Paste it into ChatGPT, Claude, Gemini or any chatbot. It will ask you a few questions, then reply with a block of JSON.')}
          </p>
          {aboutLines.length > 0 ? (
            <label className="notice" style={{ display: 'grid', gap: 6, cursor: 'pointer' }}>
              <span className="row" style={{ gap: 10 }}>
                <input type="checkbox" style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} checked={includeProfile} onChange={(e) => setIncludeProfile(e.target.checked)} />
                <b>{t('Include my details in the prompt')}</b>
              </span>
              <span className="sub">
                {t(includeProfile ? 'This will be sent to the chatbot you paste into: ' : 'Not included. Your details: ')}
                {aboutLines.join(' · ')} <Link to="/settings">{t('Edit')}</Link>
              </span>
            </label>
          ) : (
            <p className="sub">{t('Tip: add your age, weight and injuries in Settings and they can be included here, so the plan fits you.')} <Link to="/settings">{t('Open Settings')}</Link></p>
          )}
          <div>
            <button className="btn primary" onClick={() => void copyPrompt()}>
              {copied ? <><Check size={18} /> {t('Copied')}</> : <><Copy size={18} /> {t('Copy prompt')}</>}
            </button>
          </div>
          <details>
            <summary className="sub" style={{ cursor: 'pointer' }}>{t('Show the prompt')}</summary>
            <textarea ref={promptRef} className="code" readOnly value={prompt} rows={12} aria-label={t('Prompt text')} />
          </details>
        </section>

        <section className="card stack">
          <h2>{t('2. Paste the reply')}</h2>
          <textarea
            className="code"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={9}
            placeholder={t("Paste the chatbot's whole reply here. Extra text around the JSON is fine.")}
            aria-label={t('Chatbot reply')}
            spellCheck={false}
          />
          {result && !result.ok && (
            <div className="notice bad" role="alert">
              <b>{t("Can't import this yet")}</b>
              <ul>{result.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </div>
          )}
        </section>

        {result?.ok && preview && (
          <Preview
            plan={result.plan}
            warnings={[...result.warnings, ...preview.warnings]}
            summary={preview}
            replaceWeek={replaceWeek}
            setReplaceWeek={setReplaceWeek}
            onConfirm={() => setDone(importPlan(result.plan, { replaceWeek }))}
          />
        )}
      </div>
    </div>
  )
}

function Preview({ plan, warnings, summary, replaceWeek, setReplaceWeek, onConfirm }: {
  plan: ParsedPlan
  warnings: string[]
  summary: ImportSummary
  replaceWeek: boolean
  setReplaceWeek: (v: boolean) => void
  onConfirm: () => void
}) {
  const data = useStore((s) => s.data)
  const existing = new Set(data.exercises.map((e) => e.name.toLowerCase()))
  const t = useT()
  const currentName = (id: string | null) => data.templates.find((tpl) => tpl.id === id)?.name ?? t('Rest')

  return (
    <section className="card stack">
      <h2>{t('3. Check and add')}</h2>
      <p>
        {t(summary.reusedExercises > 0
          ? '{ex} new {exWord}, {r} already in your library (kept as they are), {wo} {woWord}.'
          : '{ex} new {exWord}, {wo} {woWord}.', {
          ex: summary.addedExercises, exWord: t(summary.addedExercises === 1 ? 'exercise' : 'exercises'),
          wo: summary.addedWorkouts, woWord: t(summary.addedWorkouts === 1 ? 'workout' : 'workouts'), r: summary.reusedExercises,
        })}
      </p>

      {warnings.length > 0 && (
        <div className="notice warn" role="status">
          <b>{t('Heads up')}</b>
          <ul>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </div>
      )}

      <div>
        <h3 className="section-title" style={{ marginTop: 0 }}>{t('Exercises')}</h3>
        {plan.exercises.map((e) => (
          <div key={e.name} className="libitem">
            <div className="grow">
              <b>{e.name}</b> {e.perSide && <span className="tag">{t('each side')}</span>}
              <p className="sub num">
                {t(TYPE_LABEL[e.type])} · {t(GROUP_LABEL[e.group])} · {e.sets.map((n) => fmtTarget(e.type, n)).join(' / ')} · {t('rest {n}s', { n: e.restSec })}
              </p>
            </div>
            <span className="tag">{t(existing.has(e.name.toLowerCase()) ? 'already have' : 'new')}</span>
          </div>
        ))}
      </div>

      {plan.workouts.length > 0 && (
        <div>
          <h3 className="section-title" style={{ marginTop: 0 }}>{t('Workouts')}</h3>
          {plan.workouts.map((w) => (
            <div key={w.name} className="libitem">
              <div className="grow">
                <b>{w.name}</b>
                <p className="sub">{w.exercises.join(', ')}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {plan.week && (
        <div>
          <h3 className="section-title" style={{ marginTop: 0 }}>{t('Weekly schedule')}</h3>
          <table className="weektable">
            <thead><tr><th>{t('Day')}</th><th>{t('Now')}</th><th>{t('Imported')}</th></tr></thead>
            <tbody>
              {ORDER.map((dow) => (
                <tr key={dow}>
                  <td>{t(weekdayName(dow))}</td>
                  <td>{currentName(data.weekly[dow])}</td>
                  <td><b>{plan.week?.[dow] ?? t('Rest')}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          <label className="row" style={{ gap: 10, marginTop: 12 }}>
            <input type="checkbox" style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} checked={replaceWeek} onChange={(e) => setReplaceWeek(e.target.checked)} />
            {t('Also replace my weekly schedule with the imported one')}
          </label>
        </div>
      )}

      <div>
        <button className="btn primary big" onClick={onConfirm} disabled={summary.addedExercises + summary.addedWorkouts === 0 && !summary.weekReplaced}>
          {t('Add to my library')}
        </button>
        <p className="sub" style={{ marginTop: 8 }}>{t('Nothing you already have is changed or deleted.')}</p>
      </div>
    </section>
  )
}
