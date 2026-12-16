import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronLeft, Copy } from 'lucide-react'
import { useStore } from '../store'
import { buildPrompt } from '../domain/importPrompt'
import { profileLines } from '../domain/profile'
import { mergePlan, parseImport, type ImportSummary, type ParsedPlan } from '../domain/importPlan'
import { weekdayName } from '../domain/dates'
import { GROUP_LABEL, TYPE_LABEL, fmtTarget } from '../format'

const ORDER = [1, 2, 3, 4, 5, 6, 0]

export default function ImportPage() {
  const data = useStore((s) => s.data)
  const importPlan = useStore((s) => s.importPlan)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const [replaceWeek, setReplaceWeek] = useState(false)
  const [done, setDone] = useState<ImportSummary | null>(null)
  const promptRef = useRef<HTMLTextAreaElement>(null)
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
          <h1>Plan imported</h1>
          <p>
            Added {done.addedExercises} new {done.addedExercises === 1 ? 'exercise' : 'exercises'} and {done.addedWorkouts}{' '}
            {done.addedWorkouts === 1 ? 'workout' : 'workouts'}
            {done.reusedExercises > 0 && `, reused ${done.reusedExercises} you already had`}.{' '}
            {done.weekReplaced ? 'Your weekly schedule was replaced.' : 'Your weekly schedule is unchanged.'}
          </p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <Link className="btn primary" to="/plan">Open plan</Link>
            <button className="btn" onClick={() => { setDone(null); setText(''); setReplaceWeek(false) }}>Import another</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <Link to="/exercises" className="sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 8 }}>
        <ChevronLeft size={16} /> Exercises
      </Link>
      <div className="page-head">
        <div>
          <h1>Import with AI</h1>
          <p className="sub">Let a chatbot design your plan, then paste the result here.</p>
        </div>
      </div>

      <div className="stack">
        <section className="card stack">
          <h2>1. Copy the prompt</h2>
          <p className="sub">
            Paste it into ChatGPT, Claude, Gemini or any chatbot. It will ask you a few questions, then reply with a block of JSON.
          </p>
          {aboutLines.length > 0 ? (
            <label className="notice" style={{ display: 'grid', gap: 6, cursor: 'pointer' }}>
              <span className="row" style={{ gap: 10 }}>
                <input type="checkbox" style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} checked={includeProfile} onChange={(e) => setIncludeProfile(e.target.checked)} />
                <b>Include my details in the prompt</b>
              </span>
              <span className="sub">
                {includeProfile ? 'This will be sent to the chatbot you paste into: ' : 'Not included. Your details: '}
                {aboutLines.join(' · ')} <Link to="/settings">Edit</Link>
              </span>
            </label>
          ) : (
            <p className="sub">Tip: add your age, weight and injuries in <Link to="/settings">Settings</Link> and they can be included here, so the plan fits you.</p>
          )}
          <div>
            <button className="btn primary" onClick={() => void copyPrompt()}>
              {copied ? <><Check size={18} /> Copied</> : <><Copy size={18} /> Copy prompt</>}
            </button>
          </div>
          <details>
            <summary className="sub" style={{ cursor: 'pointer' }}>Show the prompt</summary>
            <textarea ref={promptRef} className="code" readOnly value={prompt} rows={12} aria-label="Prompt text" />
          </details>
        </section>

        <section className="card stack">
          <h2>2. Paste the reply</h2>
          <textarea
            className="code"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={9}
            placeholder="Paste the chatbot's whole reply here. Extra text around the JSON is fine."
            aria-label="Chatbot reply"
            spellCheck={false}
          />
          {result && !result.ok && (
            <div className="notice bad" role="alert">
              <b>Can't import this yet</b>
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
  const currentName = (id: string | null) => data.templates.find((t) => t.id === id)?.name ?? 'Rest'

  return (
    <section className="card stack">
      <h2>3. Check and add</h2>
      <p>
        <b>{summary.addedExercises}</b> new {summary.addedExercises === 1 ? 'exercise' : 'exercises'}
        {summary.reusedExercises > 0 && <>, {summary.reusedExercises} already in your library (kept as they are)</>},{' '}
        <b>{summary.addedWorkouts}</b> {summary.addedWorkouts === 1 ? 'workout' : 'workouts'}.
      </p>

      {warnings.length > 0 && (
        <div className="notice warn" role="status">
          <b>Heads up</b>
          <ul>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </div>
      )}

      <div>
        <h3 className="section-title" style={{ marginTop: 0 }}>Exercises</h3>
        {plan.exercises.map((e) => (
          <div key={e.name} className="libitem">
            <div className="grow">
              <b>{e.name}</b> {e.perSide && <span className="tag">each side</span>}
              <p className="sub num">
                {TYPE_LABEL[e.type]} · {GROUP_LABEL[e.group]} · {e.sets.map((n) => fmtTarget(e.type, n)).join(' / ')} · rest {e.restSec}s
              </p>
            </div>
            <span className="tag">{existing.has(e.name.toLowerCase()) ? 'already have' : 'new'}</span>
          </div>
        ))}
      </div>

      {plan.workouts.length > 0 && (
        <div>
          <h3 className="section-title" style={{ marginTop: 0 }}>Workouts</h3>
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
          <h3 className="section-title" style={{ marginTop: 0 }}>Weekly schedule</h3>
          <table className="weektable">
            <thead><tr><th>Day</th><th>Now</th><th>Imported</th></tr></thead>
            <tbody>
              {ORDER.map((dow) => (
                <tr key={dow}>
                  <td>{weekdayName(dow)}</td>
                  <td>{currentName(data.weekly[dow])}</td>
                  <td><b>{plan.week?.[dow] ?? 'Rest'}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          <label className="row" style={{ gap: 10, marginTop: 12 }}>
            <input type="checkbox" style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} checked={replaceWeek} onChange={(e) => setReplaceWeek(e.target.checked)} />
            Also replace my weekly schedule with the imported one
          </label>
        </div>
      )}

      <div>
        <button className="btn primary big" onClick={onConfirm} disabled={summary.addedExercises + summary.addedWorkouts === 0 && !summary.weekReplaced}>
          Add to my library
        </button>
        <p className="sub" style={{ marginTop: 8 }}>Nothing you already have is changed or deleted.</p>
      </div>
    </section>
  )
}
